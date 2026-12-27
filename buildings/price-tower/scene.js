// Price Tower: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: tower at the origin, Main Street runs north along +z toward it. Metres.
import { withFollow, screenPlace, toScreen, setRod, unitRod, inst, counterLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  scene.fog.near = 380; scene.fog.far = 1500;
  const solids = [];

  // ---------------- tower dimensions ----------------
  const NF = 19, FH = 3.2, Y0 = 1.0;                   // 19 floors, storey height, podium top
  const slabY = k => Y0 + k * FH;                       // top of floor k's slab
  const ROOF = slabY(NF), CORE_H = ROOF + 4.5, SPIRE = 70;
  const QX0 = -1, QX1 = 11, QZ0 = 1, QZ1 = 10;          // quadrant rectangle (local), rotated q*90 deg -> pinwheel
  const rotQ = (q, x, z) => { const a = q * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; };
  const APT = 3;                                        // quadrant 3 = apartments (west half of the street face)

  // ---------------- ground, prairie, roads ----------------
  const groundMat = new THREE.MeshStandardMaterial({ color: 0xc9c08a, roughness: 0.95, transparent: true, opacity: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), groundMat); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground);
  const townMat = new THREE.MeshStandardMaterial({ color: 0xd8cfbb, roughness: 0.95, transparent: true, opacity: 1 });
  const town = new THREE.Mesh(new THREE.PlaneGeometry(620, 760), townMat); town.rotation.x = -Math.PI / 2; town.position.set(0, -0.02, 200); town.receiveShadow = true; scene.add(town);
  const asphalt = kit.mat(0x4a4f55);
  const road = (w, d, x, z) => { const m = kit.box(scene, [w, 0.12, d], 0, [x, 0, z], { material: asphalt }); return m; };
  road(15, 560, 0, 300); road(900, 14, 0, 32); road(900, 12, 0, -40); road(12, 400, -120, 200); road(12, 400, 120, 200);
  for (let z = 30; z < 580; z += 8) kit.box(scene, [0.35, 0.14, 3.5], 0xf2c14e, [0, 0, z]);
  for (let x = -440; x < 440; x += 8) kit.box(scene, [3.5, 0.14, 0.35], 0xf4f1ea, [x, 0, 32]);
  for (const s of [-1, 1]) kit.box(scene, [4, 0.3, 540], 0xd0c9bb, [s * 9.5, 0, 310]);     // sidewalks
  // tower plaza + lot
  const plaza = kit.box(scene, [44, 0.25, 40], 0xd9d4cb, [0, -0.05, 4]);
  // tall prairie grass tufts around town edges (sway in the wind)
  const tuftGeo = new THREE.ConeGeometry(0.5, 1.6, 4), tuftMat = kit.mat(0xb3a65c);
  const rG = rng(19), tuftList = [];
  for (let n = 0; n < 900; n++) {
    const a = rG() * Math.PI * 2, r = 40 + rG() * 260;
    const x = Math.cos(a) * r, z = -60 - rG() * 300 + (rG() < 0.3 ? 0 : 0);
    if (Math.abs(x) < 30 && z > -45) continue;
    tuftList.push([x, z, 0.7 + rG() * 1.2]);
  }
  const tufts = inst(scene, tuftGeo, tuftMat, tuftList.length, false);
  const _o = new THREE.Object3D();
  const setTufts = t => { tuftList.forEach(([x, z, s], i) => { _o.position.set(x, 0.8 * s, z); _o.rotation.set(Math.sin(t * 4 + x * 0.1) * 0.25 * windK, 0, Math.sin(t * 5 + z * 0.13) * 0.35 * windK); _o.scale.setScalar(s); _o.updateMatrix(); tufts.setMatrixAt(i, _o.matrix); }); tufts.instanceMatrix.needsUpdate = true; };
  let windK = 0.2;

  // ---------------- Main Street shops ----------------
  const brick = [0x9a4e3a, 0xb0603f, 0x8a5a44, 0xc9a77c, 0xa3735a, 0xd6c3a0, 0x7f4b3b];
  const awnA = [0xe8402f, 0x2f7d5b, 0x2f5fa8, 0xf2b632, 0x8a3b8f], rS = rng(23);
  const awnings = [];
  for (const s of [-1, 1]) for (let z = 44; z < 560;) {
    const w = 8 + rS() * 6, h = 5 + rS() * 5, d = 16, x = s * (11.5 + d / 2), zc = z + w / 2;
    const m = kit.box(scene, [d, h, w - 0.4], brick[Math.floor(rS() * brick.length)], [x, 0, zc]); solids.push(m);
    const fx = s * 11.45;
    kit.box(scene, [0.3, 2.6, w - 2], 0x3d566e, [fx, 0.3, zc], { roughness: 0.3 });               // shop window
    kit.box(scene, [0.35, 0.5, w - 0.4], 0xe9e2d4, [fx, h - 0.4, zc]);                             // cornice
    for (let k = 0; k < Math.floor((w - 1.5) / 2.2); k++) kit.box(scene, [0.3, 1.3, 1.1], 0x5d7890, [fx, h > 7 ? 4.2 : 3.6, z + 1.4 + k * 2.2 + 0.4]);   // upper windows
    const sign = kit.box(scene, [0.25, 0.9, w * 0.6], awnA[Math.floor(rS() * 5)], [fx - s * 0.05, 3.6 + (h > 7 ? 1.6 : 0) - 1.2, zc]);
    // striped awning: alternating stripes, tilted out over the sidewalk
    const ag = new THREE.Group(); ag.position.set(s * 10.6, 3.1, zc); ag.rotation.z = s * 0.35; scene.add(ag);
    const cA = awnA[Math.floor(rS() * 5)], nSt = Math.floor((w - 1) / 0.8);
    for (let k = 0; k < nSt; k++) kit.box(ag, [2.0, 0.08, 0.8], k % 2 ? 0xf6f2e8 : cA, [0, 0, -nSt * 0.4 + k * 0.8 + 0.4], { center: true });
    awnings.push(ag);
    z += w;
  }
  // lamp posts + flags
  const flags = [];
  for (const s of [-1, 1]) for (let z = 50; z < 560; z += 16) {
    kit.box(scene, [0.3, 6, 0.3], 0x3a3f47, [s * 8.3, 0, z]); kit.box(scene, [1.4, 0.3, 0.5], 0x3a3f47, [s * 7.8, 6, z]);
    const f = kit.box(scene, [0.06, 1.4, 0.9], s > 0 ? 0xe8402f : 0x2f5fa8, [s * 8.3, 4.2, z + 0.5], { unique: true }); flags.push(f);
  }
  // houses in a grid around Main Street (gable roofs)
  const roofGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(Math.PI / 6);
  { const p = roofGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + 0.25) * 1.333); roofGeo.computeVertexNormals(); }
  const houseCols = [0xf4f1ea, 0xe9dcc0, 0xc9d6df, 0xe6c9a8, 0xd9e3cf, 0xf2e3c6];
  const rH = rng(31);
  for (let bx = -280; bx <= 280; bx += 40) for (let bz = 60; bz <= 540; bz += 40) {
    if (Math.abs(bx) < 40) continue;
    if (Math.abs(Math.abs(bx) - 120) < 12) continue;
    for (let n = 0; n < 4; n++) {
      if (rH() < 0.2) continue;
      const x = bx + (n % 2 ? 9 : -9), z = bz + (n < 2 ? -9 : 9), w = 8 + rH() * 3, d = 7 + rH() * 3, h = 3 + rH() * 2;
      kit.box(scene, [w, h, d], houseCols[Math.floor(rH() * houseCols.length)], [x, 0, z]);
      const rf = new THREE.Mesh(roofGeo, kit.mat([0x5a4a42, 0x4f5459, 0x7a3b2a][Math.floor(rH() * 3)])); rf.scale.set(w + 0.8, 2.2, d + 0.8); rf.position.set(x, h, z); rf.castShadow = true; scene.add(rf);
      if (rH() < 0.6) kit.tree(scene, [x + w / 2 + 2, 0, z + (rH() - 0.5) * 6], 1.1 + rH() * 0.8);
    }
  }
  for (let z = 50; z < 560; z += 12) for (const s of [-1, 1]) if (rS() < 0.5) kit.tree(scene, [s * 128, 0, z], 1.3 + rS() * 0.5);
  // grain elevator + water tower + rail line (prairie landmarks)
  const silo = new THREE.Group(); silo.position.set(-190, 0, -90); scene.add(silo);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 36, 16), kit.mat(0xe4e0d6)); c.position.set((i % 3) * 10.2, 18, Math.floor(i / 3) * 10.2); c.castShadow = c.receiveShadow = true; silo.add(c); }
  kit.box(silo, [8, 46, 8], 0xd6d1c6, [-9, 0, 5]);
  const wtw = new THREE.Group(); wtw.position.set(150, 0, 120); scene.add(wtw);
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) kit.box(wtw, [0.6, 26, 0.6], 0x9aa0a6, [dx, 0, dz]);
  { const tk = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 10), kit.mat(0x9fc3d6)); tk.scale.y = 0.75; tk.position.y = 31; tk.castShadow = true; wtw.add(tk); }
  kit.box(scene, [1400, 0.3, 6], 0x9b958b, [0, 0, -70]);
  for (const dz of [-0.75, 0.75]) kit.box(scene, [1400, 0.25, 0.15], 0x6d6f73, [0, 0.2, -70 + dz]);
  const train = new THREE.Group(); scene.add(train);
  kit.box(train, [16, 4.2, 3.2], 0xe8402f, [0, 0.4, 0]); kit.box(train, [5, 2, 3.0], 0x2d3a46, [4, 4.6, 0]);
  const carCols = [0x7a5638, 0x4f8fd6, 0x6b6f75, 0xb0603f, 0x2f7d5b];
  for (let c = 1; c < 22; c++) kit.box(train, [15, 3.8, 3.1], carCols[c % 5], [-c * 16, 0.4, 0]);
  on(t => train.position.set(-500 + ((t * 14) % 1000), 0, -70));

  // ---------------- traffic + people ----------------
  const pickups = [];
  const pickup = (col) => { const g = new THREE.Group(); kit.box(g, [5, 1.0, 2.0], col, [0, 0.4, 0]); kit.box(g, [1.9, 0.9, 1.9], col, [0.9, 1.4, 0]); kit.box(g, [1.95, 0.5, 1.92], 0x2d3a46, [0.9, 1.55, 0]); for (const [dx, dz] of [[1.5, 0.95], [-1.5, 0.95], [1.5, -0.95], [-1.5, -0.95]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.42, dz); g.add(w); } scene.add(g); return g; };
  const traffic = [];
  for (let n = 0; n < 48; n++) {
    const d = n % 2 ? 1 : -1, col = P.cars[n % P.cars.length];
    const g = n % 3 === 0 ? pickup(col) : kit.car(scene, [0, 0, 0], col, 0);
    g.rotation.y = d > 0 ? -Math.PI / 2 : Math.PI / 2;
    traffic.push({ g, x: d > 0 ? 3.6 : -3.6, v: d * (11 + (n % 5) * 1.5), z0: (n * 23) % 520 });
  }
  for (let n = 0; n < 30; n++) { const s = n % 2 ? 1 : -1; const c = kit.car(scene, [s * 6.4, 0, 52 + n * 17 + (n % 3) * 2], P.cars[(n + 2) % P.cars.length], Math.PI / 2); }
  const xTraffic = [];
  for (let n = 0; n < 12; n++) { const d = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], P.cars[(n + 4) % P.cars.length], d > 0 ? 0 : Math.PI); xTraffic.push({ c, z: 32 + (d > 0 ? 3.5 : -3.5), v: d * (12 + (n % 3) * 2), x0: (n * 77) % 880 }); }
  on(t => {
    traffic.forEach(o => { const z = 40 + (((o.z0 + o.v * t) % 520) + 520) % 520; o.g.position.set(o.x, 0, z); });
    xTraffic.forEach(o => { const x = -440 + (((o.x0 + o.v * t) % 880) + 880) % 880; o.c.position.set(x, 0, o.z); });
  });
  const walkers = [];
  for (let n = 0; n < 150; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x: (n % 2 ? 1 : -1) * (9 + (n % 3) * 0.6), v: (n % 3 ? 1 : -1) * (1.2 + (n % 4) * 0.3), z0: (n * 37) % 520 });
  on(t => walkers.forEach((w, n) => { const z = 40 + (((w.z0 + w.v * t) % 520) + 520) % 520; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.08, z); }));
  // townsfolk around the plaza
  const plazaFolk = [];
  for (let n = 0; n < 34; n++) plazaFolk.push({ p: kit.person(scene, [0, 0, 0]), a0: n * 0.57, r: 15 + (n % 5) * 1.3, v: (n % 2 ? 1 : -1) * (0.05 + (n % 4) * 0.015) });
  on(t => plazaFolk.forEach((o, n) => { const a = o.a0 + o.v * t; o.p.position.set(Math.cos(a) * o.r, Math.abs(Math.sin(t * 7 + n)) * 0.06, 6 + Math.sin(a) * o.r * 0.9); }));
  // survey stakes on the empty lot (hook)
  const stakes = [];
  for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2; const g = new THREE.Group(); g.position.set(Math.cos(a) * 11, 0, Math.sin(a) * 11); kit.box(g, [0.15, 1.4, 0.15], 0xf4f1ea, [0, 0, 0]); kit.box(g, [0.05, 0.4, 0.6], 0xff6b3d, [0, 1.0, 0.3], { unique: true }); scene.add(g); stakes.push(g); }

  // ---------------- S1-S2 the naive box tower ----------------
  const boxT = new THREE.Group(); scene.add(boxT);
  const BH = ROOF;
  kit.box(boxT, [21, BH, 21], 0x7f9db6, [0, 0, 0], { roughness: 0.3 });
  for (let k = 1; k <= NF; k++) kit.box(boxT, [21.3, 0.45, 21.3], 0xe6e1d7, [0, slabY(k) - 0.45, 0]);
  const colMat = kit.mat(0xd9d4cb, { unique: true, emissive: 0xff2a00, emissiveIntensity: 0 });
  const edgeCols = [];
  for (let i = 0; i <= 5; i++) for (const [ax, sg] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]]) {
    const u = -10.5 + i * 4.2, p = ax === 'x' ? [u, 0, sg * 10.6] : [sg * 10.6, 0, u];
    edgeCols.push(kit.box(boxT, [1.5, BH + 0.4, 1.5], 0, p, { material: colMat }));
  }
  const boxPeople = [];
  for (let k = 2; k < NF; k += 3) for (let i = 0; i < 4; i++) boxPeople.push(kit.person(boxT, [-8.4 + i * 4.2 + 2.1, slabY(k), 10.2], 1));

  // ---------------- S3 the idea tree ----------------
  const treeG = new THREE.Group(); scene.add(treeG);
  { const tm = kit.mat(0x8a6a4a), lm = kit.mat(0x6faa55), lm2 = kit.mat(0x86c26a);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.6, 34, 9), tm); tr.position.y = 17; tr.castShadow = true; treeG.add(tr);
    const rT = rng(8);
    for (let i = 0; i < 9; i++) {
      const y = 10 + i * 2.8, a = i * 2.4, len = 9 + rT() * 5 - i * 0.4;
      const end = [Math.cos(a) * len, y + 4 + rT() * 3, Math.sin(a) * len];
      kit.rod(treeG, [0, y, 0], end, 0.55, 0, { material: tm, shadow: true });
      const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(4 + rT() * 2, 0), i % 2 ? lm : lm2); cr.position.set(...end); cr.castShadow = true; treeG.add(cr);
    }
    const top = new THREE.Mesh(new THREE.IcosahedronGeometry(7, 0), lm); top.position.y = 37; top.castShadow = true; treeG.add(top);
  }

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower);            // pivots at its base (wind wobble)
  const concrete = kit.mat(0xe2ddd2, { unique: true });
  const coreMat = new THREE.MeshStandardMaterial({ color: 0xcfc8ba, roughness: 0.85, transparent: true, opacity: 1 });
  const shafts = [];
  for (const [sx, sz] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.0, CORE_H, 3.0), coreMat); m.geometry.translate(0, CORE_H / 2, 0);
    m.position.set(sx * 2.6, 0, sz * 2.6); m.castShadow = m.receiveShadow = true; tower.add(m); shafts.push(m);
  }
  const spire = unitRod(tower, 0.35, kit.mat(0x5fa391, { metalness: 0.3, roughness: 0.5 })); setRod(spire, V3(0, CORE_H, 0), V3(0, SPIRE, 0));
  const penthouse = kit.box(tower, [7, 3, 7], 0xd9d4cb, [0, ROOF, 0]);
  // elevator cars inside the shafts
  const carMat = new THREE.MeshStandardMaterial({ color: 0xffc94a, emissive: 0xffa400, emissiveIntensity: 1.2 });
  const elev = [...shafts, ...shafts].map((s, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 2.2), carMat); m.position.copy(s.position); tower.add(m); return { m, ph: i * 1.7, sp: (0.9 + (i % 4) * 0.15) * (i < 4 ? 1 : -1.2) }; });
  // floor slabs: one mesh per quadrant per floor (apartment quadrant only every second floor: double height)
  const slabs = [];
  const slabGeo = new THREE.BoxGeometry(QX1 - QX0, 0.5, QZ1 - QZ0); slabGeo.translate(0, -0.25, 0);
  for (let k = 0; k <= NF; k++) for (let q = 0; q < 4; q++) {
    if (q === APT && k % 2 === 1 && k !== NF) continue;
    const m = new THREE.Mesh(slabGeo, concrete); m.castShadow = m.receiveShadow = true;
    const [cx, cz] = rotQ(q, (QX0 + QX1) / 2, (QZ0 + QZ1) / 2);
    m.userData = { k, q, cx, cz }; m.rotation.y = q * Math.PI / 2; tower.add(m); slabs.push(m);
  }
  // inner partition walls of the core quadrants (only shown in the floor-plan cutaway)
  // instanced facade parts: glass, copper fascia, horizontal fins (offices), vertical fins (apartments)
  const glassL = [], fasciaL = [], hFinL = [], vFinL = [];
  for (let q = 0; q < 4; q++) {
    const edges = [{ a: [QX1, QZ0], b: [QX1, QZ1], n: [1, 0] }, { a: [QX0, QZ1], b: [QX1, QZ1], n: [0, 1] }];
    for (let k = 0; k < NF; k++) {
      if (q === APT && k % 2) continue;
      const hh = q === APT ? 2 * FH : FH;
      const [gx, gz] = rotQ(q, (QX0 + QX1) / 2, (QZ0 + QZ1) / 2);
      glassL.push({ k, q, p: [gx, slabY(k) + (hh - 0.5) / 2, gz], s: [QX1 - QX0 - 1.6, hh - 0.5, QZ1 - QZ0 - 1.6], ry: q * Math.PI / 2 });
      for (const e of edges) {
        const len = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]), mx = (e.a[0] + e.b[0]) / 2, mz = (e.a[1] + e.b[1]) / 2;
        const along = e.n[0] ? 'z' : 'x';
        const [fx, fz] = rotQ(q, mx + e.n[0] * 0.08, mz + e.n[1] * 0.08);
        const sx = along === 'x' ? len + 0.1 : 0.2, sz = along === 'x' ? 0.2 : len + 0.1;
        fasciaL.push({ k, q, p: [fx, slabY(k) - 0.3, fz], s: [sx, 0.62, sz], ry: q * Math.PI / 2 });
        if (q !== APT) {
          for (const dy of [1.05, 2.15]) {
            const [hx, hz] = rotQ(q, mx + e.n[0] * 0.45, mz + e.n[1] * 0.45);
            hFinL.push({ k, q, p: [hx, slabY(k) + dy, hz], s: [along === 'x' ? len : 0.55, 0.12, along === 'x' ? 0.55 : len], ry: q * Math.PI / 2 });
          }
        } else {
          const nF = Math.floor(len / 0.9);
          for (let j = 0; j <= nF; j++) {
            const u = j / nF;
            const lx = e.a[0] + (e.b[0] - e.a[0]) * u + e.n[0] * 0.4, lz = e.a[1] + (e.b[1] - e.a[1]) * u + e.n[1] * 0.4;
            const [vx, vz] = rotQ(q, lx, lz);
            vFinL.push({ k, q, p: [vx, slabY(k) + FH - 0.1, vz], s: [along === 'x' ? 0.1 : 0.55, 2 * FH - 0.3, along === 'x' ? 0.55 : 0.1], ry: q * Math.PI / 2 });
          }
        }
      }
    }
  }
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7fa6c2, roughness: 0.15, metalness: 0.35 });
  const copperA = new THREE.Color(0xc8763a), copperB = new THREE.Color(0x5fa391);
  const finMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.35 });
  const glassI = inst(tower, unit, glassMat, glassL.length, false);
  const fasciaI = inst(tower, unit, finMat, fasciaL.length);
  const hFinI = inst(tower, unit, finMat, hFinL.length);
  const vFinI = inst(tower, unit, finMat, vFinL.length);
  [fasciaI, hFinI, vFinI].forEach((m, j) => { const L = [fasciaL, hFinL, vFinL][j]; for (let i = 0; i < L.length; i++) m.setColorAt(i, copperA); m.instanceColor.needsUpdate = true; });
  let cutY = 999;                                           // hide everything above this height (floor-plan cutaway)
  const setInst = (m, L, kfn, offFn) => {
    for (let i = 0; i < L.length; i++) {
      const o = L[i]; let k = kfn(o);
      if (o.p[1] - o.s[1] / 2 > cutY) k = 0;
      const off = offFn ? offFn(o) : 0;
      _o.position.set(o.p[0], o.p[1] + off, o.p[2]); _o.rotation.set(0, 0, 0);
      const a = Math.max(0.001, k);
      _o.scale.set(o.s[0] * a, o.s[1] * (k > 0.001 ? Math.max(0.05, a) : 0.001), o.s[2] * a);
      if (k <= 0.001) _o.position.y = -500;
      _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  };
  const colorWave = (m, L, t) => {
    const c = new THREE.Color();
    for (let i = 0; i < L.length; i++) {
      const y = L[i].p[1] / ROOF, k = clamp((t - T0(12) - 0.2) / 2.2 * 1.6 - y * 0.9);
      c.copy(copperA).lerp(copperB, k);
      if (k > 0 && k < 1) c.offsetHSL(0, 0, 0.18 * Math.sin(k * Math.PI));
      m.setColorAt(i, c);
    }
    m.instanceColor.needsUpdate = true;
  };

  // slab taper wedge (S7): highlighted tapering edge section on the street face of quadrant 0
  const tK = 6, wedgeG = new THREE.Group(); scene.add(wedgeG);
  { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(9.5, 0); sh.lineTo(9.5, -0.32); sh.lineTo(0, -1.1); sh.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false });
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xff6b3d, emissive: 0xff6b3d, emissiveIntensity: 0.5 }));
    m.rotation.y = Math.PI / 2; m.position.set(1.5, slabY(tK), 10.7); wedgeG.add(m);
    // arrow tip markers
    kit.box(wedgeG, [0.15, 1.6, 0.15], 0xffffff, [1.5 + 0.0, slabY(tK) - 1.3, 11.2]);
  }
  wedgeG.position.set(0, 0, 0);

  // wind streaks (S8)
  const windMat = new THREE.MeshBasicMaterial({ color: 0x7f9bb3, transparent: true, opacity: 0.8 });
  const streaks = [];
  for (let n = 0; n < 140; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(16, 0.4, 0.4), windMat); m.userData = { y: 2 + (n * 13.7) % 64, z: -30 + (n * 23.3) % 75, x0: (n * 47) % 260, v: 55 + (n % 5) * 8 }; scene.add(m); streaks.push(m); }

  // taproot (S9): tapering root under the core + side roots, soil cutaway
  const rootMat = new THREE.MeshStandardMaterial({ color: 0xc9c2b3, emissive: 0xff8a2b, emissiveIntensity: 0.35 });
  const rootG = new THREE.Group(); scene.add(rootG);
  const tapGeo = new THREE.CylinderGeometry(5.2, 1.2, 26, 10); tapGeo.translate(0, -13, 0);
  const tap = new THREE.Mesh(tapGeo, rootMat); rootG.add(tap);
  const sideRoots = [];
  for (let n = 0; n < 8; n++) { const a = n / 8 * Math.PI * 2 + 0.3, y = -4 - (n % 4) * 4.5; const r = unitRod(rootG, 0.45, rootMat); setRod(r, V3(0, y, 0), V3(Math.cos(a) * (8 - n % 3), y - 6, Math.sin(a) * (8 - n % 3))); r.userData.full = r.scale.y; sideRoots.push(r); }
  const soil = new THREE.Mesh(new THREE.BoxGeometry(70, 32, 70), new THREE.MeshStandardMaterial({ color: 0x8a6a4a, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.BackSide }));
  soil.position.y = -16.1; scene.add(soil);
  const strata = [];
  for (let n = 0; n < 4; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(70, 0.3, 70), new THREE.MeshBasicMaterial({ color: [0x6b4a33, 0x9a7b5a, 0x5a3e2b, 0xb59a78][n], transparent: true, opacity: 0.35, depthWrite: false })); m.position.y = -4 - n * 7; scene.add(m); strata.push(m); }

  // floor-plan cutaway people (S13-S14) on floor PK
  const PK = 10, PY = slabY(PK);
  const mkPerson = (col) => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.25, 8), kit.mat(col)); b.position.y = 0.63; const h = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), kit.mat(col)); h.position.y = 1.5; g.add(b, h); g.scale.setScalar(1.25); scene.add(g); return g; };
  const OFF_C = 0x2f5fa8, HOME_C = 0xe8702a;
  const planPeople = [];
  const qCenter = q => rotQ(q, 5.5, 5.5);
  for (let n = 0; n < 20; n++) { const home = n % 4 === 0; planPeople.push({ p: mkPerson(home ? HOME_C : OFF_C), home, q: home ? APT : n % 3, ph: n * 1.37, r0: 2 + (n % 3) * 1.2 }); }
  const partMat = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.8 });
  const parts = [];
  for (let q = 0; q < 4; q++) {      // walls along each quadrant's inner edges
    for (const [a, b] of [[[QX0, QZ0], [QX1, QZ0]], [[QX0, QZ0], [QX0, QZ1]]]) {
      const [ax, az] = rotQ(q, ...a), [bx, bz] = rotQ(q, ...b);
      const w = new THREE.Mesh(unit, partMat); w.position.set((ax + bx) / 2, PY + 1.2, (az + bz) / 2); w.scale.set(Math.abs(bx - ax) + 0.25, 2.4, Math.abs(bz - az) + 0.25); w.userData.h = 2.4; scene.add(w); parts.push(w);
    }
  }
  const tints = [];
  for (let q = 0; q < 4; q++) { const [cx, cz] = rotQ(q, (QX0 + QX1) / 2, (QZ0 + QZ1) / 2); const m = new THREE.Mesh(new THREE.PlaneGeometry(QX1 - QX0 - 0.4, QZ1 - QZ0 - 0.4), new THREE.MeshBasicMaterial({ color: q === APT ? HOME_C : OFF_C, transparent: true, opacity: 0, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = q * Math.PI / 2; m.position.set(cx, PY + 0.05, cz); scene.add(m); tints.push(m); }
  // floor highlight ring for the 19-floor count (S17)
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.85 });
  const ring = new THREE.Group(); scene.add(ring);
  for (let q = 0; q < 4; q++) for (const [a, b] of [[[QX1 + 0.6, QZ0], [QX1 + 0.6, QZ1 + 0.6]], [[QX0, QZ1 + 0.6], [QX1 + 0.6, QZ1 + 0.6]]]) {
    const [ax, az] = rotQ(q, ...a), [bx, bz] = rotQ(q, ...b);
    const m = new THREE.Mesh(unit, ringMat); m.position.set((ax + bx) / 2, 0, (az + bz) / 2); m.scale.set(Math.abs(bx - ax) + 0.3, 0.35, Math.abs(bz - az) + 0.3); ring.add(m);
  }

  // tower crane (S4-S7)
  const cr = kit.crane(scene, [-26, -20], 80, 42); cr.group.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.6); gus.visible = false;
  const twig = new THREE.Group(); gus.add(twig);
  { const tm = kit.mat(0x7a5638); const r1 = unitRod(twig, 0.1, tm); setRod(r1, V3(1.0, 1.15, -1.1), V3(1.05, 1.2, 1.1)); const r2 = unitRod(twig, 0.07, tm); setRod(r2, V3(1.02, 1.17, 0.2), V3(1.3, 1.6, 0.7)); const r3 = unitRod(twig, 0.07, tm); setRod(r3, V3(1.02, 1.17, -0.5), V3(1.25, 1.5, -0.9)); }
  const fallTwig = new THREE.Group(); scene.add(fallTwig);
  { const tm = kit.mat(0x7a5638); const r1 = unitRod(fallTwig, 0.06, tm); setRod(r1, V3(0, 0, -0.66), V3(0.03, 0.03, 0.66)); const r2 = unitRod(fallTwig, 0.042, tm); setRod(r2, V3(0.01, 0.01, 0.12), V3(0.18, 0.26, 0.42)); }
  fallTwig.visible = false;
  // Gus's perch for the gag: a horizontal fin on the street face of quadrant 0, floor 9
  const gagK = 9, gagFinY = slabY(gagK) + 1.05 + 0.06;
  const gagPerch = V3(6.0, gagFinY, 10.45 + 0.05);
  // final perch: fin on floor 12, street face, east part
  const endPerch = V3(7.7, 6.3, 66);            // a Main Street lamp-post arm, tower down the street behind

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    warnCols: lab('COLUMNS IN THE WAY', { color: '#ff8a7a' }), shafts: lab('4 CONCRETE SHAFTS'), lifts: lab('= ELEVATORS'),
    noCol: lab('NO EDGE COLUMNS'), taper: lab('THINNER AT THE TIP'), tip: lab('!', { color: '#ff4a2e', stroke: '#ffffff' }),
    root: lab('TAPROOT'), noLoad: lab('WALLS CARRY NO LOAD'), in20: lab('20 IN COPPER LOUVERS'),
    offices: lab('OFFICES ×3', { color: '#9cc2ff' }), homes: lab('HOMES ×1', { color: '#ffb27a' }),
    vHomes: lab('HOMES: UPRIGHT', { color: '#ffb27a' }), hOff: lab('OFFICES: FLAT', { color: '#9cc2ff' }),
    title: lab('PRICE TOWER'), sub: lab('Bartlesville, Oklahoma'),
  };
  const counter = counterLabel(scene, '19 FLOORS');
  const B = {
    peek: kit.bubble(scene, 'Nice view…?', [0, 0, 0], 3), hey: kit.bubble(scene, 'Excuse me!', [0, 0, 0], 3), nap: kit.bubble(scene, 'My kitchen!', [0, 0, 0], 3),
    clang: kit.bubble(scene, 'CLANG!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3),
  };
  [...Object.values(Lb), ...Object.values(B), counter].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const W = words || [];
  const atIn = (re, i) => (W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.5) => atIn(re, i) ?? (T0(i) + d);
  const floorsA = T0(6) + 0.2, floorsB = T1(6) - 0.2;           // floors branch out
  const floorK = (t, k) => prog(t, floorsA + (floorsB - floorsA) * (k / NF) * 0.75, 0.6, ease.out);
  const glassT = k => T0(10) + 0.5 + (k / NF) * (D(10) * 0.6);
  const finT = k => T0(11) + 0.3 + (k / NF) * (D(11) * 0.7);
  const gusGag = t => {                       // S16 flight in with twig, land, peck, clang
    const s = t - T0(16), land = 1.5;
    const k = clamp(s / land);
    const e = ease.out(k);
    const p = gagPerch.clone().add(V3(lerp(16, 0, e), lerp(7, 0, e) + Math.sin(k * Math.PI) * 1.5, lerp(5, 0, e)));
    const peckT = D(16) * 0.55, peck = s > peckT && s < peckT + 0.5 ? Math.sin((s - peckT) / 0.5 * Math.PI * 2) : 0;
    return { p, flying: k < 1, peck: Math.max(0, peck), hit: s > peckT + 0.12 };
  };
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    sun.target.position.set(0, 0, 20); sun.position.set(120 + 120 * prog(t, T0(18) - 0.2, 1.4), sun.position.y, 160);
    windK = t >= T0(8) && t < T0(9) + 0.6 ? 1 : 0.25;
    setTufts(t);
    flags.forEach((f, n) => { f.rotation.y = Math.sin(t * 6 + n) * 0.5 * (windK + 0.4); });

    // stakes on the empty lot
    stakes.forEach((g, n) => { g.visible = t < T0(1) + 0.3; g.rotation.z = Math.sin(t * 5 + n) * 0.05; });

    // S1-S2 naive box
    const bRise = Math.ceil(prog(t, T0(1) + 0.15, D(1) - 0.5, ease.inOut) * NF) / NF;
    const bSink = prog(t, T0(3) + 0.1, 0.9, ease.in);
    boxT.visible = t >= T0(1) && t < T0(3) + 1.0;
    boxT.scale.y = Math.max(0.002, bRise * (1 - bSink));
    colMat.emissiveIntensity = t >= T0(2) && t < T0(3) ? 0.35 + 0.35 * Math.abs(Math.sin((t - T0(2)) * 5)) : 0;
    colMat.color.setHex(t >= T0(2) + 0.2 && t < T0(3) ? 0xd8321f : 0xd9d4cb);
    boxPeople.forEach((p, n) => { p.rotation.y = Math.sin(t * 3 + n) * 0.6; p.position.x = -8.4 + (n % 4) * 4.2 + 2.1 + Math.sin(t * 1.5 + n) * 0.9; });

    // S3-S4 tree
    const tg = prog(t, T0(3) + 0.6, 1.4, ease.back), tgo = prog(t, T0(4) + 0.3, 1.0, ease.in);
    treeG.visible = t >= T0(3) + 0.6 && t < T0(4) + 1.3;
    treeG.scale.setScalar(Math.max(0.01, tg * (1 - tgo)));
    treeG.rotation.y = (t - T0(3)) * 0.3;
    treeG.position.x = lerp(0, -0, tgo);

    // core shafts rise (S4)
    const coreK = t < T0(4) ? 0 : prog(t, T0(4) + 0.4, 1.6, ease.out);
    tower.visible = t >= T0(4) + 0.3;
    shafts.forEach((m, i) => { m.scale.y = Math.max(0.002, clamp(coreK * 1.25 - i * 0.08)); });
    const topOn = coreK >= 1 && t >= T0(6);
    spire.visible = topOn && t >= T0(10); penthouse.visible = t >= floorsB;
    // S5 x-ray elevators
    const xr = t >= T0(5) && t < T0(6) + 0.3 ? prog(t, T0(5), 0.4) * (1 - prog(t, T0(6), 0.3)) : 0;
    coreMat.opacity = 1 - 0.75 * xr; coreMat.depthWrite = xr < 0.5;
    elev.forEach(o => { o.m.visible = xr > 0.2; const u = 0.5 + 0.5 * Math.sin((t - T0(5)) * o.sp * 2.2 + o.ph); o.m.position.y = 2 + u * (ROOF - 6); });

    // floor slabs branch out (S6), cutaway (S13-S14)
    cutY = t >= T0(13) && t < T0(15) ? PY - 0.1 : 999;
    slabs.forEach(m => {
      const { k, q, cx, cz } = m.userData;
      const kk = t < floorsA ? 0 : floorK(t, k);
      const show = kk > 0.001 && slabY(k) <= cutY + 0.2;
      m.visible = show;
      if (show) { m.position.set(cx * kk, slabY(k), cz * kk); m.scale.set(Math.max(0.05, kk), 1, Math.max(0.05, kk)); }
    });
    shafts.forEach(m => { if (cutY < 900) m.scale.y = (cutY) / CORE_H; });
    penthouse.visible = penthouse.visible && cutY > 900; spire.visible = spire.visible && cutY > 900;
    // glass (S10) + copper fascia, fins (S11) + colour wave (S12)
    if (t >= T0(10) - 0.1) {
      setInst(glassI, glassL, o => (t < glassT(o.k) ? 0 : 1), o => 6 * (1 - prog(t, glassT(o.k), 0.5, ease.out)) * 0);
      glassI.visible = true;
      // glass slides in from outside
      for (let i = 0; i < glassL.length; i++) {
        const o = glassL[i], k = prog(t, glassT(o.k), 0.55, ease.out);
        if (t < glassT(o.k) || o.p[1] - o.s[1] / 2 > cutY) continue;
        const [nx, nz] = rotQ(o.q, 0.7, 0.7);
        _o.position.set(o.p[0] + nx * 9 * (1 - k), o.p[1], o.p[2] + nz * 9 * (1 - k)); _o.rotation.set(0, o.ry, 0); _o.scale.set(o.s[0], o.s[1], o.s[2]);
        _o.updateMatrix(); glassI.setMatrixAt(i, _o.matrix);
      }
      glassI.instanceMatrix.needsUpdate = true;
    } else glassI.visible = false;
    if (t >= T0(11) - 0.1) {
      fasciaI.visible = hFinI.visible = vFinI.visible = true;
      const fk = o => (t < finT(o.k) ? 0 : prog(t, finT(o.k), 0.4, ease.back));
      setInst(fasciaI, fasciaL, fk); setInst(hFinI, hFinL, fk); setInst(vFinI, vFinL, fk);
      if (t >= T0(12) && t < T0(13) + 0.2) { colorWave(fasciaI, fasciaL, t); colorWave(hFinI, hFinL, t); colorWave(vFinI, vFinL, t); }
      else if (t >= T0(13) + 0.2 && !fasciaI.userData.green) { [fasciaI, hFinI, vFinI].forEach((m, j) => { const L = [fasciaL, hFinL, vFinL][j]; for (let i = 0; i < L.length; i++) m.setColorAt(i, copperB); m.instanceColor.needsUpdate = true; m.userData.green = true; }); }
    } else fasciaI.visible = hFinI.visible = vFinI.visible = false;

    cr.group.visible = (t >= T0(4) && t < T0(5)) || (t >= T0(6) && t < T0(8));
    if (cr.group.visible) { const hy = t < T0(6) ? lerp(8, CORE_H + 2, coreK) : lerp(slabY(2), ROOF + 2, prog(t, floorsA, floorsB - floorsA, ease.linear)); cr.aim(lerp(-6, 6, 0.5 + 0.5 * Math.sin(t * 0.8)), hy, 13); }
    // S7 taper wedge
    wedgeG.visible = t >= T0(7) + 0.3 && t < T0(8);
    if (wedgeG.visible) { const k = pk(t, T0(7) + 0.3, 0.5); wedgeG.scale.set(1, 1, 1); wedgeG.children[0].material.emissiveIntensity = 0.4 + 0.4 * Math.abs(Math.sin((t - T0(7)) * 4)); wedgeG.children[0].scale.set(1, Math.max(0.01, k), 1); }

    // S8 wind + wobble, damped by the taproot (S9)
    const wob = t >= T0(8) + 0.3 && t < T0(9) + 1.4 ? Math.sin((t - T0(8)) * 3.4) * 0.035 * (1 - prog(t, T0(9) + 0.4, 1.0)) : 0;
    tower.rotation.z = wob; tower.rotation.x = wob * 0.4;
    streaks.forEach(m => { const u = m.userData; m.visible = t >= T0(8) && t < T0(9); if (m.visible) m.position.set(-130 + ((u.x0 + (t - T0(8)) * u.v) % 260), u.y, u.z); });
    windMat.opacity = 0.8;
    // S9 taproot
    const xg = t >= T0(9) && t < T0(10) ? prog(t, T0(9), 0.4) * (1 - prog(t, T1(9) - 0.2, 0.3)) : 0;
    groundMat.opacity = 1 - 0.75 * xg; townMat.opacity = groundMat.opacity; groundMat.depthWrite = townMat.depthWrite = xg < 0.5;
    plaza.visible = xg < 0.5;
    const rg = prog(t, T0(9) + 0.4, 1.6, ease.out);
    rootG.visible = soil.visible = xg > 0.05; strata.forEach(m => (m.visible = xg > 0.05));
    tap.scale.set(1, Math.max(0.01, rg), 1);
    sideRoots.forEach((r, n) => { const k = clamp(rg * 1.6 - 0.5 - n * 0.04); r.scale.y = Math.max(0.001, r.userData.full * k); r.visible = k > 0.01; });
    rootMat.emissiveIntensity = 0.3 + 0.5 * Math.abs(Math.sin((t - T0(9)) * 3));

    // S13-S14 floor-plan cutaway
    const planOn = t >= T0(13) && t < T0(15);
    const sort = prog(t, T0(14) + 0.5, 1.6, ease.inOut);
    planPeople.forEach((o, n) => {
      o.p.visible = planOn;
      if (!planOn) return;
      // S13: everyone criss-crosses the whole floor; S14: each walks into its own wedge
      const a = o.ph + (t - T0(13)) * (0.9 + (n % 3) * 0.2);
      const mixX = Math.sin(a) * 8, mixZ = Math.cos(a * 1.3) * 8;
      const [qx, qz] = qCenter(o.q), sx = qx + Math.sin(a * 1.5) * o.r0, sz = qz + Math.cos(a * 1.5) * o.r0 * 0.6;
      o.p.position.set(lerp(mixX, sx, sort), PY + Math.abs(Math.sin(t * 8 + n)) * 0.08, lerp(mixZ, sz, sort));
    });
    const wall = prog(t, T0(14) + 0.3, 1.0, ease.out);
    parts.forEach(w => { w.visible = planOn && wall > 0.01; w.scale.y = Math.max(0.01, w.userData.h * wall); w.position.y = PY + w.userData.h * wall / 2; });
    tints.forEach((m, q) => { m.visible = planOn; m.material.opacity = 0.55 * prog(t, T0(14) + 0.6 + (q === APT ? 0.9 : q * 0.25), 0.4); });

    // S17 count ring
    const cK = prog(t, T0(17) + 0.2, D(17) * 0.75, ease.linear);
    const cf = Math.min(NF - 1, Math.floor(cK * NF));
    ring.visible = t >= T0(17) + 0.2 && t < T0(18);
    ring.position.y = slabY(cf) - 0.3;

    // Gus
    let gOn = false; twig.visible = false; fallTwig.visible = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const g = gusGag(t);
      gus.position.copy(g.p); gus.rotation.set(0, Math.PI, -g.peck * 0.5);   // faces -x (toward the west), side-on to the street
      gus.userData.flap(t, g.flying);
      twig.visible = !g.hit;
      if (g.hit) { const s = t - T0(16) - D(16) * 0.55 - 0.12; fallTwig.visible = true; fallTwig.position.set(gagPerch.x - 1.0, gagPerch.y + 0.9 - 4.9 * s * s, gagPerch.z + 0.2 + s * 0.6); fallTwig.rotation.set(s * 6, s * 3, s * 4); }
    }
    if (t >= T0(19) - 0.6) {
      gOn = true;
      const k = prog(t, T0(19) - 0.6, 1.0, ease.out);
      gus.position.set(endPerch.x + lerp(-7, 0, k), endPerch.y + lerp(4, 0, k), endPerch.z + lerp(-3, 0, k));
      gus.rotation.set(0, -2.64 + (k > 0.98 ? Math.sin(t * 2.4) * 0.12 : 0), 0);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) { gus.position.y = endPerch.y + Math.abs(Math.sin(t * 3.1)) * 0.04; gus.rotation.z = Math.max(0, Math.sin(t * 4.2)) * 0.18; }
    }
    gus.visible = gOn;
  });

  // ---------------- overlays in camera space ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const post = (t, cam) => {
    shown(Lb.warnCols, t, T0(2) + 0.4, T0(3), 0, 0.74, 0.075, cam);
    shown(B.peek, t, T0(2) + 1.2, T0(3), -0.35, -0.5, 0.09, cam);
    shown(Lb.shafts, t, wt(/four/i, 4), T0(5), 0, 0.74, 0.08, cam);
    shown(Lb.lifts, t, wt(/elevator/i, 5), T0(6), 0, 0.74, 0.08, cam);
    shown(Lb.noCol, t, wt(/column/i, 6), T0(7), 0, 0.74, 0.08, cam);
    shown(Lb.taper, t, wt(/taper/i, 7), T0(8), 0, 0.74, 0.08, cam);
    shown(Lb.tip, t, wt(/tipping/i, 8, 2), T0(9), 0, 0.72, 0.12, cam);
    shown(Lb.root, t, wt(/taproot/i, 9, 2), T0(10), 0, -0.72, 0.09, cam);
    shown(Lb.noLoad, t, wt(/load/i, 10), T0(11), 0, 0.74, 0.075, cam);
    shown(Lb.in20, t, wt(/^20|twenty/i, 11), T0(12), 0, 0.74, 0.075, cam);
    shown(B.hey, t, T0(13) + 0.7, T0(14), -0.45, 0.4, 0.09, cam);
    shown(B.nap, t, T0(13) + 1.4, T0(14), 0.15, -0.62, 0.09, cam);
    shown(Lb.offices, t, wt(/offices/i, 14), T0(15), 0, 0.76, 0.08, cam);
    shown(Lb.homes, t, wt(/apartments/i, 14), T0(15), 0, -0.76, 0.08, cam);
    shown(Lb.vHomes, t, wt(/upright/i, 15), T0(16), -0.3, 0.8, 0.07, cam);
    shown(Lb.hOff, t, wt(/flat/i, 15), T0(16), 0.3, -0.74, 0.07, cam);
    if (t >= T0(16) + D(16) * 0.55 + 0.12 && t < T0(17)) {
      const head = V3(); gus.updateMatrixWorld(); gus.localToWorld(head.set(0.8, 1.4, 0));
      const [hx, hy] = toScreen(head, cam);
      screenPlace(B.clang, cam, hx + 0.1, hy + 0.12, 0.09, pk(t, T0(16) + D(16) * 0.55 + 0.12));
    } else B.clang.visible = false;
    shown(counter, t, T0(17) + 0.2, T0(18), 0, 0.76, 0.085, cam);
    if (counter.visible) { const n = Math.min(NF, Math.floor(prog(t, T0(17) + 0.2, D(17) * 0.75, ease.linear) * NF) + 1); counter.userData.setText(n < NF ? `FLOOR ${n}` : `${NF} FLOORS`); }
    shown(Lb.title, t, T0(18) + 0.5, T0(19), 0, 0.80, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 1.0, T0(19), 0, 0.58, 0.055, cam);
    if (t >= T0(19) + 0.35) {
      const head = V3(); gus.updateMatrixWorld(); gus.localToWorld(head.set(0.8, 1.4, 0));
      const [hx, hy] = toScreen(head, cam);
      screenPlace(B.next, cam, hx + 0.13, hy - 0.12, 0.07, pk(t, T0(19) + 0.35));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.16 }), post);
  // S0 hook: fast low run down Main Street, close past the shopfronts, toward the empty lot
  dir.follow(0, (t, u) => {
    const z = lerp(330, 70, u), x = lerp(6.0, 2.5, u * u) + Math.sin(t * 2.1) * 0.3, y = lerp(4.0, 7.5, u * u);
    return { pos: [x, y, z], look: [x + lerp(5, -1, u), y + lerp(-0.3, 3, u), z - 18] };
  });
  dir.add({ t0: T0(1), from: { pos: [40, 5, 37], look: [0, 16, 0] }, to: { pos: [50, 22, 39], look: [0, 30, 0] }, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [15, 22, 30], look: [4, 24, 10.6] }, to: { pos: [-2, 30, 26], look: [-10, 30, 10.6] }, push: 0.04, drift: 0.12 })
    .add({ t0: T0(3), from: { pos: [6, 10, 78], look: [0, 18, 0] }, to: { pos: [4, 20, 58], look: [0, 22, 0] }, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [30, 3, 36], look: [0, 12, 0] }, to: { pos: [24, 16, 31], look: [0, 30, 0] }, drift: 0.35 })
    ;
  dir.follow(T0(5), (t, u) => { const a = lerp(0.3, 2.5, u), y = lerp(3, 50, ease.cruise(u)); return { pos: [Math.sin(a) * 15, y, Math.cos(a) * 15], look: [0, y + 3, 0] }; });
  dir
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 48, radius2: 38, height: 14, height2: 52, a0: 0.9, a1: -0.2, lookY: 32 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [24, slabY(tK) + 5, 22], look: [7, slabY(tK) - 0.4, 10.6] }, to: { pos: [5, slabY(tK) + 0.6, 16], look: [3, slabY(tK) - 0.4, 10.6] }, push: 0.04, drift: 0.12 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 44, radius2: 32, height: 22, height2: 34, a0: -0.75, a1: 0.05, lookY: 20 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [32, 16, 38], look: [0, -8, 0] }, to: { pos: [24, 6, 33], look: [0, -12, 0] }, push: 0.04, drift: 0.3 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 40, radius2: 32, height: 52, height2: 20, a0: -0.7, a1: 0.5, lookY: 26 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [22, 8, 28], look: [3, 20, 10] }, to: { pos: [14, 40, 22], look: [3, 44, 10] }, push: 0.03, drift: 0.2 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 36, radius2: 30, height: 10, height2: 48, a0: 0.2, a1: 1.3, lookY: 34 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [14, PY + 28, 22], look: [0, PY, 0] }, to: { pos: [9, PY + 20, 15], look: [0, PY, 0] }, push: 0.03, drift: 0.4 })
    .add({ t0: T0(14), orbit: { center: [0, PY, 0], radius: 10, radius2: 7, height: 34, height2: 28, a0: 0.4, a1: -0.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [-6, slabY(8) + 3, 30], look: [0, slabY(9), 10] }, to: { pos: [-1, slabY(9) + 1, 20], look: [0, slabY(9) + 0.5, 10] }, push: 0.03, drift: 0.15 });
  dir.follow(T0(16), (t, u) => {
    const g = gusGag(t).p;
    const d = lerp(6.5, 4.4, ease.cruise(u));
    return { pos: [g.x + 0.6 + Math.sin(u * 2) * 0.6, g.y + 1.3, g.z + d], look: [g.x - 0.2, g.y + 0.6, g.z] };
  });
  dir.follow(T0(17), (t, u) => {
    const y = lerp(4, ROOF + 22, ease.cruise(u));
    return { pos: [lerp(17, 21, u), y, lerp(36, 40, u)], look: [0, lerp(12, ROOF - 6, u), 0] };
  });
  dir.add({ t0: T0(18), from: { pos: [3, 3.2, 120], look: [0, 30, 0] }, to: { pos: [5, 9, 84], look: [0, 36, 0] }, drift: 0.12 });
  dir.follow(T0(19), (t, u) => {
    const g = endPerch.clone(); g.y += 0.4;
    const d = lerp(5.6, 3.3, ease.cruise(u)), a = lerp(0.68, 0.18, ease.linear(u));
    const v = V3(Math.sin(a), 0.1, Math.cos(a)).normalize();
    const pos = g.clone().addScaledVector(v, d);
    const look = g.clone().addScaledVector(v, -d).add(V3(0, 0.45 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([T0(2), wt(/four/i, 4), wt(/elevator/i, 5), wt(/taper/i, 7), wt(/tipping/i, 8, 2), wt(/taproot/i, 9, 2), wt(/^20|twenty/i, 11), wt(/three/i, 14), wt(/two/i, 15), T0(16) + D(16) * 0.55 + 0.12, wt(/^19|nineteen/i, 17), T0(18) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(2) + 0.4, wt(/four/i, 4), wt(/elevator/i, 5), wt(/column/i, 6), wt(/taper/i, 7), wt(/taproot/i, 9, 2), wt(/load/i, 10), wt(/^20|twenty/i, 11), T0(13) + 0.7, T0(13) + 1.4, wt(/offices/i, 14), wt(/apartments/i, 14), wt(/upright/i, 15), wt(/flat/i, 15), T0(18) + 0.5, T0(19) + 0.35].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + D(1) - 0.35, type: 'thud' }, { t: T0(16) + D(16) * 0.55 + 0.12, type: 'ding' }, { t: T0(17) + 0.2 + D(17) * 0.75, type: 'ding' }, { t: T0(4) + 1.9, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera clipping check ----------------
  scene.updateMatrixWorld(true);
  const boxes = solids.map(m => new THREE.Box3().setFromObject(m).expandByScalar(0.3));
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position;
    const inTower = (tower.visible || boxT.visible) && Math.abs(c.x) < 11.5 && Math.abs(c.z) < 11.5 && c.y < (cutY < 900 ? cutY : ROOF + 4);
    if (boxes.some(b => b.containsPoint(c)) || inTower || c.y < 0.8) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('price-tower: CAMERA INSIDE GEOMETRY at', bad.join(','));
  console.error(`price-tower: ${slabs.length} slabs, ${hFinL.length} h-fins, ${vFinL.length} v-fins`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
