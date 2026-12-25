// Jantar Mantar (Jaipur) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { LAT, GH, GL, GT, QR, AX, quadPoint, quadFrame, orientedBox, instBoxes, withFollow, hudPlace,
  PINK, pinkHouse, chhatri, autoRickshaw, motorbike, local } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const ZP = GL / 2;                                   // world z of the gnomon's south foot (gnomon centred on z = 0)
  const W = v => v.clone().add(V3(0, 0, ZP));          // Samrat-local -> world (once aligned)
  const TURBANS = [0xe8762e, 0xd8362f, 0xf2c14e, 0xe85a9c, 0x3f7fd6, 0xffffff];
  const OCHRE = 0xe6c792, CREAM = 0xf4efe4, BRASS = 0xc99a2e;

  // ---------------- ground, courtyard, roads ----------------
  kit.plane(scene, [1600, 1600], 0xe3cfa8, [0, 0, 0]);
  kit.plane(scene, [160, 124], 0xd9c39a, [0, 0.02, 0]);                       // courtyard floor
  { const pv = [], rp = rng(4);                                                 // paving joints + odd slabs
    for (let z = -61; z <= 61; z += 2.5) pv.push({ p: [0, 0.04, z], s: [160, 0.02, 0.12] });
    for (let x = -79; x <= 79; x += 2.5) pv.push({ p: [x, 0.04, 0], s: [0.12, 0.02, 124] });
    instBoxes(scene, kit.mat(0xc2a87c), pv, false);
    const sl = []; for (let k = 0; k < 500; k++) sl.push({ p: [-78 + rp() * 156, 0.035, -60 + rp() * 120], s: [2.3, 0.02, 2.3] });
    instBoxes(scene, kit.mat(0xe2cfa9), sl, false); }
  const WALL = 0xd98c6c, wallH = 4;
  kit.box(scene, [161, wallH, 1.2], WALL, [0, 0, -62]);
  kit.box(scene, [1.2, wallH, 124], WALL, [80, 0, 0]);
  kit.box(scene, [1.2, wallH, 124], WALL, [-80, 0, 0]);
  kit.box(scene, [74, wallH, 1.2], WALL, [-43, 0, 62]);
  kit.box(scene, [74, wallH, 1.2], WALL, [43, 0, 62]);
  for (const x of [-7, 7]) { kit.box(scene, [2.4, 7.5, 2.4], 0xe3a07f, [x, 0, 62]); chhatri(kit, scene, [x, 7.5, 62], 0.9); }   // gate posts
  for (let x = -78; x <= 78; x += 6) if (Math.abs(x) > 9) { kit.box(scene, [1.6, 0.7, 1.6], 0xf3e3c8, [x, wallH, 62]); kit.box(scene, [1.6, 0.7, 1.6], 0xf3e3c8, [x, wallH, -62]); }
  kit.plane(scene, [900, 16], 0x6f6a64, [0, 0.03, 78]);                         // main road
  kit.plane(scene, [900, 3], 0xcab89a, [0, 0.05, 68.5]);                        // pavements
  kit.plane(scene, [900, 3], 0xcab89a, [0, 0.05, 87.5]);
  for (let x = -440; x < 440; x += 8) kit.box(scene, [3.5, 0.02, 0.3], 0xf2efe6, [x, 0.04, 78]);   // lane dashes

  // ---------------- the pink city around ----------------
  const rc = rng(1727);
  for (let x = -230; x < 230; x += 0) {                                         // street front, south of the road
    const w = 8 + rc() * 7, d = 10 + rc() * 5, h = 7 + rc() * 8;
    pinkHouse(kit, scene, [x + w / 2, 89 + d / 2 + 0.5], w, d, h, PINK[Math.floor(rc() * PINK.length)], Math.PI);
    if (rc() < 0.3) chhatri(kit, scene, [x + w / 2, h + 0.6, 89 + d / 2], 0.8);
    x += w + 0.4;
  }
  for (let z = 110; z < 330; z += 20) for (let x = -300; x < 300; x += 16) {
    if (rc() > 0.8) continue;
    const w = 10 + rc() * 5, d = 12 + rc() * 4, h = 6 + rc() * 12;
    kit.box(scene, [w, h, d], PINK[Math.floor(rc() * PINK.length)], [x, 0, z]); kit.box(scene, [w + 0.3, 0.5, d + 0.3], 0xf6e7d2, [x, h, z]);
  }
  for (const sx of [-1, 1]) for (let x = 95; x < 300; x += 17) for (let z = -200; z < 60; z += 17) {
    if (rc() > 0.75) continue;
    const w = 10 + rc() * 5, d = 10 + rc() * 5, h = 6 + rc() * 12;
    kit.box(scene, [w, h, d], PINK[Math.floor(rc() * PINK.length)], [sx * x, 0, z]); kit.box(scene, [w + 0.3, 0.5, d + 0.3], 0xf6e7d2, [sx * x, h, z]);
  }
  // City Palace to the north
  const palace = new THREE.Group(); palace.position.set(0, 0, -105); scene.add(palace);
  kit.box(palace, [110, 14, 34], 0xf0d2b0, [0, 0, 0]);
  kit.box(palace, [112, 1, 36], 0xf6e7d2, [0, 14, 0]);
  kit.box(palace, [26, 34, 20], 0xf2dcc0, [0, 0, 6]);
  for (let k = 0; k < 7; k++) kit.box(palace, [27, 0.6, 21], 0xe3a07f, [0, 4.6 * k + 2, 6]);
  for (const [x, z] of [[-50, 14], [50, 14], [-50, -14], [50, -14], [-10, 14], [10, 14]]) chhatri(kit, palace, [x, 15, z], 1.3);
  for (const [x, z] of [[-10, -2], [10, -2], [0, 14]]) chhatri(kit, palace, [x, 34, z], 1.2);
  for (let z = -200; z < -125; z += 18) for (let x = -90; x < 90; x += 16) { if (rc() > 0.7) continue; const h = 7 + rc() * 10; kit.box(scene, [12, h, 12], PINK[Math.floor(rc() * PINK.length)], [x, 0, z]); }
  // neem trees
  const rT = rng(8);
  for (const [x0, z0] of [[-70, -52], [70, -52], [-70, 52], [70, 52], [-72, 0], [72, 10]]) for (let k = 0; k < 4; k++) kit.tree(scene, [x0 + (rT() - 0.5) * 12, 0, z0 + (rT() - 0.5) * 10], 1.6 + rT());
  for (let x = -200; x < 200; x += 22) { const tx = x + rT() * 6, ts = 1.4 + rT() * 0.6; if (tx < -60 || tx > 12) kit.tree(scene, [tx, 0, 66], ts); }

  // traffic on the main road
  const vehicles = [];
  const rV = rng(31);
  for (let n = 0; n < 34; n++) {
    const kind = n % 3, g = kind === 0 ? autoRickshaw(kit, scene) : kind === 1 ? motorbike(kit, scene, P.cars[n % P.cars.length]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]);
    const dirn = n % 2 ? 1 : -1;
    vehicles.push({ g, z: dirn > 0 ? 74.5 + rV() * 2 : 80 + rV() * 2.5, v: dirn * (7 + rV() * 6), x0: rV() * 440 });
  }
  on(t => vehicles.forEach(o => { const x = -220 + (((o.x0 + o.v * t) % 440) + 440) % 440; o.g.position.set(x, 0, o.z); o.g.rotation.y = o.v > 0 ? 0 : Math.PI; o.g.position.y = Math.abs(Math.sin(t * 11 + o.x0)) * 0.05; }));
  const walkersSt = [];
  for (let n = 0; n < 60; n++) walkersSt.push({ p: local(kit, scene, [0, 0, 0], TURBANS[n % TURBANS.length]), z: n % 2 ? 68.2 + (n % 3) * 0.6 : 87 + (n % 3) * 0.6, v: (n % 4 < 2 ? 1 : -1) * (1.1 + (n % 5) * 0.2), x0: n * 7.3 });
  on(t => walkersSt.forEach(w => { const x = -150 + (((w.x0 + w.v * t) % 300) + 300) % 300; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); }));

  // tourists in the courtyard (kept off the instrument footprints)
  const rP = rng(19), yard = [];
  const zones = [[-74, 40, -20, 58], [20, 40, 74, 58], [-74, -58, 74, -45], [-30, 36, 30, 44]];
  for (let n = 0; n < 46; n++) {
    const z = zones[n % zones.length];
    yard.push({ p: local(kit, scene, [0, 0, 0], TURBANS[n % TURBANS.length]), x0: z[0] + rP() * (z[2] - z[0]), z0: z[1] + rP() * (z[3] - z[1]), w: z, v: 0.6 + rP() * 0.8, ph: rP() * 6 });
  }
  on(t => yard.forEach(o => { const span = o.w[2] - o.w[0]; const x = o.w[0] + (((o.x0 - o.w[0]) + o.v * t) % span + span) % span; o.p.position.set(x, Math.abs(Math.sin(t * 7 + o.ph)) * 0.07, o.z0 + Math.sin(t * 0.4 + o.ph) * 1.2); }));

  // ---------------- the Samrat Yantra ----------------
  const sam = new THREE.Group(); scene.add(sam);
  const samMat = kit.mat(BRASS, { unique: true, roughness: 0.6 });
  const stepMat = kit.mat(BRASS, { unique: true, roughness: 0.6 });
  const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(GL, 0); tri.lineTo(GL, GH); tri.lineTo(0, 0);
  const gGeo = new THREE.ExtrudeGeometry(tri, { depth: GT, bevelEnabled: false }); gGeo.translate(0, 0, -GT / 2); gGeo.rotateY(Math.PI / 2);
  const gnomon = new THREE.Mesh(gGeo, samMat); gnomon.castShadow = gnomon.receiveShadow = true; sam.add(gnomon);
  const hypLen = GH / Math.sin(LAT), NST = 70, steps = [];
  const stepQ = new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0), LAT);
  for (let k = 0; k < NST; k++) { const s = (k + 0.5) / NST; steps.push({ p: [0, GH * s + 0.12, -GL * s], s: [1.6, 0.35, hypLen / NST * 0.55], q: stepQ }); }
  instBoxes(sam, stepMat, steps);
  for (const sx of [-1, 1]) kit.rod(sam, [sx * (GT / 2 - 0.15), 0.9, 0], [sx * (GT / 2 - 0.15), GH + 0.9, -GL], 0.08, 0xf6e7d2);     // railings
  kit.box(sam, [GT + 0.6, 1.0, 6], 0xf6e7d2, [0, 0, -GL + 3]);                                     // north plinth
  const top = chhatri(kit, sam, [0, GH, -GL + 1.2], 1.2);
  // masonry detail on the gnomon sides: string courses, pilasters and arched bays
  const archMat = kit.mat(BRASS, { unique: true, roughness: 0.6 });
  for (let h = 3; h < GH - 1; h += 3) { const z0 = -h / Math.tan(LAT) - 0.4, len = GL + z0; if (len > 1) kit.box(sam, [GT + 0.24, 0.28, len], 0, [0, h, z0 - len / 2], { material: stepMat }); }
  for (let z = -6; z > -GL + 1; z -= 4) {
    const hz = -z * Math.tan(LAT);
    kit.box(sam, [GT + 0.3, Math.max(0.5, hz - 0.5), 0.45], 0, [0, 0, z], { material: stepMat });
    if (hz > 4.2) kit.box(sam, [GT + 0.1, Math.min(3.4, hz - 1.2), 2.4], 0, [0, 0, z - 2], { material: archMat });
  }
  // Earth's-axis edge highlight (grows to the pole star when aligned)
  const edgeMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.9 });
  const edge = kit.rod(sam, [0, 0.5, 0], AX.clone().multiplyScalar(240).add(V3(0, 0.5, 0)).toArray(), 0.22, 0, { material: edgeMat });
  edge.visible = false;

  // quadrants (both sides): masonry segments + support walls + white scale face + minute ticks
  const quads = [new THREE.Group(), new THREE.Group()]; quads.forEach(q => { sam.add(q); q.visible = false; });
  const NSEG = 30, dth = (Math.PI / 2) / NSEG, segW = QR * dth * 1.06;
  const ticks = [[], []];
  [1, -1].forEach((side, si) => {
    const q = quads[si];
    for (let i = 0; i < NSEG; i++) {
      const th = (i + 0.5) * dth, { T, N } = quadFrame(side, th);
      orientedBox(kit, q, [segW, 0.7, 3.4], OCHRE, quadPoint(side, th, QR + 0.36), T, N);
      orientedBox(kit, q, [segW, 0.05, 3.0], CREAM, quadPoint(side, th, QR - 0.02), T, N);
      const pb = quadPoint(side, th, QR + 0.7);
      if (pb.y > 0.3) kit.box(q, [1.1, pb.y, 3.0], OCHRE, [pb.x + side * 0.45, 0, pb.z]);
    }
    for (let m = 0; m <= 360; m++) {
      const th = m / 360 * Math.PI / 2, { T, N, A } = quadFrame(side, th);
      const len = m % 60 === 0 ? 2.9 : m % 10 === 0 ? 1.7 : 0.8;
      const p = quadPoint(side, th, QR - 0.06).addScaledVector(A, 1.45 - len / 2);
      const Z = new THREE.Vector3().crossVectors(T, N);
      const qq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(T, N, Z));
      ticks[si].push({ p: p.toArray(), s: [m % 60 === 0 ? 0.05 : m % 10 === 0 ? 0.028 : 0.012, 0.03, len], q: qq });
    }
    instBoxes(q, kit.mat(0x7a6048), ticks[si], false);
  });
  // moving shadow on the east quadrant (dark core + soft edge)
  const shMat = kit.mat(0x2e2118, { unique: true, transparent: true, opacity: 0.8 }); shMat.depthWrite = false;
  const shMat2 = kit.mat(0x2e2118, { unique: true, transparent: true, opacity: 0.25 }); shMat2.depthWrite = false;
  const shCore = orientedBox(kit, quads[0], [0.6, 0.03, 3.0], 0, V3(0, 0, 0), V3(1, 0, 0), V3(0, 1, 0), { material: shMat });
  const shSoft = orientedBox(kit, quads[0], [1.3, 0.025, 3.0], 0, V3(0, 0, 0), V3(1, 0, 0), V3(0, 1, 0), { material: shMat2 });
  [shCore, shSoft].forEach(m => (m.castShadow = false));
  const _M = new THREE.Matrix4();
  const placeOnQuad = (m, side, th, r) => { const { T, N } = quadFrame(side, th); const Z = new THREE.Vector3().crossVectors(T, N); _M.makeBasis(T, N, Z); m.quaternion.setFromRotationMatrix(_M); m.position.copy(quadPoint(side, th, r)); };
  // pigeon-shaped shadow for the Gus gag
  const pigSh = new THREE.Group(); quads[0].add(pigSh);
  const pm = kit.mat(0x2e2118, { unique: true, transparent: true, opacity: 0.6 }); pm.depthWrite = false;
  const sph = new THREE.SphereGeometry(1, 14, 8);
  for (const [x, z, sx, sz] of [[0, 0, 1.3, 0.75], [1.2, 0.05, 0.45, 0.4], [-1.4, 0, 0.6, 0.35], [0.1, 0.9, 0.8, 0.25]]) {
    const b = new THREE.Mesh(sph, pm); b.scale.set(sx, 0.02, sz); b.position.set(x, 0, z); pigSh.add(b);
  }
  pigSh.visible = false;

  // the hand-held brass dial at the start: plate on a stone stand (the mini Samrat sits on it)
  const STX = 0, STZ = 10, STH = 1.0;
  const stand = new THREE.Group(); scene.add(stand);
  kit.box(stand, [1.2, STH, 1.2], 0xe9dcc4, [STX, 0, STZ]);
  kit.box(stand, [1.4, 0.12, 1.4], 0xf6efe2, [STX, STH - 0.12, STZ]);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 32), kit.mat(0xb8892a, { roughness: 0.5 })); plate.position.set(STX, STH + 0.015, STZ); plate.castShadow = plate.receiveShadow = true; stand.add(plate);
  for (let k = 0; k < 13; k++) { const a = Math.PI * k / 12; const m = kit.box(stand, [0.012, 0.01, k % 3 ? 0.07 : 0.12], 0x3a2a1a, [STX + Math.cos(a) * 0.4, STH + 0.03, STZ + Math.sin(a) * 0.4]); m.rotation.y = -a + Math.PI / 2; }
  const miniShMat = kit.mat(0x2a1d12, { unique: true, transparent: true, opacity: 0.55 });
  const miniSh = kit.box(stand, [0.42, 0.006, 0.02], 0, [0, 0, 0], { material: miniShMat }); miniSh.castShadow = false;
  const astro = local(kit, scene, [STX + 1.0, 0, STZ + 0.5], 0xe8762e);
  astro.rotation.y = -2.2;
  const MINI = 0.011;

  // Earth's axis line + pole star + 27 degree arc
  const axisMat = kit.mat(0x46d1ff, { unique: true, emissive: 0x2ab8ff, emissiveIntensity: 1.2 });
  const axisRod = kit.rod(scene, [0, 0.4, ZP], AX.clone().multiplyScalar(240).add(V3(0, 0.4, ZP)).toArray(), 0.35, 0, { material: axisMat });
  const star = new THREE.Group(); scene.add(star); star.position.copy(AX.clone().multiplyScalar(240).add(V3(0, 0.4, ZP)));
  star.add(new THREE.Mesh(new THREE.SphereGeometry(4, 16, 10), new THREE.MeshBasicMaterial({ color: 0xfff3a0, fog: false })));
  star.add(new THREE.Mesh(new THREE.SphereGeometry(9, 16, 10), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.25, fog: false })));
  const arcMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const arc = new THREE.Mesh(new THREE.TorusGeometry(10, 0.3, 6, 32, LAT), arcMat); arc.geometry.rotateY(Math.PI / 2); arc.position.set(GT / 2 + 0.6, 0.3, ZP); scene.add(arc);
  const ground0 = kit.rod(scene, [GT / 2 + 0.6, 0.3, ZP], [GT / 2 + 0.6, 0.3, ZP - 14], 0.18, 0, { material: arcMat });
  [axisRod, star, arc, ground0].forEach(o => (o.visible = false));

  // 9-storey ghost building for scale
  const ghost = new THREE.Group(); ghost.position.set(13, 0, -31); scene.add(ghost);
  kit.box(ghost, [10, GH, 10], 0x8fc3e8, [0, 0, 0], { unique: true, transparent: true, opacity: 0.45 });
  for (let k = 1; k <= 9; k++) kit.box(ghost, [10.3, 0.25, 10.3], 0xffffff, [0, k * 3 - 0.25, 0]);
  ghost.visible = false;

  // ---------------- construction vignette (stone + lime plaster, scales cut in) ----------------
  const VX = 46, VZ = 34;
  const vig = new THREE.Group(); vig.position.set(VX, 0, VZ); scene.add(vig); vig.visible = false;
  const VR = 6, blocks = [];
  for (let i = 0; i < 12; i++) {
    const x = i * 0.5 + 0.25, yTop = VR - Math.sqrt(VR * VR - x * x), n = Math.max(1, Math.ceil(yTop / 0.5));
    for (let j = 0; j < n; j++) blocks.push({ m: kit.box(vig, [0.48, 0.48, 2.4], j % 2 ? 0xd8b67c : OCHRE, [x, j * 0.5, 0]), y0: j * 0.5, i, j });
  }
  blocks.forEach((b, k) => (b.k = k));
  const plaster = [], grooves = [];
  for (let i = 0; i < 24; i++) {
    const a0 = Math.asin(Math.min(1, (i * 0.25) / VR)), a1 = Math.asin(Math.min(1, ((i + 1) * 0.25) / VR));
    const am = (a0 + a1) / 2, x = VR * Math.sin(am), y = VR - VR * Math.cos(am) + 0.04;
    const T = V3(Math.cos(am), Math.sin(am), 0), N = V3(-Math.sin(am), Math.cos(am), 0);
    const ylift = Math.ceil((VR - Math.sqrt(VR * VR - Math.min(5.9, x) ** 2)) / 0.5) * 0.5 - y;
    plaster.push(orientedBox(kit, vig, [0.27, 0.08, 2.5], CREAM, V3(x, y + Math.max(0, ylift) + 0.04, 0), T, N));
    const g = orientedBox(kit, vig, [0.035, 0.1, i % 4 ? 1.0 : 2.0], 0x3a2a1a, V3(x, y + Math.max(0, ylift) + 0.08, i % 4 ? 0.7 : 0.2), T, N); g.castShadow = false; grooves.push(g);
  }
  const pile = []; for (let k = 0; k < 10; k++) pile.push(kit.box(vig, [0.48, 0.48, 1.2], OCHRE, [9 + (k % 3) * 0.55, Math.floor(k / 3) * 0.5, 3 + (k % 2) * 0.3]));
  const masons = [0, 1, 2].map(n => { const p = local(kit, vig, [0, 0, 0], TURBANS[n + 1]); const blk = kit.box(p, [0.45, 0.4, 0.6], OCHRE, [0, 1.75, 0]); return { p, blk, ph: n * 0.33 }; });
  const carver = local(kit, vig, [3.5, 0, -1.8], 0xffffff);
  const chisel = kit.box(carver, [0.08, 0.6, 0.08], 0x555555, [0.35, 0.9, 0.2]);

  // ---------------- Jai Prakash: two sunken bowls on a platform ----------------
  const PCX = -40, PCZ = 30, PH = 3.0, BR = 2.7, BSEP = 3.7, CAPT = 0.3;
  const jp = new THREE.Group(); jp.position.set(PCX, 0, PCZ); scene.add(jp); jp.visible = false;
  const PW = 15, PD = 7;
  kit.box(jp, [PW, PH, 0.4], 0xe3c08a, [0, 0, PD / 2 - 0.2]); kit.box(jp, [PW, PH, 0.4], 0xe3c08a, [0, 0, -PD / 2 + 0.2]);
  kit.box(jp, [0.4, PH, PD], 0xe3c08a, [PW / 2 - 0.2, 0, 0]); kit.box(jp, [0.4, PH, PD], 0xe3c08a, [-PW / 2 + 0.2, 0, 0]);
  const capShape = new THREE.Shape(); capShape.moveTo(-PW / 2, -PD / 2); capShape.lineTo(PW / 2, -PD / 2); capShape.lineTo(PW / 2, PD / 2); capShape.lineTo(-PW / 2, PD / 2); capShape.lineTo(-PW / 2, -PD / 2);
  for (const sx of [-1, 1]) { const h = new THREE.Path(); h.absarc(sx * BSEP, 0, BR, 0, Math.PI * 2, true); capShape.holes.push(h); }
  const capGeo = new THREE.ExtrudeGeometry(capShape, { depth: CAPT, bevelEnabled: false, curveSegments: 40 }); capGeo.rotateX(-Math.PI / 2);
  const cap = new THREE.Mesh(capGeo, kit.mat(0xf1e4cc)); cap.position.y = PH; cap.castShadow = cap.receiveShadow = true; jp.add(cap);
  const RIM = PH + CAPT;
  for (let k = 0; k < 6; k++) kit.box(jp, [2.2, (k + 1) * PH / 6, 0.6], 0xe3c08a, [0, 0, PD / 2 + 3.3 - k * 0.6]);   // stairs up
  const bowlMat = kit.mat(0xf6f1e6, { unique: true }); bowlMat.side = THREE.DoubleSide;
  const gridMat = kit.mat(0x7a5a40);
  const dots = [], bowlC = [];
  for (const sx of [-1, 1]) {
    const c = V3(sx * BSEP, RIM, 0); bowlC.push(c);
    const b = new THREE.Mesh(new THREE.SphereGeometry(BR, 40, 20, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bowlMat); b.position.copy(c); b.receiveShadow = true; jp.add(b);
    for (const a of [0.25, 0.55, 0.85, 1.15]) { const r = new THREE.Mesh(new THREE.TorusGeometry((BR - 0.03) * Math.cos(a), 0.03, 4, 48), gridMat); r.rotation.x = Math.PI / 2; r.position.set(c.x, c.y - (BR - 0.03) * Math.sin(a), c.z); jp.add(r); }
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(BR - 0.03, 0.03, 4, 32, Math.PI), gridMat); m.rotation.set(0, k * Math.PI / 6, Math.PI); m.position.copy(c); jp.add(m); }
    for (let k = 0; k < 7; k++) { const a = 0.15 + k * 0.2; kit.box(jp, [0.5, 0.12, 0.35], 0xe3c08a, [c.x - 0.25 + 0, c.y - BR * Math.sin(a) + 0.05, c.z + BR * Math.cos(a) - 0.25]); }   // steps down inside
    for (const ang of [0, Math.PI / 2]) { const r = kit.rod(jp, [c.x - BR * Math.cos(ang), RIM + 0.05, c.z - BR * Math.sin(ang)], [c.x + BR * Math.cos(ang), RIM + 0.05, c.z + BR * Math.sin(ang)], 0.025, 0x222222); r.castShadow = false; }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.04, 6, 20), kit.mat(0x333333)); ring.rotation.x = Math.PI / 2; ring.position.set(c.x, RIM + 0.05, c.z); jp.add(ring);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), kit.mat(0x2a1d12, { unique: true, emissive: 0x000000 })); dot.scale.set(1, 0.35, 1); jp.add(dot); dots.push(dot);
  }
  const jpPeople = [0, 1, 2, 3].map(n => local(kit, jp, [0, 0, 0], TURBANS[(n + 2) % TURBANS.length]));
  const sunDir = t => { const az = lerp(0.35, Math.PI - 0.35, (t * 0.12) % 1), el = 0.95 + 0.25 * Math.sin(t * 0.7); return V3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az)); };

  // ---------------- the other instruments (pop in for the wide shot) ----------------
  const others = [];
  const addInst = (g, delay) => { g.visible = false; others.push({ g, delay }); return g; };
  const smallGnomon = (parent, s, x, z, color = OCHRE) => {
    const geo = new THREE.ExtrudeGeometry(tri, { depth: GT, bevelEnabled: false }); geo.translate(0, 0, -GT / 2); geo.rotateY(Math.PI / 2);
    const m = new THREE.Mesh(geo, kit.mat(color)); m.scale.setScalar(s); m.position.set(x, 0, z + GL * s / 2); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  { const g = new THREE.Group(); scene.add(g); smallGnomon(g, 0.22, -46, -36); for (const sx of [-1, 1]) kit.box(g, [3.5, 1.6, 2.5], OCHRE, [-46 + sx * 3.2, 0, -37]); addInst(g, 0.0); }        // Laghu Samrat
  for (const [x, dly] of [[44, 0.15], [62, 0.3]]) {                                                                                          // Ram Yantra pair
    const g = new THREE.Group(); g.position.set(x, 0, -36); scene.add(g);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 4.5, 28, 1, true), kit.mat(0xe3c08a, { unique: true })); cyl.material.side = THREE.DoubleSide; cyl.position.y = 2.25; cyl.castShadow = cyl.receiveShadow = true; g.add(cyl);
    kit.box(g, [0.9, 4.5, 0.9], OCHRE, [0, 0, 0]);
    for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, b = kit.box(g, [5, 0.4, 0.6], CREAM, [Math.cos(a) * 3.3, 0.4, Math.sin(a) * 3.3]); b.rotation.y = -a; }
    addInst(g, dly);
  }
  { const g = new THREE.Group(); scene.add(g); for (let k = 0; k < 12; k++) smallGnomon(g, 0.07 + (k % 3) * 0.015, -33 + k * 6, 47, k % 2 ? OCHRE : 0xe9cf9a); addInst(g, 0.45); }   // row of 12 small dials
  { const g = new THREE.Group(); g.position.set(36, 0, 6); scene.add(g);                                                                    // Narivalaya: tilted double-faced dial
    kit.box(g, [3, 2.5, 3], OCHRE, [0, 0, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.6, 32), kit.mat(CREAM)); drum.rotation.x = Math.PI / 2 - LAT; drum.position.y = 5.3; drum.castShadow = true; g.add(drum);
    for (const s of [1, -1]) { const r = kit.rod(g, [0, 5.3, 0], [0, 5.3 + s * 2.6 * Math.sin(LAT), -s * 2.6 * Math.cos(LAT)], 0.06, 0x333333); r.castShadow = false; }
    addInst(g, 0.6); }
  { const g = new THREE.Group(); g.position.set(-40, 0, -6); scene.add(g);                                                                  // Chakra rings
    for (const sx of [-4, 4]) { kit.box(g, [0.8, 4, 0.8], OCHRE, [sx, 0, 0]); const r = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.18, 6, 32), kit.mat(0x9a7a3a, { metalness: 0.4 })); r.position.set(sx, 6.6, 0); r.rotation.set(LAT, 0, 0); r.castShadow = true; g.add(r); }
    addInst(g, 0.75); }
  { const g = new THREE.Group(); g.position.set(-64, 0, 4); scene.add(g);                                                                   // Digamsha: two ring walls + pillar
    for (const [r, h] of [[5.5, 2.2], [3.6, 2.6]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28, 1, true), kit.mat(0xe3c08a, { unique: true })); c.material.side = THREE.DoubleSide; c.position.y = h / 2; c.castShadow = c.receiveShadow = true; g.add(c); }
    kit.box(g, [1, 3.5, 1], OCHRE, [0, 0, 0]);
    addInst(g, 0.9); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const gusOff = T1(16) - 0.6;
  const yH = 18, gusRest = V3(0, yH + 0.25, ZP - yH / Math.tan(LAT));
  const topRest = V3(0, GH + (2.2 + 1.15) * 1.2 - 0.05, ZP - GL + 1.2);

  // ---------------- overlays (camera-locked HUD, kept out of the 42-58 % caption band) ----------------
  const hud = [];
  const H = (s, ox, oy, D = 12) => { hud.push({ s, ox, oy, D }); s.visible = false; return s; };
  const L = (text, h, ox, oy, o) => H(kit.label(scene, text, [0, 0, 0], h, o), ox, oy);
  const hHook = L('JAIPUR · 1720s', 1.0, 0, 0.72);
  const hSmall = L('TOO SMALL TO READ', 0.9, 0, 0.72);
  const hLoose = L('WEARS LOOSE', 0.9, 0, -0.68);
  const h27m = L('27 m', 1.5, -0.45, 0.68);
  const h9 = L('≈ 9 STOREYS', 0.9, 0.2, -0.66);
  const hWarn = L('!', 2.0, 0.55, 0.62, { color: '#ff4a2e', stroke: '#ffffff' });
  const hAxis = L("EARTH'S AXIS", 0.9, -0.3, -0.66, { color: '#46d1ff' });
  const h27 = L('27° = LATITUDE', 1.0, 0, 0.72, { color: '#ffd34a' });
  const hWest = L('WEST · MORNINGS', 0.85, -0.35, 0.72);
  const hEast = L('EAST · AFTERNOONS', 0.85, 0.3, -0.68);
  const h2s = L('≈ 2 SECONDS', 1.2, 0, 0.7);
  const h1mm = L('1 mm per second', 0.8, 0, -0.66);
  const hStone = L('STONE + LIME PLASTER', 0.85, 0, 0.72);
  const hBowl = L('MAP OF THE SKY', 1.0, 0, 0.72);
  const hSun = L('SUN IS HERE', 0.9, 0.25, -0.62);
  const hClock = L("PIGEON O'CLOCK", 1.1, 0.1, -0.42, { color: '#ffd34a' });
  const h19 = L('19 INSTRUMENTS', 1.2, 0, 0.72);
  const hTitle = L('JANTAR MANTAR', 1.6, 0, 0.78);
  const hSub = L('Jaipur · 1734', 0.9, 0, 0.42);
  const hNext = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1.3), 0.3, 0.68);

  // ---------------- state helpers ----------------
  const growU = t => prog(t, T0(5) + 0.3, 2.6, ease.inOut);
  const samState = t => {
    const u = growU(t), sc = MINI * Math.pow(1 / MINI, u);
    const pos = V3(STX, (STH + 0.03) * (1 - u), lerp(STZ, 0, u) + ZP * sc);
    return { u, sc, pos };
  };
  const tiltAt = t => 0.24 * prog(t, T0(7) + 0.3, 0.9, ease.back) * (1 - prog(t, T0(9) + 0.6, 1.8, ease.inOut));
  const archC = new THREE.Color(0xb08454), brassC = new THREE.Color(BRASS), ochreC = new THREE.Color(OCHRE), stepC = new THREE.Color(0xf1e2c4);
  const quadRise = (si, t) => prog(t, T0(11) + 0.15 + si * 0.9, 1.3, ease.out);
  const shadowTh = t => {
    if (t >= T0(12) && t < T0(13)) return THREE.MathUtils.degToRad(41 + 10 * clamp((t - T0(12)) / D(12)));
    if (t >= T0(16) && t < T0(17)) return THREE.MathUtils.degToRad(60);
    return THREE.MathUtils.degToRad(30 + (t - T0(10)) * 0.8);
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // Samrat: mini brass dial -> grows -> tilt (wrong) -> aligned
    const st = samState(t);
    sam.scale.setScalar(st.sc); sam.position.copy(st.pos);
    sam.rotation.x = tiltAt(t);
    if (t >= T0(2) && t < T0(4) + 0.4) sam.rotation.z = Math.sin(t * 17) * 0.05 * prog(t, T0(3) + 1.6, 0.6);   // brass wears loose: wobble
    else sam.rotation.z = 0;
    samMat.color.copy(brassC).lerp(ochreC, clamp(st.u * 1.4)); samMat.roughness = lerp(0.45, 0.88, st.u); samMat.metalness = lerp(0.45, 0, st.u);
    stepMat.color.copy(brassC).lerp(stepC, clamp(st.u * 1.4)); stepMat.metalness = samMat.metalness;
    archMat.color.copy(brassC).lerp(archC, clamp(st.u * 1.4)); archMat.metalness = samMat.metalness;
    top.visible = st.u > 0.5;
    stand.visible = st.u < 0.08; astro.visible = st.u < 0.05;
    const ma = -0.9 + t * 0.004;                                                // tiny dial shadow: barely moves
    miniSh.position.set(STX + Math.cos(ma) * 0.21, STH + 0.033, STZ - Math.sin(ma) * 0.21); miniSh.rotation.y = ma;

    // axis / pole star / alignment
    const axOn = t >= T0(7) + 0.2 && t < T0(10);
    axisRod.visible = axOn; if (axOn) kit.growRod(axisRod, prog(t, T0(7) + 0.2, 1.4, ease.out));
    star.visible = t >= T0(7) + 0.8 && t < T0(11); if (star.visible) kit.popScale(star, prog(t, T0(7) + 0.8, 0.5, ease.back) * (1 + 0.08 * Math.sin(t * 6)));
    edge.visible = t >= T0(7) + 0.2 && t < T0(10);
    if (edge.visible) kit.growRod(edge, lerp(0.3, 1, prog(t, T0(9) + 2.3, 1.0, ease.out)));
    edgeMat.emissiveIntensity = 0.9 + 1.5 * Math.max(0, Math.sin(clamp((t - (T0(9) + 2.4)) / 0.8) * Math.PI));
    arc.visible = ground0.visible = t >= T0(9) + 0.4 && t < T0(10);
    if (arc.visible) arc.scale.setScalar(Math.max(0.01, prog(t, T0(9) + 0.4, 0.5, ease.back)));

    // ghost building
    ghost.visible = t >= T0(6) + 0.6 && t < T0(7);
    if (ghost.visible) ghost.scale.set(1, Math.max(0.01, prog(t, T0(6) + 0.6, 1.4, ease.out)), 1);

    // quadrants
    quads.forEach((q, si) => { const k = quadRise(si, t); q.visible = k > 0.001; q.position.y = -(QR + 3) * (1 - k); });
    const sth = shadowTh(t);
    placeOnQuad(shCore, 1, sth, QR - 0.08); placeOnQuad(shSoft, 1, sth + 0.012, QR - 0.07);
    shCore.visible = shSoft.visible = t >= T0(11) + 1.2;
    pigSh.visible = t >= T0(16) + 1.4 && t < gusOff + 0.15;
    if (pigSh.visible) { placeOnQuad(pigSh, 1, THREE.MathUtils.degToRad(60) - 0.03, QR - 0.09); pigSh.translateZ(-0.6); kit.popScale(pigSh, 2.4 * prog(t, T0(16) + 1.4, 0.4, ease.back)); }

    // construction vignette
    vig.visible = t >= T0(13) - 0.01 && t < T0(14);
    if (vig.visible) {
      blocks.forEach(b => { const ta = T0(13) + 0.25 + b.k * 0.075; b.m.visible = t >= ta; b.m.position.y = b.y0 + 0.24 + 5 * (1 - prog(t, ta, 0.3, ease.in)); });
      plaster.forEach((m, i) => { const ta = T0(13) + 3.0 + i * 0.05; m.visible = t >= ta; if (m.visible) m.scale.set(1, 1, Math.max(0.01, prog(t, ta, 0.25, ease.out))); });
      grooves.forEach((m, i) => (m.visible = t >= T0(13) + 4.3 + i * 0.07));
      masons.forEach((o, n) => { const ph = ((t - T0(13)) * 0.32 + o.ph) % 1, k = ph < 0.5 ? ph * 2 : 2 - ph * 2;
        o.p.position.set(lerp(9, 3.0 + n * 0.8, k), Math.abs(Math.sin(t * 8 + n)) * 0.08, lerp(2.2, 1.8 + n * 0.2, k)); o.p.rotation.y = ph < 0.5 ? Math.PI : 0; o.blk.visible = ph < 0.5; });
      carver.position.x = 3.5 + clamp((t - T0(13) - 4.3) / 1.7) * 2.2; chisel.position.y = 0.9 + Math.abs(Math.sin(t * 14)) * 0.25;
    }

    // Jai Prakash
    jp.visible = t >= T0(14);
    if (jp.visible) { kit.popScale(jp, prog(t, T0(14), 0.7, ease.back)); }
    dots.forEach((d, n) => { const s = sunDir(t + n * 0.4); d.position.copy(bowlC[n]).addScaledVector(s, -(BR - 0.08)); d.lookAt(bowlC[n].clone().add(jp.position)); });
    jpPeople.forEach((p, n) => {
      const c = bowlC[n % 2];
      if (n === 0) { const k = ((t - T0(14)) * 0.18) % 1; const a = lerp(0.1, 1.45, clamp(k * 1.4)); p.position.set(c.x - 0.25, c.y - BR * Math.sin(a) + 0.1, c.z + BR * Math.cos(a) * 0.85 - 0.25); }
      else if (n === 1) p.position.set(c.x + 0.4 * Math.sin(t * 0.6), c.y - BR + 0.15, c.z + 0.3 * Math.cos(t * 0.6));
      else { const k = ((t - T0(14)) * 0.12 + n * 0.3) % 1; p.position.set(lerp(-6, 6, k), RIM, lerp(3.3, 2.9, k) * (n === 2 ? 1 : -1)); }
    });

    // other instruments pop in for the wide shot and stay
    others.forEach(o => { const ta = T0(17) + 0.3 + o.delay * 3; o.g.visible = t >= ta; if (o.g.visible) kit.popScale(o.g, prog(t, ta, 0.5, ease.back)); });

    // Gus: perches on the pointer edge, his shadow hijacks the scale, then flies off (S16); top kiosk (S18-S19)
    let gOn = false; gus.scale.setScalar(2.2); gus.rotation.set(0, 0, 0);
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 1.3, ease.out), off = prog(t, gusOff, 0.9, ease.in);
      gus.position.set(gusRest.x + lerp(16, 0, k) - 14 * off, gusRest.y + lerp(12, 0, k) + 12 * off, gusRest.z + lerp(14, 0, k) - 10 * off);
      gus.rotation.set(0, off > 0 ? -0.6 : -2.3, 0); gus.scale.setScalar(2.8); gus.userData.flap(t, k < 0.98 || off > 0);
      if (k >= 0.98 && off === 0) { gus.rotation.z = -0.1 + 0.18 * Math.max(0, Math.sin(t * 9)); gus.rotation.y = -2.3 + 0.25 * Math.sin(t * 2.5); }
    } else if (t >= T0(18) + 0.4) {
      gOn = true; const k = prog(t, T0(18) + 0.4, 1.6, ease.out);
      gus.position.set(topRest.x + lerp(-20, 0, k), topRest.y + lerp(14, 0, k), topRest.z + lerp(22, 0, k)); gus.rotation.set(0, 1.2 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.scale.setScalar(2.2); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // HUD overlays
    const lab = (o, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
    lab(hHook, 0.4, T0(1));
    lab(hSmall, T0(3) + 0.2, T0(4)); lab(hLoose, T0(3) + 2.4, T0(4));
    lab(h27m, wAt(/^27/, 6) ?? T0(6) + 1.6, T0(7)); lab(h9, wAt(/^nine/i, 6) ?? T0(6) + 3.4, T0(7));
    lab(hWarn, T0(7) + 1.2, T0(8)); lab(hAxis, T0(7) + 0.6, T0(8));
    lab(h27, wAt(/^27/, 9) ?? T0(9) + 0.9, T0(10));
    lab(hWest, T0(11) + 0.6, T0(12)); lab(hEast, T0(11) + 1.6, T0(12));
    lab(h2s, wAt(/^two/i, 12) ?? T0(12) + 4, T0(13)); lab(h1mm, wAt(/millimet/i, 12) ?? T0(12) + 2, T0(13));
    lab(hStone, T0(13) + 2.6, T0(14));
    lab(hBowl, T0(14) + 3.4, T0(15)); lab(hSun, T0(15) + 2.0, T0(16));
    lab(hClock, T0(16) + 1.9, T0(17));
    lab(h19, T0(17) + 0.2, T0(18));
    lab(hTitle, T0(18) + 0.6, T0(19)); lab(hSub, T0(18) + 1.1, T0(19));
    lab(hNext, T0(19) + 0.6, END + 1);
  });
  const wAt = (re, i) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.14, drift: 0.2 }), (t, cam) => hud.forEach(h => h.s.visible && hudPlace(h.s, cam, h.ox, h.oy, h.D)));
  const qW = (side, deg, r = QR) => W(quadPoint(side, THREE.MathUtils.degToRad(deg), r));
  const jpW = n => bowlC[n].clone().add(V3(PCX, 0, PCZ));
  dir
    // S0 hook: down the busy road, rising to peek over the observatory wall
    .follow(0, (t, u) => {
      const e = ease.in(u);
      return { pos: [lerp(-95, -16, u), 2.2 + 15 * Math.pow(u, 1.3), 76 - 6 * u], look: [lerp(-60, 0, ease.inOut(u)), 2.2, lerp(76, 14, ease.inOut(u))] };
    })
    // S1 the hand-held brass dial
    .add({ t0: T0(1), orbit: { center: [STX, 0, STZ], radius: 3.6, radius2: 2.2, height: 2.4, height2: 1.8, a0: -0.7, a1: 1.5, lookY: 1.05 }, push: 0, drift: 0 })
    // S2-S3 macro on the dial
    .add({ t0: T0(2), from: { pos: [STX + 0.75, STH + 0.45, STZ + 0.85], look: [STX, STH + 0.08, STZ] }, to: { pos: [STX - 0.55, STH + 0.3, STZ + 0.6], look: [STX, STH + 0.1, STZ - 0.05] }, push: 0, drift: 0.2 })
    // S4-S5 the dial grows into a building (camera pulls back with it)
    .follow(T0(4), (t, u) => {
      const st = samState(t), c = st.pos.clone().add(V3(0, GH * st.sc * 0.4, -ZP * st.sc));
      const dist = 1.25 * Math.pow(st.sc / MINI, 0.93) + 0.2, a = -0.7 + 1.1 * u;
      return { pos: [c.x + Math.sin(a) * dist, c.y + 0.32 * dist + 0.15, c.z + Math.cos(a) * dist], look: c.toArray() };
    })
    // S6 look up the 27 m pointer, ghost 9-storey block beside it
    .add({ t0: T0(6), from: { pos: [7, 2.5, 30], look: [0, 9, 8] }, to: { pos: [9, 21, -12], look: [2, 26, -28] }, push: 0.05, drift: 0.1 })
    // S7 side view: pointer tilted wrong vs Earth's axis
    .add({ t0: T0(7), from: { pos: [20, 4, 32], look: [0, 14, -12] }, to: { pos: [24, 22, -12], look: [0, 30, -50] }, ease: ease.in, push: 0.05, drift: 0.3 })
    // S8-S9 close on the edge, then pull back along the axis to the pole star
    .follow(T0(8), (t, u) => {          // ride up the staircase on the slope while it tilts into line with the axis
      sam.updateMatrixWorld(true);
      const s = 0.02 + 0.8 * (0.55 * u + 0.45 * ease.out(u)), p = sam.localToWorld(V3(4.8, GH * s + 1.5, -GL * s));
      const l = sam.localToWorld(V3(0, GH * s - 1.5, -GL * s).addScaledVector(AX, 13));
      return { pos: p.toArray(), look: l.toArray() };
    })
    // S10-S11 fly along the side while the quadrants rise
    .add({ t0: T0(10), from: { pos: [20, 3, 26], look: [9, 6, -2] }, to: { pos: [32, 19, -22], look: [6, 7, -6] }, ease: ease.linear, push: 0.05, drift: 0.3 })
    // S12 macro along the scale: the shadow crawls over the minute ticks
    .follow(T0(12), (t, u) => {
      const deg = 38 + 13 * u, p = qW(1, deg), { N, T } = quadFrame(1, THREE.MathUtils.degToRad(deg));
      const pos = p.clone().addScaledVector(N, -4.2).addScaledVector(AX, 1.2).addScaledVector(T, -1.2);
      const look = qW(1, deg + 1.5).addScaledVector(AX, 0.1);
      return { pos: pos.toArray(), look: look.toArray() };
    })
    // S13 masons build the stone + plaster arc and cut the scale
    .add({ t0: T0(13), orbit: { center: [VX + 3, 0, VZ], radius: 13, radius2: 8.5, height: 7, height2: 4.2, a0: 0.15, a1: 1.15, lookY: 1.8 }, push: 0, drift: 0 })
    // S14 the two Jai Prakash bowls, people climbing in
    .add({ t0: T0(14), orbit: { center: [PCX, 0, PCZ], radius: 17, radius2: 10, height: 11, height2: 7.5, a0: -0.9, a1: 0.9, lookY: 2.6 }, push: 0, drift: 0 })
    // S15 looking down into a bowl: the ring's shadow dot
    .add({ t0: T0(15), from: { pos: [jpW(0).x + 2.2, RIM + 6.5, jpW(0).z + 4.4], look: [jpW(0).x, RIM - 1.6, jpW(0).z] }, to: { pos: [jpW(0).x - 2.6, RIM + 4.6, jpW(0).z + 2.8], look: [jpW(0).x, RIM - 1.5, jpW(0).z] }, push: 0, drift: 0.5 })
    // S16 Gus naps on the pointer; pigeon-shaped shadow on the scale
    .add({ t0: T0(16), from: { pos: [19, 28, 19], look: [4, 14, -9] }, to: { pos: [9, 23, 6], look: [3.5, 15, -9] }, push: 0.04, drift: 0.25 })
    // S17 wide orbit: the full courtyard of instruments
    .add({ t0: T0(17), orbit: { center: [0, 0, 4], radius: 125, radius2: 88, height: 72, height2: 44, a0: 0.95, a1: -0.15, lookY: 4 }, push: 0, drift: 0 })
    // S18 golden-hour hero shot
    .add({ t0: T0(18), from: { pos: [-66, 4, 58], look: [0, 14, -6] }, to: { pos: [-30, 15, 40], look: [0, 18, -10] }, ease: ease.linear, push: 0, drift: 0.12 })
    // S19 Gus on the top kiosk, camera circling
    .add({ t0: T0(19), orbit: { center: [0, GH, ZP - GL + 1.2], radius: 11, radius2: 8, height: 7.5, height2: 5.5, a0: 0.1, a1: 2.6, lookY: 4.3 }, push: 0, drift: 0 });

  // punch-zooms on punchlines and numbers
  const at = (re, i) => wAt(re, i);
  dir.punch([T0(2), T0(4), T0(8), T0(10), at(/^27/, 6), at(/^nine/i, 6), at(/^27/, 9), at(/millimet/i, 12), at(/^two/i, 12), at(/^19/, 17), at(/pigeon\./i, 16), T0(18) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.4, T0(3) + 0.2, T0(3) + 2.4, T0(11) + 0.6, T0(11) + 1.6, T0(13) + 2.6, T0(14) + 3.4, T0(15) + 2.0, T0(16) + 1.9, T0(17) + 0.2, T0(18) + 0.6, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  [at(/^27/, 6), at(/^two/i, 12), at(/^19/, 17)].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 2.9, type: 'thud' }, { t: T0(7) + 1.2, type: 'thud' }, { t: T0(9) + 2.4, type: 'ding' }, { t: T0(16) + 1.3, type: 'pop' }, { t: gusOff, type: 'whoosh' });
  for (let k = 0; k < 6; k++) sfx.push({ t: T0(13) + 0.3 + k * 0.4, type: 'thud' });

  // framing checks: the close shots must see their subject
  const occ = []; [sam, ...quads].forEach(o => o.traverse(x => x.isMesh && !x.isInstancedMesh && occ.push(x)));
  sam.scale.setScalar(1); sam.position.set(0, 0, ZP); sam.rotation.set(0, 0, 0); quads.forEach(q => (q.visible = true)); scene.updateMatrixWorld(true);
  const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.6)) console.error(`jantar-mantar: blocked view in ${name}`); };
  chk('gus', [16, 27, 15], gusRest.toArray()); chk('gus2', [11, 25, 10], gusRest.toArray()); chk('gus-shadow', [11, 25, 10], qW(1, 60).toArray());
  chk('scale', qW(1, 40).addScaledVector(quadFrame(1, 0.7).N, -4.2).addScaledVector(AX, 1.2).toArray(), qW(1, 42).toArray());

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
