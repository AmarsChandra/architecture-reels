// Water Cube (Beijing National Aquatics Center) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { A, HT, DW, DR, bubbleTiling, boxFaces, pillowSkin, instRods, instPoints, birdsNest } from './lib.js';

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
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- Olympic Green ----------------
  const NX = 330, NZ = -40;                                        // Bird's Nest centre (east of the central axis)
  const AXIS = 175;                                                // central axis promenade (x)
  kit.plane(scene, [4000, 4000], 0xd9d2c1, [0, -0.05, 0]);
  kit.plane(scene, [70, 1400], 0xefe9dc, [AXIS, 0.01, 0]);         // axis paving
  kit.plane(scene, [300, 300], 0xe8e2d4, [0, 0.015, 0]);           // plaza around the cube
  kit.plane(scene, [420, 380], 0xe3ddcf, [NX, 0.012, NZ]);
  for (const [w, d, x, z] of [[60, 260, -230, 0], [240, 60, 0, -250], [60, 240, AXIS + 70, 250], [90, 90, 480, 260]]) kit.plane(scene, [w, d], P.grass, [x, 0.02, z]);
  // roads with traffic
  kit.plane(scene, [4000, 22], 0x8a8d90, [0, 0.03, 215]);
  kit.plane(scene, [22, 4000], 0x8a8d90, [-185, 0.03, 0]);
  const cars = [], rC = rng(9);
  for (let n = 0; n < 40; n++) {
    const horiz = n % 2 === 0, lane = n % 4 < 2 ? -5 : 5, v = (lane > 0 ? 1 : -1) * (12 + rC() * 6);
    cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0), horiz, lane, v, o: rC() * 1600 });
  }
  on(t => cars.forEach(c => {
    const s = -800 + (((c.o + c.v * t) % 1600) + 1600) % 1600;
    if (c.horiz) { c.g.position.set(s, 0, 215 + c.lane); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }
    else { c.g.position.set(-185 + c.lane, 0, s); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  // city around the park
  kit.city(scene, [-900, -900, 900, -420], { seed: 21, minH: 10, maxH: 90, cell: 30, fill: 0.75 });
  kit.city(scene, [-900, 260, 900, 900], { seed: 22, minH: 10, maxH: 80, cell: 30, fill: 0.75 });
  kit.city(scene, [-900, -420, -260, 260], { seed: 23, minH: 10, maxH: 70, cell: 30, fill: 0.7 });
  kit.city(scene, [560, -420, 900, 260], { seed: 24, minH: 10, maxH: 70, cell: 30, fill: 0.7 });
  // trees along the axis and around the plaza
  const rT = rng(5);
  for (let z = -600; z < 600; z += 14) for (const x of [AXIS - 40, AXIS + 40]) if (Math.abs(z - 215) > 16) kit.tree(scene, [x + rT() * 2, 0, z], 1.4 + rT() * 0.5);
  for (let x = -140; x < 140; x += 13) kit.tree(scene, [x, 0, 170 + rT() * 6], 1.3 + rT() * 0.5);
  for (let z = -140; z < 150; z += 13) kit.tree(scene, [-150 - rT() * 6, 0, z], 1.3 + rT() * 0.5);
  // lamp posts along the axis
  for (let z = -300; z < 300; z += 24) { kit.box(scene, [0.4, 8, 0.4], 0x5a6068, [AXIS - 30, 0, z]); kit.box(scene, [1.6, 0.5, 0.8], 0xf4f1ea, [AXIS - 30, 8, z]); }

  // Bird's Nest
  const nest = birdsNest(THREE, kit, scene, [NX, NZ], rng(8));

  // crowds: walkers on the axis and the plaza
  const walkers = [];
  const rW = rng(31);
  for (let n = 0; n < 150; n++) {
    const p = kit.person(scene, [0, 0, 0]);
    const onAxis = n < 55;
    walkers.push({ p, onAxis, x: onAxis ? AXIS - 26 + rW() * 52 : -110 + rW() * 220, z: onAxis ? -260 + rW() * 520 : 98 + rW() * 60, v: (rW() < 0.5 ? -1 : 1) * (1.3 + rW() * 0.8), ph: rW() * 6 });
  }
  on(t => walkers.forEach(w => {
    if (w.onAxis) w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + w.ph)) * 0.1, -260 + (((w.z + 260 + w.v * t) % 520) + 520) % 520);
    else w.p.position.set(-110 + (((w.x + 110 + w.v * t) % 220) + 220) % 220, Math.abs(Math.sin(t * 8 + w.ph)) * 0.1, w.z);
  }));

  // ---------------- the cube ----------------
  const cube = new THREE.Group(); scene.add(cube);
  // naive plain box
  const plainMat = kit.mat(0xc9ccd0, { unique: true, transparent: true });
  const plain = kit.box(cube, [2 * A, HT, 2 * A], 0, [0, 0, 0], { material: plainMat });
  const plainEdges = [];
  const panelMat = kit.mat(0xa9aeb4);
  for (let x = -A + 8; x < A; x += 8) for (const sgn of [1, -1]) {        // warehouse cladding joints (children: they scale with the box)
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.5, HT, 0.5), panelMat); a.position.set(x, 0, sgn * (A + 0.2)); plain.add(a);
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, HT, 0.5), panelMat); b.position.set(sgn * (A + 0.2), 0, x); plain.add(b);
  }
  // flag poles on the plaza (waving flags near the camera)
  const flags = [];
  for (let n = 0; n < 12; n++) {
    const x = -99 + n * 18; kit.box(scene, [0.25, 9, 0.25], 0xd9dde1, [x, 0, 122]);
    const piv = new THREE.Group(); piv.position.set(x, 7.6, 122); scene.add(piv);
    kit.box(piv, [2.6, 1.5, 0.08], P.cars[n % 6], [1.35, 0, 0], { center: true }); flags.push(piv);
  }
  on(t => flags.forEach((f, n) => { f.rotation.y = Math.sin(t * 3.2 + n * 0.8) * 0.5; }));
  for (let y = 4; y < HT; y += 6.5) plainEdges.push(kit.box(cube, [2 * A + 0.3, 0.35, 2 * A + 0.3], 0xb0b4b9, [0, y, 0]));
  // ground outline of the plot (hook)
  const outlineMat = kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.4 });
  const outline = [[-A, -A, A, -A], [A, -A, A, A], [A, A, -A, A], [-A, A, -A, -A]].map(([x0, z0, x1, z1]) => kit.rod(scene, [x0, 0.4, z0], [x1, 0.4, z1], 0.7, 0, { material: outlineMat }));

  // bubble tiling on every face, outer and inner layers
  const faces = boxFaces();
  const tilings = faces.map((f, n) => bubbleTiling(f.W, f.H, f.name === 'roof' ? 6.2 : 4.3, 11 + n, f.name === 'roof' ? 0.2 : 0.33 + n * 0.05));
  const mkFaceCells = inner => faces.map((f, n) => ({
    name: f.name, dir: inner ? f.N.clone().negate() : f.N.clone(),
    cells: tilings[n].cells.map(c => ({ pts: c.vi.map(i => f.map(tilings[n].verts[i][0], tilings[n].verts[i][1], inner)), r: f.name === 'roof' ? 6.2 : 4.3, u: c.c[0], v: c.c[1] })),
  }));
  const outerMat = kit.mat(0x9fd4f2, { unique: true, roughness: 0.25, metalness: 0.05, transparent: true, opacity: 1, emissive: 0x2a7fc0, emissiveIntensity: 0.12 });
  outerMat.side = THREE.DoubleSide; outerMat.flatShading = true;
  const innerMat = kit.mat(0xc4e6f7, { unique: true, roughness: 0.3, emissive: 0x6fb6e0, emissiveIntensity: 0.15 });
  innerMat.side = THREE.DoubleSide; innerMat.flatShading = true;
  const outer = pillowSkin(THREE, cube, mkFaceCells(false), outerMat, 0.2);
  const inner = pillowSkin(THREE, cube, mkFaceCells(true), innerMat, 0.16);
  // steel frame: outer edges, inner edges, depth connectors, nodes
  const frameSegs = [], nodePts = [];
  faces.forEach((f, n) => {
    const T = tilings[n], O = T.verts.map(([u, v]) => f.map(u, v, false)), I = T.verts.map(([u, v]) => f.map(u, v, true));
    T.edges.forEach(([a, b]) => { frameSegs.push({ a: O[a].clone().addScaledVector(f.N, -0.3), b: O[b].clone().addScaledVector(f.N, -0.3), r: 0.24 }); frameSegs.push({ a: I[a], b: I[b], r: 0.24 }); });
    T.verts.forEach((_, i) => { frameSegs.push({ a: O[i].clone().addScaledVector(f.N, -0.3), b: I[i], r: 0.2 }); nodePts.push(O[i].clone().addScaledVector(f.N, -0.3)); nodePts.push(I[i]); });
  });
  const key = s => Math.min(s.a.y, s.b.y) + Math.abs(s.a.x + s.a.z) * 0.002;
  frameSegs.sort((p, q) => key(p) - key(q)); nodePts.sort((p, q) => p.y - q.y);
  nodePts.forEach(p => (p.s = 0.55));
  const steelMat = kit.mat(0xe3e7ea, { unique: true, roughness: 0.45, metalness: 0.35 });
  const frameGroup = new THREE.Group(); cube.add(frameGroup);
  const frame = instRods(THREE, frameGroup, steelMat, frameSegs, 0.24, true, 5);
  const nodes = instPoints(THREE, frameGroup, steelMat, nodePts, new THREE.IcosahedronGeometry(1, 0));
  const NSEG = frameSegs.length, NNODE = nodePts.length;

  // ---------------- inside: pool hall ----------------
  const hall = new THREE.Group(); cube.add(hall);
  const PX = -55, PW = 25, PL = 50;                                // competition pool: x centre, width (x), length (z)
  const deck = 0xeef2f4;
  kit.box(hall, [2 * A - 8, 0.3, 2 * A - 8], deck, [0, -0.3, 0]);
  const waterMat = kit.mat(0x4fa7d6, { unique: true, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, emissive: 0x1d6fa8, emissiveIntensity: 0.25 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(PW, PL), waterMat); water.rotation.x = -Math.PI / 2; water.position.set(PX, 0.05, 0); hall.add(water);
  kit.box(hall, [PW + 2, 0.2, PL + 2], 0x2f7fb0, [PX, -0.18, 0]);
  for (let l = 1; l < 10; l++) {                                 // lane ropes (striped)
    const x = PX - PW / 2 + l * 2.5;
    for (let s = 0; s < 10; s++) kit.box(hall, [0.25, 0.25, PL / 10], s % 2 ? 0xffffff : (l === 1 || l === 9 ? 0x2a62c9 : 0xe8402f), [x, 0.05, -PL / 2 + PL / 20 + s * PL / 10]);
  }
  for (const s of [1, -1]) kit.box(hall, [PW + 2, 0.35, 0.9], 0x34393f, [PX, -0.05, s * (PL / 2 + 0.6)]);   // wave-eating gutters
  for (const s of [1, -1]) kit.box(hall, [0.9, 0.35, PL + 2], 0x34393f, [PX + s * (PW / 2 + 0.6), -0.05, 0]);
  const blocks = []; for (let l = 0; l < 10; l++) blocks.push(kit.box(hall, [1.4, 0.8, 1], 0xf4f1ea, [PX - PW / 2 + 1.25 + l * 2.5, 0, -PL / 2 - 1.2]));
  // stands both sides with spectators doing a wave
  const standMat = kit.mat(0x3f6fb5);
  const fans = [];
  for (const side of [-1, 1]) for (let r = 0; r < 9; r++) {
    const x = PX + side * (PW / 2 + 8 + r * 1.6);
    kit.box(hall, [1.6, 1 + r * 1.1, 64], 0x3f6fb5, [x, 0, 0], { material: standMat });
    for (let z = -30; z < 30; z += 1.5) fans.push({ x, y: 1 + r * 1.1, z, c: (r * 7 + z * 3) & 7, side });
  }
  const fanGeo = new THREE.BoxGeometry(0.7, 1.1, 0.6);
  const fanMesh = new THREE.InstancedMesh(fanGeo, kit.mat(0xffffff), fans.length);
  const fanCols = [0xe86a5c, 0x161616, 0xf2c14e, 0xffffff, 0x4f8fd6, 0x161616, 0xe8402f, 0x6cc3a0].map(c => new THREE.Color(c));
  fans.forEach((f, i) => fanMesh.setColorAt(i, fanCols[f.c]));
  fanMesh.frustumCulled = false; hall.add(fanMesh);
  const _o = new THREE.Object3D();
  on(t => { fans.forEach((f, i) => { const wv = Math.max(0, Math.sin(t * 2.2 - f.z * 0.12 + f.side)); _o.rotation.set(0, 0, 0); _o.position.set(f.x, f.y + 0.55 + wv * 0.6, f.z); _o.scale.set(1, 1 + wv * 0.3, 1); _o.updateMatrix(); fanMesh.setMatrixAt(i, _o.matrix); }); fanMesh.instanceMatrix.needsUpdate = true; });
  // leisure pool + slide on the east side
  const lp = new THREE.Mesh(new THREE.CircleGeometry(1, 30), kit.mat(0x6cc7e0, { roughness: 0.2, emissive: 0x2a8fb0, emissiveIntensity: 0.2 }));
  lp.rotation.x = -Math.PI / 2; lp.scale.set(34, 22, 1); lp.position.set(35, 0.05, 15); hall.add(lp);
  const slideCurve = new THREE.CatmullRomCurve3([V3(62, 16, -40), V3(48, 12, -30), V3(60, 9, -14), V3(44, 5, -4), V3(40, 1, 8)]);
  const slide = new THREE.Mesh(new THREE.TubeGeometry(slideCurve, 60, 1.3, 8), kit.mat(0xf2b632, { roughness: 0.4 })); hall.add(slide);
  kit.box(hall, [4, 16, 4], 0xe86a5c, [64, 0, -42]);
  const bathers = kit.crowd(hall, 18, [18, 6, 52, 24], -0.6, 13);
  on(t => bathers.forEach((b, n) => { b.position.y = -0.7 + Math.sin(t * 2 + n) * 0.15; }));
  // swimmers
  const swimmers = [];
  for (let l = 0; l < 8; l++) {
    const g = new THREE.Group(); hall.add(g);
    const body = kit.person(g, [0, 0, 0], 1.1); body.rotation.x = Math.PI / 2; body.position.set(0, 0.1, -0.8);
    const cap = kit.box(g, [0.5, 0.35, 0.5], [0xe8402f, 0xffffff, 0xf2c14e, 0x2a62c9][l % 4], [0, 0.05, 0.85], { center: true });
    const arm = kit.box(g, [2.6, 0.18, 0.25], P.person, [0, 0.2, 0.3], { center: true });
    const wake = kit.box(g, [1.2, 0.1, 3], 0xf4fbff, [0, 0, -2.6]);
    swimmers.push({ g, arm, x: PX - PW / 2 + 1.25 + (l + 1) * 2.5, v: 2.1 + ((l * 37) % 9) * 0.06 + (l === 3 ? 0.25 : 0) });
  }

  // ---------------- props for the beats ----------------
  // S1 dimension lines + labels
  const dimMat = kit.mat(0xffd35a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.5 });
  const dimW = kit.rod(scene, [-A, 0.8, A + 8], [A, 0.8, A + 8], 0.6, 0, { material: dimMat });
  const dimH = kit.rod(scene, [-A - 8, 0, A + 8], [-A - 8, HT, A + 8], 0.6, 0, { material: dimMat });
  const lbl177 = kit.label(scene, '177 m', [-25, 14, A + 14], 18);
  const lbl31 = kit.label(scene, '31 m', [-A - 20, 50, A + 16], 18);
  // S2 heaven round / earth square
  const ringMat = kit.mat(0xffd35a, { unique: true, emissive: 0xffc400, emissiveIntensity: 0.8 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 6, 64), ringMat); ring.rotation.x = Math.PI / 2; ring.scale.set(nest.a + 12, nest.b + 12, 120); ring.position.set(NX, 70, NZ); scene.add(ring);
  const sq = new THREE.Group(); scene.add(sq);
  [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(([x0, z0, x1, z1]) => kit.rod(sq, [x0 * (A + 10), 45, z0 * (A + 10)], [x1 * (A + 10), 45, z1 * (A + 10)], 1.8, 0, { material: ringMat }));
  const lblHeaven = kit.label(scene, 'HEAVEN = ROUND', [NX, 120, NZ], 26);
  const lblEarth = kit.label(scene, 'EARTH = SQUARE', [0, 78, 0], 26);
  // S3-S4 question + warehouse bubble
  const lblQ = kit.label(scene, '?', [0, 22, A + 2], 10, { color: '#ffd35a' });
  const asker = kit.person(scene, [1, 0, 118], 1);
  const bubWare = kit.bubble(scene, 'A warehouse?', [1, 2.2, 118], 2.2);
  // S6 foam
  const foamPts = [], rF = rng(77);
  for (let x = -A + 9; x < A - 6; x += 15) for (let y = 7; y < HT; y += 13) for (let z = -A + 9; z < A - 6; z += 15) {
    const p = V3(x + (rF() - 0.5) * 6, y + (rF() - 0.5) * 3, z + (rF() - 0.5) * 6); p.s = 7 + rF() * 3.5; p.r = rF(); foamPts.push(p);
  }
  foamPts.sort((p, q) => p.y + p.r * 8 - (q.y + q.r * 8));
  const foamMat = kit.mat(0x8fd0f5, { unique: true, transparent: true, opacity: 0.8, roughness: 0.15, metalness: 0.2, emissive: 0x2a7fc0, emissiveIntensity: 0.12 });
  foamMat.flatShading = true;
  const foam = instPoints(THREE, cube, foamMat, foamPts, new THREE.IcosahedronGeometry(1, 1)); foam.count = 0;
  const lblFoam = kit.label(scene, 'SOAP-BUBBLE FOAM', [0, 64, 0], 14);
  // S7 slicing plane
  const SA = 0.5, sdir = V3(Math.cos(SA), 0, Math.sin(SA));
  const sliceMat = kit.mat(0xff6b3d, { unique: true, transparent: true, opacity: 0.22, emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  sliceMat.side = THREE.DoubleSide;
  const slicer = new THREE.Mesh(new THREE.PlaneGeometry(250, 40), sliceMat); scene.add(slicer);
  const sweepK = p => p.x * sdir.x + p.z * sdir.z;              // -125..125
  // S8 counters
  const lbl22 = kit.label(scene, '22,000 TUBES', [50, 21, A + 4], 1.3);
  const lbl12 = kit.label(scene, '12,000 NODES', [50, 18, A + 4], 1.3);
  // S9 quake rings
  const quakeMat = kit.mat(P.accent, { unique: true, transparent: true, emissive: P.accent, emissiveIntensity: 0.6 });
  const quakeRings = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 64), quakeMat); m.rotation.x = Math.PI / 2; scene.add(m); return m; });
  const lblQuake = kit.label(scene, 'NO UP, NO DOWN', [0, 58, 0], 13);
  // S10 heavy glass + cold
  const glassMat = kit.mat(0x7fb8a8, { unique: true, transparent: true, opacity: 0.8, roughness: 0.1, metalness: 0.3 });
  const panes = []; for (let n = 0; n < 9; n++) panes.push(kit.box(scene, [16, 1.4, 16], 0, [0, 0, 0], { material: glassMat }));
  const lblHeavy = kit.label(scene, 'HEAVY', [0, 0, 0], 6, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblCold = kit.label(scene, 'COLD POOL', [0, 0, 0], 4.6, { color: '#bfe6ff' });
  const snow = []; for (let n = 0; n < 60; n++) snow.push(kit.box(scene, [0.35, 0.35, 0.35], 0xffffff, [0, 0, 0], { center: true }));
  // S12 1% label
  const lbl1 = kit.label(scene, '1% OF GLASS', [0, 0, 0], 3);
  // S13 sun rays + label
  const rayMat = kit.mat(0xffe28a, { unique: true, transparent: true, opacity: 0.0, emissive: 0xffd35a, emissiveIntensity: 1 });
  rayMat.depthWrite = false;
  const rays = []; for (let n = 0; n < 7; n++) rays.push(kit.rod(scene, [PX - 30 + n * 10, HT + 10, -30 + (n % 3) * 18], [PX - 10 + n * 10, 0.2, -12 + (n % 3) * 18], 2.6, 0, { material: rayMat }));
  const lblGreen = kit.label(scene, 'GREENHOUSE', [PX + 4, 21, -26], 4);
  const heat = []; for (let n = 0; n < 30; n++) heat.push(kit.box(hall, [0.5, 0.5, 0.5], 0xffa24a, [0, 0, 0], { center: true, unique: true, emissive: 0xff7a1a, emissiveIntensity: 0.8 }));
  // S14-15 cutaway on the south wall
  const CUT = V3(-30, 15, A);
  const mistMat = kit.mat(0xc8e070, { unique: true, transparent: true, opacity: 0.7, emissive: 0x9fbf30, emissiveIntensity: 0.4 });
  const mist = []; for (let n = 0; n < 40; n++) mist.push(kit.box(scene, [0.7, 0.7, 0.7], 0, [0, 0, 0], { material: mistMat, center: true }));
  const lblChem = kit.label(scene, 'CHLORINE!', [CUT.x - 2, CUT.y + 8, A + 2], 3.2, { color: '#d6f05a' });
  const lblGap = kit.label(scene, 'FRAME IN THE AIR GAP', [CUT.x - 2, CUT.y + 8, A + 2], 2.6);
  const cutCells = outer.cells.map((c, i) => (c.face === 'south' && c.center.distanceTo(CUT) < 13 ? i : -1)).filter(i => i >= 0);
  const cutInner = inner.cells.map((c, i) => (c.face === 'south' && V3(c.center.x, c.center.y, A).distanceTo(CUT) < 13 ? i : -1)).filter(i => i >= 0);
  // S17 labels
  const lbl3 = kit.label(scene, '3 m DEEP', [PX, 6, PL / 2 + 4], 2.6);
  const lbl25 = kit.label(scene, '25 WORLD RECORDS', [PX, 11, -PL / 2 - 4], 3.2, { color: '#ffd35a' });
  // S18 Gus
  const gus = kit.pigeon(scene, 2.6); const GUS_S = gus.scale.x; gus.visible = false;
  const LANE4 = PX - PW / 2 + 3.5 * 2.5, WALLX = -A + DW + 0.6, HIT = V3(WALLX, 13, 6), SPL = V3(LANE4, 0.1, 10);
  const boing = kit.bubble(scene, 'Boing!', [WALLX + 4, 17, 6], 3.4);
  const lblLane = kit.label(scene, 'LANE 4', [LANE4, 5.5, 18], 2.2, { color: '#ffd35a' });
  const splash = []; for (let n = 0; n < 16; n++) splash.push(kit.box(scene, [0.4, 0.4, 0.4], 0xffffff, [0, 0, 0], { center: true }));
  const splashRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 4, 32), kit.mat(0xffffff)); splashRing.rotation.x = Math.PI / 2; scene.add(splashRing);
  const hitCell = inner.cells.reduce((b, c, i) => (c.face === 'west' && c.center.distanceTo(HIT) < inner.cells[b].center.distanceTo(HIT) ? i : b), inner.cells.findIndex(c => c.face === 'west'));
  // S19 ice
  const ice = new THREE.Group(); hall.add(ice);
  kit.box(ice, [PW + 2.4, 0.5, PL + 2.4], 0xf4fbff, [0, 0, 0], { roughness: 0.15 });
  const stones = [];
  for (let s = 0; s < 4; s++) {
    const x = -PW / 2 + 3.2 + s * 6.2;
    kit.box(ice, [0.15, 0.52, PL], 0xb9d7ea, [x + 3.1, 0, 0]);
    for (const zh of [-PL / 2 + 6, PL / 2 - 6]) [[2.2, 0x2a62c9], [1.5, 0xffffff], [0.8, 0xe8402f]].forEach(([r, c], q) => {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.05, 24), kit.mat(c)); d.position.set(x, 0.52 + q * 0.01, zh); ice.add(d);
    });
    for (let q = 0; q < 2; q++) { const st = new THREE.Group(); ice.add(st); kit.box(st, [0.6, 0.35, 0.6], 0x5a6068, [0, 0, 0]); kit.box(st, [0.4, 0.15, 0.15], q ? 0xf2c14e : 0xe8402f, [0, 0.35, 0]); stones.push({ g: st, x: x + (q - 0.5) * 1.2, o: s * 0.7 + q * 1.9 }); }
  }
  const curlers = []; for (let n = 0; n < 6; n++) curlers.push(kit.person(ice, [0, 0.5, 0], 1));
  const lblIce = kit.label(scene, 'ICE CUBE', [PX, 14, 0], 5, { color: '#dff4ff' });
  // titles
  const title = kit.label(scene, 'WATER CUBE', [0, HT + 36, 0], 22);
  const sub = kit.label(scene, 'Beijing · 2008', [0, HT + 12, 0], 11);
  const GT = V3(A - 6, HT + 0.4, A - 6);                           // Gus's perch on the roof corner
  const lblNext = kit.bubble(scene, 'Next?', [GT.x - 0.4, GT.y + 3.4, GT.z], 1.4);
  const drips = []; for (let n = 0; n < 6; n++) drips.push(kit.box(scene, [0.14, 0.22, 0.14], 0x6fb3d2, [0, 0, 0], { center: true }));

  [lbl177, lbl31, lblHeaven, lblEarth, lblQ, bubWare, lblFoam, lbl22, lbl12, lblQuake, lblHeavy, lblCold, lbl1, lblGreen, lblChem, lblGap, lbl3, lbl25, boing, lblLane, lblIce, title, sub, lblNext].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const NO = outer.cells.length, NI = inner.cells.length;
  const tWord22 = at(/^22/, T0(8)) ?? T0(8) + 4.0, tWord12 = at(/^12/, T0(8)) ?? T0(8) + 5.2;
  const tWord1 = at(/^(1|one)\b/i, T0(12)) ?? T0(12) + 2.8, tWord3 = at(/^(3|three)/i, T0(17)) ?? T0(17) + 1.0, tWord25 = at(/^25/, T0(17)) ?? T0(17) + 4.2;
  const tHit = T0(18) + 1.7, tSplash = T0(18) + 3.3;

  // ---------------- timeline ----------------
  on(t => {
    const hero = t >= T0(20);
    focusSun(t < T0(1) || (t >= T0(2) && t < T0(3)) ? 160 : 0, t < T0(1) || (t >= T0(2) && t < T0(3)) ? -20 : 0);
    if (hero) focusSun(60, 0);
    setGolden(prog(t, T0(20) - 0.2, 1.6));

    hall.visible = t >= T0(8);
    const wide = t >= T0(2) && t < T0(3); scene.fog.near = wide ? 700 : 260; scene.fog.far = wide ? 2200 : 900;
    // S0 outline on the empty plot, S1 plain box rises
    outline.forEach(r => (r.visible = t < T0(1) + 0.6));
    outlineMat.emissiveIntensity = 0.4 + 0.6 * Math.abs(Math.sin(t * 5));
    const rise = prog(t, T0(1) + 0.2, 1.7, ease.out);
    const plainOn = t >= T0(1) && t < T0(7) + 1.2;
    plain.visible = plainOn; plain.scale.y = Math.max(0.001, rise); plain.position.y = HT / 2 * Math.max(0.001, rise); plain.children.forEach(c => (c.visible = t < T0(5) + 0.3));
    plainEdges.forEach((e, n) => { e.visible = plainOn && t < T0(5) + 0.3 && rise * HT > e.position.y; });
    // S5 translucent, S7 dissolve
    const tr = prog(t, T0(5) + 0.1, 0.6);
    plainMat.opacity = 1 - 0.88 * tr - 0.12 * prog(t, T0(7) + 0.3, 0.9); plainMat.depthWrite = tr < 0.5;
    plainMat.color.setHex(tr > 0 ? 0xbfdff2 : 0xc9ccd0);
    kit.growRod(dimW, t >= T0(1) && t < T0(2) ? prog(t, at(/^177/) ?? T0(1) + 2.5, 0.8, ease.out) : 0);
    kit.growRod(dimH, t >= T0(1) && t < T0(2) ? prog(t, at(/^31/) ?? T0(1) + 4.2, 0.6, ease.out) : 0);
    vis(lbl177, t, (at(/^177/) ?? T0(1) + 2.5), T0(2)); if (lbl177.visible) pop(lbl177, t, at(/^177/) ?? T0(1) + 2.5);
    vis(lbl31, t, (at(/^31/) ?? T0(1) + 4.2), T0(2)); if (lbl31.visible) pop(lbl31, t, at(/^31/) ?? T0(1) + 4.2);
    // S2
    const s2 = t >= T0(2) && t < T0(3);
    ring.visible = s2; sq.visible = s2;
    if (s2) { const k = prog(t, T0(2) + 0.6, 0.6, ease.back); ring.scale.set((nest.a + 12) * Math.max(0.01, k), (nest.b + 12) * Math.max(0.01, k), 120); kit.popScale(sq, prog(t, T0(2) + 2.0, 0.6, ease.back)); }
    vis(lblHeaven, t, T0(2) + 0.8, T0(3)); if (lblHeaven.visible) pop(lblHeaven, t, T0(2) + 0.8);
    vis(lblEarth, t, T0(2) + 2.2, T0(3)); if (lblEarth.visible) pop(lblEarth, t, T0(2) + 2.2);
    // S3-S4
    vis(lblQ, t, T0(3) + 0.1, T0(4)); if (lblQ.visible) { pop(lblQ, t, T0(3) + 0.1); lblQ.position.y = 48 + Math.sin(t * 6) * 1.2; }
    asker.visible = t < T0(5);
    { const u = clamp((t - T0(3)) / (T0(5) - T0(3))), cx = lerp(46, -4, u), lx = lerp(16, -4, u), ax = lx + (cx - lx) * 0.42 - 1.5; asker.position.set(ax, Math.abs(Math.sin(t * 8)) * 0.1, 118); bubWare.position.set(ax, 1.95, 118); }
    vis(bubWare, t, T0(4) + 0.3, T0(5)); if (bubWare.visible) pop(bubWare, t, T0(4) + 0.3);

    // S6 foam fills, S7 slice
    const sweep = lerp(-150, 150, prog(t, T0(7) + 0.1, D(7) - 0.2, ease.inOut));
    if (t < T0(6)) foam.count = 0;
    else if (t < T0(8)) {
      foam.count = Math.round(foamPts.length * prog(t, T0(6) + 0.2, D(6) - 0.6, ease.inOut));
      if (t >= T0(7)) foamPts.forEach((p, i) => { _o.position.copy(p); _o.rotation.set(t * 0.9 + i, t * 0.7 + i * 0.3, 0); _o.scale.setScalar(sweepK(p) < sweep ? 0.001 : p.s); _o.updateMatrix(); foam.setMatrixAt(i, _o.matrix); });
      else foamPts.forEach((p, i) => { const b = 1 + 0.12 * Math.sin(t * 5 + i * 1.7); _o.position.copy(p); _o.rotation.set(t * 0.9 + i, t * 0.7 + i * 0.3, 0); _o.scale.setScalar(p.s * b); _o.updateMatrix(); foam.setMatrixAt(i, _o.matrix); });
      foam.instanceMatrix.needsUpdate = true;
    } else foam.count = 0;
    vis(lblFoam, t, T0(6) + 0.5, T0(7)); if (lblFoam.visible) pop(lblFoam, t, T0(6) + 0.5);
    slicer.visible = t >= T0(7) && t < T0(8);
    if (slicer.visible) { slicer.position.set(sdir.x * sweep, 18, sdir.z * sweep); slicer.rotation.set(0, -SA + Math.PI / 2, 0); }

    // outer pillows: soap film (S7) -> gone (S8) -> blue pillows (S12+)
    const filmOn = t >= T0(7) && t < T0(9);
    const inflF = c => clamp((t - T0(11) - 0.3 - ((c.center.x + c.center.z + 2 * A) / (4 * A)) * (D(11) + D(12) - 1.6)) / 0.7);
    for (let i = 0; i < NO; i++) {
      const c = outer.cells[i]; let k = 0;
      if (filmOn) {
        const kin = clamp((sweep - sweepK(c.center)) / 25);
        const kout = clamp((t - (T0(8) + 0.6 + (c.center.y / HT) * 1.6 + (i % 7) * 0.05)) / 0.5);
        k = kin * (1 - kout);
      } else if (t >= T0(11)) {
        k = ease.back(inflF(c));
        if (t >= T0(14) && t < T0(16) && cutCells.includes(i)) k = 0;
      }
      outer.setScale(i, k);
    }
    outer.commit();
    outer.mesh.visible = t >= T0(7);
    const film = t < T0(11);
    outerMat.color.setHex(film ? 0xeaf6ff : 0x9fd4f2); outerMat.opacity = film ? 0.55 : 1; outerMat.depthWrite = !film;
    outerMat.emissiveIntensity = film ? 0.35 : 0.12 + 0.9 * prog(t, T0(20) + 0.6, 1.5);
    // inner pillows (S15+)
    for (let i = 0; i < NI; i++) {
      const c = inner.cells[i]; let k = 0;
      if (t >= T0(15)) {
        const near = cutInner.includes(i);
        const t0 = near ? T0(15) + 0.4 + (i % 5) * 0.12 : T0(15) + 1.0 + ((i * 7919) % 100) / 100 * 1.8;
        k = ease.back(clamp((t - t0) / 0.5));
        if (i === hitCell && t >= tHit - 0.05 && t < tHit + 1) k *= 1 + 0.35 * Math.sin((t - tHit) * 30) * Math.exp(-(t - tHit) * 4) - 0.2 * Math.exp(-(t - tHit) * 12);
      }
      inner.setScale(i, k);
    }
    inner.commit(); inner.mesh.visible = t >= T0(15);

    // frame: grows in S8, stays
    frameGroup.visible = t >= T0(8);
    const fk = prog(t, T0(8) + 0.3, D(8) * 0.55, ease.inOut);
    frame.count = t >= T0(9) ? NSEG : Math.max(1, Math.round(NSEG * fk)); nodes.count = t >= T0(9) ? NNODE : Math.max(1, Math.round(NNODE * clamp(fk * 1.05)));
    // rust (S14) and back (S15)
    const rust = prog(t, T0(14) + 0.5, 1.3) * (1 - prog(t, T0(15) + 0.8, 1.6));
    steelMat.color.setRGB(lerp(0.89, 0.62, rust), lerp(0.9, 0.3, rust), lerp(0.92, 0.12, rust));
    vis(lbl22, t, tWord22, T0(9)); vis(lbl12, t, tWord12, T0(9));
    { const lx = lerp(70, 34, ease.cruise(clamp((t - T0(8)) / D(8)))); lbl22.position.set(lx + 1, 20.5, A + 7); lbl12.position.set(lx + 1, 17.3, A + 7); }
    if (lbl22.visible) pop(lbl22, t, tWord22); if (lbl12.visible) pop(lbl12, t, tWord12);

    // S9 quake
    const q = t >= T0(9) && t < T0(10) ? Math.exp(-(t - T0(9) - 0.3) * 0.9) * (t > T0(9) + 0.3 ? 1 : 0) : 0;
    cube.position.x = q * 1.6 * Math.sin(t * 38); cube.position.z = q * 1.1 * Math.sin(t * 29 + 1);
    frameGroup.rotation.z = q * 0.012 * Math.sin(t * 17);
    quakeRings.forEach((m, n) => { const u = ((t - T0(9)) * 0.7 + n / 3) % 1; m.visible = t >= T0(9) + 0.3 && t < T0(10); m.scale.set(30 + u * 260, 30 + u * 260, 60); m.position.set(0, 0.5, 0); });
    vis(lblQuake, t, T0(9) + 0.5, T0(10)); if (lblQuake.visible) pop(lblQuake, t, T0(9) + 0.5);

    // S10 glass panes slam on the roof, cold
    panes.forEach((p, n) => {
      const ta = T0(10) + 0.2 + n * 0.12; p.visible = t >= ta && t < T0(11);
      const x = 38 + (n % 3) * 17, z = 38 + Math.floor(n / 3) * 17;
      p.position.set(x, HT + 0.4 + 40 * (1 - prog(t, ta, 0.45, ease.in)), z);
    });
    const sag = t >= T0(10) && t < T0(11) ? 0.012 * Math.exp(-(t - T0(10) - 0.9) * 2) * Math.sin((t - T0(10)) * 25) * (t > T0(10) + 0.6) : 0;
    frameGroup.scale.y = 1 - Math.abs(sag);
    lblHeavy.position.set(55, HT + 11, 55); lblCold.position.set(55, HT + 3.5, 75);
    vis(lblHeavy, t, T0(10) + 0.9, T0(11)); if (lblHeavy.visible) pop(lblHeavy, t, T0(10) + 0.9);
    const tCold = at(/^heat/i, T0(10)) ?? T0(10) + 1.9;
    vis(lblCold, t, tCold, T0(11)); if (lblCold.visible) pop(lblCold, t, tCold);
    snow.forEach((s, n) => { s.visible = t >= tCold - 0.3 && t < T0(11); s.position.set(40 + ((n * 37) % 40), HT + 22 - (((t * 4 + n * 1.3) % 22)), 60 + ((n * 53) % 30)); });

    // S12 label
    lbl1.position.set(lerp(-70, 80, clamp((t - T0(11)) / (T0(13) - T0(11)))) + 2, 19, A + 2.5); vis(lbl1, t, tWord1, T0(13)); if (lbl1.visible) pop(lbl1, t, tWord1);
    // S13 greenhouse
    const g = t >= T0(13) && t < T0(14);
    rays.forEach(r => (r.visible = g)); rayMat.opacity = g ? 0.35 * prog(t, T0(13) + 0.2, 0.6) * (0.85 + 0.15 * Math.sin(t * 7)) : 0;
    const warm = g ? prog(t, T0(13) + 1.0, 2.0) : 0;
    waterMat.emissive.setRGB(lerp(0.11, 0.5, warm), lerp(0.43, 0.6, warm), lerp(0.66, 0.4, warm));
    heat.forEach((h, n) => { h.visible = g && warm > 0.05; h.position.set(PX - 10 + (n % 6) * 4, ((t * 3 + n * 0.7) % 7), -20 + Math.floor(n / 6) * 9); });
    vis(lblGreen, t, T0(13) + 0.6, T0(14)); if (lblGreen.visible) pop(lblGreen, t, T0(13) + 0.6);
    // S14 chlorine mist, S15 gap
    mist.forEach((m, n) => { const u = ((t - T0(14)) * 0.5 + n / 40) % 1; m.visible = t >= T0(14) + 0.2 && t < T0(15) + 0.8; m.position.set(CUT.x - 10 + (n * 13) % 20, CUT.y - 7 + ((n * 7) % 14) + Math.sin(t * 3 + n), A - 12 + u * 14); });
    mistMat.opacity = 0.7 * (1 - prog(t, T0(15) + 0.2, 0.6));
    vis(lblChem, t, T0(14) + 0.5, T0(15)); if (lblChem.visible) pop(lblChem, t, T0(14) + 0.5);
    vis(lblGap, t, T0(15) + 1.2, T0(16)); if (lblGap.visible) pop(lblGap, t, T0(15) + 1.2);

    // hall: swimmers race (S16-S18), ice (S19)
    const swimOn = t >= T0(16) && t < T0(19);
    swimmers.forEach(s => {
      s.g.visible = swimOn; if (!swimOn) return;
      const d = (t - T0(16)) * s.v + 4, leg = Math.floor(d / (PL - 4)), f = (d % (PL - 4)) / (PL - 4), dirn = leg % 2 ? -1 : 1;
      s.g.position.set(s.x, 0.1, dirn > 0 ? -PL / 2 + 2 + f * (PL - 4) : PL / 2 - 2 - f * (PL - 4)); s.g.rotation.y = dirn > 0 ? 0 : Math.PI;
      s.arm.rotation.x = t * 7; s.g.position.y = 0.1 + Math.sin(t * 7) * 0.08;
    });
    vis(lbl3, t, tWord3, tWord25); if (lbl3.visible) pop(lbl3, t, tWord3);
    vis(lbl25, t, tWord25, T0(18)); if (lbl25.visible) pop(lbl25, t, tWord25);
    const iceIn = prog(t, T0(19) + 0.3, 1.6, ease.out);
    ice.visible = t >= T0(19); ice.position.set(PX, 0.1, lerp(-PL - 40, 0, iceIn));
    stones.forEach((s, n) => { const u = ((t - T0(19) - 1.5) * 0.18 + s.o) % 1; s.g.position.set(s.x, 0.5, -PL / 2 + 6 + Math.max(0, u) * (PL - 12)); s.g.rotation.y = t * 1.5 + n; });
    curlers.forEach((c, n) => { const s = stones[n * 1]; c.position.set(s.g.position.x + 1.4, 0.5, s.g.position.z - 2.5); c.rotation.x = 0.5; });
    vis(lblIce, t, T0(19) + 2.0, T0(20)); if (lblIce.visible) pop(lblIce, t, T0(19) + 2.0);

    // Gus: bounce (S18), perch (S21)
    let gOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gOn = true;
      if (t < tHit) { const k = prog(t, T0(18), tHit - T0(18), ease.in); gus.position.copy(V3(-28, 15, -6).lerp(HIT, k)); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, true); }
      else if (t < tSplash) {
        const k = (t - tHit) / (tSplash - tHit); gus.position.set(lerp(HIT.x + 1, SPL.x, k), lerp(HIT.y, SPL.y, k) + 9 * Math.sin(k * Math.PI) * (1 - k * 0.3), lerp(HIT.z, SPL.z, k));
        gus.rotation.set(0, 0, k * 6); gus.userData.flap(t, true);
      } else { gus.position.set(SPL.x, -0.5 + Math.sin(t * 5) * 0.12, SPL.z); gus.rotation.set(0, 0.4, 0.3); gus.userData.flap(t, false); }
    } else if (t >= T0(21) - 0.1) {
      gOn = true; gus.position.copy(GT); gus.position.y += Math.abs(Math.sin(t * 6)) * 0.5; gus.rotation.set(0, -0.72 + Math.sin(t * 2) * 0.25, 0); gus.userData.flap(t, Math.sin(t * 3) > 0);
    }
    gus.visible = gOn; gus.scale.setScalar(t < T0(19) ? GUS_S * 1.4 : GUS_S);
    vis(boing, t, tHit, tHit + 1.4); if (boing.visible) pop(boing, t, tHit, 0.3);
    vis(lblLane, t, tSplash - 0.6, T0(19)); if (lblLane.visible) pop(lblLane, t, tSplash - 0.6);
    const sp = t - tSplash;
    splash.forEach((s, n) => { const a = n / 16 * Math.PI * 2; s.visible = t >= T0(18) && sp > 0 && sp < 1.2; s.position.set(SPL.x + Math.cos(a) * sp * 3, 0.3 + sp * 7 - sp * sp * 9, SPL.z + Math.sin(a) * sp * 3); });
    splashRing.visible = t >= T0(18) && sp > 0 && t < T0(19); splashRing.position.set(SPL.x, 0.15, SPL.z); splashRing.scale.set(0.5 + sp * 3, 0.5 + sp * 3, 1);
    // titles + perch
    vis(title, t, T0(20) + 0.5, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.5);
    vis(sub, t, T0(20) + 1.1, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.1);
    vis(lblNext, t, T0(21) + 0.5, 1e9); if (lblNext.visible) pop(lblNext, t, T0(21) + 0.5);
    drips.forEach((d, n) => { d.visible = t >= T0(21); d.position.set(GT.x + 0.3 * (n % 3 - 1), GT.y + 1 - ((t * 1.6 + n / 6) % 1) * 2.5, GT.z + 0.3 * (n % 2)); });
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [AXIS + 18, 3.2, 150], look: [NX - 40, 22, NZ + 60] }, to: { pos: [AXIS - 8, 9, 40], look: [0, 6, 0] }, ease: ease.linear, push: 0, drift: 0.2 })                                         // S0 along the axis past the nest
    .add({ t0: T0(1), from: { pos: [-230, 22, 235], look: [0, 12, 0] }, to: { pos: [-150, 46, 250], look: [10, 14, 0] }, push: 0.06, drift: 0.2 })                                                                // S1 box rises
    .add({ t0: T0(2), orbit: { center: [165, 0, -20], radius: 440, radius2: 400, height: 300, height2: 260, a0: -0.98, a1: -0.62, lookY: 30 }, push: 0 })                                                          // S2 heaven/earth
    .add({ t0: T0(3), from: { pos: [46, 2.8, 133], look: [16, 7, 100] }, to: { pos: [-4, 3.2, 129], look: [-4, 6, 100] }, ease: ease.linear, push: 0.04, drift: 0.18 })                                                                 // S3-4 plaza
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 140, radius2: 104, height: 42, height2: 24, a0: 1.15, a1: -0.25, lookY: 14 }, push: 0 })                                                                    // S5-6 foam
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 135, radius2: 112, height: 30, height2: 40, a0: -0.15, a1: -0.95, lookY: 14 }, push: 0 })                                                                   // S7 slice
    .add({ t0: T0(8), from: { pos: [92, 7, 112], look: [70, 14, A - 2] }, to: { pos: [44, 20, 108], look: [34, 16, A - 2] }, push: 0.05, drift: 0.1 })                                                               // S8 frame close
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 150, radius2: 130, height: 22, height2: 40, a0: -0.7, a1: -0.25, lookY: 14 }, push: 0 })                                                                  // S9 quake
    .add({ t0: T0(10), from: { pos: [100, HT + 18, 112], look: [55, HT, 55] }, to: { pos: [86, HT + 10, 98], look: [54, HT + 2, 60] }, push: 0.04, drift: 0.2 })                                                    // S10 glass
    .add({ t0: T0(11), from: { pos: [-112, 9, 104], look: [-70, 14, A] }, to: { pos: [44, 15, 106], look: [80, 15, A - 2] }, ease: ease.linear, push: 0, drift: 0.06 })                                                // S11-12 inflate
    .add({ t0: T0(13), from: { pos: [PX + 14, 6, 52], look: [PX, 13, -10] }, to: { pos: [PX + 2, 10, 44], look: [PX - 4, 15, -18] }, push: 0.04, drift: 0.14 })                                                            // S13 greenhouse
    .add({ t0: T0(14), from: { pos: [-6, 19, 124], look: [CUT.x, CUT.y, A - 2] }, to: { pos: [-20, 17, 108], look: [CUT.x - 2, CUT.y, A - 2] }, push: 0.04, drift: 0.14 })                                          // S14-15 cutaway
    .add({ t0: T0(16), from: { pos: [10, 20, 60], look: [PX, 2, 4] }, to: { pos: [-42, 5, 38], look: [PX - 4, 1, -6] }, ease: ease.inOut, push: 0, drift: 0.12 })                                                // S16-17 hall
    .add({ t0: T0(18), from: { pos: [-36, 8, 40], look: [-70, 9, 4] }, to: { pos: [-45, 7, 34], look: [-66, 4, 8] }, push: 0.03, drift: 0.1 })                                                                     // S18 Gus
    .add({ t0: T0(19), orbit: { center: [PX, 0, 0], radius: 44, radius2: 36, height: 14, height2: 20, a0: 0.9, a1: -0.1, lookY: 1 }, push: 0 })                                                                     // S19 ice
    .add({ t0: T0(20), from: { pos: [120, 9, 165], look: [10, 22, 60] }, to: { pos: [-110, 80, 300], look: [80, 28, -20] }, ease: ease.inOut, push: 0, drift: 0.12 })                                                // S20 hero
    .add({ t0: T0(21), orbit: { center: [GT.x, GT.y, GT.z], radius: 7.5, radius2: 5.5, height: 3.6, height2: 3.0, a0: -0.6, a1: 1.9, lookY: 1.2 }, push: 0 });                                                       // S21 Gus perch

  const nums = [at(/^177/), at(/^31/), tWord22, tWord12, tWord1, tWord3, tWord25, at(/^14/)];
  dir.punch([T0(3), T0(5), T0(11), T0(16), tSplash, T0(20) + 0.5, ...nums].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- framing checks (logged, not fatal) ----------------
  const occ = [outer.mesh, inner.mesh, plain];
  const update = t => updaters.forEach(f => f(t));
  const check = (name, tt, target) => { update(tt); dir.apply(tt); scene.updateMatrixWorld(true); const o = occ.filter(m => m.visible); if (!kit.isClear(o, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  check('asker', T0(4) + 1, [-4, 1.5, 128]);
  check('cut', T0(15) + 2, CUT.toArray());
  for (const tt of [T0(18) + 0.5, tHit, tSplash + 0.3]) check('gus', tt, gus.position.toArray());
  check('perch', T0(21) + 1, GT.toArray());
  update(0);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^177/), at(/^31/), T0(2) + 0.8, T0(2) + 2.2, T0(4) + 0.3, T0(6) + 0.5, tWord22, tWord12, T0(9) + 0.5, tWord1, T0(13) + 0.6, T0(14) + 0.5, T0(15) + 1.2, tWord3, tWord25, tHit, T0(19) + 2.0, T0(20) + 0.5, T0(21) + 0.5]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.3, type: 'thud' }, { t: T0(9) + 0.3, type: 'thud' }, { t: T0(10) + 0.65, type: 'thud' }, { t: tSplash, type: 'thud' }, { t: T0(5), type: 'ding' }, { t: T0(11), type: 'ding' }, { t: T0(20) + 0.5, type: 'ding' });

  console.error(`water-cube: ${NO} outer cells, ${NI} inner cells, ${NSEG} tubes, ${NNODE} nodes, ${dir.shots.length} shots`);
  return { director: dir, update, sfx };
}
