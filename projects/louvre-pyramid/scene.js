// Louvre Pyramid — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { PA, PH, CZ, EX, WX, HALL, CAR, SEINE, instBoxes, prismGeo, inset, segBox, buildPalace, parisBlocks, buildPyramid, facePoint, withFollow, liveLabel, alongPath, pathLen } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const inHole = (x, z) => x > HALL.x0 && x < HALL.x1 && z > HALL.z0 && z < HALL.z1;

  // ---------------- ground with two pits ----------------
  const holes = [[HALL.x0, HALL.x1, HALL.z0, HALL.z1], [CAR.x - CAR.h, CAR.x + CAR.h, CAR.z - CAR.h, CAR.z + CAR.h]];
  const xs = [-1100, ...holes.flatMap(h => [h[0], h[1]]), 1100].sort((a, b) => a - b);
  const zs = [-800, ...holes.flatMap(h => [h[2], h[3]]), SEINE.z0].sort((a, b) => a - b);
  const groundMat = kit.mat(0xe4dac6);
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (holes.some(h => cx > h[0] && cx < h[1] && cz > h[2] && cz < h[3])) continue;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(xs[i + 1] - xs[i], zs[j + 1] - zs[j]), groundMat);
    m.rotation.x = -Math.PI / 2; m.position.set(cx, 0, cz); m.receiveShadow = true; scene.add(m);
  }
  kit.plane(scene, [2200, 800], 0xe4dac6, [0, 0, SEINE.z1 + 400]);                     // left bank
  kit.water(scene, [2200, SEINE.z1 - SEINE.z0], [0, -4, (SEINE.z0 + SEINE.z1) / 2]);
  for (const z of [SEINE.z0, SEINE.z1]) kit.box(scene, [2200, 5, 1.5], 0xcdbf9f, [0, -5, z]);
  // roads with traffic
  kit.plane(scene, [2200, 16], 0x8a8d90, [0, 0.03, 118]);                                // quai
  kit.plane(scene, [2200, 16], 0x8a8d90, [0, 0.03, -120]);                               // rue de Rivoli
  const cars = [], rC = rng(9);
  for (let n = 0; n < 46; n++) { const zr = n % 2 ? (n % 4 === 1 ? 114 : 122) : (n % 4 === 0 ? -124 : -116), v = (zr === 114 || zr === -124 ? 1 : -1) * (11 + rC() * 5);
    cars.push({ g: kit.car(scene, [0, 0, zr], P.cars[n % P.cars.length], v > 0 ? 0 : Math.PI), v, x0: rC() * 1400, z: zr }); }
  on(t => cars.forEach(c => { c.g.position.x = -700 + (((c.x0 + c.v * t) % 1400) + 1400) % 1400; }));
  // pont du Carrousel + boats
  kit.box(scene, [16, 1.2, SEINE.z1 - SEINE.z0 + 4], 0xd9cfb8, [-200, -0.6, (SEINE.z0 + SEINE.z1) / 2]);
  for (const z of [158, 182, 206]) kit.box(scene, [10, 4, 4], 0xcdbf9f, [-200, -4.5, z]);
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [26, 2, 6], 0xf4f1ea, [0, -4.4, 0]); kit.box(g, [18, 2.2, 5], 0x7fb5d6, [-1, -2.4, 0], { roughness: 0.3 });
    boats.push({ g, z: [150, 165, 200, 214, 178, 190][n], v: [7, -6, 5, -7, 6, -5][n], x0: n * 230 });
  }
  on(t => boats.forEach(b => { b.g.position.set(-700 + (((b.x0 + b.v * t) % 1400) + 1400) % 1400, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // ---------------- the palace (U around the Cour Napoléon + Cour Carrée + long galleries) ----------------
  const palace = buildPalace(scene, kit, [
    { x0: WX, x1: 245, z0: -CZ - 28, z1: -CZ, pav: [-185.5, -59.5, 41.5, 185.5], pavH: 24 },          // Richelieu (north)
    { x0: WX, x1: 245, z0: CZ, z1: CZ + 28, pav: [-185.5, -59.5, 41.5, 185.5], pavH: 24 },                               // Denon (south)
    { x0: EX, x1: EX + 28, z0: -CZ, z1: CZ, pav: [0], pavH: 31, pavRoof: 16 },                                 // Sully + Pavillon de l'Horloge
    { x0: 217, x1: 245, z0: -CZ, z1: CZ, pav: [0], pavH: 24 },                                                 // Cour Carrée east
    { x0: -440, x1: WX, z0: 84, z1: 104, h: 15, pav: [-130], pavH: 20 },                                       // Grande Galerie
    { x0: -440, x1: WX, z0: -104, z1: -84, h: 15, pav: [-130], pavH: 20 },                                     // Rivoli wing
  ]);
  kit.plane(scene, [140, 140], 0xeee7d6, [160, 0.02, 0]);                                // Cour Carrée paving
  // Place du Carrousel / Cour Napoléon paving outside the hall pit, with joints
  const pave = kit.mat(0xf0e9d8, { unique: true });
  for (const [x0, x1, z0, z1] of [[WX, HALL.x0, -CZ, CZ], [HALL.x1, EX, -CZ, CZ]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), pave); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m);
  }
  const joints = [];
  for (let x = WX; x < HALL.x0; x += 6) joints.push({ p: [x, 0.04, 0], s: [0.18, 0.03, 2 * CZ] });
  for (let z = -CZ + 6; z < CZ; z += 6) joints.push({ p: [(WX + HALL.x0) / 2, 0.04, z], s: [HALL.x0 - WX, 0.03, 0.18] });
  instBoxes(scene, kit.mat(0xcfc4ae, { unique: true }), joints, false);
  // Arc du Carrousel
  const arc = new THREE.Group(); arc.position.set(-255, 0, 0); scene.add(arc);
  kit.box(arc, [7, 14, 20], 0xe6b8a8, [0, 0, 0]); kit.box(arc, [8, 3, 21], 0xf1e6d6, [0, 14, 0]);
  for (const z of [-6.5, 0, 6.5]) kit.box(arc, [7.4, z ? 6 : 8, z ? 3 : 4], 0x6a5a50, [0, 0, z]);
  for (const z of [-8, -3.3, 3.3, 8]) kit.box(arc, [8, 10, 1], 0xd9d4cb, [0, 1, z]);
  kit.box(arc, [3, 3, 6], 0xc9a23a, [0, 17, 0], { metalness: 0.5, roughness: 0.4 });
  // Tuileries garden
  kit.plane(scene, [480, 200], 0xa8cf86, [-700, 0.03, 0]);
  kit.plane(scene, [480, 14], 0xe8dcc0, [-700, 0.05, 0]);
  const rT = rng(17);
  for (let x = -460; x > -930; x -= 12) for (const z of [-90, -74, -58, -20, 20, 58, 74, 90]) kit.tree(scene, [x + rT() * 2, 0, z + rT() * 2], 1.8 + rT() * 0.6);
  // Paris all around
  parisBlocks(scene, kit, rng, { x0: -900, z0: -470, x1: 620, z1: -134, seed: 3 });
  parisBlocks(scene, kit, rng, { x0: 262, z0: -130, x1: 620, z1: 100, seed: 4 });
  parisBlocks(scene, kit, rng, { x0: -900, z0: 244, x1: 620, z1: 600, seed: 5 });

  // ---------------- underground hall (Hall Napoléon) ----------------
  const HY = HALL.y, hall = new THREE.Group(); scene.add(hall);
  const hallFloorMat = kit.mat(0xe8e0cf, { unique: true }), hallWallMat = kit.mat(0xd8ccb4, { unique: true }), colMat = kit.mat(0xf2ebdd, { unique: true });
  const hw = HALL.x1 - HALL.x0, hd = HALL.z1 - HALL.z0, hcx = (HALL.x0 + HALL.x1) / 2, hcz = (HALL.z0 + HALL.z1) / 2;
  kit.box(hall, [hw, 1, hd], 0, [hcx, HY - 1, hcz], { material: hallFloorMat });
  kit.box(hall, [hw, -HY, 1], 0, [hcx, HY, HALL.z0 - 0.5], { material: hallWallMat });
  kit.box(hall, [hw, -HY, 1], 0, [hcx, HY, HALL.z1 + 0.5], { material: hallWallMat });
  kit.box(hall, [1, -HY, hd], 0, [HALL.x0 - 0.5, HY, hcz], { material: hallWallMat });
  kit.box(hall, [1, -HY, hd], 0, [HALL.x1 + 0.5, HY, hcz], { material: hallWallMat });
  const hjoints = [];
  for (let x = HALL.x0 + 4; x < HALL.x1; x += 4) hjoints.push({ p: [x, HY + 0.02, hcz], s: [0.12, 0.03, hd] });
  for (let z = HALL.z0 + 4; z < HALL.z1; z += 4) hjoints.push({ p: [hcx, HY + 0.02, z], s: [hw, 0.03, 0.12] });
  instBoxes(hall, kit.mat(0xc9bea8, { unique: true }), hjoints, false);
  const cols = [];
  for (let x = HALL.x0 + 9; x < HALL.x1 - 4; x += 13) for (let z = HALL.z0 + 9; z < HALL.z1 - 4; z += 13) {
    if (Math.abs(x) < 24 && Math.abs(z) < 24) continue;
    if (Math.abs(x) < 9 || Math.abs(z) < 9) continue;          // keep the escalator lanes open
    cols.push({ p: [x, HY / 2, z], s: [1.4, -HY, 1.4] });
  }
  instBoxes(hall, colMat, cols);
  // spiral stair + lift piston under the apex
  const spiral = new THREE.Group(); hall.add(spiral);
  kit.box(spiral, [1.6, -HY, 1.6], 0xf4efe4, [0, HY, 0]);
  for (let k = 0; k < 30; k++) { const a = k * 0.42, y = HY + (k / 30) * -HY; const st = kit.box(spiral, [4.2, 0.35, 1.3], 0xf7f3ea, [Math.cos(a) * 3, y, -Math.sin(a) * 3]); st.rotation.y = a; }
  // escalator banks: north, south, east (each 3 escalators)
  const escMat = kit.mat(0x9ea7ae, { unique: true, metalness: 0.4, roughness: 0.4 }), stepMat = kit.mat(0x3a4148, { unique: true });
  const escalators = [];   // {foot, top}
  const addEsc = (foot, top) => {
    segBox(hall, foot.clone().add(V3(0, 0.6, 0)), top.clone().add(V3(0, 0.6, 0)), 2.2, 1.2, escMat);
    segBox(hall, foot.clone().add(V3(0, 1.25, 0)), top.clone().add(V3(0, 1.25, 0)), 1.4, 0.1, stepMat);
    escalators.push({ foot, top });
  };
  for (const x of [-4, 0, 4]) { addEsc(V3(x, HY, HALL.z0 + 24), V3(x, 0, HALL.z0 + 1)); addEsc(V3(x, HY, HALL.z1 - 24), V3(x, 0, HALL.z1 - 1)); }
  for (const z of [-4, 0, 4]) addEsc(V3(HALL.x1 - 24, HY, z), V3(HALL.x1 - 1, 0, z));
  // glowing guide strips toward the three wings (S4)
  const stripMat = kit.mat(0xffb23d, { unique: true, emissive: 0xff9a1a, emissiveIntensity: 0 });
  const strips = [];
  for (const [a, b] of [[V3(0, HY + 0.05, -6), V3(0, HY + 0.05, HALL.z0 + 24)], [V3(0, HY + 0.05, 6), V3(0, HY + 0.05, HALL.z1 - 24)], [V3(6, HY + 0.05, 0), V3(HALL.x1 - 24, HY + 0.05, 0)]])
    strips.push(segBox(hall, a, b, 1.2, 0.08, stripMat));
  const wingLbls = [['RICHELIEU', [0, 6, HALL.z0 + 4]], ['DENON', [0, 6, HALL.z1 - 4]], ['SULLY', [HALL.x1 - 4, 6, 0]]].map(([s, p]) => { const l = kit.label(scene, s, p, 6.5); l.visible = false; return l; });
  // hall visitors flowing: spiral -> escalator -> wing
  const flows = [];
  escalators.forEach((e, k) => {
    const dir = e.foot.clone().setY(0).normalize();
    const pts = [V3(dir.x * 5, HY, dir.z * 5), e.foot.clone(), e.top.clone()];
    for (let q = 0; q < 6; q++) flows.push({ p: kit.person(hall, [0, 0, 0]), pts, L: pathLen(pts), d0: q * pathLen(pts) / 6 + k * 3, v: 2.4 + (q % 3) * 0.3 });
  });
  const helix = []; for (let k = 0; k <= 16; k++) { const a = k * 0.8, y = 0 - (k / 16) * -HY; helix.push(V3(Math.cos(a) * 3.2, y, -Math.sin(a) * 3.2)); }
  for (let q = 0; q < 10; q++) flows.push({ p: kit.person(hall, [0, 0, 0]), pts: helix, L: pathLen(helix), d0: q * pathLen(helix) / 10, v: 2.2, once: true });
  const hallIdle = kit.crowd(hall, 46, [HALL.x0 + 6, HALL.z0 + 30, HALL.x1 - 30, HALL.z1 - 30], HY, 23).filter(p => Math.abs(p.position.x) > 7 && Math.abs(p.position.z) > 7);
  const sadB = [kit.bubble(scene, 'Basement?', [-14, HY + 3.2, 12], 2.6), kit.bubble(scene, 'So gloomy…', [-26, HY + 3.2, -4], 2.6)];
  sadB.forEach(b => (b.visible = false));

  // ---------------- the courtyard lid: paving, pools, mini pyramids, fountains, parked cars ----------------
  const lid = new THREE.Group(); scene.add(lid);
  const LT = 0.6, lidMat = kit.mat(0xf0e9d8, { unique: true });
  const O = 10;   // central opening (spiral) half-size... the pyramid floor has a hole over the stair
  for (const [x0, x1, z0, z1] of [[HALL.x0, HALL.x1, HALL.z0, -PA], [HALL.x0, HALL.x1, PA, HALL.z1], [HALL.x0, -PA, -PA, PA], [PA, HALL.x1, -PA, PA]])
    kit.box(lid, [x1 - x0, LT, z1 - z0], 0, [(x0 + x1) / 2, -LT, (z0 + z1) / 2], { material: lidMat });
  const lj = [];
  for (let x = HALL.x0 + 6; x < HALL.x1; x += 6) lj.push({ p: [x, 0.02, 0], s: [0.18, 0.03, hd] });
  for (let z = HALL.z0 + 6; z < HALL.z1; z += 6) lj.push({ p: [hcx, 0.02, z], s: [hw, 0.03, 0.18] });
  instBoxes(lid, kit.mat(0xcfc4ae, { unique: true }), lj.filter(j => true), false);
  // pyramid floor ring (stays put under the pyramid; centre open over the spiral stair)
  const pyrFloor = new THREE.Group(); scene.add(pyrFloor);
  for (const [x0, x1, z0, z1] of [[-PA, PA, -PA, -O / 2], [-PA, PA, O / 2, PA], [-PA, -O / 2, -O / 2, O / 2], [O / 2, PA, -O / 2, O / 2]])
    kit.box(pyrFloor, [x1 - x0, LT, z1 - z0], 0xf4eee0, [(x0 + x1) / 2, -LT, (z0 + z1) / 2]);
  const plug = kit.box(scene, [O, LT, O], 0xf0e9d8, [0, -LT, 0]);           // closes the stair hole before the pyramid exists
  // triangular pools on N, E, S sides (W = entrance plaza)
  const pools = new THREE.Group(); lid.add(pools);
  const OS = 48, G = 2.2, poolTris = [];
  const rot = (p, k) => { const [x, z] = p; return [[x, z], [-z, x], [-x, -z], [z, -x]][k]; };   // k: 0=S(+z) 1=W? -> we use explicit sides below
  for (const k of [0, 1, 2]) {      // 0 = south (+z), 1 = east (+x), 2 = north (-z)
    const R = ([x, z]) => k === 0 ? [x, z] : k === 1 ? [z, -x] : [-x, -z];
    poolTris.push([[PA + G, PA + G], [OS, OS], [7, OS]].map(R), [[-PA - G, PA + G], [-OS, OS], [-7, OS]].map(R));
  }
  const rimMat = kit.mat(0xd8cdb5, { unique: true }), waterMat = kit.mat(0x5fa9cf, { unique: true, roughness: 0.15, metalness: 0.2 });
  const jets = [];
  poolTris.forEach((tri, n) => {
    pools.add(Object.assign(new THREE.Mesh(prismGeo(tri, 0, 0.55), rimMat), { castShadow: true, receiveShadow: true }));
    pools.add(Object.assign(new THREE.Mesh(prismGeo(inset(tri, 1.0), 0, 0.62), waterMat), { receiveShadow: true }));
    const c = tri.reduce((a, p) => [a[0] + p[0] / 3, a[1] + p[1] / 3], [0, 0]);
    for (let q = 0; q < 3; q++) { const p = [lerp(c[0], tri[q][0], 0.45), lerp(c[1], tri[q][1], 0.45)];
      const j = kit.box(pools, [0.35, 1, 0.35], 0xf2fbff, [p[0], 0.6, p[1]], { unique: true, transparent: true, opacity: 0.8, emissive: 0xffffff, emissiveIntensity: 0.25 }); j.castShadow = false; jets.push({ j, ph: n * 1.3 + q * 2.1 }); }
  });
  on(t => jets.forEach(({ j, ph }) => { const h = 2.2 + Math.sin(t * 3 + ph) * 1.1; j.scale.y = h; j.position.y = 0.6 + h / 2; }));
  // three mini pyramids (pop in S18)
  const minis = [[0, 38], [38, 0], [0, -38]].map(([x, z]) => { const p = buildPyramid(lid, kit, { a: 4.3, h: 5.3, n: 5, mullion: 0.12 }); p.group.position.set(x, 0, z); return p; });
  // pre-Pei car park in the courtyard
  const parked = new THREE.Group(); lid.add(parked);
  for (let x = -44; x <= 60; x += 4.4) for (const z of [-40, -30, -12, -2, 18, 28, 46]) if ((x * 7 + z * 3) % 5 > 0.8) kit.car(parked, [x, 0, z], P.cars[Math.abs(Math.round(x * 3 + z)) % P.cars.length], Math.PI / 2);
  // gold footprint for the twist
  const goldMat = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 1.2 });
  const foot = [[-PA, -PA], [PA, -PA], [PA, PA], [-PA, PA]].map(([x, z]) => V3(x, 0.15, z));
  const footRods = foot.map((a, k) => kit.rod(scene, a.toArray(), foot[(k + 1) % 4].toArray(), 0.35, 0, { material: goldMat }));
  footRods.forEach(r => (r.visible = false));
  const qLbl = kit.label(scene, '?', [0, 9, 0], 10, { color: '#ffd23a' }); qLbl.visible = false;
  const entLbl = kit.label(scene, 'ENTRANCE?', [0, 4.5, 0], 3.6); entLbl.visible = false;

  // ---------------- the Pyramid ----------------
  const pyr = buildPyramid(scene, kit, { net: true });
  const pyrG = pyr.group;
  const dimRod = kit.rod(scene, [PA + 4, 0, PA + 4], [PA + 4, PH, PA + 4], 0.3, 0xffffff); dimRod.visible = false;
  const lbl21 = kit.label(scene, '21 m', [PA + 4, PH + 3.5, PA + 4], 4.6); lbl21.visible = false;
  const count = liveLabel(scene, [-3, 14.5, 22], 4, { maxChars: 5 }); count.visible = false;
  const not666 = kit.label(scene, 'NOT 666', [3, 4.5, 27], 3.0, { color: '#ff4a2e', stroke: '#ffffff' }); not666.visible = false;
  // chunky beams that get replaced by the lace (S15)
  const chunky = new THREE.Group(); scene.add(chunky);
  pyr.faces.forEach(f => { const mid = f.A.clone().lerp(f.B, 0.5); segBox(chunky, mid.clone().lerp(f.C, 0.03).add(V3(0, 0.6, 0)).multiplyScalar(0.92), f.C.clone().add(V3(0, -1.5, 0)), 1.6, 1.6, kit.mat(0x7b5b3f, { unique: true }));
    segBox(chunky, f.A.clone().multiplyScalar(0.9).setY(1.5), f.B.clone().multiplyScalar(0.9).setY(1.5), 1.4, 1.4, kit.mat(0x7b5b3f)); });
  chunky.visible = false;
  const xBad = kit.label(scene, '✕', [0, 9, 0], 9, { color: '#ff4a2e', stroke: '#ffffff' }); xBad.visible = false;
  const lbl95 = kit.label(scene, '95 t of steel', [0, 7.5, 0], 1.3); lbl95.visible = false;

  // ---------------- people ----------------
  // tiny side doors with queues (before Pei)
  const sideDoors = [[-120, -CZ, 0], [-60, -CZ, 0], [10, -CZ, 0], [-95, CZ, Math.PI], [-20, CZ, Math.PI], [EX, -32, -Math.PI / 2]];
  const doorMat = kit.mat(0x4a3a2e, { unique: true });
  const queues = [];
  sideDoors.forEach(([x, z, r], k) => {
    const dz = z < 0 && Math.abs(z) === CZ ? 1 : z > 0 && z === CZ ? -1 : 0, dx = x === EX ? -1 : 0;
    const d = kit.box(scene, [dx ? 0.6 : 2.4, 3.6, dx ? 2.4 : 0.6], 0, [x + dx * 0.1, 0, z + dz * 0.1], { material: doorMat });
    for (let q = 0; q < 14; q++) queues.push({ p: kit.person(scene, [0, 0, 0]), x, z, dx, dz, q, k, wig: (q * 37 % 10) / 10 - 0.5 });
  });
  on(t => queues.forEach(Q => { const vis_ = t < T0(8); Q.p.visible = vis_; if (!vis_) return;
    const shuffle = (t * 0.6 + Q.k * 0.3) % 1, step = 1.1 * (Q.q + 1 - ease.inOut(shuffle) * 0.6);
    Q.p.position.set(Q.x + Q.dx * step + (Q.dz ? Q.wig * 0.8 : 0), Math.abs(Math.sin(t * 7 + Q.q)) * 0.08, Q.z + Q.dz * step + (Q.dx ? Q.wig * 0.8 : 0));
    if (inHole(Q.p.position.x, Q.p.position.z) && lidOff(t) > 0.01) Q.p.visible = false; }));
  // the naive big door at the west end of Denon + its long snaking queue
  const BDX = -128, bigDoor = new THREE.Group(); scene.add(bigDoor); bigDoor.position.set(BDX, 0, CZ);
  kit.box(bigDoor, [9, 11, 1.6], 0xf6efdf, [0, 0, -0.4]); kit.box(bigDoor, [6.5, 9, 1.0], 0x4a3a2e, [0, 0, -0.8]);
  const bigLbl = kit.label(scene, 'ENTRANCE', [BDX, 12.5, CZ - 6], 3.4); bigLbl.visible = false;
  const snake = [V3(BDX, 0, CZ - 2), V3(BDX, 0, CZ - 12), V3(BDX - 12, 0, CZ - 12), V3(BDX - 12, 0, CZ - 20), V3(BDX + 12, 0, CZ - 20), V3(BDX + 12, 0, CZ - 28), V3(BDX - 12, 0, CZ - 28), V3(BDX - 12, 0, CZ - 36), V3(BDX + 14, 0, CZ - 36), V3(BDX + 14, 0, CZ - 48)];
  const snakeL = pathLen(snake), snakers = [];
  for (let q = 0; q < 70; q++) snakers.push(kit.person(scene, [0, 0, 0]));
  // route around the U (S3)
  const route = [V3(BDX, 0, CZ - 6), V3(60, 0, CZ - 6), V3(EX - 8, 0, CZ - 10), V3(EX - 8, 0, -CZ + 10), V3(60, 0, -CZ + 6), V3(-110, 0, -CZ + 6)];
  const routeL = pathLen(route), dots = [];
  for (let d = 0; d < routeL; d += 7) { const p = alongPath(route, d); dots.push({ m: kit.box(scene, [4.5, 0.6, 4.5], 0, [p.x, 0.1, p.z], { material: kit.mat(P.accent, { unique: false, emissive: P.accent, emissiveIntensity: 0.4 }) }), d }); }
  dots.forEach(o => (o.m.visible = false));
  const hikers = []; for (let q = 0; q < 8; q++) hikers.push(kit.person(scene, [0, 0, 0], 3.4));
  const hikeB = kit.bubble(scene, 'Still walking…', [0, 0, 0], 12); hikeB.visible = false;
  const lostB = kit.bubble(scene, 'Where is the way in?', [-64, 4.4, -CZ + 5], 2.6); lostB.visible = false;
  // wandering crowd in the courtyard
  const rW = rng(31), wander = [];
  for (let n = 0; n < 150; n++) wander.push({ p: kit.person(scene, [0, 0, 0]), x: WX + 10 + rW() * 180, z: -CZ + 8 + rW() * (2 * CZ - 16), ax: 3 + rW() * 6, az: 3 + rW() * 6, w: 0.25 + rW() * 0.35, ph: rW() * 6 });
  // protest crowd (S16) on the west plaza
  const protest = kit.crowd(scene, 70, [-46, -26, -24, 26], 0, 41), signs = [];
  protest.forEach((p, n) => { p.visible = false; if (n % 3 === 0) { const s = new THREE.Group(); kit.box(s, [0.1, 2.2, 0.1], 0x7a5a3a, [0, 1.4, 0]); kit.box(s, [1.6, 1, 0.1], n % 2 ? 0xffffff : 0xffd23a, [0, 3.4, 0]); s.rotation.y = -Math.PI / 2; p.add(s); signs.push(s); } });
  const angry = [['Non !', [-30, 5.5, -12]], ['Eyesore!', [-36, 5.5, 10]], ['Gadget!', [-26, 5.5, 18]]].map(([s, p]) => { const b = kit.bubble(scene, s, p, 2.8); b.visible = false; return b; });
  const lbl90 = kit.label(scene, '90% against', [-34, 11, 0], 4); lbl90.visible = false;
  // surface entrance queue into the pyramid (west face) for later beats
  const entQ = []; for (let q = 0; q < 34; q++) entQ.push(kit.person(scene, [0, 0, 0]));
  const entPath = [V3(-80, 0, 30), V3(-60, 0, 8), V3(-40, 0, 0), V3(-PA - 1, 0, 0), V3(-6, 0, 0)];

  // ---------------- Carrousel pit: inverted pyramid ----------------
  const car = new THREE.Group(); scene.add(car); car.position.set(CAR.x, 0, CAR.z);
  const CH = CAR.h;
  kit.box(car, [2 * CH, 1, 2 * CH], 0xeae2d2, [0, CAR.y - 1, 0]);
  for (const [w, d, x, z] of [[2 * CH, 1, 0, -CH - 0.5], [2 * CH, 1, 0, CH + 0.5], [1, 2 * CH, -CH - 0.5, 0], [1, 2 * CH, CH + 0.5, 0]]) kit.box(car, [w, -CAR.y, d], 0xd9cdb6, [x, CAR.y, z]);
  kit.box(car, [3.2, 1.1, 3.2], 0xd7c7a8, [0, CAR.y, 0]); const stoneTip = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.3, 4), kit.mat(0xd7c7a8)); stoneTip.position.set(0, CAR.y + 1.75, 0); stoneTip.rotation.y = Math.PI / 4; car.add(stoneTip);
  const inv = buildPyramid(car, kit, { a: 6.6, h: 7.4, n: 8, mullion: 0.12 });
  inv.group.scale.y = -1; inv.group.position.y = 0;
  const shopMat = kit.mat(0xf6d7a8, { unique: true, emissive: 0xffb84a, emissiveIntensity: 0.25 });
  for (const s of [-1, 1]) for (let k = -3; k <= 3; k++) { if (Math.abs(k) < 1) continue; kit.box(car, [4.5, 4, 1], 0, [k * 5.5, CAR.y, s * (CH - 0.6)], { material: shopMat }); kit.box(car, [1, 4, 4.5], 0, [s * (CH - 0.6), CAR.y, k * 5.5], { material: shopMat }); }
  const carWalk = [];
  for (let q = 0; q < 26; q++) carWalk.push({ p: kit.person(car, [0, 0, 0]), ax: q % 2, off: (q % 5 - 2) * 1.6, d0: q * 4.1, v: 1.8 + (q % 3) * 0.4 });
  const carLid = new THREE.Group(); scene.add(carLid); carLid.position.set(CAR.x, 0, CAR.z);
  const IO = 6.8;
  for (const [x0, x1, z0, z1] of [[-CH, CH, -CH, -IO], [-CH, CH, IO, CH], [-CH, -IO, -IO, IO], [IO, CH, -IO, IO]]) kit.box(carLid, [x1 - x0, LT, z1 - z0], 0x9cc77d, [(x0 + x1) / 2, -LT, (z0 + z1) / 2]);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; kit.box(carLid, [1.6, 1.0, 1.6], 0x5f9a48, [Math.cos(a) * 12, 0, Math.sin(a) * 12]); }
  const lblInv = kit.label(scene, 'INVERTED PYRAMID', [CAR.x, 9, CAR.z], 3.4); lblInv.visible = false;

  // ---------------- glassworks studio (far north, off the map) ----------------
  const SXZ = [0, -1500], studio = new THREE.Group(); studio.position.set(SXZ[0], 0, SXZ[1]); scene.add(studio);
  kit.plane(studio, [500, 500], 0xd9d2c2, [0, 0.01, 0]);
  kit.box(studio, [18, 12, 14], 0xa4553d, [0, 0, 0]); kit.box(studio, [4, 18, 4], 0x8a4430, [4, 12, 0]);
  kit.box(studio, [20, 1.4, 16], 0x6e3a2a, [0, 12, 0]);
  const mouth = kit.box(studio, [7, 5, 0.6], 0, [0, 2, 7.1], { unique: true, color: 0xff7a1a, emissive: 0xff6a00, emissiveIntensity: 1.5 });
  const smoke = []; for (let k = 0; k < 8; k++) smoke.push(kit.box(studio, [2.4, 2.4, 2.4], 0xe2e2e2, [4, 30, 0], { unique: true, transparent: true, opacity: 0.7 }));
  kit.box(studio, [40, 1, 4], 0x3f4347, [-26, 0, 10]); kit.box(studio, [40, 1, 4], 0x3f4347, [26, 0, 10]);
  const greenMat = kit.mat(0x4f9a5a, { unique: true, transparent: true, opacity: 0.75, roughness: 0.1 });
  const clearMat = kit.mat(0xe6f6ff, { unique: true, transparent: true, opacity: 0.45, roughness: 0.05, emissive: 0xffffff, emissiveIntensity: 0.15 });
  const sheetsIn = [], sheetsOut = [];
  for (let k = 0; k < 5; k++) { sheetsIn.push(kit.box(studio, [5, 3.2, 0.25], 0, [0, 1, 10], { material: greenMat })); sheetsOut.push(kit.box(studio, [5, 3.2, 0.25], 0, [0, 1, 10], { material: clearMat })); }
  const fe = []; for (let k = 0; k < 14; k++) fe.push(kit.box(studio, [0.8, 0.8, 0.8], 0xb4442c, [0, 0, 0], { unique: true }));
  kit.box(studio, [5, 2, 4], 0x555b61, [-6, 0, 12]);
  const workers = kit.crowd(studio, 8, [-30, 14, 30, 20], 0, 13);
  const lblIron = kit.label(scene, 'IRON OUT', [SXZ[0] - 8, 9, SXZ[1] + 14], 3.2); lblIron.visible = false;
  const lbl2y = kit.label(scene, '2 YEARS', [SXZ[0] + 9, 17, SXZ[1] + 6], 3.6); lbl2y.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const coo = kit.bubble(scene, 'Coo?!', [0, 0, 0], 2.4); coo.visible = false;
  const splash = []; for (let k = 0; k < 14; k++) splash.push(kit.box(scene, [0.4, 0.4, 0.4], 0xffffff, [0, 0, 0], { unique: true, emissive: 0xffffff, emissiveIntensity: 0.4 }));
  const fS = pyr.faces[2];
  const nS = fS.B.clone().sub(fS.A).cross(fS.C.clone().sub(fS.A)).normalize();
  const onFace = (s, a, lift = 0.35) => facePoint(fS, s, a).addScaledVector(nS, lift);
  const gLand = onFace(0.2, 0.08), gBase = onFace(0.82, 0.02, 0.3), gPool = V3(24, 0.65, 34);

  // titles
  const title = kit.label(scene, 'LOUVRE PYRAMID', [0, PH + 15, 0], 7); title.visible = false;
  const sub = kit.label(scene, 'Paris · 1989', [0, PH + 9, 0], 4); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [1.2, PH + 2.6, 0.6], 2.4); next.visible = false;
  const visLbl = liveLabel(scene, [0, 32, 0], 11, { maxChars: 9 }); visLbl.visible = false;

  // ---------------- lid choreography ----------------
  // lid lifts above the pyramid and glides out through the open end of the U
  function lidOff(t) {
    if (t >= T0(4) && t < T0(5)) return prog(t, T0(4) + 0.4, 2.2, ease.inOut);
    if (t >= T0(19) && t < T0(20)) return prog(t, T0(19) + 0.1, 2.0, ease.inOut);
    return 0;
  }
  const lidPose = k => { const up = Math.min(1, k / 0.35), side = clamp((k - 0.35) / 0.65); return [-280 * ease.inOut(side), 27 * ease.out(up)]; };

  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  // ---------------- timeline ----------------
  on(t => {
    const atStudio = t >= T0(12) && t < T0(13);
    focusSun(atStudio ? SXZ[0] : t >= T0(18) + 2 && t < T0(19) ? -100 : -20, atStudio ? SXZ[1] : 0);
    setGolden(prog(t, T0(20) - 0.2, 1.6));

    // lid
    const k = lidOff(t), [lx, ly] = lidPose(k);
    lid.position.set(lx, ly, 0);
    lid.visible = k < 0.999;
    const prePyr = t < T0(8);
    plug.visible = prePyr; plug.position.set(lx, ly - LT, 0);
    pyrFloor.position.set(prePyr ? lx : 0, prePyr ? ly : 0, 0);
    parked.visible = t < T0(8);
    pools.visible = t >= T0(8) + 1.2;
    if (pools.visible) pools.scale.y = Math.max(0.01, prog(t, T0(8) + 1.2, 0.5, ease.out));
    minis.forEach((m, n) => { const ta = T0(18) + 0.3 + n * 0.35; m.group.visible = t >= ta; if (m.group.visible) { const s = prog(t, ta, 0.5, ease.back); m.group.scale.set(1, Math.max(0.01, s), 1); } });
    // hall
    const dark = t >= T0(5) && t < T0(6) ? prog(t, T0(5), 0.6) : 0;
    hallFloorMat.color.setHex(0xe8e0cf).lerp(new THREE.Color(0x4a4640), dark * 0.75);
    hallWallMat.color.setHex(0xd8ccb4).lerp(new THREE.Color(0x3c3832), dark * 0.75);
    colMat.color.setHex(0xf2ebdd).lerp(new THREE.Color(0x55504a), dark * 0.75);
    stripMat.emissiveIntensity = t >= T0(4) && t < T0(5) ? 1.6 * prog(t, T0(4) + 2.2, 0.6) * (0.75 + 0.25 * Math.sin(t * 8)) : t >= T0(19) && t < T0(20) ? 1.2 : 0;
    strips.forEach((s, n) => { const g = t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 2.0 + n * 0.25, 0.6, ease.out) : 1; s.scale.z = Math.max(0.01, g); });
    wingLbls.forEach((l, n) => { const on_ = (t >= T0(4) + 2.4 + n * 0.3 && t < T0(5)) || (t >= T0(19) + 1.6 + n * 0.25 && t < T0(20)); l.visible = on_; if (on_) pop(l, t, t < T0(19) ? T0(4) + 2.4 + n * 0.3 : T0(19) + 1.6 + n * 0.25); });
    const hallBusy = (t >= T0(4) && t < T0(6)) || (t >= T0(19) && t < T0(20));
    flows.forEach(f => { f.p.visible = hallBusy; if (!hallBusy) return; const p = alongPath(f.pts, f.d0 + f.v * t * (f.once ? 1 : 1)); f.p.position.copy(p); f.p.position.y += Math.abs(Math.sin(t * 8 + f.d0)) * 0.08; });
    hallIdle.forEach((p, n) => { p.visible = hallBusy; if (hallBusy) p.rotation.y = Math.sin(t + n); });
    sadB.forEach((b, n) => { vis(b, t, T0(5) + 0.5 + n * 0.7, T0(6)); if (b.visible) pop(b, t, T0(5) + 0.5 + n * 0.7); });

    // S0 queues, lost tourist, wandering crowd
    vis(lostB, t, 1.2, T0(1)); if (lostB.visible) pop(lostB, t, 1.2);
    wander.forEach(w => {
      const x = w.x + Math.sin(t * w.w + w.ph) * w.ax, z = w.z + Math.cos(t * w.w * 0.8 + w.ph) * w.az;
      w.p.position.set(x, Math.abs(Math.sin(t * 6 + w.ph)) * 0.08, z);
      const nearPyr = t >= T0(8) && Math.abs(x) < 50 && Math.abs(z) < 50;
      w.p.visible = !(inHole(x, z) && lidOff(t) > 0.01) && !nearPyr && !(t >= T0(16) && t < T0(17) && x > -50 && x < -20 && Math.abs(z) < 30);
    });
    // S1-S2 big door + snaking queue
    bigDoor.visible = t >= T0(1) && t < T0(4); if (bigDoor.visible) { const s = prog(t, T0(1) + 0.2, 0.5, ease.back); bigDoor.scale.set(1, Math.max(0.01, s), 1); }
    vis(bigLbl, t, T0(1) + 0.5, T0(3)); if (bigLbl.visible) pop(bigLbl, t, T0(1) + 0.5);
    const snOn = t >= T0(1) && t < T0(4);
    snakers.forEach((p, q) => { p.visible = snOn && q < 70 * prog(t, T0(1) + 0.3, 1.6, ease.out) + 1; if (!p.visible) return; const shuffle = (t * 0.8) % 1; const d = 1.2 + q * (snakeL / 72) - ease.inOut(shuffle) * 0.5; const pp = alongPath(snake, Math.min(d, snakeL - 0.1)); p.position.set(pp.x + Math.sin(q * 3.1) * 0.3, Math.abs(Math.sin(t * 7 + q)) * 0.1, pp.z + Math.cos(q * 2.3) * 0.3); });
    // S3 route around the U
    dots.forEach(o => { const ta = T0(3) + 0.2 + (o.d / routeL) * 2.6; o.m.visible = t >= ta && t < T0(4); if (o.m.visible) kit.popScale(o.m, prog(t, ta, 0.3, ease.back)); });
    const hk = prog(t, T0(3) + 0.2, D(3) - 0.2, ease.linear);
    hikers.forEach((p, q) => { p.visible = t >= T0(3) && t < T0(4); const pp = alongPath(route, Math.max(0, hk * routeL * 0.92 - q * 3.2)); p.position.set(pp.x + (q % 2) * 1.5, Math.abs(Math.sin(t * 9 + q)) * 0.3, pp.z + (q % 3) * 1.2); });
    { const pp = alongPath(route, hk * routeL * 0.92); hikeB.position.set(pp.x, 9, pp.z); }
    vis(hikeB, t, T0(3) + 1.6, T0(4)); if (hikeB.visible) pop(hikeB, t, T0(3) + 1.6);

    // S6-S7 the empty centre
    vis(qLbl, t, T0(6) + 0.4, T0(7) + 0.2); if (qLbl.visible) { pop(qLbl, t, T0(6) + 0.4); qLbl.position.y = 9 + Math.sin(t * 5) * 0.8; }
    vis(entLbl, t, T0(6) + 1.0, T0(7) + 0.2); if (entLbl.visible) pop(entLbl, t, T0(6) + 1.0);
    footRods.forEach((r, n) => kit.growRod(r, t >= T0(7) && t < T0(8) + 0.8 ? prog(t, T0(7) + n * 0.12, 0.35, ease.out) : 0));
    goldMat.emissiveIntensity = 1 + 0.6 * Math.sin(t * 12);

    // S8 the pyramid grows
    pyrG.visible = t >= T0(8);
    const grow = prog(t, T0(8) + 0.2, 1.4, ease.back);
    pyrG.scale.set(1, Math.max(0.01, grow), 1);
    dimRod.visible = t >= T0(8) + 1.4 && t < T0(9); if (dimRod.visible) kit.growRod(dimRod, prog(t, T0(8) + 1.4, 0.6, ease.out));
    vis(lbl21, t, T0(8) + 1.9, T0(9)); if (lbl21.visible) pop(lbl21, t, T0(8) + 1.9);
    // glass tint S10-S11 / pane reveal S13
    const green = t >= T0(10) && t < T0(12) ? prog(t, T0(10) + 0.3, 0.8) * (1 - prog(t, T0(11) + 0.1, 0.5)) : 0;
    pyr.glassMat.color.setHex(0xd6ecf6).lerp(new THREE.Color(0x3f9a4c), green);
    pyr.glassMat.opacity = 0.3 + 0.4 * green;
    const paneK = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.2, D(13) * 0.7, ease.linear) : 1;
    const nP = Math.round(paneK * pyr.nPanes);
    pyr.glass.geometry.setDrawRange(0, pyr.cum[nP]);
    pyr.flash.visible = t >= T0(13) && t < T0(14) && paneK < 1;
    if (pyr.flash.visible) { const a = Math.max(0, nP - 40); pyr.flash.geometry.setDrawRange(pyr.cum[a], pyr.cum[nP] - pyr.cum[a]); }
    count.visible = t >= T0(13) + 0.2 && t < T0(14); if (count.visible) { count.userData.set(String(Math.round(paneK * 673))); pop(count, t, T0(13) + 0.2); }
    vis(not666, t, T0(13) + D(13) * 0.62, T0(14)); if (not666.visible) pop(not666, t, T0(13) + D(13) * 0.62);
    if (t >= T0(13) && t < T0(14)) {            // pin the counter to the upper part of the frame
      dir.apply(t); const f = new THREE.Vector3(); camera.getWorldDirection(f); const up = camera.up.clone().applyQuaternion(camera.quaternion);
      count.position.copy(camera.position).addScaledVector(f, 20).addScaledVector(up, 5.0);
      not666.position.copy(camera.position).addScaledVector(f, 20).addScaledVector(up, 1.6);
    }

    // S15 lace replaces chunky beams
    chunky.visible = t >= T0(15) && t < T0(15) + 1.6; if (chunky.visible) chunky.position.y = -18 * prog(t, T0(15) + 1.0, 0.6, ease.in);
    vis(xBad, t, T0(15) + 0.6, T0(15) + 1.5); if (xBad.visible) pop(xBad, t, T0(15) + 0.6, 0.25);
    const net = t < T0(15) ? 1 : prog(t, T0(15) + 1.1, D(15) * 0.55, ease.out);
    const netShow = t >= T0(8) + 1.6;
    pyr.netParts.forEach(np => kit.growRod(np.m, netShow ? clamp(net * 1.5 - np.k * 0.5) : 0));
    pyr.netG.userData.nodeMesh.visible = netShow && net > 0.6;
    const flashN = Math.max(0, Math.sin(clamp((t - (T0(15) + D(15) * 0.75)) / 0.8) * Math.PI));
    const red = t >= T0(15) && t < T0(16) ? 1 : 0; pyr.netG.userData.cabMat.color.setHex(red ? 0xe8402f : 0x9aa3ab); pyr.netG.userData.cabMat.emissiveIntensity = red * (0.3 + 1.6 * flashN); pyr.netG.userData.nodeMat.emissiveIntensity = 1.2 * flashN;
    vis(lbl95, t, T0(15) + D(15) * 0.6, T0(16)); if (lbl95.visible) pop(lbl95, t, T0(15) + D(15) * 0.6);

    // S16 protest
    const prOn = t >= T0(16) && t < T0(17);
    protest.forEach((p, n) => { p.visible = prOn; if (prOn) { p.position.y = Math.max(0, Math.sin(t * 9 + n * 1.7)) * 0.6; p.rotation.y = Math.sin(t * 4 + n) * 0.3; } });
    signs.forEach((s, n) => (s.rotation.z = Math.sin(t * 7 + n) * 0.25));
    angry.forEach((b, n) => { vis(b, t, T0(16) + 0.4 + n * 0.5, T0(17)); if (b.visible) pop(b, t, T0(16) + 0.4 + n * 0.5); });
    vis(lbl90, t, T0(16) + 1.6, T0(17)); if (lbl90.visible) pop(lbl90, t, T0(16) + 1.6);

    // entrance queue (after the pyramid exists)
    const eqOn = t >= T0(9) && !prOn && !(t >= T0(12) && t < T0(13));
    entQ.forEach((p, q) => { p.visible = eqOn; if (eqOn) { const pp = alongPath(entPath, (q * 2.6 + t * 1.6) % (pathLen(entPath) - 0.1)); p.position.set(pp.x + Math.sin(q * 2.7) * 0.7, Math.abs(Math.sin(t * 7 + q)) * 0.08, pp.z + Math.cos(q * 1.3) * 0.7); } });

    // S12 glassworks
    mouth.material.emissiveIntensity = 1.3 + 0.5 * Math.sin(t * 9);
    smoke.forEach((m, n) => { const u = ((t * 0.35 + n / 8) % 1); m.position.set(4 + u * 6, 30 + u * 18, Math.sin(n) * 2); m.scale.setScalar(0.6 + u * 2); m.material.opacity = 0.7 * (1 - u); });
    sheetsIn.forEach((m, n) => { const u = ((t - T0(12)) * 0.45 + n / 5) % 1; m.position.set(lerp(-44, -6, u), 1, 10); m.visible = atStudio && u > 0 && u < 0.98; });
    sheetsOut.forEach((m, n) => { const u = ((t - T0(12)) * 0.45 + n / 5) % 1; m.position.set(lerp(6, 44, u), 1 + Math.sin(u * Math.PI) * 0.3, 10); m.visible = atStudio && u > 0.02; });
    fe.forEach((m, n) => { const u = ((t * 0.9 + n / 14) % 1); m.position.set(-6 + Math.sin(n * 5) * 1.2, 7 - u * 6.5, 12 + Math.cos(n * 3) * 0.8 - u * 0.5); m.rotation.set(t * 3 + n, t * 2, 0); m.visible = atStudio; });
    workers.forEach((p, n) => (p.position.x = -30 + ((n * 7.5 + t * 2.2) % 60)));
    vis(lblIron, t, T0(12) + 0.4, T0(13)); if (lblIron.visible) pop(lblIron, t, T0(12) + 0.4);
    vis(lbl2y, t, T0(12) + 1.8, T0(13)); if (lbl2y.visible) pop(lbl2y, t, T0(12) + 1.8);

    // S17 Gus slides into the fountain; S21 Gus on the apex
    let gOn = false;
    const tl = T0(17) + 0.9, ts = tl + 1.0, tp = ts + 1.1;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      if (t < tl) { const k2 = prog(t, T0(17), 0.9, ease.out); gus.position.copy(gLand.clone().add(V3(lerp(-16, 0, k2), lerp(12, 0, k2), lerp(14, 0, k2)))); gus.rotation.set(0, -Math.PI / 2 + 0.6, 0); gus.userData.flap(t, true); }
      else if (t < ts) { gus.position.copy(gLand); gus.rotation.set(0, -Math.PI / 2 + 0.6 + Math.sin(t * 20) * 0.15, 0); gus.userData.flap(t, false); }
      else if (t < tp) { const k2 = prog(t, ts, 1.1, ease.in); gus.position.copy(gLand.clone().lerp(gBase, k2)); gus.rotation.set(0, -Math.PI / 2, -0.8 + Math.sin(t * 25) * 0.2); gus.userData.flap(t, true); }
      else { const k2 = prog(t, tp, 0.45, ease.linear); const p = gBase.clone().lerp(gPool, k2); p.y += Math.sin(k2 * Math.PI) * 4 - (k2 > 0.95 ? 0.6 : 0); gus.position.copy(p); gus.rotation.set(0, -Math.PI / 2, 0.6 * k2); gus.userData.flap(t, k2 < 1); }
    } else if (t >= T0(21)) {
      gOn = true; const k2 = prog(t, T0(21), 1.2, ease.out);
      gus.position.set(lerp(-14, 0.2, k2), PH + 0.3 + lerp(10, 0, k2), lerp(12, 0, k2)); gus.rotation.set(0, -0.6 + Math.sin(t * 2) * 0.2 * (k2 > 0.98), 0); gus.userData.flap(t, k2 < 0.98);
    }
    gus.visible = gOn;
    coo.position.copy(gLand).add(V3(0.8, 2.6, 0.6)); vis(coo, t, tl + 0.2, tp + 0.3); if (coo.visible) pop(coo, t, tl + 0.2);
    splash.forEach((m, n) => { const u = (t - (tp + 0.42)) / 0.9; m.visible = u > 0 && u < 1 && t < T0(18); if (!m.visible) return; const a = n / 14 * Math.PI * 2; m.position.set(gPool.x + Math.cos(a) * 3 * u, gPool.y + Math.sin(u * Math.PI) * (3 + (n % 3)), gPool.z + Math.sin(a) * 3 * u); });

    // S18 Carrousel lid slides away, inverted pyramid + shoppers
    const ck = t >= T0(18) && t < T0(19) ? prog(t, T0(18) + 2.2, 1.4, ease.inOut) : 0;
    carLid.position.set(CAR.x - 70 * ck, 22 * Math.min(1, ck * 3), CAR.z); carLid.visible = ck < 0.999;
    carWalk.forEach(w => { const d = ((w.d0 + w.v * t) % (2 * CH - 4)) - (CH - 2); w.p.position.set(w.ax ? d : w.off, CAR.y, w.ax ? w.off : d); w.p.visible = Math.hypot(w.p.position.x, w.p.position.z) > 2.2; });
    vis(lblInv, t, T0(18) + 3.4, T0(19)); if (lblInv.visible) pop(lblInv, t, T0(18) + 3.4);

    // S19 visitors counter
    visLbl.visible = t >= T0(19) + 0.6 && t < T0(20);
    if (visLbl.visible) { const kk = prog(t, T0(19) + 2.4, 1.6, ease.out); visLbl.userData.set(kk < 0.02 ? '4.5M/yr' : (4.5 + 4.2 * kk).toFixed(1) + 'M/yr'); pop(visLbl, t, T0(19) + 0.6); }

    // titles
    vis(title, t, T0(20) + 0.6, T0(21) + 0.5); if (title.visible) pop(title, t, T0(20) + 0.6);
    vis(sub, t, T0(20) + 1.1, T0(21) + 0.5); if (sub.visible) pop(sub, t, T0(20) + 1.1);
    vis(next, t, T0(21) + 1.0, 1e9); if (next.visible) pop(next, t, T0(21) + 1.0);
  });

  // ---------------- screen-pinned overlays (keep labels and bubbles inside the frame while the camera moves) ----------------
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const pins = [
    [lostB, -0.55, 0.15, 0.09], [sadB[0], -0.1, 0.2, 0.09], [sadB[1], -0.8, -0.05, 0.09],
    [lblIron, -0.45, 0.62, 0.08], [lbl2y, 0.45, 0.78, 0.09], [xBad, 0, 0.1, 0.6],
    [angry[0], -0.85, 0.3, 0.08], [angry[1], 0.15, 0.4, 0.08], [angry[2], -0.6, -0.55, 0.08], [lbl90, 0, 0.75, 0.1],
    [visLbl, 0, 0.72, 0.1], [title, 0, 0.7, 0.09], [sub, 0, 0.54, 0.05], [hikeB, -0.2, 0.3, 0.1],
  ];
  pins.forEach(([o]) => { o.material.depthTest = false; o.renderOrder = 12; });
  on(t => {
    if (!pins.some(([o]) => o.visible)) return;
    dir.apply(t); camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const tn = Math.tan(camera.fov * Math.PI / 360);
    pins.forEach(([o, sx, sy, frac]) => {
      if (!o.visible) return;
      const worldH = o.userData.baseScale ? o.userData.baseScale.y : o.scale.y, d = worldH / (frac * 2 * tn);
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, sx * d * tn).addScaledVector(_u, sy * d * tn);
    });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [-150, 4.5, -54], look: [-125, 4, -70] }, to: { pos: [-78, 6.5, -53], look: [-52, 5, -70] }, ease: ease.linear, push: 0, drift: 0 })                    // S0 hook: fly along the north wing past queues
    .add({ t0: T0(1), from: { pos: [-100, 10, 22], look: [BDX, 4, CZ - 10] }, to: { pos: [-112, 4, 44], look: [BDX - 2, 4, CZ] }, push: 0.06, drift: 0.25 })                         // S1-S2 big door + queue
    .add({ t0: T0(3), orbit: { center: [-25, 0, 0], radius: 120, radius2: 92, height: 135, height2: 108, a0: 0.8, a1: 0.1, lookY: 0 }, push: 0 })                                // S3 the U from above
    .add({ t0: T0(4), from: { pos: [-215, 72, 64], look: [10, -10, 0] }, to: { pos: [-150, 58, 36], look: [10, -10, 0] }, push: 0.05, drift: 0.2 })                                // S4 lid glides out of the U
    .add({ t0: T0(5), from: { pos: [-44, -6, 12.5], look: [8, -8, -8] }, to: { pos: [-22, -7, 12.5], look: [10, -9, -14] }, push: 0, drift: 0.25 })                                   // S5 inside the hall
    .add({ t0: T0(6), from: { pos: [-110, 6, 44], look: [0, 4, 0] }, to: { pos: [-36, 5, 14], look: [0, 3, 0] }, push: 0.05, drift: 0.3 })                                          // S6-S7 empty centre, gold footprint
    .add({ t0: T0(8), from: { pos: [26, 5, 62], look: [0, 9, 0] }, to: { pos: [-14, 9, 48], look: [0, 10, 0] }, push: 0.05, drift: 0.2 })                                           // S8 pyramid rises (north wing behind)
    .add({ t0: T0(9), from: { pos: [-46, 6, -18], look: [30, 10, 0] }, to: { pos: [-42, 8, 18], look: [30, 10, 0] }, push: 0.05, drift: 0.1 })                                     // S9 palace through the glass
    .add({ t0: T0(10), from: { pos: [36, 5, 42], look: [0, 9, 0] }, to: { pos: [8, 13, 34], look: [0, 10, -6] }, push: 0.08, drift: 0.35 })                                          // S10-S11 green tint, fixed
    .add({ t0: T0(12), from: { pos: [SXZ[0] - 40, 10, SXZ[1] + 42], look: [SXZ[0] - 10, 4, SXZ[1] + 8] }, to: { pos: [SXZ[0] + 34, 14, SXZ[1] + 40], look: [SXZ[0] + 12, 5, SXZ[1] + 8] }, push: 0.05, drift: 0.2 }) // S12 glassworks
    .add({ t0: T0(13), from: { pos: [-12, 5, 42], look: [0, 9, 8] }, to: { pos: [8, 12, 40], look: [0, 10, 8] }, push: 0.05, drift: 0.2 });                                      // S13 panes fill in
  dir.follow(T0(14), (t, u) => {                                                                                                                                                  // S14-S15 fly inside, look up at the lace
    if (t < T0(15)) { const k = ease.inOut(prog(t, T0(14), D(14) + 0.12, ease.linear)); return { pos: [lerp(30, 3, k), lerp(6, 3, k), lerp(48, 7, k)], look: [lerp(0, 0, k), lerp(8, 10, k), lerp(0, -4, k)] }; }
    const k = prog(t, T0(15), T0(16) - T0(15), ease.linear), a = 0.4 + k * 1.3;
    return { pos: [Math.sin(a) * 7, 2.6 + k * 2, Math.cos(a) * 7], look: [-Math.sin(a) * 4, 11, -Math.cos(a) * 4] };
  });
  dir.add({ t0: T0(16), orbit: { center: [-20, 0, 0], radius: 48, radius2: 34, height: 7, height2: 10, a0: -2.2, a1: -1.3, lookY: 6 }, push: 0 })                               // S16 protest
    ;
  dir.follow(T0(17), (t, u) => { const g = gus.position, a = 0.5 - u * 0.9, r = 11 - u * 3;                                                                                       // S17 follow Gus down the glass
    return { pos: [g.x + Math.sin(a) * r, Math.max(g.y + 3.5, 2.5), g.z + Math.cos(a) * r], look: [g.x, g.y + 0.8, g.z] }; });
  dir.follow(T0(18), (t, u) => {                                                                                                                                                  // S18 minis pop, arc over the courtyard to the inverted pyramid
    const h = prog(t, T0(18), 1.6, ease.linear), k = prog(t, T0(18) + 1.5, 2.3, ease.inOut);
    const A = [lerp(64, 54, h), lerp(9, 11, h), lerp(30, 38, h)], B = [CAR.x + 24, 17, 28];
    const pos = A.map((v, i) => lerp(v, B[i], k)); pos[1] += Math.sin(k * Math.PI) * 26; pos[0] -= 6 * prog(t, T0(18) + 3.8, 2.4, ease.linear);
    const LA = [36, 3, 4], LB = [CAR.x, -5, 0];
    return { pos, look: LA.map((v, i) => lerp(v, LB[i], k)) };
  });
  dir    .add({ t0: T0(19), from: { pos: [-120, 64, -52], look: [12, -10, 8] }, to: { pos: [-88, 50, -40], look: [14, -10, 12] }, push: 0.05, drift: 0.2 })                              // S19 hall crowds
    .add({ t0: T0(20), from: { pos: [-70, 4, 56], look: [0, 12, 0] }, to: { pos: [-7, PH + 2.5, 9], look: [0, PH, 0] }, ease: ease.inOut, push: 0, drift: 0.4 });                    // S20-S21 golden reveal, Gus on the tip

  const W_ = words || [];
  const at = re => (W_.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(7), T0(11), T0(14), at(/^21/), at(/673/), at(/666/), at(/^95/), at(/^90/), T0(17) + 3.45, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.2, T0(1) + 0.5, T0(3) + 1.6, T0(6) + 0.4, T0(8) + 1.9, T0(12) + 0.4, T0(12) + 1.8, T0(13) + D(13) * 0.62, T0(15) + D(15) * 0.6, T0(16) + 1.6, T0(18) + 3.4, T0(19) + 0.6, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.6, type: 'thud' }, { t: T0(8) + 1.4, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(11), type: 'ding' }, { t: T0(17) + 3.45, type: 'pop' }, { t: T0(15) + D(15) * 0.75, type: 'ding' }, { t: T0(21) + 1.0, type: 'pop' });

  // visibility checks for close shots
  scene.updateMatrixWorld(true);
  const occ = []; palace.group.traverse(o => o.isMesh && occ.push(o));
  [[[-16, 4, 38], [0, 8, 6], 'S13'], [[34, 12, 52], [8, 7, 18], 'S17'], [[-46, 6, -18], [30, 10, 0], 'S9'], [[26, 5, 62], [0, 9, 0], 'S8']].forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b)) console.error('blocked shot', n); });
  console.error(`louvre: ${pyr.nPanes} panes, ${pyr.netParts.length} net parts`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
