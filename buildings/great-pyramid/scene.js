// Great Pyramid of Giza — scene + shot list. One block per script sentence (S[i] = timing of sentence i).
import { PH, PA, NC, HC, RAMP, HARB, CANAL, NILE, WY, courseHalf, instBoxes, blockTexture, courseGeo, rampGeo, segBox, fm, palm,
  sledge, makeTeam, animTeam, barge, animBarge, alongPath, pathLen, withFollow, liveLabel, bandGuard, sandTexture, waterTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = S[S.length - 1].t1 + 0.7;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  if (renderer) renderer.localClippingEnabled = true;
  scene.fog.near = 650; scene.fog.far = 2600;

  // ---------------- world: desert plateau, Nile, canal, harbour, quarries ----------------
  const sandTex = sandTexture(rng, 4); sandTex.repeat.set(5000 / 14, 5000 / 14);
  const groundM = kit.plane(scene, [5000, 5000], 0xe3cb98, [0, 0, 0]); groundM.material = new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95 });
  const watTex = waterTexture(rng, 5);
  const waterMats = [];
  const water = (w, d, x, z) => { const m = kit.water(scene, [w, d], [x, WY, z]); const wt = watTex.clone(); wt.needsUpdate = true; wt.repeat.set(w / 18, d / 18);
    m.material = new THREE.MeshStandardMaterial({ map: wt, roughness: 0.3, metalness: 0.1 }); waterMats.push(wt); m.receiveShadow = true; return m; };
  // low-poly clouds
  const cloudMat = kit.mat(0xffffff, { unique: true, roughness: 1 }); cloudMat.flatShading = true; cloudMat.fog = false;
  const rCl = rng(77);
  for (let n = 0; n < 70; n++) {
    const g = new THREE.Group(), a = rCl() * Math.PI * 2, d = 700 + rCl() * 1200; g.position.set(Math.cos(a) * d, 260 + rCl() * 260, Math.sin(a) * d); scene.add(g);
    for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), cloudMat); m.scale.set(40 + rCl() * 40, 16 + rCl() * 12, 30 + rCl() * 30); m.position.set((q - 1.5) * 45, rCl() * 10, rCl() * 20); g.add(m); }
  }
  water(NILE.x1 - NILE.x0, 4000, (NILE.x0 + NILE.x1) / 2, 0);
  water(CANAL.x1 - CANAL.x0 + 2, CANAL.z1 - CANAL.z0, (CANAL.x0 + CANAL.x1) / 2, (CANAL.z0 + CANAL.z1) / 2);
  water(HARB.x1 - HARB.x0, HARB.z1 - HARB.z0, (HARB.x0 + HARB.x1) / 2, (HARB.z0 + HARB.z1) / 2);
  kit.plane(scene, [140, 4000], 0x9cc070, [NILE.x0 - 70, 0.02, 0]);         // green flood plain strip west of the Nile
  kit.plane(scene, [120, 4000], 0x9cc070, [NILE.x1 + 60, 0.02, 0]);
  const quay = fm(kit, 0xcdb894);
  kit.box(scene, [HARB.x1 - HARB.x0 + 4, 0.9, 2], 0, [(HARB.x0 + HARB.x1) / 2, 0, HARB.z0 - 1], { material: quay });
  kit.box(scene, [HARB.x1 - HARB.x0 + 4, 0.9, 2], 0, [(HARB.x0 + HARB.x1) / 2, 0, HARB.z1 + 1], { material: quay });
  kit.box(scene, [2, 0.9, HARB.z1 - HARB.z0 + 4], 0, [HARB.x0 - 1, 0, (HARB.z0 + HARB.z1) / 2], { material: quay });
  for (const z of [CANAL.z0 - 1, CANAL.z1 + 1]) kit.box(scene, [CANAL.x1 - CANAL.x0, 0.7, 2], 0, [(CANAL.x0 + CANAL.x1) / 2, 0, z], { material: quay });
  // Tura quarry cliffs across the river
  const rC = rng(21), cliffs = [], niches = [];
  for (let z = -900; z < 900; z += 26) {
    const h = 22 + rC() * 26, w = 40 + rC() * 40;
    cliffs.push({ p: [NILE.x1 + 95 + w / 2 + rC() * 20, h / 2, z], s: [w, h, 28] });
    if (rC() < 0.5) niches.push({ p: [NILE.x1 + 92 + rC() * 4, 4 + rC() * 8, z + (rC() - 0.5) * 10], s: [3, 6 + rC() * 6, 8 + rC() * 6] });
  }
  instBoxes(scene, fm(kit, 0xece2cb), cliffs);
  instBoxes(scene, fm(kit, 0xb9a985), niches);
  // palms along the canal, harbour and river bank
  const rP = rng(8);
  for (let z = -700; z < 700; z += 16) { palm(kit, scene, [NILE.x0 - 10 - rP() * 40, 0, z + rP() * 8], 0.9 + rP() * 0.5, z); if (rP() < 0.5) palm(kit, scene, [NILE.x1 + 20 + rP() * 40, 0, z], 0.9 + rP() * 0.4, z + 3); }
  for (let x = CANAL.x0 + 5; x < CANAL.x1; x += 13) for (const z of [CANAL.z0 - 6, CANAL.z1 + 6]) palm(kit, scene, [x + rP() * 4, 0, z], 0.9 + rP() * 0.4, x + z);
  for (let x = HARB.x0 + 6; x < HARB.x1; x += 14) palm(kit, scene, [x, 0, HARB.z1 + 8 + rP() * 4], 0.9 + rP() * 0.3, x);
  // workers' town north-east of the site: mud brick houses + walls
  const rV = rng(33), houses = [], roofs = [];
  for (let x = 330; x < 500; x += 13) for (let z = -230; z < -60; z += 13) {
    if (rV() < 0.25) continue;
    const w = 7 + rV() * 4, d = 7 + rV() * 4, h = 3 + rV() * 1.6;
    houses.push({ p: [x, h / 2, z], s: [w, h, d] }); roofs.push({ p: [x, h + 0.2, z], s: [w + 0.4, 0.4, d + 0.4] });
  }
  instBoxes(scene, fm(kit, 0xc4a27a), houses); instBoxes(scene, fm(kit, 0xa9865f), roofs);
  const town = kit.crowd(scene, 40, [330, -230, 500, -60], 0, 41);
  // bedrock platform of the pyramid
  const plate = new THREE.Group(); scene.add(plate);
  const plateTex = blockTexture(rng, [205, 184, 140], 11); plateTex.repeat.set((2 * PA + 8) / 9, (2 * PA + 8) / 7);
  kit.box(plate, [2 * PA + 8, 0.5, 2 * PA + 8], 0, [0, -0.3, 0], { material: new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.95 }) });

  // ---------------- materials ----------------
  const coreTex = blockTexture(rng, [218, 196, 152], 3);
  const coreMat = new THREE.MeshStandardMaterial({ map: coreTex, roughness: 0.95, emissive: 0xff3020, emissiveIntensity: 0 });
  const blockMat = fm(kit, 0xdcc7a0), whiteMat = fm(kit, 0xf6f1e4);

  // ---------------- the stepped core (40 drawn courses) ----------------
  const core = new THREE.Group(); scene.add(core);
  const courses = [];
  for (let k = 0; k < NC; k++) {
    const m = new THREE.Mesh(courseGeo(2 * courseHalf(k), HC), coreMat); m.position.y = k * HC; m.castShadow = m.receiveShadow = true;
    core.add(m); courses.push(m);
  }
  const rampTop = { x: courseHalf(RAMP.n - 1), y: RAMP.n * HC };

  // ---------------- casing (smooth white limestone), revealed bottom-up with a clip plane ----------------
  const CA = PA + 1.5, CH = PH * CA / PA;
  const casGeo = new THREE.ConeGeometry(CA * Math.SQRT2, CH, 4, 1); casGeo.translate(0, CH / 2, 0); casGeo.rotateY(Math.PI / 4);
  const casTex = blockTexture(rng, [244, 238, 222], 9); casTex.repeat.set(96, 64);
  const clipTop = new THREE.Plane(V(0, -1, 0), 0), clipBot = new THREE.Plane(V(0, 1, 0), 0);
  const casMat = new THREE.MeshStandardMaterial({ map: casTex, color: 0xffffff, roughness: 0.32, metalness: 0.05, clippingPlanes: [clipTop], flatShading: true });
  const casing = new THREE.Mesh(casGeo, casMat); casing.castShadow = casing.receiveShadow = true; scene.add(casing);
  const glintMat = new THREE.MeshStandardMaterial({ color: 0xfff6dc, emissive: 0xffe7a8, emissiveIntensity: 1.2, clippingPlanes: [clipTop, clipBot], flatShading: true });
  const glint = new THREE.Mesh(casGeo, glintMat); glint.scale.setScalar(1.004); scene.add(glint);

  // ---------------- S1-S3 the rubble heap ----------------
  const NR = 520, rR = rng(5), rocks = [];
  for (let i = 0; i < NR; i++) {
    const r = 70 * Math.sqrt(rR()), a = rR() * Math.PI * 2, y = 52 * (1 - r / 70) * (0.75 + 0.25 * rR());
    rocks.push({ r, a, y, s: 2.4 + rR() * 3.2, rot: [rR() * 6, rR() * 6, rR() * 6], td: T0(1) + 0.1 + (i / NR) * 2.2, ts: T0(3) + rR() * 0.5, k: rR() });
  }
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMesh = new THREE.InstancedMesh(rockGeo, fm(kit, 0xc2a97f), NR); rockMesh.castShadow = rockMesh.receiveShadow = true; scene.add(rockMesh);
  const dummy = new THREE.Object3D();
  const heapCrowd = [];
  const rH = rng(12);
  for (let n = 0; n < 50; n++) { const p = kit.person(scene, [0, 0, 0]); p.userData = { a: rH() * 6.3, rr: 126 + rH() * 26, v: (rH() < 0.5 ? -1 : 1) * (0.012 + rH() * 0.01) }; heapCrowd.push(p); }
  const ohWorker = kit.person(scene, [122, 0, 98]);
  const bubOh = kit.bubble(scene, 'Uh oh…', [122, 2.4, 98], 4.2); bubOh.visible = false;

  // ---------------- S7 levelling trenches, surveyors, level line ----------------
  const trenchMat = kit.mat(0x5fb7e0, { unique: true, emissive: 0x4fc3ff, emissiveIntensity: 0.3, roughness: 0.2 });
  const trenches = [];
  for (let i = 0; i <= 10; i++) {
    const p = -PA + i * (2 * PA / 10);
    const gx = new THREE.BoxGeometry(2 * PA, 0.25, 1.6); gx.translate(PA, 0.12, 0);
    const mx = new THREE.Mesh(gx, trenchMat); mx.position.set(-PA, 0, p); plate.add(mx); trenches.push({ m: mx, i, ax: 'x' });
    const gz = new THREE.BoxGeometry(1.6, 0.25, 2 * PA); gz.translate(0, 0.12, PA);
    const mz = new THREE.Mesh(gz, trenchMat); mz.position.set(p, 0, -PA); plate.add(mz); trenches.push({ m: mz, i, ax: 'z' });
  }
  const surveyors = [];
  for (let n = 0; n < 12; n++) {
    const x = -105 + n * 19, z = PA - 14 - (n % 3) * 9;
    const p = kit.person(plate, [x, 0, z]); const st = kit.rod(plate, [x + 0.45, 0, z], [x + 0.45, 3.4, z], 0.06, 0x7a5a3a);
    surveyors.push({ p, st, x });
  }
  const lineMat = kit.mat(0xff4a2e, { unique: true, emissive: 0xff3a1e, emissiveIntensity: 0.8 });
  const levelLine = kit.rod(plate, [-PA, 1.3, PA + 3], [PA, 1.3, PA + 3], 0.32, 0, { material: lineMat });
  const ticks = [-PA, PA].map(x => kit.rod(plate, [x, 0, PA + 3], [x, 3.5, PA + 3], 0.3, 0, { material: lineMat }));
  // north sight line + arrow (world-fixed: the base turns into it)
  const northLine = kit.rod(scene, [0, 0.9, PA + 40], [0, 0.9, -900], 0.9, 0, { material: lineMat });
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(14, 30, 3), lineMat); arrow.rotation.x = -Math.PI / 2; arrow.scale.y = 1; arrow.position.set(0, 1.2, -PA - 60); scene.add(arrow);
  const sightPosts = [-PA - 30, PA + 30].map(z => kit.rod(scene, [0, 0, z], [0, 9, z], 0.35, 0x5a4330));

  // ---------------- S9 quay: block slides off a barge onto a sledge; ghost crane ----------------
  const QZ = 82, QX = 512;
  const dock1 = barge(kit, scene, whiteMat, 1); dock1.position.set(HARB.x0 + 11, WY, QZ); dock1.rotation.y = Math.PI;
  const dock2 = barge(kit, scene, whiteMat, 2); dock2.position.set(HARB.x0 + 40, WY, 40); dock2.rotation.y = 0.3;
  const qSledge = sledge(kit, scene, blockMat, false); qSledge.position.set(QX, 0, QZ); qSledge.rotation.y = Math.PI;
  const qBlock = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 1.4), whiteMat); qBlock.castShadow = true; scene.add(qBlock);
  const qWorkers = [[QX + 4, QZ + 3], [QX - 2, QZ + 3.2], [QX + 6, QZ - 3], [QX - 4, QZ - 2.8], [QX + 1, QZ + 4.5]].map(([x, z]) => kit.person(scene, [x, 0, z]));
  const levers = qWorkers.slice(0, 2).map(p => kit.rod(scene, [0, 0, 0], [0, 3, 0], 0.06, 0x7a5a3a));
  const dust = []; for (let n = 0; n < 14; n++) { const d = kit.box(scene, [0.5, 0.5, 0.5], 0, [0, 0, 0], { material: fm(kit, 0xe8d6b0) }); d.visible = false; dust.push(d); }
  const crane = kit.crane(scene, [QX - 6, QZ - 14], 26, 20); crane.group.visible = false;
  const stack = []; for (let n = 0; n < 10; n++) stack.push({ p: [QX - 10 - (n % 5) * 2.3, 0.65 + Math.floor(n / 5) * 1.3, QZ + 6], s: [2.0, 1.3, 1.4] });
  instBoxes(scene, whiteMat, stack);
  const quayCrowd = kit.crowd(scene, 26, [470, 92, 518, 118], 0, 17);

  // ---------------- S10 ramp + teams, ghost alternatives ----------------
  const rampG = new THREE.Group(); scene.add(rampG);
  const ramp = new THREE.Mesh(rampGeo(rampTop.x, RAMP.x1, rampTop.y, RAMP.w), fm(kit, 0xa27c55)); ramp.castShadow = ramp.receiveShadow = true; rampG.add(ramp);
  const slope = Math.atan2(rampTop.y, RAMP.x1 - rampTop.x);
  for (let d = 6; d < RAMP.x1 - rampTop.x - 4; d += 7) {
    const x = RAMP.x1 - d, y = rampTop.y * d / (RAMP.x1 - rampTop.x);
    const s = kit.box(rampG, [0.5, 0.22, RAMP.w - 1], 0, [x, y, 0], { material: fm(kit, 0x6e5034) }); s.rotation.z = -slope;
  }
  const rampDir = V(rampTop.x - RAMP.x1, rampTop.y, 0).normalize(), rampLen = Math.hypot(RAMP.x1 - rampTop.x, rampTop.y);
  const rampTeams = [];
  for (let i = 0; i < 6; i++) { const tm = makeTeam(kit, rampG, blockMat, 7); tm.rotation.y = Math.PI; tm.userData.inner.rotation.z = slope; rampTeams.push({ tm, z: i % 2 ? -4.5 : 4.5, d0: i * 48 }); }
  const ghostMat = kit.mat(0xffa340, { unique: true, transparent: true, opacity: 0.6, emissive: 0xff8a1e, emissiveIntensity: 0.5 });
  const faceX = y => PA * (1 - y / PH) + 3;
  const zig = new THREE.Group(); scene.add(zig);
  for (let k = 0; k < 4; k++) { const y0 = k * rampTop.y / 4, y1 = (k + 1) * rampTop.y / 4, s = k % 2 ? 1 : -1; segBox(zig, V(faceX(y0) + 4, y0 + 0.8, s * 70), V(faceX(y1) + 4, y1 + 0.8, -s * 70), 7, 1.6, ghostMat); }
  const spiral = new THREE.Group(); scene.add(spiral);
  { const corner = (c, y) => { const a = faceX(y) + 4; return [V(a, y, a), V(a, y, -a), V(-a, y, -a), V(-a, y, a)][c % 4]; };
    for (let k = 0; k < 4; k++) { const y0 = k * rampTop.y / 4 + 0.8, y1 = (k + 1) * rampTop.y / 4 + 0.8; segBox(spiral, corner(k, y0), corner(k + 1, y1), 7, 1.6, ghostMat); } }
  zig.visible = spiral.visible = false;

  // ---------------- ground teams (hook + ambient) and the hero team (S11-S12) ----------------
  const groundTeams = [[30, 60], [12, 10], [72, 85], [100, 35]].map(([z, d0]) => ({ tm: makeTeam(kit, scene, blockMat, 8), z, d0 }));
  groundTeams.forEach(g => (g.tm.rotation.y = Math.PI));
  const HZ = 55;
  const hero = sledge(kit, scene, blockMat); hero.rotation.y = Math.PI;
  const ropeMat = fm(kit, 0xc9a36a);
  const heroRopes = [-0.9, 0.9].map(z => kit.rod(hero, [1.9, 0.5, z * 0.6], [2.4 + 8 * 1.15, 1.0, z], 0.05, 0, { material: ropeMat }));
  const haulers = [];
  for (const z of [-0.9, 0.9]) for (let j = 0; j < 8; j++) { const p = kit.person(scene, [0, 0, 0]); p.rotation.y = Math.PI; haulers.push({ p, j, z, leave: j % 2 === 1 }); }
  const pourer = kit.person(hero, [0.4, 1.72, 0]);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.7, 8), fm(kit, 0xb5653d)); jar.position.set(1.25, 2.75, 0); hero.add(jar);
  const waterMat = kit.mat(0x7fd0ff, { unique: true, emissive: 0x4fb8ff, emissiveIntensity: 0.6 });
  const stream = kit.rod(hero, [1.55, 2.55, 0], [3.4, 0.05, 0], 0.12, 0, { material: waterMat });
  const drops = []; for (let n = 0; n < 8; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), waterMat); hero.add(d); drops.push(d); }
  const wetGeo = new THREE.PlaneGeometry(14, 5); wetGeo.translate(-7, 0, 0);
  const wet = new THREE.Mesh(wetGeo, kit.mat(0xa8865a, { unique: true, roughness: 0.4 })); wet.rotation.x = -Math.PI / 2; wet.position.set(509, 0.04, HZ); wet.receiveShadow = true; scene.add(wet);
  const tw = T0(12) + 1.6;
  const heroX = t => { const a = 512 - 0.7 * (Math.min(t, tw) - T0(11)); const dt = Math.max(0, t - tw); return a - 0.7 * dt - 1.9 * Math.max(0, dt - 0.25); };

  // ---------------- barges on the Nile ----------------
  const route = [V(NILE.x1 + 20, WY, -190), V(752, WY, -60), V(705, WY, HZ + 5), V(CANAL.x0 - 4, WY, 60), V(HARB.x0 + 42, WY, 62)];
  const RL = pathLen(route);
  const barges = []; for (let i = 0; i < 7; i++) barges.push({ b: barge(kit, scene, whiteMat, i + 3), d0: i * 52 - 40 });
  const sailers = []; for (let i = 0; i < 6; i++) { const b = barge(kit, scene, whiteMat, i + 20); b.position.set(735 + (i % 3) * 30, WY, 0); sailers.push({ b, z0: -800 + i * 300, v: i % 2 ? 5 : -4 }); }

  // ---------------- Gus + splash ----------------
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const splash = []; const rS = rng(4);
  for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 6, 4), kit.mat(0xe8f6ff, { unique: true })); m.visible = false; scene.add(m); splash.push({ m, vx: (rS() - 0.3) * 4, vy: 4 + rS() * 5, vz: (rS() - 0.5) * 5 }); }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 24), kit.mat(0xffffff, { unique: true })); ring.rotation.x = Math.PI / 2; ring.visible = false; scene.add(ring);
  const laugher = kit.person(scene, [507, 0, HZ + 7]); const laugher2 = kit.person(scene, [510, 0, HZ + 8.5]);
  const bubHa = kit.bubble(scene, 'Ha!', [507, 2.4, HZ + 7], 2.6); bubHa.visible = false;

  // ---------------- S16-S17 King's Chamber, relieving chambers, load arrows ----------------
  const KY = 43;
  const ch = new THREE.Group(); ch.position.set(0, KY, 0); scene.add(ch); ch.visible = false;
  const gran = fm(kit, 0xc07a66), gran2 = fm(kit, 0xa9604f), lime = fm(kit, 0xe8dcc0);
  kit.box(ch, [13, 0.8, 7.6], 0, [0, -0.8, 0], { material: gran2 });
  kit.box(ch, [10.5, 5.8, 0.9], 0, [0, 0, -3.05], { material: gran });
  for (const s of [-1, 1]) kit.box(ch, [0.9, 5.8, 6.1], 0, [s * 5.7, 0, -0.45], { material: gran });
  const sarc = kit.box(ch, [2.3, 1.05, 1.0], 0, [-3, 0, -1.2], { material: gran2 });
  const beams = [];       // layer L: 0 = chamber ceiling, 1..4 relieving chambers above
  for (let L = 0; L < 5; L++) {
    const y = 5.8 + L * 2.8;
    if (L > 0) for (const s of [-1, 1]) beams.push({ m: kit.box(ch, [1.0, 1.2, 6.6], 0, [s * 6.2, y - 1.2, -0.2], { material: gran2 }), L, n: -1 });
    for (let n = 0; n < 9; n++) beams.push({ m: kit.box(ch, [1.05, 1.6, 7.0], 0, [-4.8 + n * 1.2, y, -0.2], { material: gran }), L, n });
  }
  beams.forEach(b => (b.y = b.m.position.y));
  const topY = 5.8 + 4 * 2.8 + 1.6;
  const gable = [-1, 1].map(s => segBox(ch, V(0, topY + 4.6, -0.2), V(s * 8.8, topY + 0.2, -0.2), 1.8, 1.6, lime));
  gable.forEach(g => { g.scale.set(1, 1, 1); g.geometry = new THREE.BoxGeometry(7.6, 1.6, g.geometry.parameters.depth); });
  const arrMat = kit.mat(0xff3a1e, { unique: true, emissive: 0xff2a10, emissiveIntensity: 0.9 });
  const arrPaths = [-1, 1].map(s => [V(0, topY + 30, -0.2), V(0, topY + 6.2, -0.2), V(s * 9.8, topY + 1.4, -0.2), V(s * 9.8, -1.5, -0.2)]);
  const arrows = [];
  for (let n = 0; n < 28; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.4, 6), arrMat); ch.add(m); m.visible = false; arrows.push({ m, side: n % 2, ph: Math.floor(n / 2) / 14 }); }
  const prof = new THREE.Shape(); prof.moveTo(-courseHalf(0), 0);
  for (let k = 0; k < NC; k++) { prof.lineTo(-courseHalf(k), (k + 1) * HC); if (k < NC - 1) prof.lineTo(-courseHalf(k + 1), (k + 1) * HC); }
  for (let k = NC - 1; k >= 0; k--) { prof.lineTo(courseHalf(k), (k + 1) * HC); prof.lineTo(courseHalf(k), k * HC); }
  const secTex = blockTexture(rng, [196, 170, 128], 6); secTex.repeat.set(1 / 3.2, 1 / 2.44);
  const section = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: 2, bevelEnabled: false }), new THREE.MeshStandardMaterial({ map: secTex, roughness: 0.95 }));
  section.position.z = -6.2; section.castShadow = section.receiveShadow = true; scene.add(section); section.visible = false;

  // ---------------- height rod (S19) ----------------
  const hRod = kit.rod(scene, [PA + 14, 0, PA + 14], [PA + 14, PH, PA + 14], 0.8, 0, { material: lineMat }); hRod.visible = false;

  // ---------------- labels (HUD-pinned, all clear of the caption band at 42-58 % height) ----------------
  const HUD = [];
  const hud = (o, fx, fy, frac) => { HUD.push({ o, fx, fy, frac }); o.visible = false; o.userData.k = 0; return o; };
  const L = (txt, fy, frac, opt = {}) => hud(kit.label(scene, txt, [0, 0, 0], 4, opt), 0, fy, frac);
  const lblNo = L('NO CRANES · NO PULLEYS', 0.72, 0.075);
  const lblCount = hud(liveLabel(scene, [0, 0, 0], 4, { maxChars: 18 }), 0, 0.72, 0.09);
  const lblOff = L('TOP: WAY OFF', 0.72, 0.09, { color: '#ffd2c8' });
  const lblFlat = L('FLAT WITHIN 2 cm', 0.72, 0.085), lbl230 = L('230 m', -0.68, 0.085);
  const lblNorth = L('TRUE NORTH', 0.72, 0.09), lblDeg = L('< 0.1° OFF', -0.68, 0.09);
  const lbl25 = L('≈ 2.5 t', 0.72, 0.1), lblCrane = L('NO CRANE', -0.68, 0.085, { color: '#ffd2c8' });
  const lblRamp = hud(liveLabel(scene, [0, 0, 0], 4, { maxChars: 12 }), 0, 0.72, 0.085), lblDeb = L('RAMPS: STILL DEBATED', -0.68, 0.07);
  const lblWet = L('WET SAND', -0.68, 0.085), lblHalf = L('HALF THE CREW', 0.72, 0.085);
  const lblNile = L('ACROSS THE NILE', 0.72, 0.085), lblMerer = L("MERER'S LOGBOOK", -0.68, 0.08);
  const lblGran = L('GRANITE BEAMS', 0.72, 0.085), lblAswan = L('FROM ASWAN', -0.68, 0.08);
  const lbl5 = L('5 RELIEVING CHAMBERS', 0.72, 0.075), lblFlow = L('LOAD FLOWS AROUND', -0.68, 0.075);
  const lblCase = L('POLISHED WHITE CASING', 0.72, 0.075);
  const lbl146 = L('146 m', 0.72, 0.11), lblYears = hud(liveLabel(scene, [0, 0, 0], 4, { maxChars: 12 }), 0, -0.68, 0.085);
  const title = L('GREAT PYRAMID', 0.72, 0.12), sub = L('GIZA · c. 2560 BC', -0.66, 0.06);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bubNext.visible = false;
  const showHud = (o, t, a, b) => { const v = t >= a && t < b; o.visible = v; o.userData.k = v ? Math.max(0.001, prog(t, a, 0.45, ease.back)) : 0; };
  const pop = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) kit.popScale(o, prog(t, a, 0.45, ease.back)); };

  // ---------------- helpers ----------------
  const focusSun = (x, z, k) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * k, 200 - 140 * k, z + 140); };
  const inS = (t, a, b) => t >= T0(a) && t < (b == null ? T0(a + 1) : T0(b));
  const nCourses = t => t < T0(4) ? 0 : t < T0(7) ? NC * prog(t, T0(4) + 0.3, D(4) - 0.4, ease.inOut) : t < T0(10) ? 0 : t < T0(16) ? RAMP.n : NC;
  const casH = t => t < T0(18) ? -1 : CH * prog(t, T0(18) + 0.05, D(18) - 0.2, ease.inOut) + (t >= T1(18) ? 5 : 0);
  const gusX = t => { const tl = T0(15) + 1.1; if (t < tl) return lerp(468, 501, ease.out(clamp((t - T0(15)) / 1.1))); return 501 + 22 * ease.in(clamp((t - tl) / 1.15)); };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gk);
    waterMats.forEach((w, n) => w.offset.set(t * 0.05 * (n % 2 ? 1 : -1), t * 0.08));
    const fx = inS(t, 1, 7) || t >= T0(16) ? [0, 0] : inS(t, 7, 9) ? [0, 40] : inS(t, 10) ? [220, 20] : inS(t, 13, 15) ? [690, 0] : t >= T0(20) ? [80, 60] : [480, 60];
    focusSun(fx[0], fx[1], gk);

    // ambient: town, quay crowd, sailers, barges
    town.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.6 + n) * 4; p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.1; });
    quayCrowd.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 470 + (((x0 - 470) + t * (1.4 + (n % 4) * 0.3) * (n % 2 ? 1 : -1)) % 48 + 48) % 48; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; });
    sailers.forEach(s => { s.b.position.z = -900 + (((s.z0 + 900) + s.v * t) % 1800 + 1800) % 1800; s.b.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; animBarge(s.b, t); });
    barges.forEach((B, i) => { const d = clamp(B.d0 + 3.6 * t, 0, RL - 2 - i * 0); const { p, dir } = alongPath(route, Math.min(d, RL - 18 * (i % 2) - 2)); B.b.position.copy(p); B.b.rotation.y = Math.atan2(-dir.z, dir.x); animBarge(B.b, t); B.b.visible = B.d0 + 3.6 * t < RL - 2; });
    [dock1, dock2].forEach(b => animBarge(b, t));

    // ground teams: haul west from the quay
    groundTeams.forEach((g, n) => { const d = ((g.d0 + 1.9 * t) % 125 + 125) % 125; g.tm.position.set(515 - d, 0, g.z); animTeam(g.tm, t); });

    // S1-S4 rubble heap
    const heapOn = t >= T0(1) && t < T0(4) + 0.8;
    rockMesh.visible = heapOn;
    if (heapOn) {
      const gone = 1 - prog(t, T0(4) + 0.1, 0.6);
      rocks.forEach((R, i) => {
        const f = prog(t, R.td, 0.45, ease.in);
        const sl = 0.12 * prog(t, T0(2) + 0.2, D(2) + 0.2) * R.k + prog(t, R.ts, 1.1, ease.out) * 0.88;
        const r = R.r * (1 + 0.6 * sl) + 6 * sl, y = R.y * (1 - 0.67 * sl);
        dummy.position.set(Math.cos(R.a) * r, y + (1 - f) * 70, Math.sin(R.a) * r);
        dummy.rotation.set(R.rot[0] + sl * 3, R.rot[1], R.rot[2] + (1 - f) * 4);
        dummy.scale.setScalar(t < R.td ? 0.001 : R.s * gone + 0.001); dummy.updateMatrix(); rockMesh.setMatrixAt(i, dummy.matrix);
      });
      rockMesh.instanceMatrix.needsUpdate = true;
    }
    heapCrowd.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4); const a = p.userData.a + t * p.userData.v; p.position.set(Math.cos(a) * p.userData.rr, Math.abs(Math.sin(t * 8 + n)) * 0.12, Math.sin(a) * p.userData.rr); });
    ohWorker.visible = t >= T0(1) && t < T0(4);
    bubOh.position.set(122, 2.4, 98); pop(bubOh, t, T0(3) + 0.5, T0(4));

    // core courses
    const nc = nCourses(t);
    const sh = (prog(t, T0(5) + 0.4, 2.2, ease.inOut) + Math.sin(t * 5) * 0.05 * prog(t, T0(5) + 0.4, 1)) * (1 - prog(t, T0(6) + 0.05, 0.55, ease.back));
    const xray = t >= T0(16) && t < T0(18) ? 1 : 0;
    section.visible = xray > 0;
    coreMat.emissiveIntensity = inS(t, 5, 7) ? Math.max(0, sh) * (0.25 + 0.2 * Math.sin(t * 9)) : 0;
    const coreOn = t < T1(18) + 0.1;
    courses.forEach((m, k) => {
      const f = clamp(nc - k);
      m.visible = coreOn && !xray && f > 0.001; m.scale.y = Math.max(0.001, f);
      m.position.x = inS(t, 5, 7) ? sh * k * 1.7 : 0;
    });
    if (lblCount.visible || inS(t, 4)) lblCount.userData.set(Math.round(2300000 * clamp(nc / NC)).toLocaleString('en-US') + ' BLOCKS');

    // plate turn (S7-S8), trenches, surveyors, lines
    plate.rotation.y = inS(t, 7, 9) ? 0.3 * (1 - prog(t, T0(8) + 0.3, 2.4, ease.inOut)) : 0;
    const trOn = inS(t, 7, 9);
    trenchMat.emissiveIntensity = 0.3 + 0.3 * Math.sin(t * 6);
    trenches.forEach(tr => { tr.m.visible = trOn; const k = Math.max(0.001, prog(t, T0(7) + 0.2 + tr.i * 0.15 + (tr.ax === 'z' ? 0.6 : 0), 0.9)); if (tr.ax === 'x') tr.m.scale.x = k; else tr.m.scale.z = k; });
    surveyors.forEach((s, n) => { s.p.visible = s.st.visible = trOn; s.p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.1; });
    kit.growRod(levelLine, trOn ? prog(t, T0(7) + 1.4, 1.6) : 0);
    ticks.forEach(m => (m.visible = trOn && t > T0(7) + 1.4));
    kit.growRod(northLine, inS(t, 8) ? prog(t, T0(8) + 0.1, 1.0, ease.out) : 0);
    arrow.visible = inS(t, 8) && t > T0(8) + 0.6; if (arrow.visible) arrow.scale.setScalar(Math.max(0.01, prog(t, T0(8) + 0.6, 0.5, ease.back)));
    sightPosts.forEach(p => (p.visible = inS(t, 8)));

    // S9 quay block
    const qa = T0(9) + 0.4, qb = qa + 1.0;
    const qk = prog(t, qa, qb - qa, ease.in);
    const qs = V(HARB.x0 + 8, WY + 1.8 + 0.65, QZ), qe = V(QX, 0.42 + 0.65, QZ);
    qBlock.position.copy(qs.clone().lerp(qe, qk)); qBlock.position.y += Math.sin(qk * Math.PI) * 1.6; qBlock.rotation.z = (1 - qk) * 0.3;
    qBlock.visible = t >= T0(8) && t < T0(11);
    const land = t - qb;
    qSledge.scale.y = land > 0 && land < 0.4 ? 1 - 0.18 * Math.sin(land / 0.4 * Math.PI) : 1;
    dust.forEach((d, n) => { const a = n / dust.length * 6.28; d.visible = land > 0 && land < 1.1; const k = clamp(land / 1.1); d.position.set(QX + Math.cos(a) * (1.5 + k * 3.5), 0.3 + Math.sin(k * 3) * 0.8, QZ + Math.sin(a) * (1.2 + k * 3)); d.scale.setScalar(1.4 * (1 - k) + 0.01); });
    qWorkers.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    levers.forEach((l, n) => { const p = qWorkers[n]; l.position.set(p.position.x - 0.5, 0.6, p.position.z - 0.4 * (n ? -1 : 1)); l.rotation.set(0.6 + Math.sin(t * 4 + n) * 0.2, 0, (n ? 0.4 : -0.4)); });
    const cIn = prog(t, T0(9) + 2.2, 0.5, ease.back), cOut = prog(t, T0(9) + 3.3, 0.4, ease.in);
    crane.group.visible = inS(t, 9) && cIn > 0.01 && cOut < 0.99; crane.group.scale.setScalar(Math.max(0.01, cIn * (1 - cOut)));
    if (crane.group.visible) crane.aim(QX, 6, QZ);

    // S10-S15 ramp, teams, ghosts
    rampG.visible = t >= T0(10) && t < T0(16);
    rampTeams.forEach((r, i) => { const d = ((r.d0 + 1.8 * t) % (rampLen - 6) + (rampLen - 6)) % (rampLen - 6); const p = V(RAMP.x1, 0, r.z).addScaledVector(rampDir, d); r.tm.position.copy(p); r.tm.position.y += 0.05; animTeam(r.tm, t); });
    const g0 = T0(10) + 2.3;
    zig.visible = t >= g0 && t < g0 + 0.9; spiral.visible = t >= g0 + 0.9 && t < T0(11);
    if (zig.visible) kit.popScale(zig, prog(t, g0, 0.35, ease.back)); if (spiral.visible) kit.popScale(spiral, prog(t, g0 + 0.9, 0.35, ease.back));
    lblRamp.userData.set(t < g0 ? 'STRAIGHT?' : t < g0 + 0.9 ? 'ZIGZAG?' : 'SPIRAL?');

    // hero team (S10-S13)
    const heroOn = t >= T0(10) && t < T0(13) + 0.2;
    const xs = heroX(t);
    hero.visible = heroOn; hero.position.set(xs, 0, HZ);
    haulers.forEach(h => {
      h.p.visible = heroOn; if (!heroOn) return;
      const ph = t * 6 + h.j * 0.7 + (h.z > 0 ? 1.3 : 0);
      if (h.leave && t > tw) {
        const k = prog(t, tw, 0.8, ease.out), xL = heroX(tw) - 2.6 - h.j * 1.15;
        h.p.position.set(xL - 0.6 * k, 0, HZ + h.z + Math.sign(h.z) * 3.2 * k); h.p.rotation.set(0, Math.PI + Math.sign(h.z) * 0.9 * k, 0);
      } else {
        h.p.position.set(xs - 2.6 - h.j * 1.15, Math.abs(Math.sin(ph)) * 0.14, HZ + h.z); h.p.rotation.set(0, Math.PI, -0.28 + Math.sin(ph) * 0.06);
      }
    });
    const pourOn = t >= T0(12) + 0.1 && t < T0(13);
    jar.rotation.z = -1.6 * prog(t, T0(12) + 0.1, 0.4); jar.visible = heroOn; pourer.visible = heroOn;
    kit.growRod(stream, pourOn ? prog(t, T0(12) + 0.4, 0.3) : 0);
    drops.forEach((d, n) => { d.visible = pourOn && t > T0(12) + 0.4; const k = ((t * 1.8 + n / drops.length) % 1); d.position.set(lerp(1.55, 3.4, k), lerp(2.55, 0.05, k * k), Math.sin(n * 2.1) * 0.2); });
    const wk = prog(t, T0(12) + 0.45, 1.6, ease.out);
    wet.visible = t >= T0(12) + 0.45 && t < T0(16); wet.scale.x = Math.max(0.01, wk);
    heroRopes.forEach(r => (r.visible = heroOn));

    // Gus: lands on the wet sand, skids into the harbour (S15); lands on the apex (S21)
    let gOn = false;
    if (inS(t, 15)) {
      gOn = true; const gx = gusX(t), tl = T0(15) + 1.1;
      const fly = t < tl, sink = clamp((gx - HARB.x0) / 2);
      gus.position.set(gx, fly ? lerp(13, 0.04, ease.out(clamp((t - T0(15)) / 1.1))) : 0.04 + (WY - 0.6 - 0.04) * sink, HZ + (fly ? lerp(-9, 0, ease.out(clamp((t - T0(15)) / 1.1))) : 0));
      gus.rotation.set(0, fly ? 0.2 : Math.sin(t * 14) * 0.35, fly ? 0 : -0.25);
      gus.userData.flap(t, fly || sink < 1);
    } else if (t >= T0(21) + 0.3) {
      gOn = true; const k = prog(t, T0(21) + 0.3, 1.3, ease.out);
      gus.position.set(lerp(-30, 0.2, k), CH - 1.2 + lerp(22, 0, k), lerp(25, 0.2, k)); gus.rotation.set(0, 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const ts = T0(15) + 1.1 + 1.0;
    splash.forEach(s => { const dt = t - ts; s.m.visible = inS(t, 15) && dt > 0 && dt < 1.4; if (s.m.visible) s.m.position.set(HARB.x0 + 1.5 + s.vx * dt, WY + s.vy * dt - 4.9 * dt * dt, HZ + s.vz * dt); });
    ring.visible = inS(t, 15) && t > ts; if (ring.visible) { const k = clamp((t - ts) / 1.6); ring.scale.setScalar(0.5 + k * 5); ring.position.set(HARB.x0 + 1.5, WY + 0.05, HZ); }
    laugher.visible = laugher2.visible = t >= T0(14) && t < T0(16);
    [laugher, laugher2].forEach((p, n) => { p.position.y = t > ts + 0.2 ? Math.abs(Math.sin(t * 12 + n)) * 0.3 : 0; });
    bubHa.position.set(507, 2.4, HZ + 7); pop(bubHa, t, ts + 0.3, T0(16));

    // chamber (S16-S17)
    ch.visible = t >= T0(16) && t < T0(18);
    beams.forEach(b => {
      const ta = b.L === 0 ? T0(16) + 0.7 + Math.max(0, b.n) * 0.28 : T0(17) + 0.2 + (b.L - 1) * 0.55 + (b.n < 0 ? 0 : 0.1 + b.n * 0.03);
      const k = prog(t, ta, 0.4, ease.in);
      b.m.visible = t >= ta; b.m.position.y = b.y + (1 - k) * 14;
    });
    const gT = T0(17) + 2.5;
    gable.forEach((g, n) => { g.visible = t >= gT; if (g.visible) kit.popScale(g, prog(t, gT, 0.4, ease.back)); });
    arrows.forEach(a => {
      const on2 = t >= gT + 0.4 && t < T0(18); a.m.visible = on2; if (!on2) return;
      const pts = arrPaths[a.side], len = pathLen(pts), d = ((t - gT) * 0.55 + a.ph) % 1 * len;
      const { p, dir } = alongPath(pts, d); a.m.position.copy(p); a.m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().negate()); a.m.rotateX(Math.PI);
    });

    // casing (S18+)
    const h = casH(t);
    casing.visible = h > 0; clipTop.constant = Math.max(0.01, h);
    glint.visible = inS(t, 18) && h > 0.5; clipBot.constant = -(h - 3.5);
    glintMat.emissiveIntensity = 1.0 + 0.4 * Math.sin(t * 10);

    // labels
    showHud(lblNo, t, 1.4, T0(1));
    showHud(lblCount, t, T0(4) + 0.3, T0(5));
    showHud(lblOff, t, T0(5) + 1.6, T0(6) + 0.3);
    showHud(lblFlat, t, T0(7) + 1.4, T0(8)); showHud(lbl230, t, T0(7) + 2.8, T0(8));
    showHud(lblNorth, t, T0(8) + 0.4, T0(9)); showHud(lblDeg, t, T0(8) + 2.4, T0(9));
    showHud(lbl25, t, T0(9) + 1.4, T0(10)); showHud(lblCrane, t, T0(9) + 2.4, T0(10));
    showHud(lblRamp, t, T0(10) + 0.6, T0(11)); showHud(lblDeb, t, T0(10) + 2.3, T0(11));
    showHud(lblWet, t, T0(12) + 0.4, T0(13)); showHud(lblHalf, t, tw, T0(13));
    showHud(lblNile, t, T0(14) + 0.3, T0(15)); showHud(lblMerer, t, T0(14) + 3.3, T0(15));
    showHud(lblGran, t, T0(16) + 1.2, T0(17)); showHud(lblAswan, t, T0(16) + 2.8, T0(17));
    showHud(lbl5, t, T0(17) + 0.5, T0(18)); showHud(lblFlow, t, gT + 0.4, T0(18));
    showHud(lblCase, t, T0(18) + 0.4, T0(19));
    showHud(lbl146, t, T0(19) + 0.3, T0(20)); showHud(lblYears, t, T0(19) + 2.2, T0(20));
    if (lblYears.visible) lblYears.userData.set(Math.round(3800 * prog(t, T0(19) + 2.2, 2.0, ease.out) / 10) * 10 + ' YEARS');
    showHud(title, t, T0(20) + 0.6, T0(21)); showHud(sub, t, T0(20) + 1.1, T0(21));
    bubNext.position.set(1.4, CH + 1.4, 1.2); pop(bubNext, t, T0(21) + 1.1, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const g0x = t => 515 - ((groundTeams[0].d0 + 1.9 * t) % 125);
  dir.follow(0, (t, u) => { const x = g0x(t); return { pos: [x + lerp(4, -13, u), 2.0 + 0.6 * u, 36.5 - 1.2 * u], look: [x + lerp(-2, -16, u), 1.0, 29] }; });
  dir.add({ t0: T0(1), from: { pos: [195, 48, 205], look: [0, 16, 0] }, to: { pos: [128, 36, 140], look: [0, 22, 0] } });
  dir.add({ t0: T0(3), from: { pos: [128, 11, 140], look: [40, 8, 40] }, to: { pos: [150, 8, 104], look: [50, 6, 30] }, drift: 0.1 });
  dir.add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 340, radius2: 255, height: 30, height2: 120, a0: 0.95, a1: 0.35, lookY: 55 }, push: 0 });
  dir.add({ t0: T0(5), from: { pos: [135, 18, 185], look: [30, 45, 0] }, to: { pos: [5, 115, 165], look: [60, 85, 0] }, drift: 0.35 });
  dir.add({ t0: T0(7), from: { pos: [-115, 9, 166], look: [-35, 0, 60] }, to: { pos: [75, 6, 148], look: [65, 0, 40] }, push: 0.1 });
  dir.add({ t0: T0(8), from: { pos: [-150, 55, 235], look: [0, 0, -60] }, to: { pos: [120, 115, 200], look: [0, 0, -150] }, drift: 0.3, push: 0.05 });
  dir.add({ t0: T0(9), from: { pos: [497, 4.8, 96], look: [517, 1.6, 81] }, to: { pos: [503, 3.6, 93], look: [516, 2.2, 80] }, push: 0.05 });
  dir.add({ t0: T0(10), from: { pos: [410, 8, 30], look: [330, 7, 0] }, to: { pos: [210, 42, 64], look: [90, 30, 0] }, push: 0.05, drift: 0.25 });
  dir.follow(T0(11), (t, u) => {
    const x = heroX(t), k = ease.out(prog(t, T0(11), 1.0));
    const a = lerp(0.2, -0.5, u);
    return { pos: [x - 3 + Math.sin(a) * lerp(16, 8.5, k), lerp(5, 2.6, k), HZ + Math.cos(a) * lerp(16, 8.5, k)], look: [x - 3.5, 0.9, HZ] };
  });
  const camPath = [V(826, 8, -178), V(788, 6, -112), V(732, 8, -15), V(700, 9, 66), V(640, 8, 68), V(590, 11, 70)];
  const lookPath = [V(778, 2, -96), V(738, 2, -38), V(705, 2, 55), V(640, 2, 60), V(575, 2, 60), V(535, 2, 62)];
  const CPL = pathLen(camPath), LPL = pathLen(lookPath);
  dir.follow(T0(13), (t, u) => { const k = ease.cruise(u); return { pos: alongPath(camPath, k * CPL).p.toArray(), look: alongPath(lookPath, k * LPL).p.toArray() }; });
  dir.follow(T0(15), (t, u) => { const x = Math.min(gusX(t), HARB.x0 + 3); return { pos: [x - 10 + 3 * u, 5.2 - 0.8 * u, HZ + 11 - 1.5 * u], look: [x + 2, 0.6, HZ] }; });
  dir.add({ t0: T0(16), orbit: { center: [0, KY, 0], radius: 19, radius2: 13, height: 6, height2: 3.5, a0: 0.95, a1: -0.75, lookY: 4.5 }, push: 0 });
  dir.add({ t0: T0(17), orbit: { center: [0, KY, 0], radius: 40, radius2: 31, height: 12, height2: 16, a0: -0.85, a1: 0.65, lookY: 11 }, push: 0 });
  dir.follow(T0(18), (t, u) => { const h = Math.max(4, casH(t)), zf = CA * (1 - h / CH); return { pos: [70 - 45 * u, h + 12, zf + 48 - 8 * u], look: [20, h, zf] }; });
  dir.add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 205, radius2: 135, height: 12, height2: 160, a0: 1.55, a1: -0.25, lookY: 75 }, push: 0, drift: 0 });
  dir.follow(T0(20), (t, u) => {
    const A1 = V(280, 14, 230), A2 = V(30, 48, 270), lookA = V(20, 75, 0);
    const pA = A1.clone().lerp(A2, ease.cruise(clamp((t - T0(20)) / D(20))));
    if (t < T0(21)) return { pos: pA.toArray(), look: lookA.toArray() };
    const k = ease.inOut(prog(t, T0(21), 1.2)), a = 0.0 + 2.4 * clamp((t - T0(21)) / (END - T0(21)));
    const pB = V(Math.sin(a) * 11, CH + 3, Math.cos(a) * 11);
    return { pos: A2.clone().lerp(pB, k).toArray(), look: lookA.clone().lerp(V(0, CH - 0.5, 0), k).toArray() };
  });

  // HUD placement + caption-band guard for bubbles (after the camera is set)
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const applyBase = dir.apply.bind(dir);
  dir.apply = t => {
    const i = applyBase(t);
    camera.updateMatrixWorld(); camera.getWorldDirection(_f);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { o, fx, fy, frac } of HUD) {
      if (!o.visible) continue;
      const d = 20, half = d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      o.position.copy(camera.position).addScaledVector(_f, d).addScaledVector(_r, fx * half).addScaledVector(_u, fy * half);
      const bs = o.userData.baseScale, want = frac * 2 * half * o.userData.k;
      o.scale.set(want * bs.x / bs.y, want, 1);
    }
    [bubOh, bubHa, bubNext].forEach(b => { if (b.visible) bandGuard(camera, b); });
    return i;
  };

  // punch-zooms on the punchlines and the numbers
  const W = words || [];
  const at = (re, a) => (W.find(w => w.s >= a - 0.05 && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(11), T0(13), at(/^2$/, T0(4)), at(/230/, T0(7)), at(/tenth/, T0(8)), at(/half/, T0(9)), at(/half/, T0(12)), at(/five/i, T0(17)),
    at(/146/, T0(19)), at(/800/, T0(19)), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(4) + 0.3, T0(5) + 1.6, T0(7) + 1.4, T0(8) + 0.4, T0(9) + 1.4, T0(10) + 0.6, T0(10) + 2.3, T0(10) + 3.2, tw, T0(14) + 0.3, T0(14) + 3.3, T0(16) + 1.2, T0(17) + 0.5, T0(18) + 0.4, T0(19) + 0.3, T0(20) + 0.6, T0(21) + 1.1].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: T0(3) + 0.3, type: 'thud' }, { t: T0(6) + 0.1, type: 'ding' }, { t: T0(8) + 2.7, type: 'ding' }, { t: T0(9) + 1.4, type: 'thud' },
    { t: T0(15) + 2.1, type: 'thud' }, { t: T0(16) + 0.9, type: 'thud' }, { t: T0(17) + 2.5, type: 'thud' }, { t: T1(18) - 0.3, type: 'ding' });

  // framing checks: the key close shots must not be blocked
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible && o !== casing && o !== glint) occ.push(o); });
  [[[QX - 15, 4.8, 96], [QX, 1.5, QZ]], [[HARB.x0 - 18, 3.4, HZ + 9.5], [HARB.x0 - 5, 0.9, HZ]]].forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 1)) console.error(`great-pyramid: shot check ${n} blocked`); });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`great-pyramid: ${NC} courses, ${NR} rocks, ramp ${rampLen.toFixed(0)} m, end ${END.toFixed(1)} s`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
