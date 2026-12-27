// Kampung Admiralty (Singapore) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): a public-housing town of slab blocks on a grid; the plot is a 96 m square at the origin
// (x,z in -48..48). A street runs along z = 62 (the hook). The stack: plaza (y 0-6), food centre deck (6-11),
// medical centre (11-19), park roof at 19 with four terraces stepping up to the north between two
// eleven-storey blocks on the west and east edges. The flat interior set for S9 sits far away at (900, 0, 900).
import { withFollow, mergeBoxes, instBoxes, trees, rayCam, particleCloud, puffs, folk } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w && w.s < after + 8 ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const faceYaw = (dx, dz) => Math.atan2(-dz, dx);
  const o3 = new THREE.Object3D();

  // ================= town =================
  kit.plane(scene, [3200, 3200], 0xd6cfbf, [0, -0.05, 0]);
  const plot = kit.plane(scene, [96, 96], P.grass, [0, 0.03, 0]);
  const road = 0x5d6166;
  // roads: hook street z=62, ring around the plot
  kit.plane(scene, [1400, 14], road, [0, 0.04, 62]); kit.plane(scene, [1400, 14], road, [0, 0.04, -62]);
  kit.plane(scene, [14, 1400], road, [-62, 0.05, 0]); kit.plane(scene, [14, 1400], road, [62, 0.05, 0]);
  kit.plane(scene, [1400, 3], 0xe8e2d4, [0, 0.06, 53.5]); kit.plane(scene, [1400, 3], 0xe8e2d4, [0, 0.06, 70.5]);
  const dash = [];
  for (let x = -700; x < 700; x += 10) for (const z of [62, -62]) dash.push({ p: [x, 0.08, z], s: [4, 0.04, 0.35], c: 0xf4f2ec });
  for (let z = -700; z < 700; z += 10) for (const x of [62, -62]) if (Math.abs(Math.abs(z) - 62) > 8) dash.push({ p: [x, 0.09, z], s: [0.35, 0.04, 4], c: 0xf4f2ec });
  instBoxes(scene, kit, dash, { cast: false });

  // the naive separate buildings' sites (kept clear of town blocks)
  const SITES = { clinic: V3(-215, 0, -150), food: V3(205, 0, -170), shops: V3(215, 0, 165), park: V3(-205, 0, 175) };
  const GSTART = V3(-52, 0, -12);
  const segDist = (x, z, a, b) => { const abx = b.x - a.x, abz = b.z - a.z, k = clamp(((x - a.x) * abx + (z - a.z) * abz) / (abx * abx + abz * abz)); return Math.hypot(x - a.x - abx * k, z - a.z - abz * k); };

  // public-housing slab blocks: per-floor instancing (wall, window strip, slab edge) + roofs
  const HB = [];   // {x, z, rot (0 long x / 1 long z), nf, c}
  const rb = rng(41);
  const pastel = [0xf3d9b1, 0xcfe3d8, 0xf1c7b6, 0xd7dcef, 0xf4ecd8, 0xe5d4ee, 0xd9ebc4, 0xf6d6a8];
  const addHB = (x, z, rot, nf) => HB.push({ x, z, rot, nf, c: pastel[(rb() * pastel.length) | 0] });
  for (let x = -560; x <= -110; x += 58) { addHB(x, 42, 0, 12 + ((rb() * 5) | 0)); if (x < -170) addHB(x, 84, 0, 11 + ((rb() * 5) | 0)); }
  for (let gx = -640; gx <= 640; gx += 74) for (let gz = -640; gz <= 640; gz += 74) {
    const x = gx + (rb() - 0.5) * 10, z = gz + (rb() - 0.5) * 10;
    if (Math.abs(x) < 105 && Math.abs(z) < 105) continue;
    if (x < -60 && Math.abs(z - 62) < 44) continue;
    if (Math.abs(z - 62) < 22 || Math.abs(z + 62) < 16 || Math.abs(Math.abs(x) - 62) < 16) continue;
    if (Object.values(SITES).some(s => Math.hypot(x - s.x, z - s.z) < 52)) continue;
    if (segDist(x, z, GSTART, SITES.clinic) < 34) continue;
    if (rb() > 0.86) continue;
    addHB(x, z, rb() < 0.5 ? 0 : 1, 9 + ((rb() * 8) | 0));
  }
  const FH = 2.9, BL = 48, BD = 12;
  const nFloors = HB.reduce((a, b) => a + b.nf, 0);
  const geoWall = new THREE.BoxGeometry(BL - 0.4, FH - 1.2, BD - 0.4); geoWall.translate(0, 0.3 + (FH - 1.2) / 2 + 0.95, 0);
  const geoWin = new THREE.BoxGeometry(BL - 0.8, 1.0, BD - 0.1); geoWin.translate(0, 0.3 + 0.5, 0);
  const geoSlab = new THREE.BoxGeometry(BL, 0.3, BD + 0.3); geoSlab.translate(0, 0.15, 0);
  const geoEnd = mergeBoxes([{ s: [1.2, FH, BD + 0.5], p: [-BL / 2 + 0.4, FH / 2, 0] }, { s: [1.2, FH, BD + 0.5], p: [BL / 2 - 0.4, FH / 2, 0] }, { s: [3, FH, 0.8], p: [0, FH / 2, BD / 2 + 0.2] }]);
  const imWall = new THREE.InstancedMesh(geoWall, kit.mat(0xffffff, { unique: true }), nFloors);
  const imWin = new THREE.InstancedMesh(geoWin, kit.mat(0x52697c, { roughness: 0.4 }), nFloors);
  const imSlab = new THREE.InstancedMesh(geoSlab, kit.mat(0xf6f3ec), nFloors);
  const imEnd = new THREE.InstancedMesh(geoEnd, kit.mat(0xffffff, { unique: true }), nFloors);
  { let n = 0; const cc = new THREE.Color();
    for (const b of HB) for (let f = 0; f < b.nf; f++) {
      o3.position.set(b.x, f * FH, b.z); o3.rotation.set(0, b.rot ? Math.PI / 2 : 0, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
      for (const m of [imWall, imWin, imSlab, imEnd]) m.setMatrixAt(n, o3.matrix);
      imWall.setColorAt(n, cc.set(b.c)); imEnd.setColorAt(n, cc.set(b.c).multiplyScalar(0.82)); n++;
    } }
  for (const m of [imWall, imWin, imSlab, imEnd]) { m.castShadow = m.receiveShadow = true; scene.add(m); }
  instBoxes(scene, kit, HB.map(b => ({ p: [b.x, b.nf * FH + 0.5, b.z], s: b.rot ? [BD + 0.6, 1, BL + 0.6] : [BL + 0.6, 1, BD + 0.6], c: 0xd9d2c6 })));
  // void-deck columns along the street rows (ground floor detail near the hook camera)
  const vdc = [];
  for (const b of HB) if (Math.abs(b.z - 62) < 25) for (let k = -3; k <= 3; k++) vdc.push({ p: [b.x + k * 7, 1.5, b.z + (b.z > 62 ? -BD / 2 - 0.4 : BD / 2 + 0.4)], s: [0.6, 3, 0.6], c: 0xeeeae0 });
  instBoxes(scene, kit, vdc);
  // street trees + rain trees in the town
  const rt = rng(5), treeL = [];
  for (let x = -600; x <= 600; x += 12) { if (Math.abs(x) > 50 || true) { treeL.push([x + rt() * 3, 0, 52.4, 1.0 + rt() * 0.4]); treeL.push([x + rt() * 3, 0, 72, 1.0 + rt() * 0.4]); } }
  for (let z = -600; z <= 600; z += 13) treeL.push([53, 0, z + rt() * 3, 1.0 + rt() * 0.3], [-53, 0, z + rt() * 3, 1.0 + rt() * 0.3]);
  for (let n = 0; n < 160; n++) { const x = (rt() - 0.5) * 1200, z = (rt() - 0.5) * 1200; if (Math.abs(x) < 110 && Math.abs(z) < 110) continue; if (HB.some(b => Math.abs(b.x - x) < 28 && Math.abs(b.z - z) < 28)) continue; treeL.push([x, 0, z, 1.2 + rt() * 0.8]); }
  trees(scene, kit, treeL.filter(([x, , z]) => !(Math.abs(x) < 50 && Math.abs(z) < 50) && segDist(x, z, GSTART, SITES.clinic) > 9 && Math.hypot(x - GSTART.x, z - GSTART.z) > 25));

  // traffic: hook-street cars (some timed to sweep past the S0 camera), ring-road cars
  const cars = [];
  const HX = t => -440 + 62 * t;
  for (let n = 0; n < 18; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), ax: 'x', lane: [58.6, 65.4][n % 2], v: [-13, 12][n % 2], x0: n * 71 });
  for (let n = 0; n < 9; n++) { const tm = 0.15 + n * 0.34, v = -15; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 2) % P.cars.length]), ax: 'x', lane: 58.6, v, x0: (HX(tm) + 2) + 500 - v * tm }); }
  for (let n = 0; n < 10; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]), ax: 'z', lane: [-65.4, -58.6, 58.6, 65.4][n % 4], v: [12, -11, 13, -12][n % 4], x0: n * 97 });
  for (let n = 0; n < 8; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 5) % P.cars.length]), ax: 'x', lane: [-65.4, -58.6][n % 2], v: [11, -12][n % 2], x0: n * 123 });
  // buses
  for (let n = 0; n < 3; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [11, 3, 2.5], 0xe8e4dc, [0, 0.5, 0]); kit.box(g, [10.4, 1.0, 2.6], 0x3d5566, [0, 2.0, 0]); kit.box(g, [11.05, 0.5, 2.55], 0x2f8f5b, [0, 0.9, 0]); cars.push({ c: g, ax: 'x', lane: 65.4, v: 10, x0: n * 330 + 60 }); }
  on(t => cars.forEach(o => {
    const s = -500 + (((o.x0 + o.v * t) % 1000) + 1000) % 1000;
    if (o.ax === 'z') { o.c.position.set(o.lane, 0, s); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { o.c.position.set(s, 0, o.lane); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }
  }));
  // pedestrians on the hook street pavements (+ umbrellas)
  const peds = [];
  const umbC = [0xe8402f, 0x3a7bd5, 0xf2b632, 0x2fae7a, 0x9b59b6];
  for (let n = 0; n < 40; n++) {
    const p = kit.person(scene, [0, 0, 0], 1.1);
    const um = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.35, 8), kit.mat(umbC[n % 5])); um.position.y = 2.15; p.add(um);
    peds.push({ p, x0: n * 31, v: (n % 2 ? 1 : -1) * (1.3 + (n % 3) * 0.3), z: (n % 4 < 2 ? 51.6 : 73.4) + (n % 2 ? 0.7 : -0.7) });
  }
  on(t => peds.forEach((w, n) => w.p.position.set(-580 + (((w.x0 + w.v * t) % 560) + 560) % 560, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z)));

  // site tape around the empty plot + surveyors (S0)
  const tape = new THREE.Group(); scene.add(tape);
  for (const [w, d, x, z] of [[96, 0.25, 0, 48], [96, 0.25, 0, -48], [0.25, 96, 48, 0], [0.25, 96, -48, 0]]) kit.box(tape, [w, 0.3, d], 0xff6b3d, [x, 1.0, z]);
  for (let x = -48; x <= 48; x += 8) for (const z of [48, -48]) { kit.box(tape, [0.3, 1.4, 0.3], 0xf4f1ea, [x, 0, z]); kit.box(tape, [0.3, 1.4, 0.3], 0xf4f1ea, [z, 0, x]); }
  const surveyors = kit.crowd(scene, 6, [-30, -20, 30, 30], 0, 31);

  // ================= naive: separate buildings =================
  const naive = {};
  { // clinic
    const g = new THREE.Group(); scene.add(g); kit.box(g, [30, 12, 22], 0xf7f5f0, [0, 0, 0]); kit.box(g, [30.3, 2, 22.3], 0x7fb0d0, [0, 5, 0], { roughness: 0.3 });
    kit.box(g, [10, 0.4, 3], 0xe8402f, [0, 12, 0]); kit.box(g, [3, 0.4, 10], 0xe8402f, [0, 12, 0]); naive.clinic = g;
  }
  { // food centre pavilion
    const g = new THREE.Group(); scene.add(g); for (const x of [-15, -5, 5, 15]) for (const z of [-11, 11]) kit.box(g, [0.8, 6, 0.8], 0x8a8a8a, [x, 0, z]);
    const roof = kit.box(g, [38, 1.4, 30], 0xe07b39, [0, 6, 0]); kit.box(g, [28, 2, 4], 0xf2c14e, [0, 0, -8]);
    for (let x = -12; x <= 12; x += 6) for (const z of [0, 6]) kit.box(g, [1.6, 1, 1.6], 0xd7cfc0, [x, 0, z]); naive.food = g;
  }
  { // shop row with awnings
    const g = new THREE.Group(); scene.add(g); const cs = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1];
    for (let k = 0; k < 5; k++) { kit.box(g, [8, 6, 14], 0xf1ebe0, [-16 + k * 8, 0, 0]); kit.box(g, [7.6, 0.4, 2.4], cs[k], [-16 + k * 8, 3.6, 8]); } naive.shops = g;
  }
  { // little park
    const g = new THREE.Group(); scene.add(g); kit.box(g, [44, 0.4, 44], 0x8cc56a, [0, 0, 0]);
    trees(g, kit, [[-12, 0.4, -12, 2], [10, 0.4, -14, 2.3], [-14, 0.4, 10, 2.1], [12, 0.4, 12, 2.4], [0, 0.4, 0, 1.8], [16, 0.4, -2, 1.9]]); naive.park = g;
  }
  { // senior flats on the plot
    const g = new THREE.Group(); scene.add(g); kit.box(g, [16, 34, 40], 0xf4ecd8, [0, 0, 0]);
    kit.box(g, [16.4, 34, 1], 0xd99a5b, [0, 0, 20]); for (let f = 1; f < 12; f++) kit.box(g, [16.3, 1.0, 40.3], 0x52697c, [0, f * 2.9 - 1.4, 0]); naive.flats = g;
  }
  const NAIVE_HOME = { clinic: SITES.clinic, food: SITES.food, shops: SITES.shops, park: SITES.park, flats: V3(0, 0, 0) };
  const NAIVE_PILE = { clinic: V3(-26, 0, 22), food: V3(24, 0, -24), shops: V3(30, 0, 30), park: V3(-30, 0, -30), flats: V3(0, 0, 0) };
  const NAIVE_ORDER = ['flats', 'clinic', 'food', 'shops', 'park'];
  Object.values(naive).forEach(g => (g.visible = false));

  // grandma + her dotted route (S2), dots instanced
  const route = []; { const L = GSTART.distanceTo(SITES.clinic); for (let s = 3; s < L - 12; s += 4.5) route.push(GSTART.clone().lerp(SITES.clinic, s / L)); }
  const dotIM = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.9, 0.9, 0.12, 10), kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.35 }), route.length);
  dotIM.frustumCulled = false; scene.add(dotIM); dotIM.visible = false;
  const gran = folk(kit, scene, { shirt: 0xc85a8a, pants: 0x6a5a7a, hair: 0xdedad2, skin: 0xd9a27a, stick: true, seed: 1 });
  const RDIR = SITES.clinic.clone().sub(GSTART).normalize();

  // ================= the stack =================
  const L0 = new THREE.Group(), L1 = new THREE.Group(), L2 = new THREE.Group(), L3 = new THREE.Group();
  [L0, L1, L2, L3].forEach(g => scene.add(g));
  // L0 plaza: paving, columns, shops on the north edge, people
  kit.box(L0, [92, 0.3, 92], 0xdcd4c4, [0, 0, 0]);
  const pave = []; for (let x = -44; x <= 44; x += 4) pave.push({ p: [x, 0.31, 0], s: [0.12, 0.02, 90], c: 0xc6bdab }); for (let z = -44; z <= 44; z += 4) pave.push({ p: [0, 0.31, z], s: [90, 0.02, 0.12], c: 0xc6bdab });
  instBoxes(L0, kit, pave, { cast: false });
  const colL = [];
  for (const x of [-42, -21, 0, 21, 42]) for (const z of [-24, 0, 24, 44]) colL.push({ p: [x, 3.15, z], s: [1.1, 5.7, 1.1], c: 0xf0ece4 });
  instBoxes(L0, kit, colL);
  const shopC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0x9b7fd1, 0xff8a5c, 0x58b4c9, 0xe0a12b];
  for (let k = 0; k < 8; k++) {
    const x = -38.5 + k * 11;
    kit.box(L0, [10.6, 5.6, 8], 0xf4efe6, [x, 0.3, -42]); kit.box(L0, [9, 3.4, 0.2], 0x6f8fa6, [x, 0.5, -37.9], { roughness: 0.3 });
    kit.box(L0, [10.2, 0.35, 2.4], shopC[k], [x, 4.1, -36.9]); kit.box(L0, [8, 0.9, 0.2], shopC[(k + 3) % 8], [x, 4.6, -37.9]);
  }
  // L1 food centre deck at y 6
  kit.box(L1, [92, 0.8, 92], 0xe9e3d6, [0, 6, 0]);
  const col1 = []; for (const x of [-42, -21, 0, 21, 42]) for (const z of [-24, 0, 24, 44]) col1.push({ p: [x, 9.0, z], s: [1.0, 4.4, 1.0], c: 0xf0ece4 });
  instBoxes(L1, kit, col1);
  const rail1 = []; for (const s of [1, -1]) { rail1.push({ p: [0, 7.4, s * 45.6], s: [92, 1.0, 0.15], c: 0x9ab8c8 }); rail1.push({ p: [s * 45.6, 7.4, 0], s: [0.15, 1.0, 92], c: 0x9ab8c8 }); }
  instBoxes(L1, kit, rail1, { cast: false });
  for (let k = 0; k < 9; k++) { const x = -40 + k * 10; kit.box(L1, [9.2, 3.0, 5], 0xf4efe6, [x, 6.8, -41]); kit.box(L1, [9.2, 0.9, 0.3], shopC[(k + 2) % 8], [x, 8.9, -38.4]); kit.box(L1, [8.4, 1.0, 1.0], 0xb0a490, [x, 6.8, -38]); }
  const tabL = [], stoolL = [];
  for (let x = -36; x <= 36; x += 6) for (let z = -28; z <= 38; z += 6) { tabL.push({ p: [x, 7.6, z], s: [1.6, 0.12, 1.6], c: 0xf4f1ea }, { p: [x, 7.2, z], s: [0.2, 0.8, 0.2], c: 0x8a8a8a }); for (const [dx, dz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) stoolL.push({ p: [x + dx, 7.05, z + dz], s: [0.5, 0.5, 0.5], c: 0xe07b39 }); }
  instBoxes(L1, kit, tabL); instBoxes(L1, kit, stoolL);
  const diners = []; { const rd = rng(9); for (let n = 0; n < 60; n++) { const x = -36 + ((rd() * 13) | 0) * 6 + 1.2 * (rd() < 0.5 ? 1 : -1), z = -28 + ((rd() * 12) | 0) * 6; diners.push(kit.person(L1, [x, 6.8, z], 0.85)); } }
  // L2 medical centre y 11-19 (slight overhang to the south = shade over the plaza edge)
  kit.box(L2, [94, 8, 96], 0xf7f5f0, [0, 11, 0.5]);
  for (const y of [12.4, 15.6]) kit.box(L2, [94.4, 1.8, 96.4], 0x7fb0d0, [0, y, 0.5], { roughness: 0.3 });
  const fins = []; for (let x = -45; x <= 45; x += 3) fins.push({ p: [x, 15, 48.8], s: [0.35, 8, 0.6], c: 0xffffff }); for (let z = -45; z <= 45; z += 3) for (const s of [1, -1]) fins.push({ p: [s * 47.3, 15, z], s: [0.6, 8, 0.35], c: 0xffffff });
  instBoxes(L2, kit, fins);
  kit.box(L2, [7, 2, 0.4], 0xe8402f, [-24, 14, 48.9]); kit.box(L2, [2, 7, 0.4], 0xe8402f, [-24, 11.5, 48.9]);
  // L3 park roof at y 19 (lawn) with edge planters
  kit.box(L3, [96, 0.6, 96], 0x8cc56a, [0, 18.9, 0]);
  const plant3 = []; for (let x = -46; x <= 46; x += 4) plant3.push({ p: [x, 19.8, 47.2], s: [3.6, 1.2, 1.4], c: 0x6fa94f }); instBoxes(L3, kit, plant3);
  const lawnTrees = []; for (const x of [-22, -6, 10, 24]) lawnTrees.push([x, 19.5, 41.5, 1.3]); trees(L3, kit, lawnTrees, 0x5fa548);
  const lawnPeople = kit.crowd(L3, 8, [-24, 32, 24, 44], 19.5, 12);
  // terraces (S7 grow): step k top y = 19 + 2.5k, front z = 46 - 16k, between the two blocks
  const STEPS = [1, 2, 3, 4].map(k => ({ k, top: 19 + 2.5 * k, zf: 46 - 16 * k }));
  const terr = STEPS.map(st => {
    const g = new THREE.Group(); scene.add(g);
    const body = new THREE.Group(); g.add(body);
    const d = st.zf - (-46);
    kit.box(body, [54, 2.5 * st.k, d], 0xcfc6b4, [0, 19.2, (st.zf - 46) / 2]);
    kit.box(body, [54.2, 0.4, d + 0.2], 0x8cc56a, [0, 19.2 + 2.5 * st.k - 0.2, (st.zf - 46) / 2]);
    const green = new THREE.Group(); g.add(green);
    const plantersE = []; for (let x = -26; x <= 26; x += 3.2) plantersE.push({ p: [x, st.top + 0.35, st.zf - 0.6], s: [2.9, 0.7, 0.9], c: 0x6fa94f }); instBoxes(green, kit, plantersE);
    const tl = []; for (const x of [-21, -7, 7, 21]) tl.push([x + (st.k % 2) * 4, st.top, st.zf - 13.5, 1.0 + (st.k % 3) * 0.15]);
    trees(green, kit, tl, 0x5fa548);
    return { ...st, g, body, green };
  });
  // farm beds (front row zf-4, second row zf-10) on every step, vegetables per bed
  const BEDX = [-20, -12, -4, 4, 12, 20];
  const beds = []; STEPS.forEach(st => BEDX.forEach(x => { beds.push({ p: [x, st.top, st.zf - 4], st: st.k }); beds.push({ p: [x, st.top, st.zf - 10], st: st.k }); }));
  const bedIM = instBoxes(scene, kit, beds.map(b => ({ p: [b.p[0], b.p[1] + 0.25, b.p[2]], s: [6, 0.5, 2.2], c: 0x8a6440 })));
  const soilIM = instBoxes(scene, kit, beds.map(b => ({ p: [b.p[0], b.p[1] + 0.52, b.p[2]], s: [5.6, 0.06, 1.8], c: 0x5a3e28 })), { cast: false });
  const veg = []; beds.forEach((b, bi) => { for (let j = 0; j < 6; j++) veg.push({ x: b.p[0] - 2.3 + j * 0.92, y: b.p[1] + 0.55, z: b.p[2] + ((j % 2) ? 0.4 : -0.4), bi, st: b.st, j }); });
  const vegIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 0), kit.mat(0x5fbf3f), veg.length); vegIM.castShadow = true; scene.add(vegIM);
  { const cc = new THREE.Color(); veg.forEach((v, i) => vegIM.setColorAt(i, cc.set([0x5fbf3f, 0x3f9f3a, 0x8fd04f, 0xd04f3a][(v.j + v.bi) % 4 === 3 && v.j % 3 === 0 ? 3 : (v.j + v.bi) % 3]))); vegIM.instanceColor.needsUpdate = true; }
  // rain channel down the terraces at x = -16 + rainwater tank on the lawn
  const chan = []; STEPS.forEach(st => { chan.push({ p: [-16, st.top + 0.03, st.zf - 8], s: [0.9, 0.08, 16], c: 0x6c8fa3 }); chan.push({ p: [-16, st.top - 1.25, st.zf + 0.05], s: [0.9, 2.5, 0.12], c: 0x6c8fa3 }); });
  chan.push({ p: [-16, 19.25, 34], s: [0.9, 0.08, 8], c: 0x6c8fa3 });
  const chanIM = instBoxes(scene, kit, chan, { cast: false });
  const TANK = V3(-16, 19.2, 40);
  const tank = new THREE.Group(); tank.position.copy(TANK); scene.add(tank);
  const tankShell = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.2, 18, 1, true), kit.mat(0xcfe6f2, { unique: true, transparent: true, opacity: 0.35, roughness: 0.2 })); tankShell.position.y = 2.1; tank.add(tankShell);
  const tankWater = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 1, 18), kit.mat(0x3f9fe0, { emissive: 0x1f6fb0, emissiveIntensity: 0.3 })); tank.add(tankWater);
  kit.box(tank, [5.6, 0.3, 5.6], 0x9aa3ab, [0, 0, 0]); for (const y of [0.2, 4.2]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.1, 6, 24), kit.mat(0x7d868e)); ring.rotation.x = Math.PI / 2; ring.position.y = y; tank.add(ring); }
  // two residential blocks: 11 floors each, per-floor instancing so they rise floor by floor (S8)
  const RB = [{ x: -37.5 }, { x: 37.5 }], RBW = 17, RBL = 90, RFH = 2.9, RNF = 11;
  const rgWall = new THREE.BoxGeometry(RBW - 0.6, RFH - 1.1, RBL - 0.6); rgWall.translate(0, 0.3 + 0.95 + (RFH - 1.1) / 2 - 0.05, 0);
  const rgWin = new THREE.BoxGeometry(RBW - 0.2, 0.95, RBL - 1.0); rgWin.translate(0, 0.3 + 0.48, 0);
  const rgSlab = new THREE.BoxGeometry(RBW + 0.6, 0.3, RBL + 0.6); rgSlab.translate(0, 0.15, 0);
  const rgPlant = mergeBoxes([{ s: [0.9, 0.55, RBL - 4], p: [RBW / 2 + 0.6, 0.55, 0] }, { s: [0.9, 0.55, RBL - 4], p: [-RBW / 2 - 0.6, 0.55, 0] }, { s: [RBW - 4, 0.55, 0.9], p: [0, 0.55, RBL / 2 + 0.6] }]);
  const rgFin = mergeBoxes([...[-1, 1].flatMap(s => Array.from({ length: 9 }, (_, k) => ({ s: [0.5, RFH, 0.5], p: [s * (RBW / 2 + 0.15), RFH / 2, -40 + k * 10] })))]);
  const mkR = (g, c) => { const m = new THREE.InstancedMesh(g, kit.mat(c), RB.length * RNF); m.castShadow = m.receiveShadow = true; m.count = 0; scene.add(m); return m; };
  const rWall = mkR(rgWall, 0xf6f0e2), rWin = mkR(rgWin, 0x5a7286), rSlab = mkR(rgSlab, 0xffffff), rPlant = mkR(rgPlant, 0x5fa548), rFin = mkR(rgFin, 0xb98a5e);
  const rRoofs = RB.map(b => kit.box(scene, [RBW + 1, 1.2, RBL + 1], 0xd9d2c4, [b.x, 0, 0]));
  const rHalo = RB.map(b => kit.box(scene, [RBW + 1.4, 2.2, 6], 0xb98a5e, [b.x, 0, 0]));
  let rCount = -1;
  const setBlocks = (n0, n1) => {     // floors shown on each block (fractional = the next floor dropping in)
    const ns = [n0, n1]; let k = 0;
    RB.forEach((b, bi) => {
      const n = ns[bi], full = Math.floor(n), fr = n - full;
      for (let f = 0; f < Math.min(RNF, Math.ceil(n)); f++) {
        const drop = f < full ? 0 : (1 - ease.out(fr)) * 6;
        o3.position.set(b.x, 19 + f * RFH + drop, 0); o3.rotation.set(0, 0, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        for (const m of [rWall, rWin, rSlab, rPlant, rFin]) m.setMatrixAt(k, o3.matrix); k++;
      }
      const top = 19 + Math.min(n, RNF) * RFH;
      rRoofs[bi].visible = n > 0.01; rRoofs[bi].position.y = top; rHalo[bi].visible = n >= RNF - 0.01; rHalo[bi].position.set(b.x, top + 1.1, -36);
    });
    for (const m of [rWall, rWin, rSlab, rPlant, rFin]) { m.count = k; m.instanceMatrix.needsUpdate = true; }
  };
  // glass lift shaft on the south face (S6)
  const LIFT = V3(20, 0, 51.5);
  const shaft = new THREE.Group(); shaft.position.copy(LIFT); scene.add(shaft);
  kit.box(shaft, [4, 31, 4], 0xbfe0f0, [0, 0, 0], { unique: true, transparent: true, opacity: 0.28, roughness: 0.1 });
  for (const [dx, dz] of [[2, 2], [-2, 2], [2, -2], [-2, -2]]) kit.box(shaft, [0.3, 31, 0.3], 0x6f7a84, [dx, 0, dz]);
  for (let y = 0; y <= 31; y += 3.5) kit.box(shaft, [4.3, 0.2, 4.3], 0x6f7a84, [0, y, 0]);
  const car = new THREE.Group(); shaft.add(car);
  kit.box(car, [3.2, 0.25, 3.2], 0x8a9199, [0, 0, 0]); kit.box(car, [3.2, 0.25, 3.2], 0x8a9199, [0, 2.75, 0]); kit.box(car, [3.2, 2.6, 0.2], 0xd8dde2, [0, 0.2, -1.5]);
  const liftGran = folk(kit, car, { shirt: 0xc85a8a, pants: 0x6a5a7a, hair: 0xdedad2, stick: true, seed: 2 }); liftGran.position.set(0.2, 0.25, 0); liftGran.rotation.y = -Math.PI / 2;
  // toothpick (S4 gag)
  const pick = new THREE.Group(); scene.add(pick);
  kit.rod(pick, [0, 0, 0], [0, 44, 0], 0.7, 0xe2c48e);
  const olive = new THREE.Mesh(new THREE.SphereGeometry(3.2, 14, 10), kit.mat(0x6f9a3a)); olive.position.y = 26; olive.castShadow = true; pick.add(olive);
  const frill = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.6, 10), kit.mat(0xe8402f)); frill.position.y = 45; frill.rotation.x = Math.PI; pick.add(frill);
  pick.position.set(4, 0, 6); pick.visible = false;

  // plaza walls (S10 close, S11 drop), people in the plaza, breeze streaks, heat motes
  const pWalls = [];
  for (const [w, d, x, z] of [[92, 0.4, 0, 45.8], [92, 0.4, 0, -45.8], [0.4, 92, 45.8, 0], [0.4, 92, -45.8, 0]]) pWalls.push(kit.box(scene, [w, 5.7, d], 0xc9825a, [x, 0.3, z]));
  const plazaFolk = [];
  const fcol = [0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0xf2c14e, 0x9b7fd1, 0xff8a5c, 0x3a7bd5, 0xe0a12b];
  for (let n = 0; n < 24; n++) plazaFolk.push({ f: folk(kit, scene, { shirt: fcol[n % 8], pants: n % 3 ? 0x3a3f47 : 0x6a5a4a, hair: n % 4 === 0 ? 0xdedad2 : 0x2a2420, stick: n % 5 === 0, seed: n * 1.3 }), x: -34 + (n % 8) * 9 + (n % 2) * 2, z: 26 + Math.floor(n / 8) * 5 + (n % 3) * 1.5, yaw: n * 1.1 });
  const breeze = []; for (let n = 0; n < 70; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(7, 0.18, 0.18), kit.mat(0x7fd4ff, { unique: true, transparent: true, emissive: 0x3fbfff, emissiveIntensity: 0.6 })); m.visible = false; scene.add(m); breeze.push(m); }
  const heat = puffs(scene, 160, 0xff6a3a, { geo: new THREE.OctahedronGeometry(0.22, 0), emissive: 0xff4a1a, ei: 0.8, opacity: 0.75 });
  const plazaLight = new THREE.PointLight(0xfff1dd, 0, 90, 1.2); plazaLight.position.set(0, 1.6, 22); scene.add(plazaLight);

  // farm folk (S12), kids + story senior (S13)
  const farmers = [0, 1, 2].map(n => folk(kit, scene, { shirt: [0x6cc3a0, 0xe86a5c, 0xf2c14e][n], pants: 0x5a5a6a, hair: 0xdedad2, seed: n * 2 }));
  const cans = farmers.map(f => { const c = new THREE.Group(); f.userData.arms[0].add(c); kit.box(c, [0.45, 0.35, 0.3], 0x3fa0d0, [0.05, -0.95, 0]); kit.rod(c, [0.25, -0.75, 0], [0.6, -0.55, 0], 0.04, 0x3fa0d0); return c; });
  const drops = puffs(scene, 60, 0x6fc8ff, { geo: new THREE.SphereGeometry(0.06, 5, 4), emissive: 0x3fa0e0, ei: 0.4 });
  const ST1 = STEPS[0], ST2 = STEPS[1], ST3 = STEPS[2];
  const ccDoor = V3(-12, ST1.top, ST2.zf);
  kit.box(scene, [3.4, 2.3, 0.3], 0xf2c14e, [ccDoor.x, ST1.top, ST2.zf + 0.1]);
  kit.box(scene, [8, 0.9, 0.3], 0xff8a5c, [ccDoor.x + 0.2, ST1.top + 1.45, ST2.zf + 0.2]).visible = false;
  const kids = []; for (let n = 0; n < 6; n++) kids.push(folk(kit, scene, { shirt: [0xff8a5c, 0x58b4c9, 0xf2c14e, 0x9b7fd1, 0x6cc3a0, 0xe86a5c][n], pants: 0x3a4a6a, scale: 0.58, seed: n * 0.7 }));
  const BENCH = V3(-3, ST1.top, 21.5);
  const bench = new THREE.Group(); bench.position.copy(BENCH); scene.add(bench);
  kit.box(bench, [2.8, 0.15, 0.9], 0x9a7354, [0, 0.45, 0]); kit.box(bench, [2.8, 0.7, 0.12], 0x9a7354, [0, 0.6, -0.45]); for (const x of [-1.2, 1.2]) kit.box(bench, [0.12, 0.45, 0.8], 0x555b61, [x, 0, 0]);
  const reader = folk(kit, scene, { shirt: 0x8a5ad0, pants: 0x4a4a5a, hair: 0xdedad2, seed: 4 }); reader.position.set(BENCH.x, BENCH.y, BENCH.z); reader.rotation.y = -Math.PI / 2; reader.userData.sit(0);
  const book = new THREE.Group(); reader.userData.body.add(book); book.position.set(0.45, 0.95, 0);
  kit.box(book, [0.05, 0.42, 0.32], 0xe8402f, [0, 0, -0.17]); kit.box(book, [0.05, 0.42, 0.32], 0xe8402f, [0, 0, 0.17]); kit.box(book, [0.02, 0.38, 0.6], 0xfaf6ee, [0.04, 0.02, 0]);
  reader.userData.arms.forEach(a => (a.rotation.z = 1.1));

  // Gus + the breadcrumb gag (S14) on a step-3 front bed; final perch (S18) on a step-1 front bed
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const GBED = V3(4, ST3.top + 0.55, ST3.zf - 4);
  const crumb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), kit.mat(0xe8b65a)); scene.add(crumb); crumb.visible = false;
  const lettuce = new THREE.Group(); scene.add(lettuce);
  for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(k % 2 ? 0x7fd04f : 0x5fbf3f)); const a = k * 0.9; m.position.set(Math.cos(a) * 0.35 * (k > 0), 0.45 + (k === 0 ? 0.25 : 0), Math.sin(a) * 0.35 * (k > 0)); m.scale.set(1, 0.8, 1); m.castShadow = true; lettuce.add(m); }
  lettuce.position.set(GBED.x + 1.6, GBED.y, GBED.z); lettuce.visible = false;
  const PERCH = V3(8, ST1.top + 0.55, ST1.zf - 4 + 0.7);

  // flat interior set (S9)
  const RC = V3(900, 0, 900);
  const room = new THREE.Group(); room.position.copy(RC); scene.add(room);
  kit.box(room, [12, 0.3, 9], 0xd8c4a4, [0, 0, 0]);
  const planks = []; for (let x = -5.5; x <= 5.5; x += 1) planks.push({ p: [x, 0.31, 0], s: [0.05, 0.02, 9], c: 0xbfa888 }); instBoxes(room, kit, planks, { cast: false });
  kit.box(room, [12, 3.2, 0.3], 0xf3ede0, [0, 0.3, -4.5]); kit.box(room, [0.3, 3.2, 9], 0xf3ede0, [-6, 0.3, 0]);
  kit.box(room, [3.2, 1.6, 0.35], 0x9cc8e4, [-2, 1.3, -4.5], { roughness: 0.2 });
  kit.box(room, [0.3, 3.2, 3.2], 0xe9e2d2, [0.5, 0.3, -2.9]);   // bathroom partition
  kit.box(room, [0.3, 1.0, 9], 0xe9e2d2, [6, 0.3, 0]);          // low cut wall (doll-house)
  const toilet = new THREE.Group(); room.add(toilet); toilet.position.set(-4.5, 0.3, -3.6); kit.box(toilet, [0.6, 0.45, 0.8], 0xffffff, [0, 0, 0]); kit.box(toilet, [0.7, 0.7, 0.25], 0xffffff, [0, 0.4, -0.35]);
  kit.box(room, [2.2, 0.55, 3.4], 0x7fa7c9, [3.5, 0.3, -2.4]); kit.box(room, [2.2, 0.25, 0.9], 0xffffff, [3.5, 0.85, -3.6]);
  kit.box(room, [1.4, 0.8, 0.9], 0xb98a5e, [-3.2, 0.3, 2.6]);
  const grab = new THREE.Group(); room.add(grab);
  kit.rod(grab, [-5.75, 1.0, -3.0], [-5.75, 1.0, -1.6], 0.06, 0xf2b632); kit.rod(grab, [-3.9, 0.95, -4.25], [-5.1, 0.95, -4.25], 0.06, 0xf2b632); kit.rod(grab, [-5.75, 0.9, 0.8], [-5.75, 0.9, 3.6], 0.06, 0xf2b632);
  const ramp = new THREE.Group(); room.add(ramp); { const r = kit.box(ramp, [1.8, 0.15, 3], 0xb9b0a2, [7.6, 0, 3]); r.rotation.z = -0.1; r.position.y = 0.22; }
  const cord = new THREE.Group(); room.add(cord);
  kit.rod(cord, [-0.8, 3.4, -4.3], [-0.8, 0.9, -4.3], 0.025, 0xe8402f); { const h = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), kit.mat(0xe8402f)); h.position.set(-0.8, 0.75, -4.3); cord.add(h); }
  const tenant = folk(kit, room, { shirt: 0x4f9a8a, pants: 0x4a4a5a, hair: 0xdedad2, stick: true, seed: 3 });

  // rain (S0, S15), confetti (S16)
  const rainGeo = new THREE.BoxGeometry(0.06, 1.4, 0.06);
  const rain = particleCloud(scene, 700, [0xdfeeff, 0xc8dcf0, 0xffffff], 7, rainGeo, { opacity: 0.85 }); rain.visible = false;
  const confetti = particleCloud(scene, 320, [0xe8402f, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xff8a5c, 0x9b7fd1], 11, new THREE.BoxGeometry(0.9, 0.08, 0.55)); confetti.visible = false;
  const streams = puffs(scene, 90, 0x3fa0f0, { geo: new THREE.SphereGeometry(0.22, 6, 4), emissive: 0x2f80d0, ei: 0.4 });
  const spray = puffs(scene, 140, 0x8fd4ff, { geo: new THREE.SphereGeometry(0.08, 5, 4), emissive: 0x4fb0f0, ei: 0.4 });
  const sprinklers = []; BEDX.forEach(x => { const m = kit.box(scene, [0.15, 0.7, 0.15], 0x555b61, [x, ST1.top + 0.5, ST1.zf - 7]); sprinklers.push(m); });

  // ================= labels: camera-locked HUD =================
  const hudL = (text, h = 3.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color, depthTest: false }); s.visible = false; return s; };
  const hudSpec = new Map();
  const hud = (s, t0, t1, dx, dy) => { if (t0 != null) hudSpec.set(s, [dx, dy, t0, t1]); };
  const Lb = {
    ha: hudL('UNDER 1 HECTARE', 3.2, '#ffe08a'),
    sep: hudL('ONE BUILDING PER JOB', 2.8),
    walk: hudL('A LONG WALK', 3.2, '#ffd0c4'),
    room: hudL('NO ROOM', 3.6, '#ffd0c4'),
    club: hudL('CLUB SANDWICH', 3.4, '#ffe08a'),
    plaza: hudL('PLAZA + SHOPS', 2.8), food: hudL('FOOD CENTRE', 3.0, '#ffe08a'),
    med: hudL('MEDICAL CENTRE', 3.0),
    park: hudL('COMMUNITY PARK', 3.0, '#c9f7a6'),
    blocks: hudL('2 BLOCKS', 3.2), storeys: hudL('11 STOREYS', 3.2, '#ffe08a'),
    homes: hudL('ABOUT 100 HOMES', 3.2, '#ffe08a'),
    hot: hudL('HOT BOX', 3.6, '#ffb09a'),
    open: hudL('OPEN + SHADED', 3.2, '#c8f4ff'),
    farm: hudL('COMMUNITY FARM', 3.0, '#c9f7a6'),
    kids: hudL('CHILDCARE', 3.2, '#ffe08a'),
    rainL: hudL('RAINWATER', 3.2, '#c8f4ff'),
    award: hudL('WORLD BUILDING AWARD', 2.6, '#ffe08a'),
    title: hudL('KAMPUNG ADMIRALTY', 3.3), sub: hudL('Singapore', 2.4),
  };
  const bubBread = kit.bubble(scene, 'Bread?', [0, 0, 0], 1); bubBread.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bubNext.visible = false;
  [bubBread, bubNext].forEach(b => { b.userData.aspect = b.scale.x / b.scale.y; });

  // word timings
  const wHa = at(/^hectare/i, 0, 1.2), wUsual = at(/^usual/i, T0(1), T0(1) + 0.8), wLong = at(/^long/i, T0(2), T0(2) + 2.5), wAnyway = at(/^anyway/i, T0(3), T0(3) + 2.2);
  const wSand = at(/^sandwich/i, T0(4), T0(4) + 2.6), wPlaza = at(/^plaza/i, T0(5), T0(5) + 1), wFood = at(/^food/i, T0(5), T0(5) + 2.8);
  const wMed = at(/^medical/i, T0(6), T0(6) + 0.8), wLift = at(/^lift/i, T0(6), T0(6) + 2.6), wPark = at(/^park/i, T0(7), T0(7) + 1.2), wStair = at(/^staircase/i, T0(7), T0(7) + 3);
  const wTwo = at(/^two/i, T0(8), T0(8) + 1), wEleven = at(/^11|^eleven/i, T0(8), T0(8) + 2.5), wHund = at(/^hundred/i, T0(9), T0(9) + 0.8);
  const wGrab = at(/^grab/i, T0(9), T0(9) + 1.6), wRamp = at(/^ramps/i, T0(9), T0(9) + 2.2), wAlarm = at(/^alarm/i, T0(9), T0(9) + 2.6);
  const wOven = at(/^oven/i, T0(10), T0(10) + 3.4), wOpen = at(/^open/i, T0(11), T0(11) + 1.6), wFree = at(/^free/i, T0(11), T0(11) + 4.8);
  const wVeg = at(/^vegetables/i, T0(12), T0(12) + 3.4), wStories = at(/^stories/i, T0(13), T0(13) + 3.2), wTree = at(/^tree/i, T0(14), T0(14) + 3.4);
  const wTank = at(/^tank/i, T0(15), T0(15) + 2.4), wGardens = at(/^gardens/i, T0(15), T0(15) + 3.2), wAward = at(/^award/i, T0(16), T0(16) + 3.3);

  // ================= camera =================
  const dir = withFollow(new Director(camera));
  // S0: street rush in the rain past housing blocks + oncoming traffic, then rise toward the empty plot
  dir.follow(0, (t) => {
    const TA = 3.0;
    if (t < TA) { const x = HX(t), sw = Math.sin(t * 2.3); return { pos: [x, 3.0 + 0.3 * sw, 55.2], look: [x + 24, 3.6 + sw * 0.5, 57 - 3 * (t / TA)] }; }
    const k = clamp((t - TA) / (T0(1) - TA)), e = ease.inOut(k), x0 = HX(TA);
    return { pos: [lerp(x0, -128, ease.out(k)), lerp(3.0, 70, ease.in(k) * 0.6 + e * 0.4), lerp(55.2, 108, e)], look: [lerp(x0 + 24, 0, e), lerp(3.6, 2, e), lerp(54, 0, e)] };
  })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 230, radius2: 190, height: 600, height2: 560, a0: 0.75, a1: 0.25, lookY: 0 }, push: 0 })
    .follow(T0(2), (t, u) => {
      const e = ease.cruise(u), gp = granPos(t);
      const back = lerp(5.5, 18, e), up = lerp(3.4, 34, ease.in(u) * 0.7 + e * 0.3);
      const side = V3(-RDIR.z, 0, RDIR.x);
      const pos = gp.clone().addScaledVector(RDIR, -back).addScaledVector(side, lerp(2.2, 7, e)).setY(up);
      const look = gp.clone().addScaledVector(RDIR, lerp(6, 60, e)).setY(lerp(-0.6, 0, e));
      return { pos: pos.toArray(), look: look.toArray() };
    })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 150, height2: 118, a0: -0.55, a1: 0.05, lookY: 6 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 135, radius2: 112, height: 34, height2: 52, a0: 0.55, a1: -0.15, lookY: 16 }, push: 0 })
    .follow(T0(5), (t, u) => { const e = ease.cruise(u); return { pos: [lerp(-22, 6, e), lerp(2.2, 10.2, e), lerp(52, 56, e)], look: [lerp(-6, 8, e), lerp(2.4, 8.4, e), lerp(20, 14, e)] }; })
    .follow(T0(6), (t, u) => { const e = ease.cruise(u), cy = liftY(t); return { pos: [lerp(29, 12, e), cy + lerp(3.4, 2.0, e), lerp(61, 59.5, e)], look: [LIFT.x - 0.5, cy + 1.3, LIFT.z - 1] }; })
    .follow(T0(7), (t, u) => {
      if (t < T0(8)) { const e = ease.cruise(clamp((t - T0(7)) / D(7))); return { pos: [lerp(44, 2, e), lerp(46, 38, e), lerp(108, 88, e)], look: [lerp(8, -4, e), 23, lerp(8, 2, e)] }; }
      const e = ease.cruise(clamp((t - T0(8)) / (T0(9) - T0(8)))); return { pos: [lerp(12, -36, e), lerp(41, 58, e), lerp(94, 112, e)], look: [lerp(-2, 0, e), lerp(23, 33, e), lerp(2, -4, e)] };
    })
    .follow(T0(9), (t, u) => { const e = ease.cruise(u), a = lerp(1.0, -0.55, e), r = lerp(10.5, 8.0, e); return { pos: [RC.x + 1.5 + Math.sin(a) * r, lerp(6.6, 4.4, e), RC.z + Math.cos(a) * r], look: [RC.x + 1.6, 1.0, RC.z - 0.4] }; })
    .follow(T0(10), (t, u) => { const e = ease.cruise(u); return { pos: [lerp(-44, -2, e), lerp(2.7, 3.5, e), lerp(33, 37, e) + Math.sin(e * 6) * 1.2], look: [lerp(10, 44, e), lerp(2.4, 3.0, e), lerp(14, 30, e)] }; })
    .follow(T0(12), (t, u) => { const e = ease.cruise(u); return { pos: [lerp(-20, -4, e), ST2.top + lerp(2.8, 2.3, e), ST2.zf + lerp(2.5, 1.5, e)], look: [lerp(-10, 4, e), ST2.top + 0.6, ST2.zf - 7] }; })
    .follow(T0(13), (t, u) => { const e = ease.cruise(u); return { pos: [lerp(6, -2, e), ST1.top + lerp(3.2, 2.0, e), lerp(30, 26.5, e)], look: [lerp(-9, -3, e), ST1.top + 0.8, lerp(17, 20.5, e)] }; })
    .follow(T0(14), (t, u) => { const e = ease.cruise(u), a = lerp(0.95, 0.2, e), r = lerp(7.2, 4.6, e); return { pos: [GBED.x + 0.8 + Math.sin(a) * r, GBED.y + lerp(2.4, 1.5, e), GBED.z + Math.cos(a) * r], look: [GBED.x + 0.8, GBED.y + 0.7, GBED.z] }; })
    .follow(T0(15), (t, u) => { const e = ease.cruise(u); return { pos: [lerp(8, -2, e), lerp(30, 27.5, e), lerp(60, 57, e)], look: [lerp(-12, -14, e), lerp(21, 21.5, e), lerp(28, 30, e)] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 140, radius2: 112, height: 110, height2: 84, a0: 0.85, a1: 0.35, lookY: 22 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 150, radius2: 122, height: 26, height2: 40, a0: -0.65, a1: 0.05, lookY: 27 }, push: 0 });
  const GUS_FIN = PERCH.clone().add(V3(0, 0.95 * 1.6 * 0.7, 0));
  const FY0 = 0.75, FY1 = 0.05, FP = -0.13, FNX = -0.08, FNY = -0.40, FD0 = 17.0, FD1 = 13.4;
  dir.follow(T0(18), (t, u) => { const e = ease.cruise(clamp((t - T0(18)) / (DUR - T0(18)))); return rayCam(GUS_FIN.toArray(), lerp(FY0, FY1, e), FP, FNX, FNY, lerp(FD0, FD1, e)); });

  function granPos(t) { const k = clamp((t - T0(2)) / (T0(3) - T0(2))); return GSTART.clone().addScaledVector(RDIR, 1.0 + k * 4.2); }
  function liftY(t) { return 0.35 + 11 * prog(t, T0(6) + 0.3, D(6) - 0.4, ease.inOut); }

  dir.punch([wHa, wUsual, wLong, wAnyway, wSand, wFood, wLift, wStair, wEleven, wHund, wOven, wFree, wVeg, wStories, wTree, wGardens, wAward, T0(17) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 5 })));

  // HUD placements [dx, dy] (fractions of the half-frame); caption band is |dy| < 0.16
  hud(Lb.ha, wHa, T0(1), 0, 0.72);
  hud(Lb.sep, T0(1) + 1.0, T0(2), 0, 0.74);
  hud(Lb.walk, wLong, T0(3), 0, 0.72);
  hud(Lb.room, wAnyway ? wAnyway - 0.6 : T0(3) + 1.6, T0(4), 0, 0.72);
  hud(Lb.club, wSand, T0(5), 0, 0.74);
  hud(Lb.plaza, wPlaza, T0(6), 0, -0.66);
  hud(Lb.food, wFood, T0(6), 0, 0.74);
  hud(Lb.med, wMed, T0(7), 0, 0.74);
  hud(Lb.park, wPark, T0(8), 0, 0.74);
  hud(Lb.blocks, wTwo, T0(9), 0, 0.78);
  hud(Lb.storeys, wEleven, T0(9), 0, 0.44);
  hud(Lb.homes, wHund, T0(10), 0, 0.74);
  hud(Lb.hot, wOven ? wOven - 0.9 : T0(10) + 1.8, T0(11), 0, 0.72);
  hud(Lb.open, wOpen, T0(12), 0, 0.74);
  hud(Lb.farm, wVeg ? wVeg - 1.0 : T0(12) + 2, T0(13), 0, 0.74);
  hud(Lb.kids, at(/^childcare/i, T0(13), T0(13) + 1.2), T0(14), 0, 0.74);
  hud(Lb.rainL, at(/^rain/i, T0(15), T0(15) + 1.6), T0(16), 0, 0.74);
  hud(Lb.award, wAward ? wAward - 0.7 : T0(16) + 2.4, T0(17), 0, 0.74);
  hud(Lb.title, T0(17) + 0.5, T0(18), 0, 0.78);
  hud(Lb.sub, T0(17) + 1.0, T0(18), 0, 0.42);

  const _f = V3(0, 0, 0), _r = V3(0, 0, 0), _u = V3(0, 0, 0);
  const HD = 40;
  const camBasis = () => { _f.set(0, 0, -1).applyQuaternion(camera.quaternion); _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); };
  function placeHud(t) {
    camBasis();
    const half = HD * Math.tan(25 * Math.PI / 180);
    for (const [s, [dx, dy, t0, t1]] of hudSpec) {
      s.visible = t >= t0 && t < t1; if (!s.visible) continue;
      s.position.copy(camera.position).addScaledVector(_f, HD).addScaledVector(_r, dx * half).addScaledVector(_u, dy * half);
      pop(s, t, t0);
    }
  }
  function pinBubble(b, t, t0, nx, ny, depth, frac) {
    camBasis();
    const k = Math.tan(camera.fov * Math.PI / 360), h = frac * 2 * depth * k;
    b.position.copy(camera.position).addScaledVector(_f, depth).addScaledVector(_r, nx * depth * k).addScaledVector(_u, ny * depth * k);
    b.userData.baseScale = new THREE.Vector3(h * b.userData.aspect, h, 1);
    pop(b, t, t0);
  }

  // ================= timeline =================
  const tDrop = n => T0(4) + 0.35 + n * 0.42;
  const breadT = wTree ? wTree + 0.1 : T0(14) + 3.0;
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    // shadow box follows the action; fog opens up for the aerial shots
    let tgt = V3(0, 0, 0);
    if (t < T0(1)) tgt = V3(t < 3.0 ? HX(t) + 60 : -80, 0, 40);
    else if (t >= T0(9) && t < T0(10)) tgt = RC.clone();
    if (gk <= 0) { sun.target.position.copy(tgt); sun.position.set(tgt.x + 120, 200, tgt.z + 140); }
    else { sun.target.position.set(0, 0, 0); }
    const aerial = (t >= T0(1) && t < T0(3));
    scene.fog.near = aerial ? 700 : 260; scene.fog.far = aerial ? 2000 : 900;

    // S0 hook: tape + surveyors on the empty plot
    tape.visible = t < T0(4);
    surveyors.forEach((p, n) => { p.visible = t < T0(1) + 0.2; p.position.x = -30 + n * 11 + Math.sin(t * 0.5 + n) * 3; });
    plot.visible = true;

    // naive buildings: pop in (S1), stay (S2), fly onto the plot and overflow (S3), vanish (S4)
    NAIVE_ORDER.forEach((key, n) => {
      const g = naive[key];
      g.visible = t >= T0(1) && t < T0(4) + 0.4; if (!g.visible) return;
      const k0 = prog(t, T0(1) + 0.25 + n * 0.32, 0.5, ease.back);
      const home = NAIVE_HOME[key], pile = NAIVE_PILE[key];
      const fly = key === 'flats' ? 0 : prog(t, T0(3) + 0.15 + n * 0.28, 0.9, ease.inOut);
      const p = home.clone().lerp(pile, fly); p.y = Math.sin(fly * Math.PI) * 70 + (key === 'park' ? 0 : 0);
      const wob = t > T0(3) + 1.6 ? Math.sin(t * 13 + n) * 0.04 * (1 - prog(t, T0(4), 0.3)) : 0;
      g.position.copy(p); g.rotation.set(wob, (key === 'clinic' ? 0.3 : key === 'food' ? -0.25 : key === 'shops' ? 0.5 : 0) * fly, wob * 0.7);
      const out = 1 - prog(t, T0(4), 0.35, ease.in);
      g.scale.setScalar(Math.max(0.001, Math.max(0.001, k0) * out * (key === 'flats' ? 1 : lerp(1.7, 1, fly))));
    });

    // S2 grandma + route dots
    const s2 = t >= T0(2) - 0.05 && t < T0(3);
    gran.visible = s2; dotIM.visible = s2;
    if (s2) {
      const gp = granPos(t); gran.position.copy(gp); gran.rotation.y = faceYaw(RDIR.x, RDIR.z); gran.userData.walk(t, true, 4.5, 0.32);
      const reveal = prog(t, T0(2) + 0.15, 1.8, ease.out) * route.length;
      let n = 0; route.forEach((p, i) => { if (i > reveal) return; const sc = clamp(reveal - i); o3.position.set(p.x, 0.1, p.z); o3.rotation.set(0, 0, 0); o3.scale.set(sc, 1, sc); o3.updateMatrix(); dotIM.setMatrixAt(n++, o3.matrix); });
      dotIM.count = n; dotIM.instanceMatrix.needsUpdate = true;
    }

    // the stack: drops in at S4
    const dropK = n => prog(t, tDrop(n), 0.5, ease.out);
    [L0, L1, L2, L3].forEach((g, n) => { g.visible = t >= tDrop(n); g.position.y = (1 - dropK(n)) * 70; });
    if (t >= tDrop(3) + 0.5 && t < T0(5) + 0.1) { const b = prog(t, tDrop(3) + 0.45, 0.35); L3.position.y = Math.sin(b * Math.PI) * 0.6; }
    // toothpick
    const pk = prog(t, tDrop(3) + 0.55, 0.45, ease.in);
    pick.visible = t >= tDrop(3) + 0.55 && t < T0(5); pick.position.y = (1 - pk) * 60;
    // terraces grow (S7)
    terr.forEach((T, i) => {
      const st = T0(7) + 0.25 + i * 0.45, k = t < T0(7) ? 0 : prog(t, st, 0.6, ease.back);
      T.g.visible = k > 0.001;
      T.body.scale.y = Math.max(0.001, k); T.body.position.y = 19.2 - 19.2 * k;
      T.green.visible = k >= 0.98; if (T.green.visible) T.green.scale.setScalar(Math.max(0.01, prog(t, st + 0.55, 0.4, ease.back)));
    });
    // farm beds + vegetables (beds with the terraces; veg sprouts at S12)
    const bedsOn = t >= T0(7) + 2.3;
    bedIM.visible = soilIM.visible = vegIM.visible = chanIM.visible = bedsOn;
    if (bedsOn) {
      veg.forEach((v, i) => {
        const st0 = T0(12) + 0.6 + (v.x + 22) / 44 * 1.6 + v.st * 0.12;
        const k = t < T0(12) ? 0.25 : 0.25 + 0.75 * prog(t, st0, 0.55, ease.back);
        o3.position.set(v.x, v.y + 0.25 * k, v.z); o3.rotation.set(0, i, 0); o3.scale.set(k, k * 1.2, k); o3.updateMatrix(); vegIM.setMatrixAt(i, o3.matrix);
      });
      vegIM.instanceMatrix.needsUpdate = true;
    }
    // residential blocks rise (S8)
    const bn = t < T0(8) ? 0 : RNF * prog(t, T0(8) + 0.2, D(8) - 0.5, ease.linear);
    const bn2 = t < T0(8) ? 0 : RNF * prog(t, T0(8) + 0.45, D(8) - 0.6, ease.linear);
    if (bn !== rCount) { setBlocks(bn, bn2); rCount = bn; }
    // lift
    car.position.y = t < T0(6) ? 0.35 : liftY(t);
    shaft.visible = t >= tDrop(0);
    // tank water level
    const lvl = t < T0(15) ? 1.4 : 1.4 + 2.4 * prog(t, T0(15) + 0.5, D(15) - 0.6, ease.inOut);
    tankWater.scale.y = lvl; tankWater.position.y = 0.3 + lvl / 2;
    tank.visible = t >= T0(7);

    // plaza people + walls + heat + breeze (S5 people walking, S10 hot box, S11 breeze)
    const plazaOn = (t >= T0(5) && t < T0(6)) || (t >= T0(10) && t < T0(12));
    const hotK = t >= T0(10) && t < T0(11) ? prog(t, T0(10) + 0.2, 1.2, ease.out) : 0;
    const openK = t >= T0(11) && t < T0(12) ? 1 - prog(t, T0(11) + 0.1, 0.9, ease.inOut) : 0;
    const wallK = Math.max(hotK, openK);
    pWalls.forEach(w => { w.visible = wallK > 0.01; w.scale.y = Math.max(0.001, wallK); w.position.y = 0.3 + 2.85 * wallK; });
    plazaLight.intensity = plazaOn ? 45 : 0;
    plazaLight.color.setHex(t >= T0(10) && t < T0(11) ? 0xffb080 : 0xfff1dd);
    plazaFolk.forEach((p, n) => {
      p.f.visible = plazaOn; if (!plazaOn) return;
      const hot = t >= T0(10) && t < T0(11), cool = t >= T0(11);
      if (hot) {
        p.f.position.set(p.x, 0.3, p.z); p.f.rotation.y = p.yaw; p.f.userData.walk(t, false);
        const a = p.f.userData.arms[0]; a.rotation.x = -2.4 + Math.sin(t * 16 + n) * 0.5; a.rotation.z = 0.3;
        p.f.userData.body.rotation.z = -0.15 * hotK;
      } else {
        const sp = cool ? 1.0 : 1.3, dirn = n % 2 ? 1 : -1;
        const x = -38 + (((p.x + 38 + dirn * sp * (t - T0(5)) * 1.0) % 76) + 76) % 76;
        p.f.position.set(x, 0.3, p.z); p.f.rotation.y = dirn > 0 ? 0 : Math.PI; p.f.userData.walk(t, true, 6);
      }
    });
    heat.visible = hotK > 0;
    if (heat.visible) heat.userData.update(t, (i) => { const ph = ((t * 0.5 + i * 0.137) % 1); return [-44 + ((i * 37) % 88) + Math.sin(t * 2 + i) * 0.6, 0.6 + ph * 5, 14 + ((i * 53) % 17), 1.1 * hotK * Math.sin(ph * Math.PI)]; });
    breeze.forEach((m, n) => {
      const s11 = t >= T0(11) + 0.5 && t < T0(12); m.visible = s11; if (!s11) return;
      const ph = ((t - T0(11)) * 0.55 + n * 0.173) % 1, x = -60 + ph * 120;
      m.position.set(x, 0.9 + ((n * 7) % 9) * 0.5 + Math.sin(t * 3 + n) * 0.3, 18 + ((n * 13) % 26));
      m.material.opacity = Math.sin(ph * Math.PI) * 0.85; m.scale.x = 0.7 + ((n * 3) % 5) * 0.2;
    });
    // diners bob
    if (t >= T0(4) && t < T0(7)) diners.forEach((d, n) => (d.rotation.z = Math.sin(t * 3 + n) * 0.08));
    lawnPeople.forEach((p, n) => (p.position.x = -24 + ((n * 7 + t * (0.8 + n % 3 * 0.3)) % 48)));

    // S6 lift grandma idle
    liftGran.userData.walk(t, false); liftGran.userData.head.rotation.y = Math.sin(t * 1.5) * 0.3;

    // S9 flat: items pop in, tenant walks up the ramp and in
    const s9 = t >= T0(9) - 0.05 && t < T0(10);
    room.visible = s9;
    if (s9) {
      pop(grab, t, wGrab || T0(9) + 1.4, 0.4); pop(ramp, t, wRamp || T0(9) + 2.0, 0.4); pop(cord, t, wAlarm || T0(9) + 2.4, 0.4);
      const k = prog(t, T0(9) + 0.2, D(9) - 0.3, ease.linear);
      const path = [V3(7.6, 0.5, 4.4), V3(5.0, 0.3, 1.6), V3(2.0, 0.3, 0.6), V3(-0.6, 0.3, -0.6)];
      const seg = Math.min(2, Math.floor(k * 3)), f = k * 3 - seg, a = path[seg], b = path[seg + 1];
      tenant.position.copy(a).lerp(b, f); tenant.rotation.y = faceYaw(b.x - a.x, b.z - a.z); tenant.userData.walk(t, true, 5, 0.35);
    }

    // S12 farmers watering
    const s12 = t >= T0(12) - 0.05 && t < T0(13);
    farmers.forEach((f, n) => {
      f.visible = s12; if (!s12) return;
      const x = -16 + n * 8 + Math.sin(t * 0.8 + n) * 1.5 + (t - T0(12)) * 0.6;
      f.position.set(x, ST2.top, ST2.zf - 7); f.rotation.y = n === 1 ? -Math.PI / 2 : faceYaw(0.4, 1); f.userData.walk(t, false);
      f.userData.arms[0].rotation.z = 0.9 + Math.sin(t * 2 + n) * 0.15; f.userData.arms[0].rotation.x = 0;
    });
    drops.visible = s12;
    if (s12) { farmers.forEach(f => f.updateMatrixWorld(true)); drops.userData.update(t, (i) => { const f = farmers[i % 3], ph = ((t * 1.6 + i * 0.19) % 1); const sp = cans[i % 3].localToWorld(V3(0.62, -0.55, 0)); return [sp.x + ph * 0.5 * Math.cos(f.rotation.y), sp.y - ph * ph * 1.4, sp.z - ph * 0.5 * Math.sin(f.rotation.y), 1]; }); }

    // S13 kids run out of the childcare door to the story bench
    const s13 = t >= T0(13) - 0.05 && t < T0(14);
    reader.visible = bench.visible = t >= T0(7) + 2.0;
    kids.forEach((c, n) => {
      c.visible = s13; if (!s13) return;
      const ta = T0(13) + 0.15 + n * 0.32, k = prog(t, ta, 1.5, ease.out);
      const a = -2.2 + n * 0.55 - Math.PI / 2 * 0, spot = V3(BENCH.x + 0.9 + Math.cos(a + 1.6) * 2.3, ST1.top, BENCH.z + 1.6 + Math.sin(a + 1.6) * 1.0);
      const from = V3(ccDoor.x + (n % 3) * 0.4, ST1.top, ccDoor.z + 0.5);
      const p = from.clone().lerp(spot, k); c.position.copy(p);
      if (k < 0.98) { c.rotation.y = faceYaw(spot.x - from.x, spot.z - from.z); c.userData.walk(t, true, 12, 0.6); }
      else { c.rotation.y = faceYaw(BENCH.x - p.x, BENCH.z - p.z); c.userData.sit(0.0); c.userData.body.position.y = -0.62; c.userData.arms.forEach((ar, j) => (ar.rotation.z = j === n % 2 ? Math.max(0, Math.sin(t * 5 + n)) * 2.4 : 0)); }
    });
    reader.userData.head.rotation.z = -0.25 + Math.sin(t * 2) * 0.08;
    book.rotation.x = s13 ? Math.sin(t * 2.5) * 0.15 : 0;

    // S14 Gus gag; S18 final perch
    let gOn = false;
    crumb.visible = false; lettuce.visible = t >= breadT - 0.3 && t < T0(15) + 0.1 || t >= T0(15);
    if (t >= T0(14) - 0.05 && t < T0(15)) {
      gOn = true; gus.scale.setScalar(1.2);
      const t1 = T0(14) + 0.7, tPeck = T0(14) + 1.0, tPat = T0(14) + 1.7, tWait = T0(14) + 2.3;
      const kIn = prog(t, T0(14), 0.7, ease.out);
      gus.position.set(GBED.x - 3 * (1 - kIn), GBED.y + Math.abs(Math.sin(kIn * Math.PI * 3)) * 0.25 * (1 - kIn), GBED.z);
      gus.rotation.set(0, 0, 0); gus.userData.flap(t, false);
      // crumb: carried in the beak, dropped, pecked into the soil
      if (t < tPat) { crumb.visible = true; const sink = prog(t, tPeck, 0.6); crumb.position.set(gus.position.x + 1.25 * 1.2 * (t < t1 ? 0.85 : 0.95), t < t1 ? GBED.y + 1.4 : GBED.y + 0.08 - sink * 0.2, GBED.z); }
      let pitch = 0;
      if (t >= tPeck && t < tPat) pitch = -Math.max(0, Math.sin((t - tPeck) * 14)) * 0.5;
      if (t >= tPat && t < tWait) { gus.position.y = GBED.y + Math.abs(Math.sin((t - tPat) * 16)) * 0.12; }
      if (t >= tWait && t < breadT) { gus.rotation.y = Math.sin((t - tWait) * 3.5) * 0.35; pitch = 0.08; }
      if (t >= breadT) { const j = prog(t, breadT, 0.35, ease.out); gus.position.x = GBED.x - 0.9 * j; gus.position.y = GBED.y + Math.sin(j * Math.PI) * 0.8; gus.rotation.y = 0; gus.userData.flap(t, j < 0.95); }
      gus.rotation.z = pitch;
    } else if (t >= T0(18) - 0.05) {
      gOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(18), 0.5, ease.out);
      gus.position.copy(PERCH).add(V3(-3 * (1 - k), 1.2 * Math.sin(k * Math.PI), 0));
      const cy = lerp(FY0, FY1, ease.cruise(clamp((t - T0(18)) / (DUR - T0(18)))));
      gus.rotation.set(0, faceYaw(-Math.sin(cy + 0.8), Math.cos(cy + 0.8)) + (k >= 1 ? Math.sin(t * 2.6) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 0.95);
    }
    gus.visible = gOn;
    if (lettuce.visible) { const kk = t >= T0(15) ? 1 : prog(t, breadT - 0.3, 0.45, ease.back); lettuce.scale.setScalar(Math.max(0.01, kk * 1.5)); }

    // rain: S0 street shower, S15 storm on the terraces
    const rainOn = t < T0(1) || (t >= T0(15) && t < T0(16));
    rain.visible = rainOn;
    if (rainOn) { camera.updateMatrixWorld(); const c = camera.position.clone().add(V3(0, 0, 0).set(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(8)); rain.userData.update(t, c, 22, 1, [0.4, -22, 0.6], 0.05, false); }
    const s15 = t >= T0(15) - 0.05 && t < T0(16);
    streams.visible = s15; spray.visible = s15 && t > T0(15) + 1.6;
    sprinklers.forEach(m => (m.visible = t >= T0(7) + 2.3));
    if (s15) {
      // water path down the channel: step 4 -> lawn -> tank
      const pts = [V3(-16, ST3.top + 2.6, -34)];
      STEPS.slice().reverse().forEach(st => { pts.push(V3(-16, st.top + 0.15, st.zf)); pts.push(V3(-16, st.top - 2.4, st.zf + 0.6)); });
      pts.push(V3(-16, 19.4, 37.5)); pts.push(V3(-16, 23.2, TANK.z - 2.4)); pts.push(V3(-16, 22, TANK.z));
      const segL = []; let L = 0; for (let k = 0; k < pts.length - 1; k++) { segL.push(pts[k].distanceTo(pts[k + 1])); L += segL[k]; }
      const along = s => { let k = 0; while (k < segL.length - 1 && s > segL[k]) { s -= segL[k]; k++; } return pts[k].clone().lerp(pts[k + 1], clamp(s / segL[k])); };
      streams.userData.update(t, (i) => { const s = ((t - T0(15)) * 22 + i * (L / 90)) % L; const p = along(s); return [p.x + Math.sin(i * 7) * 0.25, p.y, p.z, 1]; });
      if (spray.visible) spray.userData.update(t, (i) => { const sp = sprinklers[i % 6], ph = ((t * 1.1 + i * 0.071) % 1), a = i * 2.4 + t; const r = ph * 3.2; return [sp.position.x + Math.cos(a) * r, ST1.top + 1.2 + Math.sin(ph * Math.PI) * 1.4 - ph * 0.6, sp.position.z + Math.sin(a) * r, 1]; });
    }
    // confetti S16
    confetti.visible = t >= T0(16) + 0.2 && t < T0(17);
    if (confetti.visible) { const c = camera.position.clone().add(V3(0, 0, -1).applyQuaternion(camera.quaternion).multiplyScalar(32)); confetti.userData.update(t, c, 34, 1, [0.3, -4, 0.2], 0.6); }

    // camera-locked overlays last (camera at this frame's pose)
    dir.apply(t); camera.updateMatrixWorld();
    placeHud(t);
    bubBread.visible = t >= breadT + 0.25 && t < T0(15); if (bubBread.visible) pinBubble(bubBread, t, breadT + 0.25, 0.08, 0.3, 8, 0.1);
    bubNext.visible = t >= T0(18) + 0.5; if (bubNext.visible) pinBubble(bubNext, t, T0(18) + 0.5, 0.16, -0.36, 9, 0.07);
    if (DEBUG && t >= T0(18)) {
      const xs = [], ys = []; gus.updateMatrixWorld(true);
      gus.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const p = V3(pa.getX(i), pa.getY(i), pa.getZ(i)).applyMatrix4(o.matrixWorld).project(camera); xs.push(p.x); ys.push(p.y); } });
      const c = gus.position.clone().add(V3(0, 0.6 * 1.6, 0)).project(camera);
      console.error(`GUS t=${t.toFixed(2)} x=${((Math.min(...xs) + 1) / 2 * 100).toFixed(0)}-${((Math.max(...xs) + 1) / 2 * 100).toFixed(0)} w=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% centreY=${((1 - c.y) / 2 * 100).toFixed(1)}% headTop=${((1 - Math.max(...ys)) / 2 * 100).toFixed(1)}%`);
    }
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ================= framing checks =================
  terr.forEach(T => { T.g.visible = true; T.body.scale.y = 1; T.body.position.y = 0; T.green.visible = true; T.green.scale.setScalar(1); });
  setBlocks(RNF, RNF); scene.updateMatrixWorld(true);
  const occ = []; [L0, L1, L2, L3].forEach(g => g.traverse(o => o.isMesh && occ.push(o))); terr.forEach(T => T.g.traverse(o => o.isMesh && occ.push(o))); occ.push(rWall, rWin, rSlab);
  const ck = (n, a, b) => { if (!kit.isClear(occ, a, b, 1.5)) console.error('BLOCKED', n); };
  for (const [d, y] of [[FD0, FY0], [FD1, FY1]]) ck('S18 gus ' + d, rayCam(GUS_FIN.toArray(), y, FP, FNX, FNY, d).pos, GUS_FIN.toArray());
  ck('S14 gus', [10.5, GBED.y + 2.1, GBED.z + 6.8], [GBED.x, GBED.y + 0.8, GBED.z]);
  ck('S12 farm', [-20, ST2.top + 2.8, ST2.zf + 2.5], [-10, ST2.top + 0.6, ST2.zf - 7]);
  ck('S13 bench', [4, ST1.top + 2.8, 29.5], [BENCH.x, BENCH.y + 1, BENCH.z]);
  ck('S15 tank', [8, 30, 60], [TANK.x, TANK.y + 2, TANK.z]);
  ck('S7 park', [30, 44, 108], [4, 26, 8]);
  terr.forEach(T => (T.g.visible = false)); setBlocks(0, 0);

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const [s, [, , t0]] of hudSpec) sfx.push({ t: t0, type: 'pop' });
  [0, 1, 2, 3].forEach(n => sfx.push({ t: tDrop(n) + 0.45, type: 'thud' }));
  sfx.push({ t: tDrop(3) + 1.0, type: 'thud' }, { t: T0(6) + D(6) - 0.2, type: 'ding' }, { t: breadT, type: 'pop' }, { t: breadT + 0.25, type: 'pop' }, { t: wAward || T0(16) + 2.5, type: 'ding' }, { t: T0(17) + 0.5, type: 'ding' }, { t: T0(18) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
