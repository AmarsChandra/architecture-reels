// Dymaxion House: scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the house lot at the origin on a prairie-edge suburb; a street runs along x at z = +18;
// an open-sided aircraft factory shed runs along x at z = -70 (planes on one side, a conveyor on the other).
import { withFollow, screenPlace, toScreen, setRod, unitRod, inst } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const atIn = (re, i) => (W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) && re.test(w.w)) || {}).s;
  const wt = (re, i, d = 0.5) => atIn(re, i) ?? (T0(i) + d);
  scene.fog.near = 300; scene.fog.far = 1300;
  const _o = new THREE.Object3D();
  const unit = new THREE.BoxGeometry(1, 1, 1);

  // ---------------- house dimensions ----------------
  const R = 5.5, FY = 0.95, RIM = 3.3, DOME_H = 2.3, DT = RIM + DOME_H, NSEG = 16;
  const WIN0 = 1.75, WIN1 = 2.6;

  // ---------------- ground, lot, street ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), kit.mat(0xc9c08a, { roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; ground.receiveShadow = true; scene.add(ground);
  const lawn = kit.plane(scene, [34, 30], 0x8fc46a, [0, -0.02, -1]);
  const asphalt = kit.mat(0x4a4f55);
  kit.box(scene, [900, 0.12, 9], 0, [0, -0.04, 19], { material: asphalt });
  for (let x = -440; x < 440; x += 7) kit.box(scene, [3.2, 0.14, 0.3], 0xf2c14e, [x, -0.03, 19]);
  for (const z of [13.6, 24.4]) kit.box(scene, [900, 0.22, 2.2], 0xd0c9bb, [0, -0.04, z]);
  kit.box(scene, [2.2, 0.16, 9], 0xd9d4cb, [3, -0.04, 9.5]);        // front path
  // picket fence around the lot
  const fencePts = [];
  for (let x = -17; x <= 17; x += 0.8) { if (Math.abs(x - 3) > 1.6) fencePts.push([x, 13.2]); fencePts.push([x, -15.5]); }
  for (let z = -15.5; z <= 13.2; z += 0.8) { fencePts.push([-17, z]); fencePts.push([17, z]); }
  const posts = inst(scene, new THREE.BoxGeometry(0.12, 1.0, 0.12), kit.mat(0xf6f2e8), fencePts.length);
  fencePts.forEach(([x, z], i) => { _o.position.set(x, 0.5, z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); posts.setMatrixAt(i, _o.matrix); });
  for (const z of [13.2, -15.5]) kit.box(scene, [34, 0.1, 0.06], 0xf6f2e8, [0, 0.75, z]);
  for (const x of [-17, 17]) kit.box(scene, [0.06, 0.1, 28.7], 0xf6f2e8, [x, 0.75, -1.15]);
  // flower beds + bushes + mailbox
  const rF = rng(5);
  for (let n = 0; n < 26; n++) { const a = rF() * Math.PI * 2, r = 8.5 + rF() * 6; const x = Math.cos(a) * r, z = Math.sin(a) * r - 1; if (Math.abs(x - 3) < 2 && z > 5) continue; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + rF() * 0.5, 0), kit.mat([0x5f9e4a, 0x79b45a, 0xe86a8c, 0xf2c14e][n % 4])); b.position.set(x, 0.4, z); b.castShadow = true; scene.add(b); }
  kit.box(scene, [0.15, 1.1, 0.15], 0x3a3f47, [5.2, 0, 13.0]); kit.box(scene, [0.5, 0.4, 0.8], 0x2f5fa8, [5.2, 1.1, 13.0]);
  // grass tufts on the lawn and prairie (sway in the wind)
  const tuftList = [], rG = rng(19);
  for (let n = 0; n < 1600; n++) { const a = rG() * Math.PI * 2, r = 6.2 + rG() * 10; const x = Math.cos(a) * r, z = Math.sin(a) * r - 1; if (Math.abs(x) > 16.5 || z > 12.8 || z < -15) continue; if (Math.abs(x - 3) < 1.4 && z > 5) continue; tuftList.push([x, z, 0.25 + rG() * 0.3, 0]); }
  for (let n = 0; n < 1300; n++) { const x = -300 + rG() * 600, z = -40 - rG() * 6 + (rG() < 0.5 ? -rG() * 6 : 0); if (rG() < 0.5) tuftList.push([x, -110 - rG() * 200, 0.8 + rG() * 1.2, 1]); else tuftList.push([x, z, 0.6 + rG() * 0.6, 1]); }
  const tufts = inst(scene, new THREE.ConeGeometry(0.35, 1.2, 4), kit.mat(0x7fb75a), tuftList.length, false);
  { const c = new THREE.Color(); tuftList.forEach((o, i) => { c.setHex(o[3] ? 0xb3a65c : [0x6faa55, 0x86c26a, 0x5f9e4a][i % 3]); tufts.setColorAt(i, c); }); tufts.instanceColor.needsUpdate = true; }
  let windK = 0.3;
  const setTufts = t => { tuftList.forEach(([x, z, s], i) => { _o.position.set(x, 0.55 * s, z); _o.rotation.set(Math.sin(t * 4 + x * 0.3) * 0.25 * windK, 0, Math.sin(t * 5 + z * 0.37) * 0.35 * windK); _o.scale.setScalar(s); _o.updateMatrix(); tufts.setMatrixAt(i, _o.matrix); }); tufts.instanceMatrix.needsUpdate = true; };

  // ---------------- suburb: houses with gable roofs ----------------
  const roofGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 3, 1); roofGeo.rotateZ(Math.PI / 2); roofGeo.rotateX(Math.PI / 6);
  { const p = roofGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, (p.getY(i) + 0.25) * 1.333); roofGeo.computeVertexNormals(); }
  const houseCols = [0xb0603f, 0x9a4e3a, 0xe9dcc0, 0xc9d6df, 0xe6c9a8, 0xd9e3cf, 0xf2e3c6, 0x8a5a44];
  const rH = rng(31);
  const subHouse = (x, z, w, d, h) => {
    kit.box(scene, [w, h, d], houseCols[Math.floor(rH() * houseCols.length)], [x, 0, z]);
    const rf = new THREE.Mesh(roofGeo, kit.mat([0x5a4a42, 0x4f5459, 0x7a3b2a][Math.floor(rH() * 3)])); rf.scale.set(w + 0.8, 2.4, d + 0.8); rf.position.set(x, h, z); rf.castShadow = true; scene.add(rf);
    kit.box(scene, [1.2, 2.1, 0.1], 0x6b4a33, [x, 0, z + d / 2 + 0.02]);
    for (const s of [-1, 1]) kit.box(scene, [1.3, 1.1, 0.1], 0x3d566e, [x + s * w * 0.28, 1.2, z + d / 2 + 0.02], { roughness: 0.3 });
  };
  for (let x = -260; x <= 260; x += 17) for (const z of [33, 58, 83, 108]) { if (rH() < 0.12) continue; subHouse(x + (rH() - 0.5) * 3, z, 9 + rH() * 3, 8 + rH() * 2, 3.2 + rH() * 1.5); if (rH() < 0.6) kit.tree(scene, [x + 7, 0, z + 5], 1.1 + rH() * 0.8); }
  for (const x of [-34, -51, 34, 51, -68, 68, -85, 85]) { subHouse(x, -2, 10, 9, 3.6 + rH()); kit.tree(scene, [x + 7, 0, 6], 1.3); }
  for (let z = 45; z <= 120; z += 25) kit.box(scene, [900, 0.1, 6], 0, [0, -0.04, z], { material: asphalt });
  for (let x = -250; x < 260; x += 8) if (rH() < 0.5) kit.tree(scene, [x, 0, 27.5], 1.2 + rH() * 0.6);
  // landmarks on the horizon: water tower + grain silos
  const wtw = new THREE.Group(); wtw.position.set(110, 0, 140); scene.add(wtw);
  for (const [dx, dz] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) kit.box(wtw, [0.6, 26, 0.6], 0x9aa0a6, [dx, 0, dz]);
  { const tk = new THREE.Mesh(new THREE.SphereGeometry(7, 16, 10), kit.mat(0x9fc3d6)); tk.scale.y = 0.75; tk.position.y = 31; tk.castShadow = true; wtw.add(tk); }
  const silo = new THREE.Group(); silo.position.set(-170, 0, 150); scene.add(silo);
  for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 34, 16), kit.mat(0xe4e0d6)); c.position.set((i % 3) * 10.2, 17, Math.floor(i / 3) * 10.2); c.castShadow = true; silo.add(c); }

  // ---------------- street traffic + people ----------------
  const traffic = [];
  for (let n = 0; n < 48; n++) { const d = n % 2 ? 1 : -1; const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], d > 0 ? 0 : Math.PI); traffic.push({ c, z: 19 + (d > 0 ? 2.2 : -2.2), v: d * (10 + (n % 4) * 2), x0: (n * 61 + (n % 5) * 17) % 600 }); }
  for (let n = 0; n < 14; n++) kit.car(scene, [-70 + n * 11 + (n % 3), 0, 24.8 - 1.7], P.cars[(n + 3) % P.cars.length], 0);
  const walkers = [];
  for (let n = 0; n < 110; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: n % 2 ? 13.6 + (n % 3) * 0.4 - 0.4 : 24.4 + (n % 3) * 0.4 - 0.4, v: (n % 3 ? 1 : -1) * (1.2 + (n % 4) * 0.3), x0: (n * 37) % 400 });
  const lotFolk = [];
  for (let n = 0; n < 9; n++) lotFolk.push({ p: kit.person(scene, [0, 0, 0]), a0: n * 0.7 + 0.3, r: 8.2 + (n % 3) * 1.4, v: (n % 2 ? 1 : -1) * (0.08 + (n % 3) * 0.03) });
  on(t => {
    traffic.forEach(o => { const x = -300 + (((o.x0 + o.v * t) % 600) + 600) % 600; o.c.position.set(x, 0, o.z); });
    walkers.forEach((w, n) => { const x = -200 + (((w.x0 + w.v * t) % 400) + 400) % 400; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z); });
  });

  // ---------------- aircraft factory shed (z -88..-52) ----------------
  const FZ = -70, FX0 = -150, FX1 = 120, ROOF = 13;
  const shed = new THREE.Group(); scene.add(shed);
  kit.box(shed, [FX1 - FX0, 0.12, 46], 0xd9d4cb, [(FX0 + FX1) / 2, -0.04, FZ]);
  for (let x = FX0; x <= FX1; x += 3) kit.box(shed, [1.4, 0.14, 0.25], 0xf2b632, [x, -0.02, FZ + 4.5]);   // hazard line
  const colGeo = new THREE.BoxGeometry(0.8, ROOF, 0.8), colL = [];
  for (let x = FX0; x <= FX1; x += 8) for (const z of [FZ - 22, FZ + 22]) colL.push([x, z]);
  const colI = inst(shed, colGeo, kit.mat(0x3a3f47), colL.length);
  colL.forEach(([x, z], i) => { _o.position.set(x, ROOF / 2, z); _o.scale.set(1, 1, 1); _o.rotation.set(0, 0, 0); _o.updateMatrix(); colI.setMatrixAt(i, _o.matrix); });
  const bandI = inst(shed, new THREE.BoxGeometry(0.86, 0.6, 0.86), kit.mat(0xf2b632), colL.length * 3);
  colL.forEach(([x, z], i) => { for (let k = 0; k < 3; k++) { _o.position.set(x, 1 + k * 1.2, z); _o.updateMatrix(); bandI.setMatrixAt(i * 3 + k, _o.matrix); } });
  kit.box(shed, [FX1 - FX0 + 2, 0.8, 46], 0xb4bcc6, [(FX0 + FX1) / 2, ROOF, FZ]);
  for (let x = FX0; x <= FX1; x += 8) { kit.box(shed, [0.4, 1.4, 44], 0x6b7178, [x, ROOF - 1.4, FZ]); }
  for (let x = FX0 + 4; x <= FX1; x += 8) for (const z of [FZ - 9, FZ + 9]) { kit.box(shed, [0.06, 2.2, 0.06], 0x333333, [x, ROOF - 3.6, z]); kit.box(shed, [1.4, 0.5, 1.4], 0xffe9a8, [x, ROOF - 3.9, z], { emissive: 0xffd27a, emissiveIntensity: 0.9 }); }
  for (let x = FX0; x < FX1; x += 1.6) kit.box(shed, [0.9, 0.35, 0.18], 0x6d6f73, [x, 0.6, FZ + 6]);   // conveyor rollers
  for (const dz of [1.3, 10.7]) kit.box(shed, [FX1 - FX0, 0.25, 0.3], 0x555b61, [(FX0 + FX1) / 2, 0.5, FZ + dz]);
  // aircraft on the line (silver, red stripe)
  const alu = kit.mat(0xd5dade, { roughness: 0.45, metalness: 0.15 });
  const makePlane = (parent, s = 1) => {
    const g = new THREE.Group();
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.7, 12, 12), alu); fus.rotation.z = Math.PI / 2; fus.position.y = 2.2; fus.castShadow = true; g.add(fus);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), alu); nose.position.set(6, 2.2, 0); nose.scale.set(1.4, 1, 1); g.add(nose);
    kit.box(g, [12.1, 0.25, 1.85], 0xd8321f, [0, 2.05, 0], { center: true }).scale.set(1, 1, 1);
    kit.box(g, [2.4, 0.22, 15], 0xc7ccd2, [0.8, 1.9, 0], { center: true });
    kit.box(g, [1.2, 0.16, 5], 0xc7ccd2, [-5.4, 2.6, 0], { center: true });
    kit.box(g, [1.6, 2.2, 0.16], 0xd8321f, [-5.6, 3.6, 0], { center: true });
    for (const s2 of [-1, 1]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 10), kit.mat(0x6d6f73)); e.rotation.z = Math.PI / 2; e.position.set(1.4, 1.5, s2 * 3.2); g.add(e); const pr = kit.box(g, [0.08, 2.0, 0.25], 0x222222, [2.25, 1.5, s2 * 3.2], { center: true }); pr.userData.prop = true; }
    kit.box(g, [0.2, 1.4, 0.2], 0x333333, [3.5, 0, 0]); kit.box(g, [0.2, 1.4, 0.2], 0x333333, [0, 0, 1.6]); kit.box(g, [0.2, 1.4, 0.2], 0x333333, [0, 0, -1.6]);
    g.scale.setScalar(s); parent.add(g); return g;
  };
  const planes = [];
  for (let x = FX0 + 10; x < FX1 - 6; x += 17) planes.push(makePlane(shed, 1));
  planes.forEach((g, i) => g.position.set(FX0 + 10 + i * 17, 0, FZ - 10));
  // workers + spark bursts at the planes
  const workers = [];
  for (let i = 0; i < planes.length * 3; i++) workers.push({ p: kit.person(shed, [0, 0, 0]), x: planes[Math.floor(i / 3)].position.x + [-3, 2, 5][i % 3], z: FZ - 10 + [2.6, -2.8, 2.2][i % 3], ph: i });
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd27a });
  const sparks = inst(shed, new THREE.BoxGeometry(0.12, 0.12, 0.12), sparkMat, planes.length * 10, false);
  // ladders / parts carts on the conveyor side
  for (let x = FX0 + 6; x < FX1; x += 13) { kit.box(shed, [2.2, 1.0, 1.4], [0x2f5fa8, 0xe8402f, 0x2f7d5b][Math.floor(x) % 3 < 0 ? 0 : Math.abs(Math.floor(x)) % 3], [x, 0, FZ - 1.8]); kit.box(shed, [1.6, 0.6, 1.0], 0xc7ccd2, [x, 1.0, FZ - 1.8]); }
  on(t => {
    workers.forEach((w, n) => { w.p.position.set(w.x + Math.sin(t * 1.3 + w.ph) * 1.2, Math.abs(Math.sin(t * 7 + n)) * 0.06, w.z); w.p.rotation.y = t + n; });
    let k = 0;
    planes.forEach((g, i) => {
      g.children.forEach(c => { if (c.userData.prop) c.rotation.x = t * 9 + i; });
      for (let j = 0; j < 10; j++) {
        const ph = ((t * 2.2 + j * 0.1 + i * 0.37) % 1);
        const a = j * 2.4 + i, sp = 2.2 * ph;
        _o.position.set(g.position.x + 2 + Math.cos(a) * sp, 2.2 + Math.sin(j * 1.7) * sp * 0.6 - ph * ph * 1.5, g.position.z + 1.1 + Math.sin(a) * sp);
        _o.rotation.set(0, 0, 0); _o.scale.setScalar(1 - ph); _o.updateMatrix(); sparks.setMatrixAt(k++, _o.matrix);
      }
    });
    sparks.instanceMatrix.needsUpdate = true;
  });
  // parking + fence between the lot and the factory
  for (let n = 0; n < 24; n++) kit.car(scene, [-60 + n * 5.2, 0, -40 + (n % 2) * 0.4], P.cars[(n + 1) % P.cars.length], Math.PI / 2);
  kit.box(scene, [300, 0.1, 10], 0, [0, -0.04, -40], { material: asphalt });
  // runway + flying plane (fly-over in S8)
  kit.box(scene, [900, 0.1, 30], 0x5a5f66, [0, -0.03, -125]);
  const flyer = makePlane(scene, 1.3); flyer.visible = false;

  // ---------------- giant dial scale (S2, S9) ----------------
  const dial = new THREE.Group(); dial.position.set(8, 0, 6); dial.rotation.y = -0.45; scene.add(dial);
  kit.box(dial, [0.4, 3.2, 0.4], 0x3a3f47, [0, 0, 0]);
  { const face = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 32), kit.mat(0xf6f2e8)); face.rotation.x = Math.PI / 2; face.position.y = 5.5; face.castShadow = true; dial.add(face);
    const rimM = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.18, 8, 32), kit.mat(0xd8321f)); rimM.position.set(0, 5.5, 0.05); dial.add(rimM);
    for (let k = 0; k <= 12; k++) { const a = -2.4 + k * 4.8 / 12; const tk = kit.box(dial, [0.1, k % 3 ? 0.35 : 0.6, 0.06], 0x222222, [Math.sin(a) * 1.95, 5.5 + Math.cos(a) * 1.95, 0.18], { center: true }); tk.rotation.z = -a; }
    const redZone = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.75, 16, 1, Math.PI / 2 - 2.4, 0.9), new THREE.MeshBasicMaterial({ color: 0xff4a2e, side: THREE.DoubleSide })); redZone.position.set(0, 5.5, 0.17); redZone.rotation.z = 0; dial.add(redZone); }
  const needle = new THREE.Group(); needle.position.set(0, 5.5, 0.25); dial.add(needle);
  kit.box(needle, [0.14, 2.0, 0.06], 0x222222, [0, 0, 0]);
  { const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 12), kit.mat(0x222222)); hub.rotation.x = Math.PI / 2; needle.add(hub); }
  const plate = kit.box(scene, [13, 0.18, 13], 0x8e959c, [0, -0.05, 0]);
  const cracks = [];
  for (let n = 0; n < 14; n++) { const a = n / 14 * Math.PI * 2 + 0.2, m = kit.box(scene, [3 + (n % 3), 0.04, 0.12], 0x3a2e24, [Math.cos(a) * 8.5, 0.02, Math.sin(a) * 7.5]); m.rotation.y = -a; cracks.push(m); }

  // ---------------- S1-S3 brick house ----------------
  const BW = 10, BD = 8, NC = 14, CH = 0.25;
  const brickG = new THREE.Group(); scene.add(brickG);
  const found = kit.box(brickG, [BW + 0.6, 0.6, BD + 0.6], 0xa9a49a, [0, -0.3, 0]);
  const bricks = [], brickCols = [0xa4503a, 0xb8603f, 0x94473a];
  for (let c = 0; c < NC; c++) {
    const y = 0.3 + c * CH, col = brickCols[c % 3];
    for (const [w, d, x, z] of [[BW, 0.32, 0, BD / 2], [BW, 0.32, 0, -BD / 2], [0.32, BD, BW / 2, 0], [0.32, BD, -BW / 2, 0]]) {
      const nb = w > 1 ? 5 : 4;
      for (let k = 0; k < nb; k++) {
        const sw = w > 1 ? w / nb : w, sd = w > 1 ? d : d / nb;
        const px = w > 1 ? -w / 2 + sw * (k + 0.5) + (c % 2 ? 0.25 : -0.25) * 0 : x, pz = w > 1 ? z : -d / 2 + sd * (k + 0.5);
        const m = kit.box(brickG, [sw - 0.06, CH - 0.04, sd - 0.06], (k + c) % 2 ? col : brickCols[(c + 1) % 3], [px, y, pz]);
        m.userData = { c, base: m.position.clone(), r: m.rotation.clone(), seed: bricks.length };
        bricks.push(m);
      }
    }
  }
  const bWin = [];
  for (const x of [-3, 3]) bWin.push(kit.box(brickG, [1.6, 1.3, 0.4], 0x3d566e, [x, 1.3, BD / 2 + 0.01], { roughness: 0.3 }));
  bWin.push(kit.box(brickG, [1.2, 2.2, 0.4], 0x6b4a33, [0, 0.3, BD / 2 + 0.02]));
  const bRoof = new THREE.Mesh(roofGeo, kit.mat(0x5a4a42)); bRoof.scale.set(BW + 1.0, 3.0, BD + 1.0); bRoof.castShadow = true; brickG.add(bRoof);
  const bChim = kit.box(brickG, [0.9, 2.5, 0.9], 0x94473a, [3, 3.6, -1]);
  // tent (S3)
  const tentG = new THREE.Group(); scene.add(tentG);
  { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'); for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f6f2e8' : '#ff6b3d'; g.fillRect(i * 16, 0, 16, 32); }
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(4.6, 4.6, 16, 1, true), new THREE.MeshStandardMaterial({ map: tx, side: THREE.DoubleSide, roughness: 0.8 })); cone.position.y = 2.3; cone.castShadow = true; tentG.add(cone);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5.6, 8), kit.mat(0x8a6a4a)); pole.position.y = 2.8; tentG.add(pole);
    const flag = kit.box(tentG, [0.9, 0.5, 0.05], 0xe8402f, [0.45, 5.3, 0]); flag.userData.flag = true;
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; kit.rod(tentG, [Math.cos(a) * 4.0, 0.6, Math.sin(a) * 4.0], [Math.cos(a) * 6.2, 0, Math.sin(a) * 6.2], 0.03, 0x555555); } }
  tentG.visible = false;

  // ---------------- the Dymaxion house ----------------
  const house = new THREE.Group(); scene.add(house);
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, roughness: 0.25, metalness: 0.5, transparent: true, opacity: 1 });
  const footing = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.45, 20), kit.mat(0xa9a49a)); footing.geometry.translate(0, 0.2, 0); footing.castShadow = footing.receiveShadow = true; house.add(footing);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, DT - 0.1, 14), steel); mast.geometry.translate(0, (DT - 0.1) / 2, 0); mast.castShadow = true; house.add(mast);
  const mastCap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 14), kit.mat(0x8e959c)); mastCap.position.y = DT - 0.25; house.add(mastCap);
  // pipes + wires inside the mast (S5)
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x4fa3ff, emissive: 0x2f7dff, emissiveIntensity: 0.8 });
  const wireMat = new THREE.MeshStandardMaterial({ color: 0xffd23f, emissive: 0xffb400, emissiveIntensity: 0.8 });
  const utilRise = [], utilBranch = [];
  [[pipeMat, 0.09, 0.08], [wireMat, -0.09, 0.05], [pipeMat, 0.0, 0.06]].forEach(([m, off, r], i) => { const rod = unitRod(house, r, m); setRod(rod, V3(off, 0.2, off * 0.5), V3(off, DT - 0.6, off * 0.5)); rod.userData.full = rod.scale.y; utilRise.push(rod); });
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2, y = k % 2 ? 1.2 : 2.6; const rod = unitRod(house, 0.07, k % 2 ? pipeMat : wireMat); setRod(rod, V3(0, y, 0), V3(Math.cos(a) * (R - 1), y, Math.sin(a) * (R - 1))); rod.userData.full = rod.scale.y; utilBranch.push(rod);
  }
  const fixtures = [];
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.2, y = k % 2 ? 1.2 : 2.6; const f = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), k % 2 ? pipeMat : wireMat); f.position.set(Math.cos(a) * (R - 1), y, Math.sin(a) * (R - 1)); house.add(f); fixtures.push(f); }
  // cables: umbrella ribs from the mast top to the rim, plus hangers down to the floor rim
  const cableMat = kit.mat(0x2d3a46);
  const ribs = [], hangers = [];
  for (let k = 0; k < NSEG; k++) {
    const a = k / NSEG * Math.PI * 2;
    const rb = unitRod(house, 0.05, cableMat); setRod(rb, V3(0, DT - 0.2, 0), V3(Math.cos(a) * R, RIM, Math.sin(a) * R)); rb.userData.full = rb.scale.y; ribs.push(rb);
    const hg = unitRod(house, 0.05, cableMat); hg.userData.a = a; hangers.push(hg);
  }
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.24, 40), kit.mat(0xb7a58a)); floor.castShadow = floor.receiveShadow = true; house.add(floor);
  const floorRing = new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 6, 40), kit.mat(0x8e959c)); floorRing.rotation.x = Math.PI / 2; floor.add(floorRing);
  // skin panels
  const skin = new THREE.MeshStandardMaterial({ color: 0xdfe3e7, roughness: 0.4, metalness: 0.15, transparent: true, opacity: 1 });
  const skinDark = new THREE.MeshStandardMaterial({ color: 0xc3c9cf, roughness: 0.4, metalness: 0.15, transparent: true, opacity: 1 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x6f9fc2, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.45, depthWrite: false });
  const segA = Math.PI * 2 / NSEG;
  const panels = [];   // {m, kind, k}
  for (let k = 0; k < NSEG; k++) {
    const th = k * segA;
    const mk = (geo, m, kind, yc) => { const mesh = new THREE.Mesh(geo, m); mesh.castShadow = kind !== 'glass'; mesh.receiveShadow = true; mesh.userData = { kind, k, th: th + segA / 2, yc }; house.add(mesh); panels.push(mesh); return mesh; };
    const g1 = new THREE.CylinderGeometry(R + 0.04, R + 0.04, WIN0 - FY, 3, 1, true, th, segA - 0.012); g1.translate(0, (WIN0 + FY) / 2, 0); mk(g1, k % 2 ? skin : skinDark, 'wall', (WIN0 + FY) / 2);
    const g2 = new THREE.CylinderGeometry(R, R, WIN1 - WIN0, 3, 1, true, th, segA - 0.012); g2.translate(0, (WIN0 + WIN1) / 2, 0); mk(g2, glass, 'glass', (WIN0 + WIN1) / 2);
    const g3 = new THREE.CylinderGeometry(R + 0.04, R + 0.04, RIM - WIN1, 3, 1, true, th, segA - 0.012); g3.translate(0, (WIN1 + RIM) / 2, 0); mk(g3, k % 2 ? skinDark : skin, 'wall', (WIN1 + RIM) / 2);
    const g4 = new THREE.ConeGeometry(R + 0.12, DOME_H, 2, 1, true, th, segA - 0.01); g4.translate(0, RIM + DOME_H / 2, 0); mk(g4, k % 2 ? skin : skinDark, 'cone', RIM + DOME_H / 2);
    const g5 = new THREE.SphereGeometry(R + 0.12, 3, 6, th, segA - 0.01, 0, Math.PI / 2); g5.scale(1, DOME_H / (R + 0.12), 1); g5.translate(0, RIM, 0); mk(g5, k % 2 ? skinDark : skin, 'dome', RIM + 1);
  }
  const mullions = [];
  for (let k = 0; k < NSEG; k++) { const a = k * segA; const m = kit.box(house, [0.12, WIN1 - WIN0, 0.12], 0x8e959c, [Math.sin(a) * (R + 0.03), WIN0, Math.cos(a) * (R + 0.03)]); mullions.push(m); }
  const eave = new THREE.Mesh(new THREE.TorusGeometry(R + 0.12, 0.13, 6, 48), kit.mat(0xaeb5bc)); eave.rotation.x = Math.PI / 2; eave.position.y = RIM; house.add(eave);
  // roof vent (S13+): rotating cowl with a tailfin
  const vent = new THREE.Group(); vent.position.y = DT - 0.1; house.add(vent);
  { const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.5, 16), skinDark); base.position.y = 0.25; vent.add(base);
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), skin); hood.position.y = 0.5; hood.scale.set(1.35, 0.75, 1); vent.add(hood);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), kit.mat(0x2d3a46)); mouth.rotation.y = Math.PI / 2; mouth.position.set(0.82, 0.62, 0); vent.add(mouth);
    const fin = kit.box(vent, [1.3, 1.0, 0.06], 0xd8321f, [-1.2, 0.5, 0]);
    kit.box(vent, [1.0, 0.1, 0.1], 0x8e959c, [-0.7, 0.75, 0]); }
  const VENT_TOP = DT - 0.1 + 0.5 + 0.62 * 0.75;    // top of the hood
  // people inside (S12)
  const inside = [];
  for (let n = 0; n < 4; n++) { const p = kit.person(house, [Math.cos(n * 1.6) * 2.8, FY + 0.12, Math.sin(n * 1.6) * 2.8], 1.0); inside.push(p); }
  // heat shimmer (S12)
  const heatMat = new THREE.MeshBasicMaterial({ color: 0xffa64d, transparent: true, opacity: 0.55, depthWrite: false });
  const heat = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.2, 0.08), heatMat); m.userData = { a: n * 2.39, r: 1 + (n * 0.37) % 4.5, ph: (n * 0.173) % 1 }; scene.add(m); heat.push(m); }
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe37a, fog: false })); scene.add(sunDisc);
  const sunRays = []; for (let n = 0; n < 12; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 0.5), new THREE.MeshBasicMaterial({ color: 0xffd23f, fog: false })); scene.add(m); sunRays.push(m); }
  // airflow particles (S13)
  const airMat = new THREE.MeshBasicMaterial({ color: 0x2fb8ff });
  const airN = 60, air = inst(scene, new THREE.SphereGeometry(0.24, 8, 6), airMat, airN, false);
  // wind streaks (S10-S11)
  const streakMat = new THREE.MeshBasicMaterial({ color: 0x3f7fd0, transparent: true, opacity: 0.9 });
  const streakN = 170, streaks = inst(scene, new THREE.BoxGeometry(2.6, 0.15, 0.15), streakMat, streakN, false);
  const streakL = []; { const r = rng(77); for (let n = 0; n < streakN; n++) streakL.push({ y: 0.5 + r() * 7.5, z: -12 + r() * 24, x0: r() * 70, v: 26 + r() * 12 }); }
  // feathers (S14)
  const feathers = []; for (let n = 0; n < 12; n++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.09), kit.mat(0xa8b0bc)); scene.add(f); feathers.push(f); }

  // ---------------- truck with the shipping tube (S15-S16) ----------------
  const truck = new THREE.Group(); scene.add(truck);
  kit.box(truck, [2.6, 2.6, 2.4], 0x2f5fa8, [4.2, 0.6, 0]); kit.box(truck, [0.1, 1.0, 2.0], 0x2d3a46, [5.52, 2.0, 0]);
  kit.box(truck, [7, 0.4, 2.4], 0x3a3f47, [-0.6, 0.8, 0]);
  const wheels = [];
  for (const [dx, dz] of [[4.3, 1.15], [4.3, -1.15], [-2, 1.15], [-2, -1.15], [-3.3, 1.15], [-3.3, -1.15]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 12), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); truck.add(w); wheels.push(w); }
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 5.2, 20), new THREE.MeshStandardMaterial({ color: 0xbfc6cd, roughness: 0.3, metalness: 0.4 })); tube.rotation.z = Math.PI / 2; tube.position.set(-0.6, 1.8, 0); tube.castShadow = true; truck.add(tube);
  for (const dx of [-2.2, -0.6, 1.0]) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.06, 6, 20), kit.mat(0xd8321f)); band.rotation.y = Math.PI / 2; band.position.set(dx, 1.8, 0); truck.add(band); }
  const cap = new THREE.Mesh(new THREE.CircleGeometry(0.75, 20), kit.mat(0x8e959c)); cap.rotation.y = -Math.PI / 2; cap.position.set(-3.22, 1.8, 0); truck.add(cap);
  const TRUCK_STOP = V3(6, 0, 16.9);
  const tubeMouth = () => truck.localToWorld(V3(-3.3, 1.8, 0));
  const crew = []; for (let n = 0; n < 5; n++) crew.push(kit.person(scene, [0, 0, 0]));

  // ---------------- factory-line copies (S17-S18) ----------------
  const copyHouse = () => {
    const g = new THREE.Group();
    const f = new THREE.Mesh(floor.geometry, floor.material); f.position.y = FY; g.add(f);
    panels.forEach(p => { if (p.userData.kind === 'cone') return; const m = new THREE.Mesh(p.geometry, p.material); g.add(m); });
    const e = new THREE.Mesh(eave.geometry, eave.material); e.rotation.x = Math.PI / 2; e.position.y = RIM; g.add(e);
    const v = vent.clone(); g.add(v);
    const ms = new THREE.Mesh(mast.geometry, kit.mat(0xcfd6dc)); g.add(ms);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(g); return g;
  };
  const copies = []; for (let n = 0; n < 6; n++) copies.push(copyHouse());
  const LINE_Z = FZ + 6;
  const lineX = (t, n) => { const stopK = prog(t, T0(18) + 0.2, 1.2, ease.out); const s = t < T0(18) + 0.2 ? (t - T0(17)) * 5 : (T0(18) + 0.2 - T0(17)) * 5 + 5 * (1.2 / 3) * stopK; return -30 + n * 16 + s; };

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const END_P = V3(5.2, 1.5, 13.0);                    // final perch: the mailbox by the front gate, street behind

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    houseQ: lab('HOUSE?'), t140: lab('≈ 140 TONS', { color: '#ff8a7a' }), mast: lab('ONE STEEL MAST'), util: lab('PIPES + WIRES'),
    cables: lab('CABLES'), hangs: lab('THE FLOOR HANGS'), alu: lab('THIN ALUMINUM'), t3: lab('≈ 3 TONS', { color: '#9cf0a8' }),
    wobble: lab('WOBBLE!', { color: '#ff8a7a' }), drag: lab('ROUND = LESS DRAG'), hot: lab('STUFFY!', { color: '#ffb27a' }),
    vent: lab('ROOF VENT'), air: lab('FRESH AIR IN', { color: '#9fe0ff' }), tube: lab('ONE METAL TUBE'), day: lab('ABOUT A DAY'),
    line: lab('AIRCRAFT LINE'), title: lab('DYMAXION HOUSE'), sub: lab('Wichita, Kansas'),
  };
  const B = { phew: kit.bubble(scene, 'Phew…', [0, 0, 0], 3), whee: kit.bubble(scene, 'WHEEE!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- timeline helpers ----------------
  const iS1 = T0(1), courseT = c => iS1 + 0.45 + (c / NC) * (D(1) - 1.7);
  const roofDrop = T1(1) - 1.0;
  const crumbleT = T0(3) + 0.15;
  const tentT = T0(3) + 1.3;
  const mastT = T0(4) + 0.3;
  const ribT = T0(6) + 0.2, floorT = T0(7) + 0.1;
  const panelT = k => T0(8) + 0.15 + (k / NSEG) * (D(8) - 0.9);
  const domeT = wt(/round/i, 11);
  const ventT = T0(13) + 0.25;
  const gustT = wt(/gust/i, 14, 2.0);
  const packT = T0(15) + 0.9, packD = D(15) - 1.1;
  const asmT = T0(16) + 1.5, asmD = D(16) - 1.8;
  // each panel's "pack order" 0..1 (for the tube), used in S15 (pack) and S16 (unpack)
  const packOrder = m => { const o = { dome: 0, cone: 0, glass: 0.2, wall: 0.35 }[m.userData.kind] ?? 0.5; return o + (m.userData.k / NSEG) * 0.25; };
  const packK = (t, o) => (t < T0(15) ? 0 : t < T0(16) ? prog(t, packT + o * packD * 0.6, packD * 0.4, ease.in) : 1 - prog(t, asmT + (1 - o) * asmD * 0.6, asmD * 0.4, ease.out));
  const ventAngle = t => {
    let a = 0.6 + Math.sin(t * 0.7) * 0.25;
    if (t >= T0(13) && t < T0(14)) a += Math.sin((t - T0(13)) * 1.8) * 0.9;
    if (t >= gustT && t < T0(15)) { const s = t - gustT, dur = T1(14) - gustT + 0.5; a += 6 * Math.PI * ease.out(clamp(s / dur)); }
    if (t >= T0(15)) a += 6 * Math.PI;
    if (t >= T0(19)) a = Math.PI / 2 + Math.sin(t * 0.9) * 0.08;
    return a;
  };
  const gusPerch = (t) => {      // Gus on top of the vent hood, rotating with it
    const a = ventAngle(t), off = V3(-0.15, 0, 0).applyAxisAngle(V3(0, 1, 0), a);
    return { p: V3(off.x, VENT_TOP - 0.05, off.z), a };
  };
  const gusGag = t => {
    const s = t - T0(14), land = 1.4;
    const k = clamp(s / land), e = ease.out(k);
    const per = gusPerch(t);
    const p = per.p.clone().add(V3(lerp(9, 0, e), lerp(5, 0, e) + Math.sin(k * Math.PI) * 1.2, lerp(6, 0, e)));
    return { p, a: k < 1 ? Math.atan2(6, -9) + Math.PI : per.a, flying: k < 1 };
  };

  // ---------------- per-frame update ----------------
  on(t => {
    const gold = prog(t, T0(19) - 0.2, 1.4);
    setGolden(gold);
    // S16 time-lapse: the sun sweeps across the sky
    const lapse = t >= T0(16) && t < T0(17) ? prog(t, asmT - 0.3, asmD + 0.3, ease.linear) : 0;
    const sa = lapse > 0 ? lerp(-1.3, 1.3, lapse) : 0.6;
    sun.position.set(Math.sin(sa) * 200 + 120 * gold, (lapse > 0 ? 90 + 130 * Math.cos(sa) : 200 - 140 * gold), 140 + Math.cos(sa) * 40);
    sun.target.position.set(0, 0, 0);
    windK = (t >= T0(10) && t < T0(12)) || (t >= gustT && t < T0(15)) ? 1 : 0.3;
    setTufts(t);

    // ----- truck (S15-S16)
    truck.visible = t >= T0(15) && t < T0(17);
    if (truck.visible) {
      let x = TRUCK_STOP.x;
      if (t >= T0(16)) x = lerp(-70, TRUCK_STOP.x, prog(t, T0(16), 1.4, ease.out));
      truck.position.set(x, 0, TRUCK_STOP.z); truck.rotation.y = 0;
      wheels.forEach(w => (w.rotation.y = x * 2));
      cap.visible = !(t > packT - 0.3 && t < T0(16)) && !(t > asmT - 0.3 && t < T0(17));
      truck.updateMatrixWorld();
    }
    // ----- brick house (S1-S3)
    brickG.visible = t >= iS1 && t < T0(4) + 0.2;
    found.scale.y = Math.max(0.01, prog(t, iS1, 0.4, ease.out));
    const crumble = t >= crumbleT;
    const sink = t >= T0(2) && t < crumbleT ? -0.35 * prog(t, T0(2) + 0.4, 1.6, ease.out) : (t >= crumbleT ? -0.35 : 0);
    brickG.position.y = sink;
    bricks.forEach(m => {
      const { c, base, seed } = m.userData;
      if (!crumble) { const k = prog(t, courseT(c), 0.3, ease.back); m.visible = t >= courseT(c); m.position.copy(base); m.position.y = base.y + (1 - k) * 1.2; m.rotation.set(0, 0, 0); m.scale.setScalar(1); return; }
      const s = t - crumbleT - (NC - c) * 0.03 - (seed % 7) * 0.02;
      if (s < 0) { m.position.copy(base); m.rotation.set(0, 0, 0); m.visible = true; return; }
      const dir = V3(base.x, 0, base.z).normalize();
      m.position.set(base.x + dir.x * s * 4.5, Math.max(-2, base.y + s * (2.5 + (seed % 5) * 0.5) - 6 * s * s), base.z + dir.z * s * 4.5);
      m.rotation.set(s * (3 + seed % 4), s * 2, s * (2 + seed % 3));
      m.scale.setScalar(Math.max(0.01, 1 - prog(t, crumbleT + 1.0, 0.8)));
      m.visible = m.scale.x > 0.02;
    });
    bWin.forEach((m, i) => { m.visible = !crumble && t >= courseT(i < 2 ? 6 : 1); });
    { const k = prog(t, roofDrop, 0.45, ease.in), up = crumble ? (t - crumbleT) : 0;
      bRoof.visible = t >= roofDrop - 0.05 && (!crumble || up < 1.4); bRoof.position.set(up * 3, 3.8 + (1 - k) * 9 + up * 7 - (crumble ? 0 : 0), -up * 2); bRoof.rotation.set(up * 1.2, 0, up * 0.8);
      bChim.visible = bRoof.visible; bChim.position.set(3 + up * 4, 3.6 + (1 - k) * 9 + up * 6, -1 - up * 3); bChim.rotation.z = up * 2; }
    plate.visible = (t >= T0(2) && t < T0(3)) || (t >= T0(9) && t < T0(10));
    cracks.forEach((m, n) => { const k = t >= T0(2) && t < T0(3) + 1.2 ? prog(t, T0(2) + 0.9 + n * 0.04, 0.4, ease.out) : 0; m.visible = k > 0.01; m.scale.set(Math.max(0.01, k), 1, 1); });
    // dial needle
    dial.visible = (t >= T0(2) && t < T0(3)) || (t >= T0(9) && t < T0(10));
    let na = -2.4;
    if (t >= T0(2) && t < T0(3)) { const k = prog(t, wt(/hundred/i, 2, 1.5) - 0.3, 0.7, ease.back); na = lerp(-2.4, 1.9, k) + (k >= 1 ? Math.sin(t * 22) * 0.06 : 0); }
    if (t >= T0(9) && t < T0(10)) { const k = prog(t, T0(9) + 0.5, 0.6, ease.back); na = -2.4 + 0.12 * k + Math.sin(t * 9) * 0.03 * k; }
    needle.rotation.z = -na;
    // tent
    const tk = pk(t, tentT, 0.6), tg = prog(t, mastT, 0.6, ease.in);
    tentG.visible = t >= tentT && t < mastT + 0.6;
    tentG.scale.set(Math.max(0.01, tk * (1 - tg)), Math.max(0.01, tk * (1 - tg)) * (1 + Math.sin(t * 6) * 0.02), Math.max(0.01, tk * (1 - tg)));
    tentG.rotation.y = (t - tentT) * 0.4;
    tentG.children.forEach(c => { if (c.userData.flag) c.rotation.y = Math.sin(t * 8) * 0.5; });

    // ----- the house assembly
    const packed = m => packK(t, packOrder(m));
    house.visible = (t >= mastT - 0.1 && t < T0(17)) || t >= T0(19);
    footing.scale.set(1, Math.max(0.01, prog(t, mastT - 0.1, 0.5, ease.out)), 1);
    const mk = prog(t, mastT + 0.35, 1.2, ease.back);
    const mPack = packK(t, 0.95);
    mast.scale.set(1, Math.max(0.01, mk * (1 - mPack)), 1); mastCap.visible = mk > 0.95 && mPack < 0.5;
    mastCap.position.y = (DT - 0.25) * (1 - mPack);
    // S5 x-ray
    const xr = t >= T0(5) && t < T0(6) + 0.3 ? prog(t, T0(5), 0.4) * (1 - prog(t, T0(6), 0.3)) : 0;
    steel.opacity = 1 - 0.75 * xr; steel.depthWrite = xr < 0.5;
    utilRise.forEach((r, i) => { const k = prog(t, T0(5) + 0.2 + i * 0.15, 1.0, ease.out); r.visible = xr > 0.05 && k > 0.01; r.scale.y = Math.max(0.001, r.userData.full * k); });
    utilBranch.forEach((r, i) => { const k = prog(t, T0(5) + 1.2 + i * 0.1, 0.6, ease.out); r.visible = xr > 0.05 && k > 0.01; r.scale.y = Math.max(0.001, r.userData.full * k); });
    fixtures.forEach((f, i) => { const k = pk(t, T0(5) + 1.7 + i * 0.1, 0.4); f.visible = xr > 0.05 && k > 0.01; f.scale.setScalar(Math.max(0.01, k) * (1 + 0.15 * Math.sin(t * 8 + i))); });
    pipeMat.emissiveIntensity = wireMat.emissiveIntensity = 0.6 + 0.5 * Math.abs(Math.sin(t * 4));
    // ribs + hangers + floor (S6-S7)
    const rPack = packK(t, 0.8);
    ribs.forEach((r, k) => { const g = prog(t, ribT + k * 0.06, 0.5, ease.out) * (1 - rPack); r.visible = g > 0.01; r.scale.y = Math.max(0.001, r.userData.full * g); });
    const fk = prog(t, floorT + 0.3, 1.4, ease.inOut), fPack = packK(t, 0.7);
    const fy = lerp(0.12, FY, fk);
    floor.visible = t >= floorT && fPack < 0.98; floor.position.y = fy; floor.scale.set(Math.max(0.01, 1 - fPack), 1, Math.max(0.01, 1 - fPack));
    hangers.forEach((h, k) => { const a = h.userData.a, g = prog(t, floorT + k * 0.03, 0.5, ease.out) * (1 - rPack); h.visible = g > 0.01; setRod(h, V3(Math.cos(a) * R, RIM, Math.sin(a) * R), V3(Math.cos(a) * R, lerp(RIM, fy, g), Math.sin(a) * R)); });
    // skin panels (S8), cone -> dome (S11), pack/unpack (S15-S16)
    const coneOut = prog(t, domeT, 0.6, ease.in);
    panels.forEach(m => {
      const { kind, k, th } = m.userData;
      let arr = 0;
      if (kind === 'wall' || kind === 'glass') arr = prog(t, panelT(k) + (kind === 'glass' ? 0.12 : 0), 0.45, ease.out);
      else if (kind === 'cone') arr = prog(t, panelT(k) + 0.25, 0.45, ease.out) * (1 - coneOut);
      else if (kind === 'dome') arr = prog(t, domeT + 0.2 + k * 0.04, 0.5, ease.back);
      const pkK = packed(m);
      let vis = arr > 0.01 && pkK < 0.98;
      if (t >= T0(16) && t < T0(17)) vis = pkK < 0.98 && (kind !== 'cone');
      m.visible = vis;
      if (!vis) return;
      const ox = kind === 'dome' ? -Math.cos(th) : Math.sin(th), oz = kind === 'dome' ? Math.sin(th) : Math.cos(th);
      const a = t >= T0(16) ? 1 : arr;
      m.position.set(ox * (1 - a) * 5, (1 - a) * 5, oz * (1 - a) * 5);
      m.scale.setScalar(1);
      if (pkK > 0.001) {       // fly toward the tube mouth and shrink
        const mouth = tubeMouth(); const lp = V3(ox * R, m.userData.yc, oz * R);
        const q = ease.inOut(pkK);
        m.position.set((mouth.x - lp.x) * q, (mouth.y - lp.y) * q + Math.sin(q * Math.PI) * 3, (mouth.z - lp.z) * q);
        m.scale.setScalar(Math.max(0.02, 1 - q * 0.95));
      }
    });
    mullions.forEach((m, k) => { const g = prog(t, panelT(k) + 0.15, 0.4, ease.out) * (1 - packK(t, 0.3)); m.visible = g > 0.02; m.scale.y = Math.max(0.01, g); });
    eave.visible = prog(t, panelT(NSEG - 1), 0.3) > 0.5 && packK(t, 0.25) < 0.6;
    const domeX = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.6, 0.5) * (1 - prog(t, T1(13) - 0.3, 0.3)) : 0;
    skin.opacity = skinDark.opacity = 1 - 0.65 * domeX; skin.depthWrite = skinDark.depthWrite = domeX < 0.3;
    // wobble in the wind (S10) until the dome
    const wob = t >= T0(10) + 0.4 && t < domeT + 1.0 ? Math.sin((t - T0(10)) * 7) * 0.05 * (1 - prog(t, domeT, 0.9)) : 0;
    house.rotation.set(wob * 0.4, 0, wob);
    // vent
    const vk = pk(t, ventT, 0.5), vPack = packK(t, 0.05);
    vent.visible = t >= ventT && vPack < 0.95; vent.scale.setScalar(Math.max(0.01, vk * (1 - vPack)));
    vent.rotation.y = ventAngle(t);
    if (vPack > 0.001) { const mouth = tubeMouth(); const q = ease.inOut(vPack); vent.position.set(mouth.x * q, lerp(DT - 0.1, mouth.y, q) + Math.sin(q * Math.PI) * 3, mouth.z * q); } else vent.position.set(0, DT - 0.1, 0);
    // people inside, fanning themselves (S12)
    inside.forEach((p, n) => { p.visible = t >= T0(12) - 0.1 && t < T0(14); p.rotation.z = Math.sin(t * 9 + n) * 0.12; p.position.y = FY + 0.12 + Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    const hotOn = t >= T0(12) && t < T0(13);
    heat.forEach((m, n) => { const u = m.userData, ph = ((t * 0.9 + u.ph) % 1); m.visible = hotOn; if (!hotOn) return; m.position.set(Math.cos(u.a) * u.r + Math.sin(t * 6 + n) * 0.25, RIM + 0.6 + ph * 4.5, Math.sin(u.a) * u.r); m.rotation.z = Math.sin(t * 7 + n) * 0.4; m.scale.y = 1 - ph * 0.6; });
    // airflow (S13): in through the windward windows, across, up the middle, out of the vent
    const airOn = t >= T0(13) + 0.6 && t < T0(14);
    air.visible = airOn;
    if (airOn) {
      const va = ventAngle(t);
      for (let n = 0; n < airN; n++) {
        const ph = ((t - T0(13)) * 0.45 + n / airN) % 1, side = ((n * 7) % 9 - 4) * 0.5;
        let p;
        if (ph < 0.35) { const q = ph / 0.35; p = V3(lerp(-R - 5, -R + 0.5, q), 2.15, side); }
        else if (ph < 0.6) { const q = (ph - 0.35) / 0.25; p = V3(lerp(-R + 0.5, -0.2, q), lerp(2.15, 2.8, q), side * (1 - q)); }
        else if (ph < 0.82) { const q = (ph - 0.6) / 0.22; p = V3(-0.2 + Math.sin(q * 9 + n) * 0.15, lerp(2.8, VENT_TOP, q), Math.cos(q * 9 + n) * 0.15); }
        else { const q = (ph - 0.82) / 0.18; const d = V3(Math.cos(va), 0, -Math.sin(va)).multiplyScalar(q * 5); p = V3(d.x, VENT_TOP + q * 1.2, d.z); }
        _o.position.copy(p); _o.rotation.set(0, 0, 0); _o.scale.setScalar(1 + 0.3 * Math.sin(t * 6 + n)); _o.updateMatrix(); air.setMatrixAt(n, _o.matrix);
      }
      air.instanceMatrix.needsUpdate = true;
    }
    // wind streaks (S10-S11): straight at first, then flowing around the dome
    const windOn = t >= T0(10) && t < T0(12);
    streaks.visible = windOn;
    if (windOn) {
      const flow = prog(t, domeT + 0.1, 0.8);
      streakL.forEach((s, n) => {
        const x = -35 + ((s.x0 + (t - T0(10)) * s.v) % 70);
        let y = s.y, z = s.z;
        const g = Math.exp(-(x * x) / (2 * 4.5 * 4.5));
        const rr = Math.hypot(z, 0), lim = R + 1.4;
        if (rr < lim && y < DT + 1) {
          if (y > RIM - 0.4) y = lerp(y, y + (DT + 0.8 - y) * g, flow);
          else z = lerp(z, z + Math.sign(z || 1) * (lim - rr) * g, flow);
        }
        // straight streaks hit the house: squash on impact before the dome
        let sc = 1;
        if (flow < 0.5 && Math.abs(z) < R && y < DT && x > -R - 1 && x < R) sc = 0.01;
        _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(sc, 1, 1); _o.updateMatrix(); streaks.setMatrixAt(n, _o.matrix);
      });
      streaks.instanceMatrix.needsUpdate = true;
    }

    crew.forEach((p, n) => {
      p.visible = t >= T0(16) + 1.2 && t < T0(17);
      const a = n * 1.25 + (t - T0(16)) * (0.5 + n * 0.08);
      p.position.set(Math.cos(a) * (R + 1.3), Math.abs(Math.sin(t * 8 + n)) * 0.08, Math.sin(a) * (R + 1.3));
    });
    lotFolk.forEach((o, n) => { const a = o.a0 + o.v * t; o.p.visible = t < T0(16) || (t >= T0(17) && t < T0(20)); o.p.position.set(Math.cos(a) * o.r + 0.5, Math.abs(Math.sin(t * 7 + n)) * 0.06, Math.sin(a) * o.r * 0.95 - 1); });

    // ----- factory line (S17-S18)
    const lineOn = t >= T0(17) && t < T0(19);
    copies.forEach((g, n) => {
      g.visible = lineOn;
      if (!lineOn) return;
      const x = lineX(t, n);
      const keep = n === 2;
      const gone = keep ? 0 : prog(t, T0(18) + 0.9 + Math.abs(n - 2) * 0.25, 0.6, ease.in);
      g.position.set(x, 0.75 - gone * 7, LINE_Z);
      g.scale.setScalar(Math.max(0.01, 1 - gone));
      g.visible = gone < 0.98;
      g.children.forEach(c => { if (c.type === 'Group') c.rotation.y = Math.sin(t * 0.8 + n) * 0.4 + 0.6; });
    });
    // fly-over plane (S8) and propeller spin
    const fly8 = t >= T0(8) && t < T0(9), fly20 = t >= T0(20);
    flyer.visible = fly8 || fly20;
    if (fly8) { flyer.position.set(lerp(-90, 90, (t - T0(8)) / D(8)), 22, -6); flyer.rotation.y = 0; }
    if (fly20) { flyer.position.set(lerp(95, -95, (t - T0(20)) / (timing.duration - T0(20))), 17, 62); flyer.rotation.y = Math.PI; }
    if (flyer.visible) flyer.children.forEach(c => { if (c.userData.prop) c.rotation.x = t * 30; });

    // ----- Gus
    let gOn = false;
    if (t >= T0(14) && t < T0(15)) {
      gOn = true; const g = gusGag(t);
      gus.position.copy(g.p); gus.rotation.set(0, g.a, 0);
      gus.userData.flap(t, g.flying || (t > gustT && t < gustT + 1.4));
      if (t > gustT) gus.rotation.z = Math.sin((t - gustT) * 14) * 0.25 * (1 - prog(t, gustT + 1.2, 0.8));
    }
    if (t >= T0(20)) {
      gOn = true;
      const k = prog(t, T0(20), 0.9, ease.out);
      gus.position.set(END_P.x + lerp(4.5, 0, k), END_P.y + lerp(0.5, 0, k) + (k >= 1 ? Math.abs(Math.sin(t * 3.1)) * 0.03 : 0), END_P.z + lerp(0.8, 0, k));
      // front three-quarter: beak toward the camera (-z) and across the frame
      gus.rotation.set(0, (k < 1 ? Math.PI : 2.21) + (k >= 1 ? Math.sin(t * 2.2) * 0.12 : 0), k >= 1 ? Math.max(0, Math.sin(t * 4.2)) * 0.12 : 0);
      const burst = k >= 0.98 && ((t - T0(20) - 1.2) % 1.5) < 0.55 && t > T0(20) + 1.2;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
    feathers.forEach((f, n) => {
      const s = t - gustT - 0.3; f.visible = t >= T0(14) && t < T0(15) && s > 0 && s < 2.6;
      if (!f.visible) return;
      const a = n * 0.52;
      f.position.set(Math.cos(a) * s * 1.8, VENT_TOP + 0.6 + s * 1.2 - s * s * 0.8, Math.sin(a) * s * 1.8);
      f.rotation.set(t * 5 + n, t * 3, Math.sin(t * 6 + n));
    });
  });

  // ---------------- overlays in camera space ----------------
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, frac, pk(t, a)); else o.visible = false; };
  const sunPos = V3(), _f = V3(), _r = V3(), _u = V3();
  const post = (t, cam) => {
    // sun disc in the sky (S12 only)
    const hotOn = t >= T0(12) && t < T0(13);
    sunDisc.visible = hotOn; sunRays.forEach(m => (m.visible = hotOn));
    if (hotOn) {
      cam.getWorldDirection(_f); _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
      sunPos.copy(cam.position).addScaledVector(_f, 120).addScaledVector(_u, 33).addScaledVector(_r, 24);
      const pulse = 1 + 0.08 * Math.sin(t * 6);
      sunDisc.position.copy(sunPos); sunDisc.scale.setScalar(pulse);
      sunRays.forEach((m, n) => { const a = n / 12 * Math.PI * 2 + t * 0.8; m.position.copy(sunPos).addScaledVector(_r, Math.cos(a) * 15 * pulse).addScaledVector(_u, Math.sin(a) * 15 * pulse); m.quaternion.copy(cam.quaternion); m.rotateZ(a - Math.PI / 2); });
    }
    shown(Lb.houseQ, t, 2.3, T0(1), 0, 0.74, 0.08, cam);
    shown(Lb.t140, t, wt(/hundred/i, 2, 1.5), T0(3), 0, 0.74, 0.085, cam);
    shown(Lb.mast, t, wt(/mast/i, 4, 1.5), T0(5), 0, 0.74, 0.08, cam);
    shown(Lb.util, t, wt(/pipes/i, 5, 1.0), T0(6), 0, 0.74, 0.08, cam);
    shown(Lb.cables, t, wt(/cables/i, 6, 1.0), T0(7), 0, 0.74, 0.08, cam);
    shown(Lb.hangs, t, wt(/hang/i, 7, 1.0), T0(8), 0, 0.74, 0.08, cam);
    shown(Lb.alu, t, wt(/aluminum/i, 8, 1.2), T0(9), 0, 0.74, 0.08, cam);
    shown(Lb.t3, t, wt(/three/i, 9, 2.0), T0(10), 0, 0.74, 0.09, cam);
    shown(Lb.wobble, t, wt(/shoved/i, 10, 1.5), domeT, 0, 0.74, 0.09, cam);
    shown(Lb.drag, t, domeT + 0.3, T0(12), 0, 0.74, 0.075, cam);
    shown(Lb.hot, t, wt(/stuffy/i, 12, 2.0), T0(13), 0, -0.74, 0.09, cam);
    if (t >= T0(12) + 1.0 && t < T0(13)) {
      const hd = V3(); inside[0].updateMatrixWorld(); inside[0].localToWorld(hd.set(0, 1.7, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.phew, cam, clamp(hx + 0.05, -0.8, 0.6), clamp(hy + 0.05, 0.22, 0.6), 0.09, pk(t, T0(12) + 1.0));
    } else B.phew.visible = false;
    shown(Lb.vent, t, wt(/vent/i, 13, 1.2), T0(14), 0, 0.74, 0.08, cam);
    shown(Lb.air, t, wt(/fresh/i, 13, 2.5), T0(14), 0, -0.74, 0.07, cam);
    if (t >= gustT + 0.15 && t < T0(15)) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.8, 1.4, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.whee, cam, clamp(hx + 0.12, -0.7, 0.55), clamp(hy + 0.1, 0.2, 0.7), 0.09, pk(t, gustT + 0.15));
    } else B.whee.visible = false;
    shown(Lb.tube, t, wt(/packs/i, 15, 2.0), T0(16), 0, 0.74, 0.08, cam);
    shown(Lb.day, t, wt(/day/i, 16, 3.0), T0(17), 0, 0.74, 0.08, cam);
    shown(Lb.line, t, wt(/assembly/i, 17, 2.0), T0(18), 0, 0.74, 0.08, cam);
    shown(Lb.title, t, T0(19) + 0.5, T0(20), 0, 0.80, 0.1, cam);
    shown(Lb.sub, t, T0(19) + 1.0, T0(20), 0, 0.58, 0.055, cam);
    if (t >= T0(20) + 0.35) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.75, 1.3, 0));
      const [hx, hy] = toScreen(hd, cam);
      screenPlace(B.next, cam, hx + 0.14, hy - 0.17, 0.075, pk(t, T0(20) + 0.35));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0) => (t, u) => { const k = ease.cruise(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  // S0 hook: fast low run down the aircraft line, between the planes and the conveyor
  dir.follow(0, (t, u) => {
    const x = lerp(-125, -10, u), y = 3.4 + Math.sin(t * 2.3) * 0.35, z = FZ + 1.2 + Math.sin(t * 1.7) * 0.6;
    return { pos: [x, y, z], look: [x + 12, 2.4, FZ - 9] };
  });
  dir.follow(T0(1), orbitF(0, 0, 0, 17, 13.5, 3.5, 6.5, 0.35, 1.05, 1.6));
  dir.follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-1.5, -4, k), lerp(6.6, 5.8, k), lerp(17.5, 16.2, k)], look: [lerp(4.8, 5.6, k), 3.3, 1.5] }; });
  dir.follow(T0(3), orbitF(0, 0, 0, 22, 17, 7, 4.5, -0.5, 0.35, 2));
  // S4-S5 the mast: low looking up as it shoots up, then close around the x-ray
  dir.follow(T0(4), (t, u) => {
    const tt = t - T0(4), Dd = T0(6) - T0(4), k = ease.cruise(clamp(tt / Dd));
    const a = lerp(0.6, 3.4, k), r = lerp(6.5, 3.6, k), y = lerp(0.9, 4.2, k);
    return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, lerp(2.8, 3.2, k), 0] };
  });
  // S6-S7 cables then the hanging floor: from above, descending to ground level
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u), a = lerp(-0.2, 1.4, k), r = lerp(10.5, 10, k), y = lerp(10, 1.2, k); return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, lerp(3.5, 1.6, k), 0] }; });
  dir.follow(T0(8), orbitF(0, 0, 0, 15, 11.5, 2.5, 5.5, 1.7, 2.6, 2.4));
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5, -2.5, k), lerp(7, 6.2, k), lerp(19.5, 18.5, k)], look: [lerp(3.6, 4.4, k), 3.3, 1.5] }; });
  // S10-S11 wind: side view, streaks crossing the frame
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(5, -6, k), lerp(4.5, 6.5, k), lerp(17.5, 15, k)], look: [lerp(1, -1, k), 3, 0] }; });
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u), a = lerp(0.95, 0.45, k); const r = lerp(13.5, 11.8, k); return { pos: [Math.sin(a) * r, lerp(3.4, 4.0, k), Math.cos(a) * r], look: [0, 3.2, 0] }; });
  dir.follow(T0(13), orbitF(0, 0, 0, 15, 12, 7.5, 5, 0.3, 1.1, 2.8));
  dir.follow(T0(14), (t, u) => { const g = gusGag(t).p, k = ease.cruise(u), a = lerp(0.9, 0.3, k), d = lerp(5.5, 3.6, k); return { pos: [g.x + Math.sin(a) * d, g.y + lerp(1.8, 0.9, k), g.z + Math.cos(a) * d], look: [g.x, g.y + 0.5, g.z] }; });
  dir.follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(20, 15, k), lerp(7.5, 6, k), lerp(30, 29, k)], look: [lerp(3, 4, k), 2.5, lerp(7, 10, k)] }; });
  dir.follow(T0(16), (t, u) => {
    const tt = t - T0(16), x = truck.position.x || TRUCK_STOP.x;
    const k = ease.inOut(clamp((tt - 1.1) / (D(16) - 1.1)));
    const follow = [x - 4.5, 4.6, 22.8], wide = [lerp(14, 12, u), 8.5, 25];
    const pos = [lerp(follow[0], wide[0], k), lerp(follow[1], wide[1], k), lerp(follow[2], wide[2], k)];
    const look = [lerp(x + 2, 0, k), lerp(2, 2.5, k), lerp(TRUCK_STOP.z, 0, k)];
    return { pos, look };
  });
  // S17-S18 the factory line: ride along the conveyor beside the houses
  dir.follow(T0(17), (t, u) => {
    const tt = t - T0(17), Dd = T0(19) - T0(17), k = clamp(tt / Dd);
    const hx = lineX(t, 2), x = hx + lerp(-24, 5, ease.cruise(k));
    return { pos: [x, lerp(10, 5.2, k), LINE_Z + lerp(15, 14.5, k)], look: [hx + lerp(6, 0, k), lerp(2.5, 3.2, k), LINE_Z - lerp(6, 1, k)] };
  });
  dir.follow(T0(19), (t, u) => { const k = ease.cruise(u), a = lerp(0.35, 0.95, k), r = lerp(17, 13.5, k); return { pos: [Math.sin(a) * r + 1, lerp(3.2, 4.4, k), Math.cos(a) * r - 1.5], look: [0, 3.2, 0] }; });
  // S20 final: Gus perched on the mailbox, front three-quarter view, camera pushing in with the street behind him
  dir.follow(T0(20), (t, u) => {
    const g = END_P.clone(); g.y += 0.4;                // Gus body centre
    const k = ease.linear(u), d = lerp(3.8, 2.8, k), a = lerp(-0.25, 0.1, k);
    const fw = V3(Math.sin(a), 0, Math.cos(a));         // horizontal view direction (toward the street, +z)
    const pos = g.clone().addScaledVector(fw, -d); pos.y += 0.35 * d;
    const look = pos.clone().addScaledVector(fw, 10); look.y -= Math.tan(0.134) * 10;
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([2.3, wt(/hundred/i, 2, 1.5), T0(3) + 0.2, wt(/one/i, 4, 0.6), wt(/pipes/i, 5), wt(/cables/i, 6), wt(/hang/i, 7), wt(/three/i, 9, 2), domeT, wt(/vent/i, 13), gustT, wt(/one/i, 15, 2.5), wt(/day/i, 16, 3), T0(19) + 0.5].map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.3, wt(/hundred/i, 2, 1.5), wt(/mast/i, 4, 1.5), wt(/pipes/i, 5, 1), wt(/cables/i, 6, 1), wt(/hang/i, 7, 1), wt(/aluminum/i, 8, 1.2), wt(/three/i, 9, 2), wt(/shoved/i, 10, 1.5), domeT + 0.3, wt(/stuffy/i, 12, 2), T0(12) + 1.0, wt(/vent/i, 13, 1.2), wt(/fresh/i, 13, 2.5), gustT + 0.15, wt(/tube/i, 15, 2.5), wt(/day/i, 16, 3), wt(/assembly/i, 17, 2), T0(19) + 0.5, T0(20) + 0.35].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: roofDrop + 0.45, type: 'thud' }, { t: mastT + 1.0, type: 'thud' }, { t: T0(16) + 1.4, type: 'thud' }, { t: domeT + 0.7, type: 'ding' }, { t: T1(16) - 0.3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera clipping check ----------------
  const bad = [];
  for (let t = 0; t < timing.duration; t += 0.1) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const c = camera.position, rr = Math.hypot(c.x, c.z);
    if ((house.visible && rr < R + 0.4 && c.y < DT + 0.6 && t > T0(6)) || (brickG.visible && Math.abs(c.x) < BW / 2 + 0.5 && Math.abs(c.z) < BD / 2 + 0.5 && c.y < 6) || c.y < 0.5) bad.push(t.toFixed(1));
  }
  if (bad.length) console.error('dymaxion-house: CAMERA INSIDE GEOMETRY at', bad.join(','));
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
