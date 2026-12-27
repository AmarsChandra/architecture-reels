// Salk Institute: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): ocean to the west (-x). Cliff edge at x = -80, mesa at y = 0, sea at y = -28.
// Lab block A centre (XC, 0, +31), its mirror twin B ends at (XC, 0, -31). Plaza between them: x -45..35, z -12..12.
// Water channel runs along z = 0 from the east end (x 33) to the west end (x -45), aimed at the equinox sunset.
import { withFollow, screenPlace, nearPlace, inst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wt = (re, i, fb = 0.8) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w)); return w ? w.s : T0(i) + fb; };

  const CONC = 0xcfc5b6, CONC_D = 0xb3a998, TEAK = 0x9a6a3f, TRAV = 0xeadfc8, GLASS = 0x86aeca;
  const PIPE_C = [0xe8402f, 0x3d7fd6, 0xf2c14e, 0x5cb85c, 0xf4f1ea, 0xa66bd1];

  // ---------------- world: sea, cliff, mesa ----------------
  kit.water(scene, [3600, 3000], [-900, -28, 0]);
  kit.plane(scene, [26, 1400], 0xe9d6a8, [-93, -27.7, 0]);                      // beach
  kit.box(scene, [3, 28.2, 1400], 0xc49a6c, [-81.5, -28.2, 0]);                    // cliff face
  const rC = rng(3);
  for (let z = -640; z < 640; z += 7 + rC() * 9) {
    const h = 6 + rC() * 20, w = 3 + rC() * 6;
    kit.box(scene, [w, h, 5 + rC() * 8], rC() < 0.5 ? 0xb88b5e : 0xd1a878, [-84.5 - w / 2 - rC() * 3, -28, z]);
  }
  kit.plane(scene, [900, 1400], 0xcdbb8c, [370, 0, 0]);                          // mesa top
  kit.plane(scene, [4, 1400], 0xb59b6e, [-74.5, 0.03, 0]);                       // clifftop path
  kit.plane(scene, [12, 1400], 0x5d6166, [90, 0.03, 0]);                         // coast road
  kit.city(scene, [130, -420, 520, 420], { seed: 21, minH: 6, maxH: 22, cell: 26, fill: 0.7 });
  const rT = rng(9);
  for (let n = 0; n < 160; n++) {
    const x = -64 + rT() * 184, z = -400 + rT() * 800;
    if (x > -55 && x < 50 && Math.abs(z) < 50) continue;                         // keep the campus clear
    if (Math.abs(x - 90) < 9) continue;
    kit.tree(scene, [x, 0, z], 1.4 + rT() * 1.4);
  }
  // scrub bushes texture the mesa (instanced)
  {
    const rb = rng(55), list = [];
    while (list.length < 1800) { const x = -78 + rb() * 200, z = -220 + rb() * 440; if (x > -50 && x < 40 && Math.abs(z) < 45) continue; if (Math.abs(x - 90) < 8 || Math.abs(x + 74.5) < 3) continue; list.push([x, z, 0.5 + rb() * 0.9]); }
    const bush = inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff, { unique: true }), list.length);
    const o = new THREE.Object3D(), c = new THREE.Color();
    list.forEach(([x, z, sc], i) => { o.position.set(x, sc * 0.35, z); o.scale.set(sc * 1.3, sc * 0.7, sc * 1.2); o.updateMatrix(); bush.setMatrixAt(i, o.matrix); bush.setColorAt(i, c.setHex([0x7e9a52, 0x9aa865, 0x6b8a4a, 0xa89a6a][i % 4])); });
  }
  // fence + palms + walkers along the clifftop path (hook)
  const fenceMat = kit.mat(0x7a5a3a);
  for (let z = -300; z < 60; z += 2.2) kit.box(scene, [0.22, 1.2, 0.22], 0, [-78.2, 0, z], { material: fenceMat });
  for (const y of [0.55, 1.05]) kit.box(scene, [0.1, 0.1, 360], 0, [-78.2, y, -120], { material: fenceMat });
  {
    const trunkGeo = new THREE.CylinderGeometry(0.25, 0.4, 1, 6); trunkGeo.translate(0, 0.5, 0);
    const leafGeo = new THREE.BoxGeometry(3.6, 0.14, 1.0); leafGeo.translate(1.8, 0, 0);
    const list = []; for (let z = -300; z < 40; z += 8.5) if (Math.abs(z) > 16) list.push([-71 + (Math.round(z) % 3) * 0.5, z, 7 + ((z * 7) % 3), z * 0.37]);
    const trunks = inst(scene, trunkGeo, kit.mat(0x9a7b58), list.length), leaves = inst(scene, leafGeo, kit.mat(0x5f9e47), list.length * 7);
    const o = new THREE.Object3D(), m = new THREE.Matrix4(), r = new THREE.Matrix4();
    list.forEach(([x, z, h, rot], i) => {
      o.position.set(x, 0, z); o.scale.set(1, h, 1); o.updateMatrix(); trunks.setMatrixAt(i, o.matrix);
      for (let j = 0; j < 7; j++) { m.makeTranslation(x, h, z); r.makeRotationY(rot + j / 7 * Math.PI * 2); m.multiply(r); r.makeRotationZ(-0.35 - (j % 2) * 0.25); m.multiply(r); leaves.setMatrixAt(i * 7 + j, m); }
    });
  }
  const pathWalkers = [];
  for (let n = 0; n < 26; n++) pathWalkers.push({ p: kit.person(scene, [0, 0, 0]), x: -73.2 + (n % 2) * 1.0, z0: -300 + n * 13, v: n % 2 ? -1.3 : 1.4 });
  on(t => pathWalkers.forEach((w, n) => { const z = -300 + (((w.z0 + 300) + w.v * t) % 360 + 360) % 360; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.06, z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }));

  // waves + surfers
  const foamMat = kit.mat(0xf6fbff, { roughness: 0.6 });
  const waves = []; for (let n = 0; n < 36; n++) waves.push(kit.box(scene, [1.6, 0.25, 30 + (n % 4) * 8], 0, [0, -27.9, -540 + n * 30], { material: foamMat }));
  on(t => waves.forEach((w, n) => { const ph = ((t * 0.35 + n * 0.37) % 1); w.position.x = -134 + ph * 30; w.scale.x = 1 + ph * 1.5; }));
  const surfers = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.4, 0.15, 0.6], [0xff6b3d, 0xf2c14e, 0x4f8fd6][n % 3], [0, 0, 0]);
    kit.person(g, [0, 0.15, 0], 1);
    surfers.push({ g, z0: -260 + n * 31, v: n % 2 ? 3 : -2.5, x: -112 - (n % 3) * 7 });
  }
  on(t => surfers.forEach((s, n) => { s.g.position.set(s.x + Math.sin(t * 1.3 + n) * 2, -27.8 + Math.abs(Math.sin(t * 2 + n)) * 0.4, -280 + (((s.z0 + 280) + s.v * t) % 300 + 300) % 300); s.g.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // paragliders off the cliff
  const gliders = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    const col = [0xff6b3d, 0xf2c14e, 0x4f8fd6, 0xe86a5c, 0x6cc3a0, 0x9b7fd1][n];
    for (let k = -1; k <= 1; k++) { const s = kit.box(g, [1.7, 0.22, 3], col, [0, 4.2 - Math.abs(k) * 0.5, k * 2.8]); s.rotation.x = k * 0.32; }
    kit.person(g, [0, 0, 0], 1);
    kit.rod(g, [0, 1.5, 0], [0, 4, 3.8], 0.03, 0x333333); kit.rod(g, [0, 1.5, 0], [0, 4, -3.8], 0.03, 0x333333);
    gliders.push(g);
  }
  on(t => gliders.forEach((g, n) => { const a = t * (0.18 + n * 0.02) + n * 1.1, cz = -60 - n * 26; g.position.set(-100 + Math.cos(a) * 16, 22 + n * 4 + Math.sin(a * 1.7) * 2, cz + Math.sin(a) * 22); g.rotation.y = -a; g.rotation.z = 0.15; }));
  // cars on the coast road
  const cars = []; for (let n = 0; n < 18; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), lane: n % 2, z0: n * 37 });
  on(t => cars.forEach(c => { const v = c.lane ? -13 : 15; const z = -330 + (((c.z0 + v * t) % 660) + 660) % 660; c.c.position.set(c.lane ? 92.5 : 87.5, 0, z); c.c.rotation.y = c.lane ? Math.PI / 2 : -Math.PI / 2; }));

  // ---------------- lab blocks ----------------
  const XC = -2.5, LX = 75, WZ = 20, HL = 4.0, HP = 2.75, NH = 4.4, CAV = 0.8, PER = HL + HP;
  const whiteMat = kit.mat(0xf7f7f2), hatMat = kit.mat(0xf2b632), vestMat = kit.mat(0xff7a2b);
  const scientist = (parent, p, s = 1) => { const g = kit.person(parent, p, s); g.children[0].material = whiteMat; return g; };
  const worker = (parent, p, s = 1) => { const g = kit.person(parent, p, s); g.children[0].material = vestMat; g.children[1].material = hatMat; return g; };
  const scaler = (parent, y = 0) => { const g = new THREE.Group(); g.position.y = y; parent.add(g); return g; };
  const pipeMats = PIPE_C.map(c => kit.mat(c, { roughness: 0.5 }));
  const ductMat = kit.mat(0xaeb6bd, { metalness: 0.3, roughness: 0.5 });
  const concMat = kit.mat(CONC), glassMat = kit.mat(GLASS, { roughness: 0.25 });

  function makeBlock(out, seed) {
    const r = rng(seed);
    const g = new THREE.Group(); scene.add(g);
    const fade = kit.mat(CONC, { unique: true, transparent: true });
    const fadeG = kit.mat(GLASS, { unique: true, transparent: true, roughness: 0.25 });
    const labs = [], pipes = [];
    for (let i = 0; i < 3; i++) {
      const L = { g: new THREE.Group(), cols: [], benches: [], scis: [], machines: [] }; g.add(L.g);
      L.body = scaler(L.g);                                                      // pops in during S1
      kit.box(L.body, [LX, 0.4, WZ], CONC_D, [0, 0, 0]);
      for (let k = 0; k < 14; k++) for (const s of [-1, 1]) {
        const b = kit.box(L.body, [1.0, 0.95, 6.5], 0xe4e7ea, [-32.5 + k * 5, 0.4, s * 5.6]); L.benches.push(b);
        if (r() < 0.55) L.machines.push(kit.box(L.body, [0.8, 0.5 + r() * 0.5, 0.9], [0x6d8ea8, 0xe86a5c, 0x3a3f47, 0xf2c14e][Math.floor(r() * 4)], [-32.5 + k * 5, 1.35, s * (3.5 + r() * 4)], { unique: true }));
      }
      for (let n = 0; n < 10; n++) L.scis.push(scientist(L.body, [-34 + n * 7.3 + r() * 2, 0.4, (n % 2 ? 1 : -1) * (1.2 + r() * 0.8)]));
      // facades: outer side fades for x-ray shots, inner (courtyard) side stays solid
      kit.box(L.body, [LX, 3.0, 0.15], 0, [0, 0.55, out * 10], { material: fadeG });
      kit.box(L.body, [LX, 3.0, 0.15], 0, [0, 0.55, -out * 10], { material: glassMat });
      for (let x = -35; x <= 35; x += 5) { kit.box(L.body, [0.4, 3.6, 0.6], 0, [x, 0.4, out * 10.1], { material: fade }); kit.box(L.body, [0.4, 3.6, 0.6], 0, [x, 0.4, -out * 10.1], { material: concMat }); }
      kit.box(L.body, [0.6, 3.6, WZ], 0, [-37.5, 0.4, 0], { material: fade });
      kit.box(L.body, [0.6, 3.6, WZ], 0, [37.5, 0.4, 0], { material: concMat });
      // columns (S6) on a 7.5 m grid
      for (let k = 0; k < 9; k++) for (const z of [-6, 0, 6]) {
        const cg = scaler(L.body, 0.4); kit.box(cg, [0.7, 3.6, 0.7], 0x9d9486, [-30 + k * 7.5, 0, z], { unique: true }); cg.visible = false; L.cols.push(cg);
      }
      // ceiling strips (naive version); pivot at one edge so they can swing down
      L.strips = [];
      for (let k = 0; k < 25; k++) { const pv = new THREE.Group(); pv.position.set(-37.5 + k * 3, 3.6, 0); L.body.add(pv); kit.box(pv, [2.95, 0.1, WZ - 0.4], 0xf1efe8, [1.5, -0.1, 0]); L.strips.push(pv); }
      labs.push(L);

      const Q = { g: new THREE.Group(), pipes: [], ducts: [], trusses: [], workers: [] }; g.add(Q.g);
      Q.body = scaler(Q.g);
      Q.slab = kit.box(Q.body, [LX, 0.25, WZ], CONC_D, [0, 0, 0]);
      Q.bandO = scaler(Q.body); kit.box(Q.bandO, [LX, HP, 0.3], 0, [0, 0, out * 10.05], { material: fade });
      Q.bandI = scaler(Q.body); kit.box(Q.bandI, [LX, HP, 0.3], 0, [0, 0, -out * 10.05], { material: concMat });
      Q.endW = scaler(Q.body); kit.box(Q.endW, [0.6, HP, WZ], 0, [-37.5, 0, 0], { material: fade }); kit.box(Q.endW, [0.6, HP, WZ], 0, [37.5, 0, 0], { material: concMat });
      const OPEN = [0, 1, 2, 5, 6, 7].filter(j => j !== (out > 0 ? 7 : 0)).map(j => -8.75 + 2.5 * j);
      OPEN.forEach((z, j) => [0, 1].forEach(lv => { const m = kit.rod(Q.body, [-37.2, 0, z], [37.2, 0, z], 0.16, 0, { material: pipeMats[(j * 2 + lv) % 6] }); m.userData.lv = lv; m.userData.z = z; Q.pipes.push(m); }));
      for (const z of [-1.25, 1.25]) Q.ducts.push(kit.box(Q.body, [LX - 0.6, 0.35, 1.0], 0, [0, 0, z], { material: ductMat }));
      for (let k = 0; k < 12; k++) {
        const tg = scaler(Q.body); tg.position.x = -34.375 + k * 6.25;
        kit.box(tg, [0.45, 0.4, WZ], CONC, [0, 0.25, 0]); kit.box(tg, [0.45, 0.4, WZ], CONC, [0, HP - 0.4, 0]);
        for (let j = 0; j <= 8; j++) kit.box(tg, [0.45, HP - 1.05, 0.4], CONC, [0, 0.65, -10 + j * 2.5]);
        tg.visible = false; Q.trusses.push(tg);
      }
      for (let n = 0; n < 7; n++) { const w = worker(Q.body, [0, 0.25, n % 2 ? out * 8.75 : -1.25], 0.95); w.userData.x0 = -34 + n * 10.5; w.userData.v = n % 2 ? 1.6 : -1.4; w.visible = false; Q.workers.push(w); }
      pipes.push(Q);
    }
    const roof = scaler(g); kit.box(roof, [LX + 0.6, 0.6, WZ + 0.6], CONC, [0, 0, 0]);
    for (let k = 0; k < 6; k++) kit.box(roof, [4, 1.6, 3], CONC_D, [-30 + k * 12, 0.6, (k % 2 ? 4 : -4)]);
    return { g, out, labs, pipes, roof, fade, fadeG };
  }
  const A = makeBlock(1, 41), B = makeBlock(-1, 42);
  A.g.position.set(XC, 0, 31); B.g.position.set(XC, 0, -31);

  // pose a block: rise (per floor 0..1), split 0..1, trusses 0..1, x-ray 0..1
  function poseBlock(b, t, { rise = [1, 1, 1, 1], split = 1, truss = 1, xray = 0, workersOn = true }) {
    b.labs.forEach((L, i) => {
      L.g.position.y = lerp(i * NH, i * PER, split);
      L.body.scale.y = Math.max(0.001, rise[i]); L.g.visible = rise[i] > 0.001;
      L.strips.forEach(s => (s.visible = split < 0.5));
    });
    b.pipes.forEach((Q, i) => {
      Q.g.position.y = lerp(i * NH + 3.6, i * PER + HL, split);
      Q.g.visible = rise[i] > 0.9;
      const h = lerp(CAV, HP, split) / HP;
      [Q.bandO, Q.bandI, Q.endW].forEach(o => (o.scale.y = h));
      Q.slab.visible = split > 0.5;
      Q.pipes.forEach(m => (m.position.y = lerp(m.userData.lv ? 0.55 : 0.28, m.userData.lv ? 1.65 : 0.95, split)));
      Q.ducts.forEach(d => (d.position.y = lerp(0.2, 1.95, split) + 0.175));
      Q.trusses.forEach((tg, k) => { const s = clamp(truss * 1.6 - (k / 12) * 0.6); tg.visible = s > 0.001; tg.scale.y = Math.max(0.001, s); });
      Q.workers.forEach(w => (w.visible = workersOn && split > 0.9));
    });
    b.roof.position.y = lerp(3 * NH * Math.min(1, rise[3]), 3 * PER, split); b.roof.visible = rise[3] > 0.01;
    b.fade.opacity = 1 - 0.9 * xray; b.fadeG.opacity = 1 - 0.9 * xray; b.fade.depthWrite = b.fadeG.depthWrite = xray < 0.5;
  }

  // ghost outline (hook)
  const ghost = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(LX, 13.2, WZ)), new THREE.LineBasicMaterial({ color: 0xffffff }));
  ghost.position.set(XC, 6.6, 31); scene.add(ghost);

  // S3 ladders + workers under the ceiling
  const ladderG = new THREE.Group(); A.labs[0].body.add(ladderG);
  const ladderWorkers = [];
  for (const x of [-27, -18, -9]) {
    kit.rod(ladderG, [x - 0.4, 0.4, 3], [x - 0.4, 3.0, 3.6], 0.05, 0x8e959c); kit.rod(ladderG, [x + 0.4, 0.4, 3], [x + 0.4, 3.0, 3.6], 0.05, 0x8e959c);
    for (let k = 1; k < 6; k++) kit.box(ladderG, [0.85, 0.05, 0.08], 0x8e959c, [x, 0.4 + k * 0.45, 3 + k * 0.1]);
    ladderWorkers.push(worker(ladderG, [x, 1.5, 3.25]));
  }
  ladderG.visible = false;
  // S5 new pipe being run by a worker (pipe floor 0 of A)
  const newPipe = kit.rod(A.pipes[0].body, [-36, 1.3, 6.25], [36, 1.3, 6.25], 0.2, 0, { material: kit.mat(0x39d98a, { unique: true, emissive: 0x39d98a, emissiveIntensity: 0.4 }) });
  const runner = worker(A.pipes[0].body, [0, 0.25, 8.75], 0.95);
  const dim9 = new THREE.Group(); A.g.add(dim9);
  kit.rod(dim9, [0, 0, 0], [0, HP, 0], 0.07, 0xffffff); kit.box(dim9, [1.2, 0.08, 0.08], 0xffffff, [0, -0.04, 0]); kit.box(dim9, [1.2, 0.08, 0.08], 0xffffff, [0, HP - 0.04, 0]);
  dim9.position.set(-2, HL, 10.8);
  // S6 cart that bumps a column (lab floor 1 of A)
  const cart = new THREE.Group(); A.labs[1].body.add(cart);
  kit.box(cart, [1.6, 0.9, 0.9], 0xdfe3e6, [0, 0.55, 0]); kit.box(cart, [0.5, 0.5, 0.5], 0xe86a5c, [0.2, 1.45, 0]);
  const cartSci = scientist(cart, [-1.3, 0, 0]);
  const hitCol = A.labs[1].cols.find(c => Math.abs(c.children[0].position.x + 15) < 0.1 && Math.abs(c.children[0].position.z) < 0.1);
  // S8 dimension across a truss (pipe floor 2 of A, first truss)
  const dim65 = new THREE.Group(); A.pipes[2].body.add(dim65);
  kit.rod(dim65, [0, 0, -10], [0, 0, 10], 0.08, 0xffffff); kit.box(dim65, [0.1, 0.9, 0.1], 0xffffff, [0, 0, -9.95]); kit.box(dim65, [0.1, 0.9, 0.1], 0xffffff, [0, 0, 9.95]);
  dim65.position.set(3.8, 0.45, 0);
  // S10 noise rings around the machines of lab floor 0
  const ringMat = kit.mat(0xffffff, { unique: true, transparent: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const rings = []; for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 32), ringMat); m.rotation.y = Math.PI / 2; A.labs[0].body.add(m); rings.push(m); }
  const sciMain = A.labs[0].scis[4], sciMainP = sciMain.position.clone();

  // ---------------- study towers + bridges ----------------
  const TX = [-34, -20, -6, 8, 22];
  const towers = [];
  for (const s of [1, -1]) for (const x of TX) {
    const g = new THREE.Group(); g.position.set(x, 0, s * 16.6); scene.add(g);
    const body = scaler(g);
    kit.box(body, [4.4, 3 * PER + 1.0, 4.4], 0, [0, 0, 0], { material: concMat });
    const panels = [];
    for (let i = 0; i < 3; i++) {
      const pv = new THREE.Group(); pv.position.set(0, i * PER + HL + 0.2, -s * 2.2); body.add(pv);
      kit.box(pv, [3.8, 2.4, 0.25], TEAK, [0, 0, -s * 0.2]);
      kit.box(pv, [2.6, 1.6, 0.1], GLASS, [-0.2, 0.45, -s * 0.36], { roughness: 0.2 });
      panels.push(pv);
    }
    const bridges = [];
    for (let i = 0; i < 3; i++) { const bg = new THREE.Group(); bg.position.set(0, i * PER + HL, s * 2.2); g.add(bg); kit.box(bg, [1.8, 0.35, 2.4], CONC, [0, 0, s * 1.2]); kit.box(bg, [1.8, 1.0, 0.1], CONC_D, [0, 0.35, s * 1.2]).scale.z = 1; bridges.push(bg); }
    towers.push({ g, body, panels, bridges, s, x });
  }

  // ---------------- plaza: trees, travertine, channel ----------------
  const plazaDirt = kit.plane(scene, [80, 24], 0xbfa57c, [-5, 0.02, 0]);
  const pTrees = []; for (let k = 0; k < 9; k++) for (const z of [-7, 0, 7]) pTrees.push(kit.tree(scene, [-40 + k * 9.2, 0, z], 1.5));
  const NI = 40, NJ = 12, tiles = inst(scene, new THREE.BoxGeometry(1.92, 0.2, 1.92), kit.mat(0xffffff, { unique: true }), NI * NJ);
  const tileCol = new THREE.Color(), rTl = rng(77);
  for (let k = 0; k < NI * NJ; k++) tiles.setColorAt(k, tileCol.setHex(TRAV).offsetHSL(0, 0, (rTl() - 0.5) * 0.06));
  const tmpO = new THREE.Object3D();
  const setTiles = t => {
    for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
      const ta = T0(14) + 0.2 + ((NI - 1 - i) / NI) * 1.5 + (j % 2) * 0.05, k = prog(t, ta, 0.45, ease.out);
      tmpO.position.set(-44 + i * 2, 0.1 + (1 - k) * 2.5, -11 + j * 2); tmpO.scale.setScalar(Math.max(0.001, k)); tmpO.updateMatrix(); tiles.setMatrixAt(i * NJ + j, tmpO.matrix);
    }
    tiles.instanceMatrix.needsUpdate = true;
  };
  const CH0 = 33, CHL = 78;
  const chanMat = kit.mat(0x5fb7e0, { unique: true, roughness: 0.2, emissive: 0x2c86b8, emissiveIntensity: 0.35 });
  const chan = new THREE.Group(); chan.position.set(CH0, 0, 0); scene.add(chan);
  kit.box(chan, [1, 0.1, 0.4], 0, [-0.5, 0.06, 0], { material: chanMat });
  kit.box(scene, [2.2, 0.45, 2.2], TRAV, [34.5, 0, 0]);                          // source basin
  const cascade = new THREE.Group(); scene.add(cascade);
  for (let k = 0; k < 4; k++) kit.box(cascade, [2, 0.3, 3 + k], k % 2 ? TRAV : 0xdccfb5, [-46 - k * 2, -0.3 - k * 0.6, 0]);
  kit.box(cascade, [6, 0.2, 8], 0x5fb7e0, [-55, -2.6, 0], { roughness: 0.2 });
  const dashMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.5 });
  const dashes = []; for (let n = 0; n < 26; n++) dashes.push(kit.box(scene, [0.9, 0.04, 0.16], 0, [0, 0.13, 0], { material: dashMat }));
  const plazaWalkers = []; const rW = rng(31);
  for (let n = 0; n < 26; n++) plazaWalkers.push({ p: kit.person(scene, [0, 0, 0]), z: 1.6 + rW() * 9, x0: rW() * 76, v: (rW() < 0.5 ? -1 : 1) * (1.1 + rW() * 0.6) });

  const endWalkers = []; for (let n = 0; n < 26; n++) endWalkers.push({ p: kit.person(scene, [0, 0, 0]), z: 1.4 + (n % 5) * 1.3, x0: n * 3.1, v: (n % 2 ? -1 : 1) * (1.7 + (n % 3) * 0.4) });
  const gullMat = kit.mat(0xffffff);
  const gulls = []; for (let n = 0; n < 7; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.9, 0.3, 0.3], 0, [0, 0, 0], { material: gullMat }); const wl = []; for (const sd of [1, -1]) { const pv = new THREE.Group(); pv.position.z = sd * 0.15; g.add(pv); kit.box(pv, [0.5, 0.06, 1.1], 0, [0, 0, sd * 0.55], { material: gullMat }); pv.userData.sd = sd; wl.push(pv); } gulls.push({ g, wl }); }
  on(t => {
    endWalkers.forEach((w, n) => { w.p.visible = t >= T0(18); const x = -48 + (((w.x0) + w.v * t) % 40 + 40) % 40; w.p.position.set(x, 0.2 + Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z); w.p.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
    gulls.forEach((g, n) => { const x = -70 + (((n * 23 + t * (7 + n)) % 90) + 90) % 90; g.g.position.set(x, (t >= T0(19) ? 4.5 : 9) + n * 1.1 + Math.sin(t * 2 + n) * 0.6, (t >= T0(19) ? 5 : 12) + n * 2.5); g.wl.forEach(p => (p.rotation.x = Math.sin(t * 14 + n) * 0.7 * p.userData.sd)); });
  });
  // sun disc for the equinox sunset
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(48, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffb347, fog: false }));
  sunDisc.position.set(-950, 60, 0); scene.add(sunDisc);

  // ---------------- Gus ----------------
  const GS = 1.6;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const GG = V3(-8, 0.2, -0.24 * GS);                                            // gag spot: left foot in the channel
  const GE = V3(-30, 0.2, -1.6);                                                 // end spot, beside the channel
  const drops = []; for (let n = 0; n < 8; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), chanMat); scene.add(d); drops.push(d); }

  // ---------------- overlays ----------------
  const Lb = {
    pipes: kit.label(scene, 'PIPES · DUCTS · WIRES', [0, 0, 0], 1),
    ft9: kit.label(scene, '9 FT', [0, 0, 0], 1),
    cols: kit.label(scene, 'COLUMNS EVERYWHERE', [0, 0, 0], 1),
    truss: kit.label(scene, 'OPEN TRUSSES', [0, 0, 0], 1),
    ft65: kit.label(scene, '65 FT', [0, 0, 0], 1),
    zero: kit.label(scene, '0 COLUMNS', [0, 0, 0], 1),
    twin: kit.label(scene, 'MIRROR TWIN', [0, 0, 0], 1),
    stud: kit.label(scene, 'QUIET STUDIES', [0, 0, 0], 1),
    view: kit.label(scene, 'OCEAN VIEW', [0, 0, 0], 1),
    stone: kit.label(scene, 'JUST STONE', [0, 0, 0], 1),
    eq: kit.label(scene, 'EQUINOX SUNSET', [0, 0, 0], 1),
    title: kit.label(scene, 'SALK INSTITUTE', [0, 0, 0], 1),
    sub: kit.label(scene, 'La Jolla, California', [0, 0, 0], 1, { weight: 700 }),
  };
  const Bb = { again: kit.bubble(scene, 'Again?!', [0, 0, 0], 1), loud: kit.bubble(scene, 'Too loud!', [0, 0, 0], 1), foot: kit.bubble(scene, 'One foot?!', [0, 0, 0], 1), next: kit.bubble(scene, 'Next?', [0, 0, 0], 1) };
  [...Object.values(Lb), ...Object.values(Bb)].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const xrayAt = t => {
    const wins = [[T0(2), T0(9)], [T0(10), T0(11)]];
    return wins.some(([a, b]) => t >= a - 0.01 && t < b) ? 1 : 0;
  };
  on(t => {
    setGolden(prog(t, T0(17) + 0.2, 2.2));
    sun.target.position.set(0, 0, 0);

    // ghost outline blinks at the end of the hook
    ghost.visible = t >= T0(0) + 2.4 && t < T0(1) + 0.4 && Math.floor(t * 5) % 2 === 0;

    // block A: rise (S1) -> split (S4) -> trusses (S7)
    const rise = [0, 1, 2].map(i => prog(t, T0(1) + 0.25 + i * 0.85, 0.7, ease.back));
    rise.push(prog(t, T0(1) + 2.9, 0.5, ease.out));
    const split = prog(t, T0(4) + 0.5, 1.6, ease.inOut);
    const truss = prog(t, T0(7) + 0.3, 1.8, ease.out);
    const aOn = t >= T0(1);
    A.g.visible = aOn;
    if (aOn) poseBlock(A, t, { rise, split, truss, xray: xrayAt(t), workersOn: t >= T0(5) });
    // block B: mirror twin slides out of A during S9
    const tw = prog(t, T0(9) + 1.5, 1.6, ease.inOut);
    B.g.visible = t >= T0(9) + 1.5;
    if (B.g.visible) { poseBlock(B, t, {}); B.g.position.z = lerp(31, -31, tw); }
    // S9 floor flash: pipe bands glow, then lab glass
    const fl = t >= T0(9) && t < T0(9) + 1.6;
    // workers walk inside pipe floors
    [A, B].forEach(b => b.pipes.forEach(Q => Q.workers.forEach((w, n) => { const x = -34 + (((w.userData.x0 + 34) + w.userData.v * t) % 68 + 68) % 68; w.position.x = x; w.position.y = 0.25 + Math.abs(Math.sin(t * 7 + n)) * 0.05; w.rotation.y = w.userData.v > 0 ? 0 : Math.PI; })));
    // scientists bob at benches
    [A, B].forEach(b => b.labs.forEach(L => L.scis.forEach((s, n) => { if (s !== sciMain) { s.position.y = 0.4 + Math.abs(Math.sin(t * 3 + n)) * 0.05; s.rotation.y = Math.sin(t * 0.8 + n) * 0.8; } })));

    // S3 ceiling strips swing open, ladders, scientists stop
    ladderG.visible = t >= T0(3) && t < T0(4);
    A.labs[0].strips.forEach((s, k) => { const kk = k % 3 === 0 && t >= T0(3) ? prog(t, T0(3) + 0.3 + k * 0.05, 0.6, ease.back) : 0; s.rotation.z = -0.8 * kk; });
    A.labs[1].strips.forEach((s, k) => { const kk = k % 4 === 1 && t >= T0(3) ? prog(t, T0(3) + 0.6 + k * 0.04, 0.6, ease.back) : 0; s.rotation.z = -1.1 * kk; });
    ladderWorkers.forEach((w, n) => { w.position.y = 1.5 + Math.abs(Math.sin(t * 5 + n)) * 0.1; w.rotation.y = Math.sin(t * 2 + n); });

    // S5 new pipe runs along pipe floor 0 with its worker
    const run = t >= T0(5) ? prog(t, T0(5) + 0.3, D(5) - 0.3, ease.linear) : 0;
    kit.growRod(newPipe, t >= T0(5) && t < T0(9) ? Math.max(0.002, run) : 0);
    runner.visible = t >= T0(5) && t < T0(6) + 0.2; runner.position.x = -36 + 72 * run; runner.position.y = 0.25 + Math.abs(Math.sin(t * 9)) * 0.06; runner.rotation.y = 0;
    const pulse = (t >= T0(2) && t < T0(3)) || (t >= T0(5) && t < T0(6));
    pipeMats.forEach((m, n) => { m.emissive.setHex(PIPE_C[n]); m.emissiveIntensity = pulse ? 0.9 * Math.max(0, Math.sin(t * 7 - n * 1.1)) : 0; });
    newPipe.material.emissiveIntensity = 0.3 + 0.5 * Math.max(0, Math.sin(t * 8));
    dim9.visible = false;

    // S6 columns pop up, cart bumps a column; S7 columns sink as trusses take over
    const colUp = t >= T0(6) ? 1 : 0;
    A.labs.forEach(L => L.cols.forEach((c, k) => { const up = colUp ? prog(t, T0(6) + 0.2 + (k % 9) * 0.06, 0.5, ease.back) : 0; const down = prog(t, T0(7) + 1.2 + (k % 9) * 0.05, 0.6, ease.in); const s = up * (1 - down); c.visible = s > 0.002; c.scale.y = Math.max(0.002, s); }));
    cart.visible = t >= T0(6) && t < T0(7) + 0.5;
    const cp = prog(t, T0(6) + 0.6, 1.0, ease.in), hit = t > T0(6) + 1.6 ? Math.exp(-(t - T0(6) - 1.6) * 3) : 0;
    cart.position.set(-22 + 5.8 * cp - 0.4 * Math.sin((t - T0(6) - 1.6) * 30) * hit, 0.4, 0);
    cartSci.position.y = Math.abs(Math.sin(t * 8)) * 0.05;
    if (hitCol) { const m = hitCol.children[0].material; m.emissive.setHex(0xff3020); m.emissiveIntensity = t > T0(6) + 1.6 && t < T0(7) ? 0.8 * (0.5 + 0.5 * Math.sin(t * 12)) : 0; }
    dim65.visible = t >= wt(/sixty/i, 8, 1.0) && t < T0(9);

    // S9 glow alternate floors
    A.pipes.forEach(Q => { Q.bandO.children[0].material.emissive.setHex(0xff8a3d); });
    A.fade.emissive.setHex(0xff8a3d); A.fade.emissiveIntensity = fl ? 0.55 * Math.max(0, Math.sin((t - T0(9)) * 6)) : 0;
    A.fadeG.emissive.setHex(0x4fb2ff); A.fadeG.emissiveIntensity = fl ? 0.6 * Math.max(0, -Math.sin((t - T0(9)) * 6)) : 0;

    // S10 machines buzz, noise rings, scientist covers ears (shakes)
    const buzz = t >= T0(10) && t < T0(11);
    A.labs[0].machines.forEach((m, n) => { const p0 = m.userData.p0 || (m.userData.p0 = m.position.clone()); m.position.copy(p0); if (buzz) { m.position.x += Math.sin(t * 60 + n) * 0.05; m.position.y += Math.abs(Math.sin(t * 45 + n)) * 0.06; } });
    rings.forEach((m, n) => { const ph = ((t - T0(10)) * 0.9 + n / 4) % 1; m.visible = buzz; m.position.set(sciMainP.x + 1.6, 1.7, sciMainP.z - 1.8); m.scale.setScalar(0.2 + ph * 1.6); });
    ringMat.opacity = 0.7;
    sciMain.position.copy(sciMainP); sciMain.rotation.y = -0.6; sciMain.scale.set(1, 1, 1); if (buzz) { sciMain.position.x += Math.sin(t * 40) * 0.03; sciMain.scale.set(1, 1 - 0.05 * Math.abs(Math.sin(t * 20)), 1); }

    // S11 towers + bridges; S12 study walls swing toward the ocean
    towers.forEach((T, n) => {
      const k = prog(t, T0(11) + 0.15 + (n % 5) * 0.18 + (T.s < 0 ? 0.1 : 0), 0.6, ease.back);
      T.g.visible = t >= T0(11); T.body.scale.y = Math.max(0.001, k);
      T.bridges.forEach((b, i) => { const kb = prog(t, T0(11) + 1.4 + i * 0.15 + (n % 5) * 0.08, 0.4, ease.out); b.scale.z = Math.max(0.001, kb); b.visible = kb > 0.01; });
      const ang = prog(t, T0(12) + 0.3 + (n % 5) * 0.1, 1.2, ease.back) * (T.s > 0 ? 1 : -1) * Math.PI / 4;
      T.panels.forEach(p => (p.rotation.y = ang));
    });

    // S13 trees; S14 tiles ripple in and trees shrink away
    const treeIn = t >= T0(13) ? 1 : 0;
    pTrees.forEach((tr, n) => { const kIn = treeIn ? prog(t, T0(13) + 0.3 + n * 0.05, 0.5, ease.back) : 0; const kOut = prog(t, T0(14) + 0.1 + (n % 9) * 0.08, 0.5, ease.in); kit.popScale(tr, kIn * (1 - kOut) * 1.5); tr.rotation.y = t * 0.2; });
    tiles.visible = t >= T0(14); if (tiles.visible) setTiles(t);
    plazaDirt.visible = t < T0(14) + 2.5;
    plazaWalkers.forEach((w, n) => { w.p.visible = t >= T0(13); const x = -42 + (((w.x0) + w.v * t) % 76 + 76) % 76; w.p.position.set(x, (t >= T0(14) ? 0.2 : 0) + Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z); w.p.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });

    // S15 channel races west; flow dashes afterwards
    const grow = prog(t, T0(15) + 0.15, D(15) - 0.4, ease.inOut);
    chan.visible = t >= T0(15); chan.scale.x = Math.max(0.01, CHL * grow);
    cascade.visible = t >= T0(15) + D(15) - 0.3;
    const front = CH0 - CHL * grow;
    dashes.forEach((d, n) => { const x = CH0 - ((n * 3 + (t - T0(15)) * 4.5) % CHL); d.visible = t >= T0(15) && x > front; d.position.x = x; });
    chanMat.emissive.setHex(t >= T0(17) ? 0xff9a40 : 0x2c86b8); chanMat.emissiveIntensity = t >= T0(17) ? 0.35 + 0.4 * prog(t, T0(17), 2) : 0.35;

    // S17 sun sinks along the channel axis
    sunDisc.visible = t >= T0(17);
    sunDisc.position.y = lerp(95, 2, prog(t, T0(17), D(17) + 0.6, ease.out));

    // Gus: gag (S16) and finale (S19)
    let gOn = false;
    drops.forEach(d => (d.visible = false));
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 1.1, ease.out);
      const dip = k >= 1 ? 0.18 + 0.08 * Math.sin((t - T0(16)) * 9) : 0;
      gus.position.set(GG.x + lerp(9, 0, k), GG.y + lerp(7, 0, k) - dip * 0.4, GG.z + lerp(-5, 0, k));
      gus.rotation.set(-dip * 1.1, Math.PI, 0); gus.userData.flap(t, k < 0.98 || Math.sin((t - T0(16)) * 3) > 0.6);
      if (k >= 1) drops.forEach((d, n) => { const ph = ((t - T0(16)) * 1.6 + n / 8) % 1; d.visible = true; d.position.set(GG.x + Math.cos(n * 2.3) * ph * 0.9, 0.2 + Math.sin(ph * Math.PI) * 0.9, 0 + Math.sin(n * 2.3) * ph * 0.9); });
    } else if (t >= T0(19)) {
      gOn = true; const k = prog(t, T0(19), 0.9, ease.out);
      gus.position.set(GE.x + lerp(-4, 0, k), GE.y + lerp(4, 0, k), GE.z + lerp(2, 0, k));
      gus.rotation.set(0, Math.PI + (k >= 1 ? Math.sin(t * 2.6) * 0.12 : 0), k >= 1 ? Math.max(0, Math.sin(t * 4.2)) * 0.12 : 0);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * 0.7; });   // wings folded: standing upright
    }
    gus.visible = gOn;
  });

  // ---------------- overlays in camera space ----------------
  const pk = (t, a) => prog(t, a, 0.4, ease.back);
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const near = (o, t, a, b, world, frac, dx, dy, cam) => { if (t >= a && t < b) nearPlace(o, cam, world, frac, dx, dy, pk(t, a)); else o.visible = false; };
  const headOf = (p, h = 1.7) => { p.updateMatrixWorld(); return p.localToWorld(V3(0, h, 0)); };
  const gusHead = () => { gus.updateMatrixWorld(); return gus.localToWorld(V3(0.7, 1.3, 0)); };
  const post = (t, cam) => {
    shown(Lb.pipes, t, T0(2) + 0.9, T0(3), 0, 0.72, 0.07, cam);
    shown(Lb.ft9, t, wt(/nine/i, 5, 0.4), T0(6), 0, 0.72, 0.09, cam);
    shown(Lb.cols, t, T0(6) + 0.7, T0(7), 0, 0.72, 0.07, cam);
    shown(Lb.truss, t, T0(7) + 1.0, T0(8), 0, 0.72, 0.075, cam);
    shown(Lb.ft65, t, wt(/sixty/i, 8, 1.0), T0(9), 0, 0.72, 0.09, cam);
    shown(Lb.zero, t, wt(/zero/i, 8, 2.8), T0(9), 0, -0.72, 0.075, cam);
    shown(Lb.twin, t, T0(9) + 2.0, T0(10), 0, 0.72, 0.075, cam);
    shown(Lb.stud, t, T0(11) + 0.6, T0(12), 0, 0.72, 0.075, cam);
    shown(Lb.view, t, T0(12) + 1.2, T0(13), 0, 0.72, 0.075, cam);
    shown(Lb.stone, t, wt(/stone/i, 14, 1.6), T0(15), 0, 0.72, 0.075, cam);
    shown(Lb.eq, t, wt(/equinox/i, 17, 1.4), T0(18), 0, 0.72, 0.075, cam);
    shown(Lb.title, t, T0(18) + 0.5, T0(19), 0, 0.74, 0.09, cam);
    shown(Lb.sub, t, T0(18) + 1.0, T0(19), 0, 0.38, 0.055, cam);
    const L0 = A.labs[0].scis[2];
    near(Bb.again, t, T0(3) + 1.2, T0(4), headOf(L0, 2.0), 0.075, 0.03, 0.04, cam);
    near(Bb.loud, t, T0(10) + 1.0, T0(11), headOf(sciMain, 2.0), 0.08, 0.03, 0.04, cam);
    near(Bb.foot, t, T0(16) + 1.6, T0(17), gusHead(), 0.075, 0.14, 0.05, cam);
    near(Bb.next, t, T0(19) + 0.8, 1e9, gusHead(), 0.07, 0.2, 0.03, cam);
  };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera), post);
  const ax = XC, az = 31;
  // S0 hook: fast low run along the clifftop fence, then rise and turn to the empty site
  dir.follow(0, (t, u) => {
    const z = -215 + 180 * u, rs = ease.smooth(clamp((u - 0.55) / 0.45));
    const pos = [-75.8 + 10 * rs, 2.0 + 16 * rs, z];
    const look = [lerp(-96, ax, rs), lerp(-7, 6, rs), lerp(z + 20, az, rs)];
    return { pos, look };
  });
  // S1 block rises
  dir.add({ t0: T0(1), orbit: { center: [ax, 0, az], radius: 50, radius2: 34, height: 12, height2: 20, a0: 1.75, a1: 0.25, lookY: 6 }, push: 0, drift: 0 });
  // S2 x-ray of the crammed ceiling (lab floor 1 of A)
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u), x = lerp(-36, 4, k); return { pos: [x, NH + 3.2, az + 10 + lerp(7, 5, k)], look: [x + 4, NH + 2.6, az] }; });
  // S3 inside lab floor 0: ceiling swings open
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u), x = lerp(-36, -6, k); return { pos: [ax + x, 3.0, az + 10 + lerp(7, 5.5, k)], look: [ax + x + 5, 2.2, az + 1] }; });
  // S4 exterior: block splits, pipe floors slide in
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [ax + lerp(-46, 22, k), lerp(6, 12, k), az + 10 + lerp(15, 18, k)], look: [ax + lerp(-30, 34, k), 9, az] }; });
  // S5 x-ray: walk-in pipe floor 0 with workers, lab floor 0 below
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u), x = lerp(-38, 6, k); return { pos: [ax + x, HL + 0.9, az + 10 + 4.8], look: [ax + x + 4, HL + 0.5, az] }; });
  // S6-S7 x-ray of lab floor 1: columns, then trusses rise in the pipe floor above
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u), x = lerp(-34, 16, k); return { pos: [ax + x, PER + lerp(2.6, 5.4, k), az + 10 + lerp(8, 11, k)], look: [ax + x + 6, PER + lerp(2.0, 3.6, k), az] }; });
  // S8 down the length of pipe floor 2, through the truss openings
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u), x = lerp(-40, 14, k); return { pos: [ax + x, 2 * PER + lerp(3.6, 2.4, k), az + 10 + lerp(7, 6, k)], look: [ax + x + 5, 2 * PER + 2.4, az] }; });
  // S9 wide: layers flash, mirror twin slides out
  dir.add({ t0: T0(9), orbit: { center: [ax, 0, 0], radius: 85, radius2: 66, height: 40, height2: 30, a0: 1.45, a1: -0.25, lookY: 4 }, push: 0, drift: 0 });
  // S10 close on a scientist among buzzing machines (lab floor 0 of A)
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u), c = V3(ax + sciMainP.x, 1.5, az + sciMainP.z); const a = lerp(1.5, -0.1, k), d = lerp(6, 4.2, k); return { pos: [c.x + Math.sin(a) * d, 2.9, c.z + Math.cos(a) * d], look: [c.x + 1.2, 1.4, c.z] }; });
  // S11-S12 along the plaza: towers rise, bridges, then walls turn west
  dir.follow(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(46, -60, k), lerp(13, 7, k), lerp(0, 3, k)], look: [lerp(18, -26, k), lerp(8, 9, k), 15] }; });
  // S13-S14 over the plaza: trees, then travertine
  dir.add({ t0: T0(13), orbit: { center: [-5, 0, 0], radius: 50, radius2: 38, height: 34, height2: 40, a0: 2.0, a1: 1.0, lookY: 0 }, push: 0, drift: 0 });
  // S15 chase the channel front west to the sea
  dir.follow(T0(15), (t, u) => { const g = prog(t, T0(15) + 0.15, D(15) - 0.4, ease.inOut), f = CH0 - CHL * g; return { pos: [f + 7, 1.7 + 1.2 * u, 1.1], look: [f - 12, 0.4 - 3.2 * u, 0] }; });
  // S16 Gus gag, side view
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [GG.x + lerp(3.5, -1.2, k), lerp(2.6, 1.7, k), GG.z - lerp(8, 5, k)], look: [GG.x, 1.0, GG.z + 0.3] }; });
  // S17 low along the channel toward the sinking sun
  dir.follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(44, 6, k), lerp(3.6, 2.4, k), -1.2 - Math.sin(u * Math.PI) * 2.5], look: [-200, lerp(9, 3, k), 0] }; });
  // S18 golden hero orbit
  dir.add({ t0: T0(18), orbit: { center: [-4, 0, 0], radius: 115, radius2: 74, height: 55, height2: 30, a0: 0.85, a1: 2.25, lookY: 4 }, push: 0, drift: 0 });
  // S19 push in toward Gus (side view), Gus held low in the frame
  // S19: front three-quarter view from the west end of the plaza, near eye level, pushing in; Gus held low in frame
  const endCam = (t, u) => {
    const g = GE.clone().add(V3(0, 0.6 * GS, 0));
    const uu = clamp((t - T0(19)) / (timing.duration - T0(19))), k = ease.cruise(uu), d = lerp(14.6, 11.4, k), b = lerp(1.45, 0.92, k);
    const pos = g.clone().add(V3(-Math.cos(b) * d, 1.3, -Math.sin(b) * d));
    const f = g.clone().sub(pos).normalize();
    const right = f.clone().cross(V3(0, 1, 0)).normalize(), up = right.clone().cross(f).normalize();
    const tanH = Math.tan(25 * Math.PI / 180);
    const look = pos.clone().add(f).addScaledVector(up, 0.6 * tanH).addScaledVector(right, 0.1 * tanH);
    return { pos: pos.toArray(), look: look.toArray() };
  };
  dir.follow(T0(19), endCam);

  dir.punch([T0(2) + 0.1, T0(4) + 0.1, wt(/nine/i, 5, 0.4), T0(6) + 0.1, wt(/sixty/i, 8, 1.0), wt(/zero/i, 8, 2.8), T0(13) + 0.1, wt(/stone/i, 14, 1.6), T0(16) + 1.6, wt(/equinox/i, 17, 1.4), T0(18) + 0.5].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.9, wt(/nine/i, 5, 0.4), T0(6) + 0.7, T0(7) + 1.0, wt(/sixty/i, 8, 1.0), wt(/zero/i, 8, 2.8), T0(9) + 2.0, T0(11) + 0.6, T0(12) + 1.2, wt(/stone/i, 14, 1.6), wt(/equinox/i, 17, 1.4), T0(18) + 0.5, T0(3) + 1.2, T0(10) + 1.0, T0(16) + 1.6, T0(19) + 0.8].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.9, type: 'thud' }, { t: T0(4) + 2.0, type: 'thud' }, { t: T0(6) + 1.6, type: 'thud' }, { t: T0(9) + 3.1, type: 'thud' }, { t: T0(15) + D(15) - 0.3, type: 'ding' }, { t: T0(17) + 2.5, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks: close shots must see their subject (kit.isClear), Gus size/placement in the final shot
  {
    const occ = []; [A.g, B.g, ...towers.map(T => T.g)].forEach(o => o.traverse(x => x.isMesh && !rings.includes(x) && occ.push(x)));
    const chk = (name, i, target) => {
      for (const u of [0.1, 0.5, 0.9]) {
        const t = lerp(T0(i), i < S.length - 1 ? T0(i + 1) : timing.duration, u);
        updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
        const shownOcc = occ.filter(m => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; });
        if (!kit.isClear(shownOcc, camera.position.toArray(), target(t), 0.3)) console.error(`salk: ${name} view blocked at ${t.toFixed(1)}s`);
      }
    };
    chk('gus gag', 16, () => gus.position.clone().add(V3(0, 1, 0)).toArray());
    chk('gus end', 19, () => gus.position.clone().add(V3(0, 1, 0)).toArray());
    chk('scientist', 10, () => headOf(sciMain, 1.5).toArray());
    for (const tt of [T0(19) + 1.0, T0(19) + 2.0, T1(19) - 0.3, timing.duration - 0.05]) {
      updaters.forEach(f => f(tt)); dir.apply(tt);
      gus.updateMatrixWorld(); const cs = [[1.1, 1.2, 0], [-1.05, 0.62, 0], [0.05, 0, 0], [0.68, 1.47, 0], [0.68, 1.2, 0.27], [0.68, 1.2, -0.27]].map(([x, y, z]) => gus.localToWorld(V3(x, y, z)).project(camera));
      const xs = cs.map(v => v.x), ys = cs.map(v => v.y);
      console.error(`salk: t=${tt.toFixed(1)} Gus width ${(50 * (Math.max(...xs) - Math.min(...xs))).toFixed(1)}%, centre ${(50 * (1 - (Math.max(...ys) + Math.min(...ys)) / 2)).toFixed(1)}% height, head top ${(50 * (1 - Math.max(...ys))).toFixed(1)}%`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
