// Cayan Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, rayCam, plateGeo, perfTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W_ = words || [];
  const at = (re, after = 0, fb = null) => { const w = W_.find(w => w.s >= after - 0.05 && re.test(w.w)); return w && w.s < after + 8 ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const faceYaw = (dx, dz) => Math.atan2(-dz, dx);
  const rotXZ = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  scene.fog.near = 420; scene.fog.far = 1500;

  // ---------------- tower constants ----------------
  const W = 34, RC = 6, FH = 4, N = 75, HT = N * FH;          // 75 floors x 4 m = 300 m + crown = ~306 m
  const STEP = (Math.PI / 2) / (N - 1);                       // ~1.2 degrees per floor, 90 degrees total
  const HALF = W / 2;

  // ---------------- world: Dubai Marina ----------------
  const HOLE = 22, QUAY = 28;
  kit.water(scene, [5000, 2600], [0, -0.8, QUAY - 3 + 1300]);   // starts at the quay, so the pit stays dry
  const GROUND = 0xe4d8c0, PLAZA = 0xd6cbb6;
  // land on the city side, built around a hole so the foundation pit can open up
  kit.box(scene, [900 - HOLE, 24, 900 + QUAY], GROUND, [-(900 + HOLE) / 2, -24, (QUAY - 900) / 2]);
  kit.box(scene, [900 - HOLE, 24, 900 + QUAY], GROUND, [(900 + HOLE) / 2, -24, (QUAY - 900) / 2]);
  kit.box(scene, [2 * HOLE, 24, 900 - HOLE], GROUND, [0, -24, -(900 + HOLE) / 2]);
  kit.box(scene, [2 * HOLE, 24, QUAY - HOLE], GROUND, [0, -24, (QUAY + HOLE) / 2]);
  const plug = kit.box(scene, [2 * HOLE, 24, 2 * HOLE], PLAZA, [0, -24, 0]);
  // plaza paving around the plot + promenade
  kit.box(scene, [110, 0.1, 6], 0xf1e9da, [0, 0, QUAY - 3]);
  kit.box(scene, [1800, 0.08, 7], 0xeae0cc, [0, 0, QUAY - 3.5]);
  kit.box(scene, [1800, 1.2, 0.6], 0xf4efe6, [0, -1.0, QUAY + 0.3]);      // quay edge
  // far bank (low, palms) and the open sea beyond
  kit.box(scene, [1800, 2, 55], 0xeadcbc, [0, -1.6, 147]);
  // roads with traffic
  const ROADZ = -62, ROADX = -62;
  kit.box(scene, [1800, 0.06, 18], 0x5d6166, [0, 0, ROADZ]);
  kit.box(scene, [18, 0.06, 900], 0x5d6166, [ROADX, 0.01, -430 + QUAY]);
  const dash = [];
  for (let x = -880; x < 880; x += 12) dash.push({ p: [x, 0.08, ROADZ], s: [5, 0.04, 0.4], c: 0xf4f2ec });
  for (let z = -880; z < QUAY - 4; z += 12) if (Math.abs(z - ROADZ) > 10) dash.push({ p: [ROADX, 0.09, z], s: [0.4, 0.04, 5], c: 0xf4f2ec });
  instBoxes(scene, kit, dash, { cast: false });

  // marina towers (instanced, coloured), keeping the plot and the sea views open
  const rB = rng(41), blocks = [];
  const addTower = (x, z, w, d, h) => {
    const c = [0xd8cbb2, 0xc9bfae, 0xbfc3c4, 0xd3c2a4, 0xb9b3a8][Math.floor(rB() * 5)];
    blocks.push({ p: [x, h / 2, z], s: [w, h, d], c });
    for (let y = 6; y < h - 3; y += 9) blocks.push({ p: [x, y, z], s: [w + 0.3, 2.2, d + 0.3], c: 0x8a9aa6 });   // window bands
  };
  addTower(-8, -112, 40, 40, 236);                 // the neighbour right behind
  addTower(-92, -12, 34, 34, 170);                 // side neighbours
  addTower(92, -4, 32, 36, 110);
  for (let x = -700; x < 700; x += 46) for (let z = -720; z < -150; z += 46) {
    if (rB() > 0.72) continue;
    const far = Math.min(1, Math.hypot(x, z + 120) / 600);
    addTower(x + (rB() - 0.5) * 12, z + (rB() - 0.5) * 12, 18 + rB() * 14, 18 + rB() * 14, 25 + Math.pow(rB(), 1.8) * 175 * (1 - 0.5 * far));
  }
  for (const side of [-1, 1]) for (let x = 210; x < 700; x += 44) for (let z = -130; z < 10; z += 46) {
    if (rB() > 0.7) continue;
    addTower(side * x + (rB() - 0.5) * 10, z, 18 + rB() * 12, 18 + rB() * 12, 30 + Math.pow(rB(), 1.6) * 140);
  }
  for (let x = -800; x < 800; x += 38) if (rB() < 0.6) addTower(x, 140 + rB() * 20, 14 + rB() * 10, 12 + rB() * 8, 6 + rB() * 14);   // low far bank
  instBoxes(scene, kit, blocks);

  // palms along the promenade and the far bank
  const palmTrunk = new THREE.CylinderGeometry(0.22, 0.35, 9, 6); palmTrunk.translate(0, 4.5, 0);
  const palmLeaf = new THREE.BoxGeometry(4.2, 0.15, 1.0); palmLeaf.translate(2.0, 0, 0);
  const palms = [];
  for (let x = -600; x <= 600; x += 15) if (Math.abs(x) > 30) palms.push([x, 0, QUAY - 2, 0.9 + ((x * 7) % 5) / 12]);
  for (let x = -800; x <= 800; x += 22) palms.push([x + 6, 0, 126, 1.1]);
  for (let x = -45; x <= 45; x += 15) palms.push([x, 0, -30, 0.9]);
  {
    const tr = new THREE.InstancedMesh(palmTrunk, kit.mat(0x9a7a55), palms.length);
    const lf = new THREE.InstancedMesh(palmLeaf, kit.mat(0x5f9e4a), palms.length * 6);
    const o = new THREE.Object3D();
    palms.forEach(([x, y, z, s], i) => {
      o.position.set(x, y, z); o.rotation.set(0, 0, 0); o.scale.setScalar(s); o.updateMatrix(); tr.setMatrixAt(i, o.matrix);
      for (let k = 0; k < 6; k++) { o.position.set(x, y + 9 * s, z); o.rotation.set(0, k * 1.05 + i, -0.35); o.updateMatrix(); lf.setMatrixAt(i * 6 + k, o.matrix); }
    });
    for (const m of [tr, lf]) { m.castShadow = true; m.receiveShadow = true; scene.add(m); }
  }

  // boats: moored yachts by the promenade + boats cruising the marina
  const boat = (len, col) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [len, 1.6, len * 0.3], col, [0, -0.7, 0]);
    kit.box(g, [len * 0.45, 1.5, len * 0.24], 0xf4f1ea, [-len * 0.08, 0.9, 0]);
    kit.box(g, [len * 0.2, 0.6, len * 0.2], 0x2d3a46, [len * 0.05, 1.6, 0]);
    return g;
  };
  const rY = rng(9);
  for (let x = -420; x < 420; x += 13) {
    if (Math.abs(x) < 26 || rY() < 0.15) continue;
    const b = boat(9 + rY() * 5, [0xffffff, 0xf4f1ea, 0x2d3a46][Math.floor(rY() * 3)]); b.position.set(x, 0, QUAY + 7 + rY() * 2); b.rotation.y = Math.PI / 2 + (rY() - 0.5) * 0.1;
    kit.box(scene, [0.8, 0.3, 6], 0xb59a74, [x + 6.5, -0.4, QUAY + 3]);   // finger pier
  }
  const cruisers = [];
  for (let n = 0; n < 10; n++) {
    const g = boat(10 + (n % 3) * 4, [0xffffff, 0xe86a5c, 0x4f8fd6, 0xf2c14e][n % 4]);
    const wake = kit.box(g, [18, 0.05, 3], 0xeef7fb, [-13, -0.72, 0]); wake.castShadow = false;
    cruisers.push({ g, z: [64, 78, 94, 108, 70, 100, 86, 60, 112, 74][n], v: [9, -7, 6, -8, 11, -6, 7, -10, 5, 8][n], x0: n * 95 });
  }
  on(t => cruisers.forEach(b => { const x = -480 + (((b.x0 + b.v * t) % 960) + 960) % 960; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));

  // traffic
  const cars = [];
  for (let n = 0; n < 46; n++) {
    const alongX = n < 30, dirn = n % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ c, alongX, dirn, lane: dirn * (2.5 + (n % 4 < 2 ? 0 : 3.5)), s0: n * 61, v: 13 + (n % 5) * 2 });
  }
  on(t => cars.forEach(k => {
    const L = 1600, s = (((k.s0 + k.v * t * k.dirn) % L) + L) % L - L / 2;
    if (k.alongX) { k.c.position.set(s, 0, ROADZ + k.lane); k.c.rotation.y = k.dirn > 0 ? 0 : Math.PI; }
    else { const z = (((k.s0 + k.v * t * k.dirn) % 860) + 860) % 860 - 860 + QUAY - 8; k.c.position.set(ROADX + k.lane, 0, z); k.c.rotation.y = k.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));

  // promenade strollers + the buyers on the empty plot
  const strollers = [];
  for (let n = 0; n < 60; n++) strollers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 23, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25), z: QUAY - 2.2 - (n % 3) * 1.3 });
  on(t => strollers.forEach((s, n) => { const x = (((s.x0 + s.v * t) % 700) + 700) % 700 - 350; s.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, s.z); }));
  const buyers = kit.crowd(scene, 34, [-30, 18, 30, 23.5], 0, 5);

  // ---------------- the tower (instanced so every floor can turn) ----------------
  const TG = new THREE.Group(); scene.add(TG);
  const slabGeo = plateGeo(W, RC, 0.7), glassGeo = plateGeo(W - 3.2, RC - 1.6, FH - 0.7);
  const slabMat = kit.mat(0xf1ede6, { unique: true });
  const glassMat = kit.mat(0xffffff, { unique: true, roughness: 0.25, metalness: 0.1 });
  const slabs = new THREE.InstancedMesh(slabGeo, slabMat, N), glass = new THREE.InstancedMesh(glassGeo, glassMat, N);
  for (const m of [slabs, glass]) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; TG.add(m); }
  const cGlass = new THREE.Color(0x5f93c4), cLit = new THREE.Color(0xffd58a), cHot = new THREE.Color(0xff8a4a), cTmp = new THREE.Color();
  for (let i = 0; i < N; i++) glass.setColorAt(i, cGlass);

  // perimeter columns: 3 per side, each a segment from floor i to floor i+1 (leans as the floors turn)
  const colS = [-10.5, 0, 10.5], colR = HALF + 0.55, NC = 12;
  const colGeo = new THREE.BoxGeometry(1.2, 1, 1.2); colGeo.translate(0, 0.5, 0);
  const colMat = kit.mat(0xe7e1d6, { unique: true });
  const cols = new THREE.InstancedMesh(colGeo, colMat, NC * N); cols.castShadow = true; cols.receiveShadow = true; cols.frustumCulled = false; TG.add(cols);
  const colLocal = []; for (let f = 0; f < 4; f++) for (const s of colS) { const a = f * Math.PI / 2; colLocal.push(rotXZ(s, colR, a)); }

  // perforated screens on the balcony edges (2 per side per floor, ~65 % of bays)
  const perf = perfTexture(14); perf.repeat.set(5, 1.8);
  const scrMat = new THREE.MeshStandardMaterial({ color: 0xdfe3e6, metalness: 0.55, roughness: 0.4, alphaMap: perf, alphaTest: 0.5, side: THREE.DoubleSide });
  const scrGeo = new THREE.PlaneGeometry(9.2, FH - 0.9);
  const rS = rng(77), scrSpots = [];
  for (let i = 1; i < N; i++) for (let f = 0; f < 4; f++) for (const s of [-5.25, 5.25]) if (rS() < 0.65 || (i >= 14 && i <= 18)) scrSpots.push({ i, f, s });
  const scr = new THREE.InstancedMesh(scrGeo, scrMat, scrSpots.length); scr.castShadow = true; scr.frustumCulled = false; TG.add(scr);
  const SCR_R = HALF - 0.25;

  // round concrete core (x-ray beat) + crown on the roof
  const coreMat = kit.mat(0xd8a070, { unique: true, emissive: 0xff7a2a, emissiveIntensity: 0 });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, HT, 28), coreMat); core.geometry.translate(0, HT / 2, 0); core.castShadow = true; TG.add(core); core.visible = false;
  const crown = new THREE.Group(); TG.add(crown);
  kit.box(crown, [W - 2, 1.2, W - 2], 0xe9e4da, [0, 0, 0]);
  for (const [dx, dz, w, d] of [[0, HALF - 1.4, W - 2, 0.5], [0, -HALF + 1.4, W - 2, 0.5], [HALF - 1.4, 0, 0.5, W - 2], [-HALF + 1.4, 0, 0.5, W - 2]]) kit.box(crown, [w, 1.4, d], 0xf4f1ea, [dx, 1.2, dz]);
  kit.box(crown, [14, 4, 10], 0xcfc8bc, [-4, 1.2, -5]);
  colLocal.forEach(([x, z], c) => { if (c % 3 !== 1) kit.box(crown, [1.2, 5, 1.2], 0xe7e1d6, [x, 0, z]); });

  // view panels + sight lines for the plain-box beat
  const vGreen = kit.mat(0x5fe08a, { unique: true, transparent: true, opacity: 0, emissive: 0x2fbf5a, emissiveIntensity: 0.5 });
  const vRed = kit.mat(0xff5a4a, { unique: true, transparent: true, opacity: 0, emissive: 0xd0302a, emissiveIntensity: 0.5 });
  const pSea = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, HT - 8), vGreen); pSea.position.set(0, HT / 2 + 4, HALF + 0.9); TG.add(pSea);
  const pWall = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, HT - 8), vRed); pWall.position.set(0, HT / 2 + 4, -HALF - 0.9); pWall.rotation.y = Math.PI; TG.add(pWall);
  const sightMat = kit.mat(0xff5a4a, { unique: true, emissive: 0xff3020, emissiveIntensity: 0.6 });
  const seaMat = kit.mat(0x6ff0ff, { unique: true, emissive: 0x30c8e0, emissiveIntensity: 0.7 });
  const sight = [];
  for (let n = 0; n < 7; n++) { const y = 40 + n * 30, x = -10 + (n % 3) * 10; sight.push(kit.rod(scene, [x, y, -HALF - 1], [x * 0.6 - 4, y * 0.85 + 6, -91], 0.5, 0, { material: sightMat })); }
  const seaRays = [];
  for (let n = 0; n < 7; n++) { const y = 40 + n * 30, x = -10 + (n % 3) * 10; seaRays.push(kit.rod(scene, [x, y, HALF + 1], [x * 1.5, y * 0.7, 150], 0.5, 0, { material: seaMat })); }
  [...sight, ...seaRays].forEach(r => (r.visible = false));

  // fan of view rays from the twisted tower (computed for the final twist)
  const fanRays = [];
  for (let i = 6; i < N; i += 7) for (let f = 0; f < 4; f++) {
    const a = i * STEP, [nx, nz] = rotXZ(0, 1, a + f * Math.PI / 2);
    if (nz < -0.35) continue;
    const y = i * FH + 2, [px, pz] = [nx * (HALF + 1.5), nz * (HALF + 1.5)];
    const dx = nx * 0.6 + 0, dz = Math.max(nz, 0.15) + 0.6, L = 150, n = Math.hypot(dx, dz);
    fanRays.push({ r: kit.rod(scene, [px, y, pz], [px + dx / n * L, y - 40, pz + dz / n * L], 0.9, 0, { material: seaMat }), k: fanRays.length });
  }
  fanRays.forEach(f => (f.r.visible = false));

  // wind: streaks + vortex swirls (open arcs that spin)
  const windMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9, emissive: 0xffffff, emissiveIntensity: 0.35 });
  const streaks = [];
  for (let n = 0; n < 26; n++) { const m = kit.box(scene, [26, 0.5, 0.5], 0, [0, 0, 0], { material: windMat, center: true }); m.castShadow = false; streaks.push({ m, y: 90 + (n * 37) % 210, z: -38 + (n * 29) % 76, x0: n * 53 }); }
  const swirlGeo = new THREE.TorusGeometry(5, 0.75, 6, 22, 5.0);
  const swirls = [];
  for (let n = 0; n < 48; n++) { const m = new THREE.Mesh(swirlGeo, windMat); m.rotation.x = -Math.PI / 2; scene.add(m); m.visible = false; swirls.push(m); }

  // construction props: crane + jump-form on the top deck, workers
  const top = new THREE.Group(); TG.add(top); top.visible = false;
  const cr = kit.crane(top, [-3, -3], 34, 30);
  const formMat = kit.mat(0xff8a2a, { unique: true });
  const jump = new THREE.Group(); top.add(jump);
  for (const [dx, dz, w, d] of [[0, HALF + 1.6, W + 4, 0.5], [0, -HALF - 1.6, W + 4, 0.5], [HALF + 1.6, 0, 0.5, W + 4], [-HALF - 1.6, 0, 0.5, W + 4]]) kit.box(jump, [w, FH * 1.6, d], 0, [dx, -FH * 0.6, dz], { material: formMat });
  for (const [x, z] of colLocal) kit.box(jump, [2.0, FH, 2.0], 0xffb454, [x, 0, z]);
  const workers = []; for (let n = 0; n < 7; n++) workers.push(kit.person(top, [-10 + n * 3.4, 0, 8 - (n % 3) * 7]));
  const liftBox = kit.box(top, [3, 1.2, 3], 0x9aa1a8, [0, 0, 0], { center: true });

  // foundation pit (flood beat)
  const pit = new THREE.Group(); scene.add(pit); pit.visible = false;
  const PD = 18;
  kit.box(pit, [2 * HOLE, 0.6, 2 * HOLE], 0x8c8172, [0, -PD - 0.6, 0]);
  for (let x = -HOLE + 4; x < HOLE - 2; x += 4) kit.box(pit, [0.3, 0.3, 2 * HOLE - 8], 0xc0603a, [x, -PD + 0.1, 0]);
  for (let z = -HOLE + 4; z < HOLE - 2; z += 4) kit.box(pit, [2 * HOLE - 8, 0.3, 0.3], 0xc0603a, [0, -PD + 0.3, z]);
  for (const [dx, dz, w, d] of [[0, HOLE - 0.4, 2 * HOLE, 0.8], [0, -HOLE + 0.4, 2 * HOLE, 0.8], [HOLE - 0.4, 0, 0.8, 2 * HOLE], [-HOLE + 0.4, 0, 0.8, 2 * HOLE]]) kit.box(pit, [w, PD, d], 0x9d9891, [dx, -PD, dz]);
  const excav = new THREE.Group(); pit.add(excav); excav.position.set(-10, -PD, -8);
  kit.box(excav, [5, 2, 3.4], 0xf2b632, [0, 0.4, 0]); kit.box(excav, [2.4, 1.8, 2.4], 0xf2b632, [-0.8, 2.4, 0]);
  kit.rod(excav, [1, 2.6, 0], [5, 5.5, 0], 0.35, 0xf2b632); kit.rod(excav, [5, 5.5, 0], [7.5, 1.0, 0], 0.3, 0xf2b632);
  const pitWorkers = []; for (let n = 0; n < 8; n++) pitWorkers.push(kit.person(pit, [-14 + n * 4, -PD, 6 + (n % 2) * 4]));
  const ladder = kit.box(pit, [1.2, PD, 0.3], 0xf2b632, [HOLE - 1, -PD, -6]);
  const floodMat = kit.mat(P.water, { unique: true, roughness: 0.3, transparent: true, opacity: 0.92 });
  const flood = kit.box(pit, [2 * HOLE - 0.2, 1, 2 * HOLE - 0.2], 0, [0, 0, 0], { material: floodMat, center: true }); flood.castShadow = false;
  const gush = kit.box(pit, [10, 1, 7], 0, [0, 0, 0], { material: floodMat, center: true }); gush.castShadow = false;
  const breach = kit.box(scene, [12, 1.6, 0.8], 0xf4efe6, [0, -1.0, QUAY + 0.3]);     // the bit of quay wall that gives way
  const patch = kit.box(scene, [14, 3, 1.6], 0xff8a2a, [0, -1.6, QUAY + 1.4]); patch.visible = false;
  const crack = kit.box(scene, [10, 0.12, 5], 0x3a3530, [0, 0.02, QUAY - 3]); crack.visible = false;

  // detail floors for the facade + Gus close-ups: people on balconies (sea side)
  const balcPeople = [];
  for (let i = 12; i <= 22; i++) for (const s of [-7, 3.5]) {
    const a = i * STEP, [x, z] = rotXZ(s, HALF - 1.0, a);
    const p = kit.person(TG, [x, i * FH + 0.7, z]); p.visible = false; balcPeople.push({ p, i, x, z });
  }
  const GF = 16, GS = 5.25;                                    // Gus's screen: floor 16, sea face, right bay
  const ga = GF * STEP, [gnx, gnz] = rotXZ(0, 1, ga), [gsx, gsz] = rotXZ(GS, SCR_R, ga);
  const gusScreen = V3(gsx, GF * FH + 0.7 + (FH - 0.9) / 2, gsz);   // centre of the panel
  const gusHover = gusScreen.clone().add(V3(gnx * 1.5, 0.2, gnz * 1.5));
  const roofA = (N - 1) * STEP, [rnx, rnz] = rotXZ(1, 0, roofA);   // roof face that looks over the city (-z)
  const perch = V3(rnx * (HALF - 1.4), HT + 2.6, rnz * (HALF - 1.4));

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;

  // ---------------- HUD labels (camera-locked, out of the caption band) ----------------
  const hudL = (text, h = 3.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color, depthTest: false }); s.visible = false; return s; };
  const hudSpec = new Map();
  const hud = (s, t0, t1, dx, dy) => hudSpec.set(s, [dx, dy, t0, t1]);
  const Lb = {
    f75: hudL('75 FLOORS', 3.4), sea: hudL('EVERYONE WANTS THE SEA', 2.6, '#c8f4ff'),
    h306: hudL('306 m', 3.6, '#ffe08a'), box: hudL('ONE PLAIN BOX', 3.0),
    wall: hudL('WALL VIEW', 3.2, '#ffc4b8'), seav: hudL('SEA VIEW', 3.2, '#c9f7a6'),
    sway: hudL('SWAY!', 3.6, '#ffc4b8'), rhythm: hudL('LEFT · RIGHT · LEFT', 2.6),
    deg: hudL('1.2° PER FLOOR', 3.4, '#ffe08a'), d90: hudL('90° TWIST', 3.6, '#ffe08a'),
    fan: hudL('VIEWS FAN OUT', 3.2, '#c8f4ff'), drop: hudL('SWAY DROPS', 3.4, '#c9f7a6'),
    core: hudL('ROUND CONCRETE CORE', 2.8, '#ffe08a'),
    lean: hudL('LEANING COLUMNS', 3.2, '#ffd0a0'), mould: hudL('SAME MOULDS', 3.2, '#ffe08a'), every: hudL('EVERY FLOOR', 2.6),
    flood: hudL('FLOODED!', 3.6, '#c8f4ff'), patch: hudL('PATCH IT · START OVER', 2.6, '#ffd0a0'),
    hot: hudL('BRUTAL SUN', 3.4, '#ffd0a0'), scr: hudL('PERFORATED SCREENS', 2.8),
    homes: hudL('495 HOMES', 3.6, '#ffe08a'),
    title: hudL('CAYAN TOWER', 3.8), sub: hudL('Dubai Marina', 2.6),
  };
  const bubSeed = kit.bubble(scene, 'Seeds?', [0, 0, 0], 1); bubSeed.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bubNext.visible = false;
  [bubSeed, bubNext].forEach(b => { b.userData.aspect = b.scale.x / b.scale.y; });

  // ---------------- state functions ----------------
  // twist: floor j's own 1.2 degree turn switches on as the wave passes it (bottom to top)
  const twistK = t => t < T0(4) ? 0 : prog(t, T0(4) + 0.5, D(4) + D(5) - 1.2, ease.inOut);
  const rots = new Float32Array(N);
  function computeRots(k) {
    let acc = 0; rots[0] = 0;
    for (let i = 1; i < N; i++) { acc += STEP * clamp(k * (N + 6) - i); rots[i] = acc; }
  }
  // how many floors exist (fractional = the top one is popping in)
  function floorsAt(t) {
    if (t < T0(1)) return 0;
    if (t < T0(9)) return prog(t, T0(1) + 0.15, 2.6, ease.out) * N;
    if (t < T0(11)) return 44 + Math.floor((t - T0(9)) / 0.5) + prog((t - T0(9)) % 0.5, 0, 0.3, ease.out);
    if (t < T0(12)) return 0;
    return N;
  }
  const o3 = new THREE.Object3D(), qa = new THREE.Quaternion(), up = V3(0, 1, 0), va = V3(0, 0, 0), vb = V3(0, 0, 0);
  function poseTower(nf, t) {
    const full = Math.floor(nf), frac = nf - full;
    for (let i = 0; i < N; i++) {
      const s = i < full ? 1 : i === full ? frac : 0;
      const sc = Math.max(1e-3, s), sw = s > 0 ? 1 : 1e-3;
      o3.position.set(0, i * FH, 0); o3.rotation.set(0, rots[i], 0); o3.scale.set(sw, sc, sw); o3.updateMatrix();
      slabs.setMatrixAt(i, o3.matrix);
      o3.position.set(0, i * FH + 0.7 * sc, 0); o3.updateMatrix(); glass.setMatrixAt(i, o3.matrix);
    }
    slabs.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true;
    // columns between floor i and i+1
    for (let i = 0; i < N; i++) for (let c = 0; c < NC; c++) {
      const id = i * NC + c, on = i + 1 < nf;
      if (!on) { o3.position.set(0, -50, 0); o3.scale.set(1e-3, 1e-3, 1e-3); o3.quaternion.identity(); o3.updateMatrix(); cols.setMatrixAt(id, o3.matrix); continue; }
      const [x0, z0] = rotXZ(colLocal[c][0], colLocal[c][1], rots[i]);
      const i1 = Math.min(N - 1, i + 1), [x1, z1] = rotXZ(colLocal[c][0], colLocal[c][1], rots[i1]);
      va.set(x0, i * FH, z0); vb.set(x1, (i + 1) * FH, z1);
      const L = va.distanceTo(vb); qa.setFromUnitVectors(up, vb.clone().sub(va).normalize());
      o3.position.copy(va); o3.quaternion.copy(qa); o3.scale.set(1, L, 1); o3.updateMatrix(); cols.setMatrixAt(id, o3.matrix);
      o3.quaternion.identity();
    }
    cols.instanceMatrix.needsUpdate = true;
    const nTop = Math.min(N - 1, Math.max(0, full - 1));
    crown.visible = nf >= N - 0.01; crown.position.set(0, HT, 0); crown.rotation.y = rots[N - 1];
  }
  function poseScreens(t) {
    const k0 = T0(13) + 0.3;
    scrSpots.forEach((sp, n) => {
      const kk = t < T0(13) ? 0 : prog(t, k0 + (sp.i / N) * 1.6 + (sp.f % 2) * 0.15, 0.5, ease.out);
      const a = rots[sp.i] + sp.f * Math.PI / 2, [x, z] = rotXZ(sp.s, SCR_R + 3 * (1 - kk), a);
      o3.position.set(x, sp.i * FH + 0.7 + (FH - 0.9) / 2, z); o3.rotation.set(0, a, 0); o3.scale.set(Math.max(1e-3, kk), 1, 1); o3.updateMatrix();
      scr.setMatrixAt(n, o3.matrix);
    });
    scr.instanceMatrix.needsUpdate = true; scr.visible = t >= T0(13);
  }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const rayShot = (t0, t1, target, yaw0, yaw1, pitch, nx, ny, d0, d1) => dir.follow(t0, (t, u) => {
    const k = clamp((t - t0) / (t1 - t0)), e = ease.cruise(k);
    return rayCam(target.toArray(), lerp(yaw0, yaw1, e), pitch, nx, ny, lerp(d0, d1, e));
  });
  // S0: rush low along the marina past moored yachts, swing to the empty plot
  dir.follow(0, (t, u) => {
    const e = 0.6 * u + 0.4 * ease.out(u);
    return { pos: [lerp(-380, -58, e), lerp(3.8, 16, ease.in(u)), lerp(48.5, 60, e)], look: [lerp(-290, 0, ease.inOut(u)), lerp(4, 14, u), lerp(30, 6, ease.inOut(u))] };
  })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 175, radius2: 150, height: 25, height2: 120, a0: 0.55, a1: 0.05, lookY: 95 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [115, 315, -235], look: [0, 160, -10] }, to: { pos: [45, 255, -165], look: [0, 140, -10] }, push: 0, drift: 0.25 })
    .add({ t0: T0(3), from: { pos: [235, 345, 160], look: [25, 190, 0] }, to: { pos: [125, 280, 225], look: [30, 175, 0] }, push: 0, drift: 0.2 })
    .follow(T0(4), (t, u) => {
      const k = clamp((t - T0(4)) / (T0(6) - T0(4))), e = ease.cruise(k), a = lerp(0.9, -0.2, e), r = lerp(95, 230, e);
      return { pos: [Math.sin(a) * r, lerp(18, 180, e), Math.cos(a) * r], look: [0, lerp(120, 170, e), 0] };
    })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 330, radius2: 290, height: 250, height2: 200, a0: -0.65, a1: 0.25, lookY: 110 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-190, 320, 170], look: [10, 190, 0] }, to: { pos: [-150, 290, 210], look: [15, 180, 0] }, push: 0, drift: -0.12 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 175, radius2: 115, height: 95, height2: 185, a0: 2.4, a1: 1.3, lookY: 125 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [82, 150, 95], look: [0, 168, 0] }, to: { pos: [60, 205, 75], look: [0, 196, 0] }, push: 0, drift: 0.18 })
    .follow(T0(10), (t, u) => {
      const e = ease.cruise(u), y = floorsAt(t) * FH;
      return { pos: [lerp(58, 30, e), y + lerp(16, 24, e), lerp(38, 58, e)], look: [lerp(5, 0, e), y - 4, 0] };
    })
    .add({ t0: T0(11), from: { pos: [92, 66, -70], look: [0, -9, 8] }, to: { pos: [38, 30, -48], look: [0, -9, 12] }, push: 0, drift: 0.35 })
    .follow(T0(12), (t, u) => {
      const k = clamp((t - T0(12)) / (T0(14) - T0(12))), e = ease.cruise(k);
      const a = lerp(0.95, 0.15, e), r = lerp(70, 46, e), y = lerp(38, 92, e);
      return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, y + lerp(8, -2, e), 0] };
    });
  const gHead = gusHover.clone().add(V3(0, 1.4, 0));
  const gYaw = Math.atan2(-gnx, gnz);           // camera looks back along -normal
  rayShot(T0(14), T0(15), gHead, gYaw + 0.95, gYaw + 0.7, -0.05, -0.12, 0.66, 10, 6.5);
  dir.add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 215, radius2: 175, height: 60, height2: 150, a0: -0.25, a1: 0.7, lookY: 130 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [-270, 14, 320], look: [0, 160, 0] }, to: { pos: [-115, 60, 185], look: [0, 180, 0] }, push: 0, drift: 0.25 });
  const pHead = perch.clone().add(V3(0, 1.2, 0));
  const pYaw = Math.atan2(rnx, -rnz);          // camera stands on the roof looking out to sea past Gus
  rayShot(T0(17), DUR, pHead, pYaw - 0.6, pYaw - 0.1, -0.45, -0.12, -0.43, 27, 17);

  // punches on punchlines + numbers
  dir.punch([at(/^75|^seventy/i, 0), at(/^306|^three/i, T0(1)), T0(2), T0(3) + 0.1, T0(4), at(/^1|^one/i, T0(4) + 1.5), at(/^90|^ninety/i, T0(5)),
    T0(7) + 1.8, T0(10), at(/^flood/i, T0(11)), T0(12), at(/^peck/i, T0(14)), at(/^500|^five/i, T0(15)), T0(16) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD placements [dx, dy] in half-frame fractions; caption band is |dy| < 0.16
  hud(Lb.sea, T0(0) + 1.6, T0(1), 0, 0.74);
  hud(Lb.f75, at(/^75|^seventy/i, 0, 3), T0(1), 0, 0.46);
  hud(Lb.box, T0(1) + 0.4, T0(2), 0, 0.74);
  hud(Lb.h306, at(/^306|^three/i, T0(1), T0(1) + 1.8), T0(2), 0, 0.46);
  hud(Lb.wall, T0(2) + 0.9, T0(3), 0, 0.74);
  hud(Lb.seav, T0(2) + 2.0, T0(3), 0, -0.62);
  hud(Lb.sway, (at(/^left/i, T0(3), T0(3) + 2.5) || T0(3) + 2.5) + 0.8, T0(4), 0, 0.74);
  hud(Lb.rhythm, at(/^left/i, T0(3), T0(3) + 2.5), T0(4), 0, -0.62);
  hud(Lb.deg, at(/^1|^one/i, T0(4) + 1.5, T0(4) + 3), T0(5), 0, 0.74);
  hud(Lb.d90, at(/^90|^ninety/i, T0(5), T0(5) + 2), T0(6), 0, 0.74);
  hud(Lb.fan, T0(6) + 0.4, T0(7), 0, 0.74);
  hud(Lb.drop, at(/^sway/i, T0(7), T0(7) + 2.2), T0(8), 0, 0.74);
  hud(Lb.core, at(/^round/i, T0(8), T0(8) + 2.0), T0(9), 0, 0.74);
  hud(Lb.lean, at(/^lean/i, T0(9), T0(9) + 2.0), T0(10), 0, 0.74);
  hud(Lb.mould, at(/^same/i, T0(10), T0(10) + 2.6), T0(11), 0, 0.74);
  hud(Lb.every, at(/^floor/i, T0(10) + 2.5, T0(10) + 3.4), T0(11), 0, 0.46);
  hud(Lb.flood, at(/^flood/i, T0(11), T0(11) + 2), T0(12), 0, 0.74);
  hud(Lb.patch, at(/^patch/i, T0(11), T0(11) + 3.5), T0(12), 0, -0.64);
  hud(Lb.hot, at(/^brutal/i, T0(12), T0(12) + 2), T0(13), 0, 0.74);
  hud(Lb.scr, T0(13) + 0.5, T0(14), 0, 0.74);
  hud(Lb.homes, at(/^500|^five/i, T0(15), T0(15) + 2.2), T0(16), 0, 0.74);
  hud(Lb.title, T0(16) + 0.6, T0(17), 0, 0.74);
  hud(Lb.sub, T0(16) + 1.1, T0(17), 0, 0.46);

  const _f = V3(0, 0, 0), _r = V3(0, 0, 0), _u = V3(0, 0, 0);
  const HD = 40;
  const camBasis = () => { _f.set(0, 0, -1).applyQuaternion(camera.quaternion); _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); };
  function placeHud(t) {
    camBasis();
    const half = HD * Math.tan(camera.fov * Math.PI / 360);
    for (const [s, [dx, dy, t0, t1]] of hudSpec) {
      s.visible = t >= t0 && t < t1; if (!s.visible) continue;
      s.position.copy(camera.position).addScaledVector(_f, HD).addScaledVector(_r, dx * half).addScaledVector(_u, dy * half);
      const b = s.userData.baseScale || (s.userData.baseScale = s.scale.clone());
      s.userData.base0 = s.userData.base0 || b.clone();
      b.copy(s.userData.base0).multiplyScalar(Math.tan(camera.fov * Math.PI / 360) / Math.tan(25 * Math.PI / 180));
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

  const focusSun = (x, y, z, g) => { sun.target.position.set(x, y, z); sun.position.set(x + (120 + 120 * g) * 1.2, y + (200 - 140 * g) * 1.2, z + 140 * 1.2); };
  const peckT = at(/^peck/i, T0(14), T0(14) + 2.8);

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(16) - 0.3, 1.6);
    setGolden(gk);
    // sun focus follows the subject so shadows stay crisp
    let fy = 0;
    if (t >= T0(1) && t < T0(11)) fy = 120; else if (t >= T0(12)) fy = t < T0(15) ? 70 : 150;
    focusSun(0, fy, 0, gk);

    // twist + floors
    computeRots(twistK(t));
    const nf = floorsAt(t);
    poseTower(nf, t);
    poseScreens(t);
    TG.visible = t >= T0(1) && !(t >= T0(11) && t < T0(12));

    // sway: in rhythm on the plain box, almost nothing on the twist
    let sway = 0;
    if (t >= T0(3) && t < T0(4)) sway = 0.022 * prog(t, T0(3) + 0.3, 1.5) * Math.sin((t - T0(3)) * Math.PI * 2 / 1.1);
    if (t >= T0(7) && t < T0(8)) sway = 0.016 * (1 - prog(t, T0(7) + 0.2, 1.8)) * Math.sin((t - T0(7)) * Math.PI * 2 / 1.1) + 0.0015 * Math.sin(t * 7);
    TG.rotation.x = sway;

    // glass colour: normal / hot / lit floors at the finale
    const hot = t >= T0(12) && t < T0(14) ? prog(t, at(/^brutal/i, T0(12), T0(12) + 1.5) - 0.2, 0.8) * (1 - prog(t, T0(13) + 1.2, 1.6)) : 0;
    for (let i = 0; i < N; i++) {
      const lit = t >= T0(15) ? prog(t, T0(15) + 0.3 + i * 0.045, 0.3) * ((i * 37) % 9 < 7 ? 1 : 0.4) : 0;
      cTmp.copy(cGlass).lerp(cHot, hot * 0.8).lerp(cLit, lit * (1 - gk * 0.3)); glass.setColorAt(i, cTmp);
    }
    glass.instanceColor.needsUpdate = true;
    glassMat.emissive.set(t >= T0(15) ? 0x553300 : hot > 0 ? 0x661800 : 0x000000); glassMat.emissiveIntensity = t >= T0(15) ? 0.6 : hot * 0.9;

    // x-ray core (S8)
    const xr = t >= T0(8) && t < T0(9) + 0.3 ? prog(t, T0(8), 0.5) * (1 - prog(t, T0(9), 0.3)) : 0;
    for (const m of [slabMat, glassMat]) { if (m.transparent !== xr > 0) { m.transparent = xr > 0; m.needsUpdate = true; } m.depthWrite = xr < 0.5; }
    slabMat.opacity = 1 - 0.5 * xr; glassMat.opacity = 1 - 0.88 * xr;
    cols.visible = xr < 0.5;
    core.visible = xr > 0.02; core.scale.y = Math.max(1e-3, prog(t, T0(8) + 0.4, D(8) * 0.6, ease.out));
    coreMat.emissiveIntensity = 0.35 + 0.3 * Math.max(0, Math.sin((t - T0(8)) * 4));

    // columns highlighted while they matter (S9-S10)
    const colHi = t >= T0(9) && t < T0(11);
    colMat.color.set(colHi ? 0xff8a2a : 0xe7e1d6); colMat.emissive.set(colHi ? 0x662200 : 0x000000);

    // construction top (S9-S10)
    top.visible = t >= T0(9) && t < T0(11);
    if (top.visible) {
      const full = Math.floor(nf), ty = full * FH;
      top.position.set(0, ty, 0); top.rotation.y = rots[Math.min(N - 1, full)];
      const jp = ((t - T0(9)) % 0.5) / 0.5;
      jump.position.y = FH * 0.4 + lerp(-FH, 0, ease.out(clamp(jp * 2.2))) + FH * 0.6;
      workers.forEach((w, n) => { w.position.x = -10 + n * 3.4 + Math.sin(t * 2 + n) * 1.2; w.position.y = 0.7; });
      const sw = t * 0.7; liftBox.position.set(Math.cos(sw) * 20 - 3, 18 + Math.sin(t * 1.3) * 6, Math.sin(sw) * 20 - 3);
      cr.aim(liftBox.position.x, liftBox.position.y + 0.6, liftBox.position.z);
    }

    // views (S2) + view fan (S6)
    const vOn = t >= T0(2) && t < T0(3);
    vRed.opacity = vOn ? 0.75 * prog(t, T0(2) + 0.6, 0.5) : 0; vGreen.opacity = vOn ? 0.75 * prog(t, T0(2) + 1.7, 0.5) : 0;
    pSea.visible = pWall.visible = vOn;
    sight.forEach((r, n) => kit.growRod(r, vOn ? prog(t, T0(2) + 0.7 + n * 0.12, 0.5, ease.out) : 0));
    seaRays.forEach((r, n) => kit.growRod(r, vOn ? prog(t, T0(2) + 1.8 + n * 0.12, 0.5, ease.out) : 0));
    fanRays.forEach(f => kit.growRod(f.r, t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.2 + f.k * 0.07, 0.6, ease.out) : 0));

    // wind (S3 coherent, S7 scattered)
    const windOn = (t >= T0(3) && t < T0(4)) || (t >= T0(7) && t < T0(8));
    streaks.forEach((s, n) => {
      s.m.visible = windOn; if (!windOn) return;
      const x = -260 + ((s.x0 + t * 70) % 520);
      let z = s.z; if (x > -HALF - 10 && x < HALF + 30 && Math.abs(z) < 26) z = Math.sign(z || 1) * 26;
      s.m.position.set(x, s.y, z);
    });
    const coherent = t < T0(5);
    swirls.forEach((m, n) => {
      if (!windOn) { m.visible = false; return; }
      const per = 0.55, lane = n % 8, age0 = Math.floor(n / 8);
      let side, y, ph, sc;
      if (coherent) { side = (age0 % 2) ? 1 : -1; y = 110 + lane * 24; ph = 0; sc = 1; }
      else { side = ((n * 7) % 3) - 1; y = 100 + ((n * 53) % 190); ph = ((n * 0.37) % 1) * per * 6; sc = 0.55 + ((n * 13) % 5) * 0.08; }
      const tt = (t - T0(3) + ph + age0 * per) % (per * 6);
      m.visible = true;
      m.position.set(HALF + 6 + tt * 24, y, side * (14 + tt * 3) + (coherent ? 0 : Math.sin(n * 3.1) * 8));
      m.rotation.z = (side >= 0 ? 1 : -1) * t * 6 + n;
      const s = sc * (0.7 + tt * 0.35); m.scale.set(s, s, s);
    });

    // buyers face the sea on the empty plot, then mingle
    buyers.forEach((p, n) => { p.position.y = t < T0(1) && Math.sin(t * 6 + n) > 0.6 ? 0.25 : 0; });

    // flood beat (S11)
    const fOn = t >= T0(11) && t < T0(12);
    pit.visible = fOn; plug.visible = !fOn;
    const tF = at(/^flood/i, T0(11), T0(11) + 1.6), tP = at(/^patch/i, T0(11), T0(11) + 3.6);
    const fill = prog(t, tF - 0.3, 1.4, ease.out), drain = prog(t, tP + 0.5, D(11) - (tP - T0(11)) - 0.6, ease.inOut);
    const lvl = -PD + 0.3 + (PD - 8) * fill * (1 - drain);
    flood.visible = fOn && fill > 0.01 && (fill * (1 - drain)) > 0.01; flood.scale.y = Math.max(0.01, lvl + PD); flood.position.y = (lvl - PD) / 2;
    gush.visible = fOn && t > tF - 0.5 && t < tP + 0.2; gush.position.set(0, -2 - 7 * (1 - fill * 0.5), HOLE - 2); gush.scale.y = 4 + Math.sin(t * 20) * 0.5; gush.rotation.x = 0.5;
    breach.visible = !(fOn && t > tF - 0.6); crack.visible = fOn && t > tF - 0.6;
    patch.visible = fOn && t > tP; if (patch.visible) patch.scale.y = Math.max(0.01, prog(t, tP, 0.5, ease.back));
    pitWorkers.forEach((w, n) => {
      const run = prog(t, tF - 0.6 + n * 0.1, 1.5, ease.inOut);
      w.position.set(lerp(-14 + n * 4, HOLE - 2, run), lerp(-PD, 0.05, run * run), lerp(6 + (n % 2) * 4, -6 + (n % 3), run));
      if (run >= 1) w.position.set(HOLE + 3 + (n % 4) * 1.4, 0.05, -10 + n * 1.6);
    });
    excav.rotation.y = fOn ? Math.sin(t * 1.2) * 0.4 : 0;

    // balcony people only once the screens are on (facade close-ups)
    balcPeople.forEach((b, n) => { b.p.visible = t >= T0(12); });

    // Gus: screen gag (S14), final perch (S17)
    let gOn = false;
    if (t >= T0(14) - 0.05 && t < T0(15)) {
      gOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(14), 1.0, ease.out), pk = t > peckT - 0.3 ? Math.max(0, Math.sin((t - peckT) * 13)) : 0;
      gus.position.copy(gusHover).add(V3(gnx * (8 * (1 - k) - 0.7 * pk) + (1 - k) * 6, 0.3 * Math.sin(t * 9) + 6 * (1 - k), gnz * (8 * (1 - k) - 0.7 * pk)));
      gus.rotation.set(0, faceYaw(-gnx, -gnz), -0.35 * pk); gus.userData.flap(t, true);
    } else if (t >= T0(17) - 0.05) {
      gOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(17), 0.7, ease.out);
      gus.position.copy(perch).add(V3(-6 * (1 - k), 3 * (1 - k), 4 * (1 - k)));
      gus.rotation.set(0, faceYaw(-rnz, rnx) + 0.25 + (k >= 1 ? Math.sin(t * 3) * 0.12 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // camera-locked overlays last (camera must be at this frame's pose)
    dir.apply(t); camera.updateMatrixWorld();
    placeHud(t);
    bubSeed.visible = t >= peckT + 0.4 && t < T0(15); if (bubSeed.visible) pinBubble(bubSeed, t, peckT + 0.4, 0.12, 0.74, 6, 0.1);
    bubNext.visible = t >= T0(17) + 0.5; if (bubNext.visible) pinBubble(bubNext, t, T0(17) + 0.5, 0.07, -0.38, 8, 0.085);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- framing checks (raycast against the finished twisted tower) ----------------
  computeRots(1); poseTower(N, 99); poseScreens(99); scene.updateMatrixWorld(true);
  const occ = [slabs, glass, cols, scr]; crown.traverse(o => o.isMesh && occ.push(o));
  const ck = (n, a, b) => { if (!kit.isClear(occ, a, b, 1.5)) { const A = V3(...a), B = V3(...b), rc = new THREE.Raycaster(A, B.clone().sub(A).normalize(), 0, A.distanceTo(B) - 1.5); const h = rc.intersectObjects(occ, false)[0]; console.error('BLOCKED', n, h && (h.object === cols ? 'cols' : h.object === scr ? 'scr' : h.object === slabs ? 'slabs' : h.object === glass ? 'glass' : 'other'), h && h.distance.toFixed(1), A.distanceTo(B).toFixed(1)); } };
  for (const [d, y] of [[10, gYaw + 0.95], [6.5, gYaw + 0.7]]) ck('S14 gus ' + d, rayCam(gHead.toArray(), y, -0.05, -0.12, 0.66, d).pos, gHead.toArray());
  for (const [d, y] of [[27, pYaw - 0.6], [17, pYaw - 0.1]]) ck('S17 gus ' + d, rayCam(pHead.toArray(), y, -0.45, -0.12, -0.43, d).pos, pHead.toArray());

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const [s, [, , t0]] of hudSpec) if (t0 != null) sfx.push({ t: t0, type: 'pop' });
  sfx.push({ t: at(/^flood/i, T0(11), T0(11) + 1.6), type: 'thud' }, { t: at(/^patch/i, T0(11), T0(11) + 3.6), type: 'ding' }, { t: T0(7) + 1.8, type: 'ding' }, { t: peckT + 0.4, type: 'pop' });

  console.error(`cayan: ${scrSpots.length} screens, ${fanRays.length} view rays, ${blocks.length} city boxes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
