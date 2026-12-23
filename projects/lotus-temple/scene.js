// Lotus Temple (New Delhi) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { P, RINGS, petalPoint, petalGeo, dirOf, yawOf, rickshaw, bus, leafShape, panelTexture, stripeTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const PAL = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const at = (deg, r, y = 0) => { const [s, c] = dirOf(deg); return [s * r, y, c * r]; };
  renderer.localClippingEnabled = true;

  // ---------------- world: Delhi around a garden plot ----------------
  kit.plane(scene, [3000, 3000], PAL.ground, [0, -0.05, 0]);
  const lawn = new THREE.Mesh(new THREE.CircleGeometry(122, 48), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.9 })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.02; lawn.receiveShadow = true; scene.add(lawn);
  const pathMat = kit.mat(0xe9e1cf);
  for (let k = 0; k < 9; k++) {                        // nine garden paths, one per door
    const a = 20 + k * 40, g = new THREE.Group(); g.rotation.y = yawOf(a); scene.add(g);
    kit.box(g, [84, 0.12, 6], 0, [80, 0, 0], { material: pathMat });
  }
  // the podium (nine-sided) with a step ring
  const podium = new THREE.Mesh(new THREE.CylinderGeometry(36, 37, P, 9), kit.mat(0xf1ece2)); podium.position.y = P / 2; podium.rotation.y = Math.PI / 9; podium.castShadow = podium.receiveShadow = true; scene.add(podium);
  const step = new THREE.Mesh(new THREE.CylinderGeometry(39.5, 40.5, 1.4, 9), kit.mat(0xe3dccd)); step.position.y = 0.7; step.rotation.y = Math.PI / 9; step.receiveShadow = true; scene.add(step);

  // road along the south edge + city all around
  const RZ = 142;
  kit.box(scene, [1400, 0.1, 18], 0x5c6066, [0, 0, RZ]);
  for (let x = -680; x < 680; x += 9) kit.box(scene, [4, 0.12, 0.35], 0xf4f1ea, [x, 0, RZ], { });
  kit.box(scene, [1400, 0.3, 5], 0xcfc6b4, [0, 0, RZ - 11.5]);           // footpath (temple side)
  kit.box(scene, [1400, 0.3, 5], 0xcfc6b4, [0, 0, RZ + 11.5]);
  kit.city(scene, [-520, 160, 520, 520], { seed: 4, minH: 8, maxH: 38, cell: 22, fill: 0.85 });
  kit.city(scene, [-520, -520, 520, -175], { seed: 5, minH: 8, maxH: 42, cell: 22, fill: 0.8 });
  kit.city(scene, [-520, -175, -175, 125], { seed: 6, minH: 8, maxH: 34, cell: 22, fill: 0.8 });
  kit.city(scene, [175, -175, 520, 125], { seed: 7, minH: 8, maxH: 34, cell: 22, fill: 0.8 });
  const rT = rng(9);
  for (let i = 0; i < 150; i++) {                     // garden trees in a ring, kept off the paths
    const a = rT() * 360, r = 85 + rT() * 70;
    if (((a - 20) % 40 + 40) % 40 < 6 || ((a - 20) % 40 + 40) % 40 > 34) continue;
    const [x, , z] = at(a, r); if (z > RZ - 18 || Math.hypot(x - 105, z + 70) < 30) continue;
    kit.tree(scene, [x, 0, z], 1.4 + rT() * 1.2);
  }
  for (let x = -300; x < 300; x += 14) kit.tree(scene, [x + 3, 0, RZ - 16], 1.6);   // street trees

  // traffic: rickshaws, cars, buses on the road (loop along x)
  const traffic = [];
  const rC = rng(21);
  for (let n = 0; n < 34; n++) {
    const kind = n % 5 === 4 ? 'bus' : n % 2 ? 'rick' : 'car';
    const lane = [RZ - 5.5, RZ - 2, RZ + 2, RZ + 5.5][n % 4], dirn = lane < RZ ? 1 : -1;
    const g = kind === 'bus' ? bus(kit, scene, [0xd9483b, 0x3f9b6a][n % 2]) : kind === 'rick' ? rickshaw(kit, scene) : kit.car(scene, [0, 0, 0], PAL.cars[n % PAL.cars.length]);
    traffic.push({ g, lane, dirn, x0: rC() * 560, v: (kind === 'bus' ? 9 : 11) + rC() * 5 });
  }
  on(t => traffic.forEach(c => { const x = -280 + (((c.x0 + c.v * t) % 560) + 560) % 560; c.g.position.set(c.dirn > 0 ? x : -x, 0, c.lane); c.g.rotation.y = c.dirn > 0 ? 0 : Math.PI; }));
  // pedestrians on the footpath
  const peds = kit.crowd(scene, 70, [-120, RZ - 13, 120, RZ - 10], 0.3, 5);
  peds.forEach((p, n) => (p.userData.x0 = p.position.x));
  on(t => peds.forEach((p, n) => { const v = (n % 2 ? 1 : -1) * (1.3 + (n % 4) * 0.25); p.position.x = -120 + (((p.userData.x0 + 120 + v * t) % 240) + 240) % 240; p.position.y = 0.3 + Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // ---------------- S0: the empty plot with nine glowing door markers ----------------
  const markers = [];
  const markMat = kit.mat(0xff8a3d, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 0.6 });
  for (let k = 0; k < 9; k++) markers.push(kit.box(scene, [3, 7, 3], 0, at(20 + k * 40, 33, P), { material: markMat }));
  const outline = [];
  for (let k = 0; k < 9; k++) outline.push(kit.rod(scene, at(k * 40 + 0, 34.5, P + 0.2), at(k * 40 + 40, 34.5, P + 0.2), 0.45, 0, { material: markMat }));
  const lbl9 = kit.label(scene, '9 SIDES · 9 DOORS', [0, P + 16, 0], 11);

  // ---------------- S1-S4: naive nine-sided hall + dome ----------------
  const hallMat = kit.mat(0xc9c4bb, { unique: true, emissive: 0xff3a10, emissiveIntensity: 0 });
  const hall = new THREE.Group(); scene.add(hall); hall.position.y = P;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(26, 26, 16, 9), hallMat); drum.position.y = 8; drum.rotation.y = Math.PI / 9; drum.castShadow = drum.receiveShadow = true; hall.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(26, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), hallMat); dome.scale.y = 0.6; dome.position.y = 16; dome.castShadow = true; hall.add(dome);
  for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.rotation.y = yawOf(20 + k * 40); hall.add(g); kit.box(g, [1, 7, 5], 0x3a3f47, [25.8, 0, 0]); }
  const heat = [];                                      // heat shimmer rising from the dome
  const heatMat = kit.mat(0xff7a3d, { unique: true, transparent: true, opacity: 0.7, emissive: 0xff5a1a, emissiveIntensity: 0.8 });
  for (let n = 0; n < 26; n++) { const m = kit.box(scene, [0.5, 4, 0.5], 0, [0, 0, 0], { material: heatMat, center: true }); m.castShadow = false; heat.push(m); }
  const sweaty = kit.crowd(scene, 26, [-14, 30, 14, 35], P, 12);
  const hot = kit.bubble(scene, 'So hot…', [-3, P + 4.2, 32], 3.2);
  const hot2 = kit.bubble(scene, 'Oven!', [8, P + 4.2, 33], 2.8);

  // ---------------- petals: 27 in three rings of nine ----------------
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e4);       // concrete pour: keeps y <= constant
  const petals = [];
  const panelTex = panelTexture();
  const PINK = new THREE.Color(0xf3c3cc), GREY = new THREE.Color(0x9d9c97), MARBLE = new THREE.Color(0xf8f6f1);
  for (const [name, def] of Object.entries(RINGS)) {
    const geo = petalGeo(def);
    for (let k = 0; k < def.n; k++) {
      const deg = def.off + k * 40;
      const m = new THREE.MeshStandardMaterial({ color: PINK.clone(), map: panelTex, roughness: 0.55, side: THREE.DoubleSide, flatShading: true, clippingPlanes: [clip], clipShadows: true, transparent: false });
      const yaw = new THREE.Group(); yaw.rotation.y = yawOf(deg); scene.add(yaw);
      const base = def.spine(0)[0];
      const piv = new THREE.Group(); piv.position.set(base, P, 0); yaw.add(piv);       // pivot at the petal foot
      const mesh = new THREE.Mesh(geo, m); mesh.position.set(-base, -P, 0); mesh.castShadow = mesh.receiveShadow = true; piv.add(mesh);
      petals.push({ name, k, deg, def, yaw, piv, mesh, mat: m });
    }
  }
  const ring = n => petals.filter(p => p.name === n);
  const occluders = petals.map(p => p.mesh).concat([podium]);
  // crown: closed cap first, then the glass skylight
  const capMat = kit.mat(0xf3f0ea, { unique: true, transparent: true });
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.5, 4, 9), capMat); cap.position.y = P + 31; scene.add(cap);
  const glassMat = kit.mat(0x9fd6f5, { unique: true, transparent: true, opacity: 0.75, emissive: 0x9fdcff, emissiveIntensity: 0.6, roughness: 0.2 });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 6.7, 4.2, 9), glassMat); glass.position.y = P + 31; scene.add(glass);
  const starG = new THREE.Group(); starG.position.y = P + 33.2; scene.add(starG);       // nine-pointed star
  for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.rotation.y = k * Math.PI * 2 / 9; starG.add(g); kit.box(g, [0.35, 0.3, 3.6], 0xf2c14e, [0, 0, 1.8]); }
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff1b8, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 9, P + 30, 18, 1, true), shaftMat); shaft.position.y = P + 15; scene.add(shaft);
  const motes = [];
  for (let n = 0; n < 30; n++) motes.push(kit.box(scene, [0.18, 0.18, 0.18], 0xfff4c8, [0, 0, 0], { emissive: 0xfff4c8, emissiveIntensity: 1, center: true }));

  // doors under the entrance petals + interior hall (pews, people)
  const doors = [];
  for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.rotation.y = yawOf(20 + k * 40); scene.add(g); kit.box(g, [0.8, 5, 5], 0x3d342c, [30.6, P, 0]); doors.push(g); }
  const interior = new THREE.Group(); scene.add(interior);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(17, 9), kit.mat(0xe8e2d6)); floor.rotation.x = -Math.PI / 2; floor.position.y = P + 0.05; floor.receiveShadow = true; interior.add(floor);
  const seated = [];
  for (let k = 0; k < 9; k++) for (const r of [6.5, 9, 11.5]) {
    const a = k * 40, g = new THREE.Group(); g.rotation.y = yawOf(a); g.position.y = P; interior.add(g);
    kit.box(g, [0.6, 0.5, 4.2], 0x8a5a3a, [r, 0, 0]); kit.box(g, [0.2, 0.9, 4.2], 0x8a5a3a, [r + 0.35, 0, 0]);
    for (const z of [-1.3, 0, 1.3]) if (((k * 7 + r * 3 + z * 5) | 0) % 3) { const p = kit.person(g, [r + 0.1, -0.15, z], 0.85); seated.push(p); }
  }
  const dark = kit.bubble(scene, "Can't see!", [-6, P + 4.4, -6], 2.6);
  const dark2 = kit.bubble(scene, 'Lights?', [5, P + 4.2, -9], 2.4);

  // crowds streaming in from all nine sides (S7, S19)
  const walkers = [];
  for (let n = 0; n < 200; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), a: 20 + (n % 9) * 40 + ((n * 37) % 7 - 3) * 0.9, ph: (n * 0.137) % 1, v: 0.09 + (n % 5) * 0.008 });

  // ---------------- S8-S10: one petal on the drawing pad ----------------
  const DP = V3(105, 0, -70);
  const pad = kit.box(scene, [36, 0.6, 36], 0xdfe6ec, [DP.x, 0, DP.z]);
  const gridM = kit.mat(0xa9b7c4);
  for (let i = -3; i <= 3; i++) { kit.box(scene, [36, 0.05, 0.15], 0, [DP.x, 0.62, DP.z + i * 5], { material: gridM }); kit.box(scene, [0.15, 0.05, 36], 0, [DP.x + i * 5, 0.62, DP.z], { material: gridM }); }
  const demoDef = RINGS.middle;
  const demoMat = new THREE.MeshStandardMaterial({ color: 0xf3c3cc, map: panelTex, roughness: 0.7, side: THREE.DoubleSide, flatShading: true, transparent: true, opacity: 1 });
  const demo = new THREE.Group(); demo.position.copy(DP); demo.rotation.y = -Math.PI / 2; scene.add(demo);
  const demoMesh = new THREE.Mesh(petalGeo(demoDef, 22, 12), demoMat); demoMesh.castShadow = true;
  demoMesh.position.set(-25 * 0.6, -P * 0.6, 0); demoMesh.scale.setScalar(0.6); demo.add(demoMesh);
  // the petal re-centred: its foot at the pad centre
  const qMark = kit.label(scene, '?', [DP.x, 19, DP.z], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const prims = [];
  const primCols = [0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xe86a5c, 0x9b7fd1, 0x4f8fd6, 0xf2c14e, 0x6cc3a0];
  const primGeos = [new THREE.SphereGeometry(2.2, 14, 10), new THREE.CylinderGeometry(1.7, 1.7, 4.5, 14), new THREE.ConeGeometry(2, 4.5, 14), new THREE.TorusGeometry(2, 0.7, 8, 18)];
  for (let n = 0; n < 8; n++) {
    const u = 0.1 + n * 0.11, v = n % 2 ? 0.35 : -0.35, p = petalPoint(demoDef, u, v).multiplyScalar(0.6);
    const target = V3(p.x - 25 * 0.6 + 1.2, p.y - P * 0.6 + 0.2, p.z);
    const m = new THREE.Mesh(primGeos[n % 4], kit.mat(primCols[n], { unique: true, transparent: true, opacity: 0.92 })); m.castShadow = true; demo.add(m);
    prims.push({ m, target, from: V3((n % 3 - 1) * 30, 30 + n * 3, n % 2 ? 40 : -40) });
  }
  const lblEq = kit.label(scene, 'x² + y² + z² = r²', [DP.x - 4, 22, DP.z], 4);

  // ---------------- S11: timber formwork, workers, concrete pour ----------------
  const formMat = kit.mat(0xb07a45, { unique: true });
  const ribs = [];
  scene.updateMatrixWorld(true);
  for (const p of petals.filter(p => p.name !== 'entrance')) {
    for (const v of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const pts = [0, 0.25, 0.5, 0.75, 0.95].map(u => p.mesh.localToWorld(petalPoint(p.def, u, v).add(V3(0.5, 0, 0))));
      for (let i = 0; i < pts.length - 1; i++) ribs.push({ m: kit.rod(scene, pts[i].toArray(), pts[i + 1].toArray(), 0.22, 0, { material: formMat }), d: i * 0.12 + Math.abs(v) * 0.1 + (p.k % 3) * 0.05 });
    }
    for (const u of [0.2, 0.45, 0.7]) {
      const a = p.mesh.localToWorld(petalPoint(p.def, u, -0.95).add(V3(0.5, 0, 0))), b = p.mesh.localToWorld(petalPoint(p.def, u, 0.95).add(V3(0.5, 0, 0)));
      ribs.push({ m: kit.rod(scene, a.toArray(), b.toArray(), 0.2, 0, { material: formMat }), d: 0.3 + u * 0.5 });
    }
  }
  const scaffold = new THREE.Group(); scene.add(scaffold);
  for (const deg of [-20, 20, 60, 100]) for (let lv = 0; lv < 4; lv++) {
    const [x, , z] = at(deg, 29 - lv * 2);
    kit.box(scaffold, [5, 0.4, 3], 0xc09a5b, [x, P + 3 + lv * 5, z]);
    for (const [dx, dz] of [[-2.2, -1.2], [2.2, 1.2]]) kit.box(scaffold, [0.3, 5, 0.3], 0x777d84, [x + dx, P + lv * 5 - 1.6, z + dz]);
  }
  const workers = [];
  for (let n = 0; n < 14; n++) { const deg = [-20, 20, 60, 100][n % 4], lv = n % 4; const [x, , z] = at(deg, 29 - lv * 2); workers.push({ p: kit.person(scaffold, [x, P + 3.4 + lv * 5, z], 0.9), x, z, n }); }
  const lblHand = kit.label(scene, 'POURED BY HAND', [28, P + 30, 30], 4.5);
  const lblMarble = kit.label(scene, 'MARBLE FROM GREECE', [0, P + 44, 0], 6);
  const tiles = [];                                       // marble panels popping onto the shells
  for (const p of petals) for (const u of [0.15, 0.4, 0.65]) for (const v of [-0.5, 0, 0.5]) {
    const a = p.mesh.localToWorld(petalPoint(p.def, u, v).add(V3(0.35, 0, 0)));
    const m = kit.box(scene, [1.6, 1.6, 1.6], 0xffffff, a.toArray(), { center: true }); m.castShadow = false; m.visible = false;
    tiles.push({ m, p });
  }

  // ---------------- S15-S17: nine pools, breezes, chimney airflow ----------------
  const pools = [];
  const rimMat = kit.mat(0xf3efe6), waterMat = kit.mat(0x5fb3d8, { unique: true, roughness: 0.25, metalness: 0.1 });
  for (let k = 0; k < 9; k++) {
    const deg = k * 40, g = new THREE.Group(); g.rotation.y = yawOf(deg) + Math.PI / 2; const [x, , z] = at(deg, 50); g.position.set(x, 0, z); scene.add(g);
    const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(leafShape(34, 22), { depth: 1.0, bevelEnabled: false }), rimMat); rim.rotation.x = -Math.PI / 2; rim.receiveShadow = true; g.add(rim);
    const w = new THREE.Mesh(new THREE.ShapeGeometry(leafShape(31, 19)), waterMat); w.rotation.x = -Math.PI / 2; w.position.y = 1.05; w.receiveShadow = true; g.add(w);
    pools.push({ g, w, deg });
  }
  const breeze = [];
  const breezeMat = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.85, emissive: 0xffffff, emissiveIntensity: 0.4 });
  for (let n = 0; n < 54; n++) { const m = kit.box(scene, [0.3, 0.3, 5], 0, [0, 0, 0], { material: breezeMat, center: true }); m.castShadow = false; breeze.push({ m, deg: (n % 9) * 40 + ((n * 13) % 30) - 15, ph: (n * 0.161) % 1, y: 1.8 + (n % 3) * 0.8 }); }
  const lblCool = kit.label(scene, 'BREEZE + WATER', [0, P + 42, 0], 6);
  const air = [];
  const arrowGeo = new THREE.ConeGeometry(0.9, 3, 8);
  for (let n = 0; n < 72; n++) { const m = new THREE.Mesh(arrowGeo, new THREE.MeshStandardMaterial({ color: 0x3f8fff, emissive: 0x3f8fff, emissiveIntensity: 0.5 })); scene.add(m); air.push({ m, deg: (n % 9) * 40 + ((n * 7) % 20) - 10, ph: (n * 0.0731) % 1 }); }
  const lblIn = kit.label(scene, 'COOL IN', [at(30, 62)[0], 9, at(30, 62)[2]], 4.5, { color: '#9fd0ff' });
  const lblOut = kit.label(scene, 'HOT OUT', [0, P + 52, 0], 5, { color: '#ffb08a' });

  // ---------------- S18: Gus vs the birdbath ----------------
  const gus = kit.pigeon(scene, 1.6);
  const GP = V3(...at(0, 50, 0)).setY(1.05);            // pool on the road side
  const guard = kit.person(scene, [0, 0, 0], 1.1);
  const hat = kit.box(scene, [0.7, 0.25, 0.7], 0x3a5a8a, [0, 0, 0]);
  const noBath = kit.bubble(scene, 'Not a birdbath!', [0, 0, 0], 2.6);
  const drops = [];
  for (let n = 0; n < 22; n++) drops.push(kit.box(scene, [0.25, 0.25, 0.25], 0xcfefff, [0, 0, 0], { center: true }));

  // ---------------- finale labels ----------------
  const dimRod = kit.rod(scene, [-24, P, 24], [-24, P + 34, 24], 0.3, 0xff6b3d);
  const lbl34 = kit.label(scene, '34 m', [-18, P + 22, 26], 4.5);
  const lbl1300 = kit.label(scene, '1,300 SEATS', [16, P + 44, 0], 5.5);
  const title = kit.label(scene, 'LOTUS TEMPLE', [0, P + 50, 0], 11);
  const sub = kit.label(scene, 'New Delhi · 1986', [0, P + 42, 0], 5.5);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2);
  const l27 = kit.label(scene, '27 = 3 × 9', [0, P + 46, 0], 8);

  // Gus perch for the end: on top of the glass crown
  const perch = V3(0, P + 33.4, 0);

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  on(t => {
    const golden = prog(t, T0(20) - 0.2, 1.4);
    setGolden(golden);
    // interior darkness while the crown is closed (S13), daylight from the skylight (S14)
    const dk = t >= T0(13) && t < T0(15) ? 1 - prog(t, T0(14) + 0.6, 1.4) : 0;
    if (golden < 0.001) hemi.intensity = 1.5 - 0.95 * dk;
    sun.intensity = 2.6 - 1.5 * dk;
    focusSun(t >= T0(8) && t < T0(11) ? DP.x : 0, t >= T0(8) && t < T0(11) ? DP.z : 0);

    // S0 plot markers
    const plotOn = t < T0(1) + 1.2;
    markers.forEach((m, k) => { m.visible = plotOn; m.scale.y = Math.max(0.01, prog(t, 0.15 + k * 0.12, 0.4, ease.back) * (1 - prog(t, T0(1) + 0.4, 0.8))); });
    markMat.emissiveIntensity = 0.5 + 0.5 * Math.sin(t * 6);
    outline.forEach((o, k) => { o.visible = plotOn; kit.growRod(o, prog(t, 0.2 + k * 0.1, 0.35) * (1 - prog(t, T0(1) + 0.4, 0.8))); });
    vis(lbl9, t, 1.6, T0(1)); if (lbl9.visible) pop(lbl9, t, 1.6);

    // S1-S4 hall rise, heat, sink
    const hallOn = t >= T0(1) && t < T0(5);
    hall.visible = hallOn;
    const rise = prog(t, T0(1) + 0.15, 1.4, ease.out), sink = prog(t, T0(4) + 0.05, 0.75, ease.in);
    hall.scale.y = Math.max(0.01, rise * (1 - sink)); hall.position.y = P - sink * 2;
    hallMat.emissiveIntensity = t >= T0(2) ? 0.15 + 0.55 * prog(t, T0(2), 2.5) + 0.12 * Math.sin(t * 9) : 0;
    hallMat.color.setHex(t >= T0(2) ? 0xd29a80 : 0xc9c4bb);
    heat.forEach((h, n) => { h.visible = t >= T0(2) && t < T0(4) + 0.4; if (!h.visible) return; const u = ((t * 0.6 + n * 0.137) % 1); const [x, , z] = at(n * 47, 6 + (n % 5) * 3.6); h.position.set(x + Math.sin(t * 5 + n) * 1.2, P + 32 + u * 22, z); h.scale.y = 1 - Math.abs(u - 0.5); });
    sweaty.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4); p.position.y = P + Math.abs(Math.sin(t * 7 + n * 1.3)) * 0.35; p.rotation.z = Math.sin(t * 5 + n) * 0.12; });
    vis(hot, t, T0(3) + 0.3, T0(4)); if (hot.visible) pop(hot, t, T0(3) + 0.3);
    vis(hot2, t, T0(3) + 1.4, T0(4)); if (hot2.visible) pop(hot2, t, T0(3) + 1.4);

    // petals: sprout (S5 inner, S6 middle + entrance), curl out (S7)
    const pour = t >= T0(11) ? P - 1 + 42 * prog(t, T0(11) + 0.6, D(11) - 0.8, ease.inOut) : 1e4;
    clip.constant = t >= T0(11) && t < T0(12) ? pour : 1e4;
    petals.forEach((p, n) => {
      const ti = p.name === 'inner' ? T0(5) + 0.4 + p.k * 0.18 : p.name === 'middle' ? T0(6) + 0.3 + p.k * 0.1 : T0(6) + 1.0 + p.k * 0.1;
      const g = t < ti ? 0 : prog(t, ti, 0.7, ease.back);
      p.piv.visible = g > 0.001; p.piv.scale.set(Math.max(0.01, g), Math.max(0.01, g), Math.max(0.01, g));
      if (p.name === 'entrance') p.piv.rotation.z = lerp(0.75, 0, prog(t, T0(7) + 0.2 + p.k * 0.08, 1.3, ease.inOut));
      // colour: concept pink -> concrete grey (S11) -> marble (S12, panel by panel)
      const mk = prog(t, T0(12) + 0.4 + n * 0.06, 0.5);
      if (t < T0(11)) p.mat.color.copy(PINK); else p.mat.color.copy(GREY).lerp(MARBLE, mk);
      const xr = t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.5) * (1 - prog(t, T1(17) - 0.2, 0.3)) : 0;
      p.mat.transparent = xr > 0; p.mat.opacity = 1 - 0.78 * xr; p.mat.depthWrite = xr < 0.4;
    });
    const xrC = t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.5) : 0;
    capMat.opacity = 1 - 0.8 * xrC;
    // the crown: closed cap until S14, then glass
    const petalsUp = t >= T0(5) + 0.4;
    const glassK = prog(t, T0(14) + 0.5, 0.8);
    cap.visible = petalsUp && (t >= T0(12) || (t >= T0(11) && pour > P + 29)) && glassK < 0.99; capMat.opacity = Math.min(capMat.opacity, 1 - glassK);
    capMat.color.copy(t < T0(12) ? GREY : MARBLE);
    glass.visible = petalsUp && (t < T0(11) || glassK > 0.01) && !(t >= T0(11) && t < T0(14));
    starG.visible = glass.visible;
    shaftMat.opacity = t >= T0(14) && t < T0(15) ? 0.35 * prog(t, T0(14) + 0.7, 1.2) : 0; shaft.visible = shaftMat.opacity > 0.001;
    motes.forEach((m, n) => { m.visible = shaft.visible; const u = ((t * 0.15 + n * 0.033) % 1); m.position.set(Math.sin(n * 2.3) * (2 + u * 4), P + 30 - u * 28, Math.cos(n * 2.3) * (2 + u * 4)); });
    interior.visible = t >= T0(13) && t < T0(15);
    seated.forEach((s, n) => { s.rotation.z = Math.sin(t * 3 + n) * 0.06; });
    vis(dark, t, T0(13) + 0.4, T0(14) + 0.6); if (dark.visible) pop(dark, t, T0(13) + 0.4);
    vis(dark2, t, T0(13) + 1.1, T0(14) + 0.6); if (dark2.visible) pop(dark2, t, T0(13) + 1.1);
    vis(l27, t, T0(6) + 0.2, T0(7)); if (l27.visible) pop(l27, t, T0(6) + 0.2);

    // walkers: stream to the doors in S7 and during the finale
    const walkOn = (t >= T0(7) && t < T0(8)) || (t >= T0(19) && t < T0(22 - 1) + 10);
    walkers.forEach((w, n) => {
      w.p.visible = walkOn; if (!walkOn) return;
      const u = (w.ph + t * w.v) % 1, r = lerp(118, 30, u); const [x, , z] = at(w.a, r);
      const y = r < 40.5 ? (r < 37 ? P : lerp(0.3, P, (40.5 - r) / 3.5)) : 0.1;
      w.p.position.set(x, y + Math.abs(Math.sin(t * 9 + n)) * 0.12, z);
    });

    doors.forEach(d => (d.visible = t >= T0(7) && !(t >= T0(17) && t < T0(18))));
    // S8-S10 drawing pad petal
    const padOn = t >= T0(8) - 0.01 && t < T0(11);
    demo.visible = padOn; pad.visible = true;
    
    const wob = t < T0(10) ? Math.sin(t * 11) * 0.12 : 0;
    demoMesh.rotation.z = wob; demoMesh.scale.set(0.6 * (1 + Math.sin(t * 7) * 0.06 * (t < T0(10))), 0.6 * (1 + Math.sin(t * 9) * 0.05 * (t < T0(10))), 0.6);
    vis(qMark, t, T0(8) + 1.2, T0(10)); if (qMark.visible) { pop(qMark, t, T0(8) + 1.2); qMark.position.y = 19 + Math.sin(t * 6) * 0.6; }
    demoMat.opacity = t >= T0(10) ? 1 - 0.65 * prog(t, T0(10), 0.4) * (1 - prog(t, T1(10) - 0.9, 0.6)) : 1;
    demoMat.depthWrite = demoMat.opacity > 0.9;
    prims.forEach((q, n) => {
      const k = prog(t, T0(10) + 0.5 + n * 0.32, 0.8, ease.out);
      q.m.visible = padOn && t >= T0(10) + 0.5 + n * 0.32;
      q.m.position.copy(q.from).lerp(q.target, k); q.m.position.y += Math.sin(k * Math.PI) * 6;
      q.m.rotation.set(t * 2 * (1 - k) + n, t * 1.5 + n, 0);
      q.m.material.opacity = 0.92 * (1 - prog(t, T1(10) - 0.6, 0.5));
    });
    vis(lblEq, t, T0(10) + 2.0, T0(11)); if (lblEq.visible) pop(lblEq, t, T0(10) + 2.0);

    // S11 formwork + workers, S12 marble panels
    const fOn = t >= T0(11) && t < T0(12) + 0.8;
    ribs.forEach(r => { r.m.visible = fOn; if (fOn) kit.growRod(r.m, clamp(prog(t, T0(11) + r.d, 0.5) * (1 - prog(t, T0(12) + 0.2, 0.6)))); });
    scaffold.visible = fOn;
    workers.forEach(w => { w.p.position.x = w.x + Math.sin(t * 2.5 + w.n) * 1.6; w.p.position.y = P + 3.4 + (w.n % 4) * 5 + Math.abs(Math.sin(t * 8 + w.n)) * 0.15; });
    vis(lblHand, t, T0(11) + 0.5, T0(12)); if (lblHand.visible) pop(lblHand, t, T0(11) + 0.5);
    tiles.forEach((tl, n) => { const ta = T0(12) + 0.3 + (n / tiles.length) * 2.2; tl.m.visible = t >= ta && t < ta + 0.6 && t < T0(13); if (tl.m.visible) kit.popScale(tl.m, Math.sin(prog(t, ta, 0.6, ease.linear) * Math.PI)); });
    vis(lblMarble, t, T0(12) + 1.6, T0(13)); if (lblMarble.visible) pop(lblMarble, t, T0(12) + 1.6);

    // S16 pools fill + breezes; S17 airflow
    pools.forEach((pl, k) => { const ta = T0(16) + 0.2 + k * 0.12, f = prog(t, ta, 0.6, ease.back); pl.g.visible = t >= T0(15); pl.w.visible = t >= ta; pl.w.scale.set(Math.max(0.01, f), Math.max(0.01, f), 1); });
    waterMat.color.setHSL(0.55, 0.55, 0.6 + 0.04 * Math.sin(t * 3));
    breeze.forEach((b, n) => {
      b.m.visible = t >= T0(16) + 0.8 && t < T0(18); if (!b.m.visible) return;
      const u = (b.ph + t * 0.32) % 1, r = lerp(78, 36, u); const [x, , z] = at(b.deg, r);
      b.m.position.set(x, b.y + Math.sin(t * 4 + n) * 0.3, z); b.m.rotation.y = b.deg * Math.PI / 180; b.m.scale.z = 0.4 + Math.sin(u * Math.PI);
    });
    vis(lblCool, t, T0(16) + 1.6, T0(17)); if (lblCool.visible) pop(lblCool, t, T0(16) + 1.6);
    const aOn = t >= T0(17) + 0.3 && t < T0(18);
    air.forEach((a, n) => {
      a.m.visible = aOn; if (!aOn) return;
      const s = (a.ph + (t - T0(17)) * 0.28) % 1;
      let pos, dirv;
      if (s < 0.45) { const k = s / 0.45, r = lerp(66, 10, k); pos = V3(...at(a.deg, r, lerp(2, P + 2, k))); dirv = V3(...at(a.deg, -1, 0.1)); }
      else { const k = (s - 0.45) / 0.55, r = lerp(10, 1.5, Math.min(1, k * 1.6)); pos = V3(...at(a.deg, r, P + 2 + k * 50)); dirv = V3(0, 1, 0); }
      a.m.position.copy(pos); a.m.quaternion.setFromUnitVectors(V3(0, 1, 0), dirv.normalize());
      const hotK = clamp((s - 0.4) / 0.3); a.m.material.color.setRGB(lerp(0.25, 1, hotK), lerp(0.56, 0.35, hotK), lerp(1, 0.23, hotK)); a.m.material.emissive.copy(a.m.material.color);
    });
    vis(lblIn, t, T0(17) + 0.6, T0(18)); if (lblIn.visible) pop(lblIn, t, T0(17) + 0.6);
    vis(lblOut, t, T0(17) + 2.4, T0(18)); if (lblOut.visible) pop(lblOut, t, T0(17) + 2.4);

    // Gus: splashes in the pool (S18), perches on a petal tip (S21)
    let gusOn = false;
    if (t >= T0(18) && t < T0(19)) {
      gusOn = true; const k = prog(t, T0(18), 1.2, ease.out);
      gus.position.set(GP.x + lerp(-22, 1, k), GP.y - 0.35 + lerp(16, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 6)) * 0.3 : 0), GP.z + lerp(10, 2, k));
      gus.rotation.y = -0.3 + (k > 0.98 ? Math.sin(t * 4) * 0.5 : 0); gus.userData.flap(t, true);
    } else if (t >= T0(21) - 0.2) {
      gusOn = true; const k = prog(t, T0(21) - 0.2, 1.2, ease.out);
      gus.position.set(perch.x + lerp(-26, 0, k), perch.y + lerp(14, 0, k), perch.z + lerp(16, 0, k)); gus.rotation.y = -0.6 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    const splash = t >= T0(18) + 1.0 && t < T0(19);
    drops.forEach((d, n) => { d.visible = splash; if (!splash) return; const u = ((t - T0(18)) * 1.6 + n * 0.091) % 1; const a = n * 2.4; d.position.set(GP.x + 1 + Math.cos(a) * u * 3.5, GP.y + 0.3 + u * 5 - u * u * 6.5, GP.z + 2 + Math.sin(a) * u * 3.5); });
    const gk = prog(t, T0(18) + 1.2, 1.6, ease.inOut);
    guard.visible = hat.visible = t >= T0(18) && t < T0(19);
    guard.position.set(GP.x + lerp(14, 6.5, gk), 0.3, GP.z + 6 + Math.sin(t * 2) * 0.1); guard.position.y = 0.3 + Math.abs(Math.sin(t * 9)) * 0.12 * (gk < 1);
    hat.position.set(guard.position.x, guard.position.y + 1.95, guard.position.z);
    noBath.position.set(guard.position.x - 0.5, 2.9, guard.position.z);
    vis(noBath, t, T0(18) + 2.4, T0(19)); if (noBath.visible) pop(noBath, t, T0(18) + 2.4);

    // finale labels + titles
    const fin = t >= T0(19) && t < T0(20);
    dimRod.visible = fin; if (fin) kit.growRod(dimRod, prog(t, T0(19) + 0.6, 1.0, ease.out));
    vis(lbl34, t, T0(19) + 1.3, T0(20)); if (lbl34.visible) pop(lbl34, t, T0(19) + 1.3);
    vis(lbl1300, t, T0(19) + 2.6, T0(20)); if (lbl1300.visible) pop(lbl1300, t, T0(19) + 2.6);
    vis(title, t, T0(20) + 0.4, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.4);
    vis(sub, t, T0(20) + 0.9, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 0.9);
    next.position.set(perch.x + 0.6, perch.y + 2.4, perch.z + 0.6);
    vis(next, t, T0(21) + 0.9, 1e9); if (next.visible) pop(next, t, T0(21) + 0.9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.22, drift: 0.42 });
  const pc = perch;
  dir.add({ t0: 0, from: { pos: [-46, 2.6, RZ + 9], look: [-12, 2.5, RZ - 3] }, to: { pos: [22, 15, RZ - 6], look: [0, 6, 10] }, push: 0, drift: 0.25 })                                    // S0 road -> plot
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 82, radius2: 58, height: 10, height2: 30, a0: 0.3, a1: 1.6, lookY: 14 }, push: 0 })                                                   // S1 hall rises
    .add({ t0: T0(2), from: { pos: [44, 30, 64], look: [0, 22, 10] }, to: { pos: [20, 9, 54], look: [0, 7, 30] }, ease: ease.out, push: 0.05, drift: 1.0 })                                  // S2-3 heat, sweaty crowd
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 76, radius2: 46, height: 34, height2: 20, a0: -0.3, a1: 1.8, lookY: 14 }, push: 0 })                                                 // S4-5 dome sinks, petals sprout
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 74, radius2: 60, height: 66, height2: 44, a0: 2.1, a1: 3.7, lookY: 12 }, push: 0 })                                                  // S6 three rings
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 72, radius2: 50, height: 6, height2: 10, a0: -0.3, a1: 1.1, lookY: 10 }, push: 0 })                                                 // S7 doors, crowd
    .add({ t0: T0(8), orbit: { center: [DP.x, 0, DP.z], radius: 26, radius2: 17, height: 12, height2: 8, a0: 0.2, a1: 2.0, lookY: 7 }, push: 0 })                                             // S8-9 the squiggle petal
    .add({ t0: T0(10), orbit: { center: [DP.x, 0, DP.z], radius: 34, radius2: 24, height: 20, height2: 12, a0: 1.4, a1: -0.8, lookY: 9 }, push: 0 })                                         // S10 primitives
    .add({ t0: T0(11), from: { pos: [48, 10, 60], look: [12, 16, 14] }, to: { pos: [30, 22, 44], look: [6, 22, 6] }, drift: 0.7 })                                                          // S11 formwork
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 64, radius2: 50, height: 20, height2: 34, a0: -0.8, a1: 1.0, lookY: 16 }, push: 0 })                                                // S12 marble
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 12, radius2: 8, height: P + 3.2, height2: P + 2.4, a0: 0.2, a1: 2.0, lookY: P + 3 }, push: 0, drift: 0 })                           // S13 dark inside
    .add({ t0: T0(14), from: { pos: [9, P + 2.2, 6], look: [-6, P + 6, -4] }, to: { pos: [3, P + 2, 2], look: [0, P + 34, -0.5] }, ease: ease.inOut, push: 0, drift: 0.9 })                  // S14 tilt up to the skylight
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 92, radius2: 70, height: 9, height2: 7, a0: -3.2, a1: 1.3, lookY: 12 }, ease: k => 0.55 * k + 0.45 * ease.out(k), push: 0 })                                                 // S15-16 low over the pools
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 72, radius2: 62, height: 26, height2: 42, a0: 0.0, a1: 1.5, lookY: 20 }, push: 0 })                                                 // S17 chimney airflow
    .add({ t0: T0(18), from: { pos: [GP.x + 16, 9, GP.z + 26], look: [GP.x, 1.5, GP.z + 2] }, to: { pos: [GP.x + 7, 3.5, GP.z + 14], look: [GP.x + 2, 1.8, GP.z + 3] }, push: 0, drift: 0.9 }) // S18 Gus
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 95, radius2: 70, height: 44, height2: 28, a0: -0.8, a1: 0.9, lookY: 18 }, push: 0 })                                               // S19 finale crowds
    .add({ t0: T0(20), from: { pos: [-96, 26, 118], look: [0, 26, 0] }, to: { pos: [pc.x + 6, pc.y + 4.5, pc.z + 8], look: [pc.x, pc.y + 1.5, pc.z] }, ease: ease.inOut, push: 0, drift: 0.5 }); // S20-21 golden hero -> Gus on the crown

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const atW = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4), atW(/^27/), T0(9), T0(15), atW(/^34/), atW(/300/), T0(20) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(1) + 0.15, T0(3) + 0.3, T0(5) + 0.4, T0(6) + 0.2, T0(8) + 1.2, T0(10) + 2.0, T0(11) + 0.5, T0(12) + 1.6, T0(16) + 1.6, T0(17) + 0.6, T0(19) + 1.3, T0(19) + 2.6, T0(20) + 0.4, T0(21) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.8, type: 'thud' }, { t: T0(9), type: 'ding' }, { t: T0(14) + 0.6, type: 'ding' }, { t: T0(18) + 1.2, type: 'thud' }, { t: T0(18) + 2.4, type: 'pop' });

  console.error(`lotus: ${petals.length} petals, ${ribs.length} ribs, ${tiles.length} tiles`);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10 && o.material) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
