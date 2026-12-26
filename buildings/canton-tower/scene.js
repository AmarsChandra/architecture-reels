// Canton Tower — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: metres, tower axis at the origin, Pearl River to the north (-z), avenue running south (+z). Wind blows along +x.
import { H, TIP, NC, NR, BASE, TOP, instBoxes, basePt, topPt, section, Lattice, loopMesh, ellipsePts, slab, cityBlocks, Wind } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const Wd = words || [];
  const at = (re, after = 0, fb = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s ?? fb;

  // big world: push the fog out and widen the shadow camera
  scene.fog.near = 900; scene.fog.far = 3600;
  camera.far = 5000; camera.updateProjectionMatrix();
  scene.add(camera);                                       // HUD titles hang off the camera
  sun.shadow.camera.far = 2600;
  const shadowAt = (x, y, z, half) => {
    const c = sun.shadow.camera;
    if (c.left !== -half) { Object.assign(c, { left: -half, right: half, top: half, bottom: -half }); c.updateProjectionMatrix(); }
    sun.target.position.set(x, y, z);
  };

  // ---------------- world: Guangzhou riverside ----------------
  const RIV = { z0: -620, z1: -380 };
  kit.plane(scene, [7000, 3200], P.ground, [0, -0.05, RIV.z1 + 1600]);           // south bank
  kit.plane(scene, [7000, 3000], P.ground, [0, -0.05, RIV.z0 - 1500]);           // north bank
  kit.water(scene, [7000, RIV.z1 - RIV.z0 + 40], [0, -1.2, (RIV.z0 + RIV.z1) / 2]);
  const park = new THREE.Mesh(new THREE.CircleGeometry(300, 64), kit.mat(P.grass)); park.rotation.x = -Math.PI / 2; park.position.y = 0.02; park.receiveShadow = true; scene.add(park);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(P.concrete)); plaza.rotation.x = -Math.PI / 2; plaza.scale.set(105, 85, 1); plaza.position.y = 0.05; plaza.receiveShadow = true; scene.add(plaza);
  const ROAD = 0x8e8c88;
  kit.plane(scene, [7000, 22], ROAD, [0, 0.04, -360]);                            // riverside road
  kit.plane(scene, [24, 2400], ROAD, [0, 0.06, 300 + 1200]);                      // the avenue, south of the park
  kit.plane(scene, [10, 300], ROAD, [0, 0.07, 150]);                              // park path
  for (let z = 310; z < 2600; z += 12) kit.box(scene, [0.4, 0.05, 4], 0xffffff, [0, 0.06, z]);
  // south city (skips the park, the avenue frontage, the river road)
  cityBlocks(scene, kit, rng, { x0: -2400, z0: -330, x1: 2400, z1: 2600, cell: 70, seed: 5, minH: 18, maxH: 110,
    skip: (x, z) => Math.hypot(x, z) < 340 || (Math.abs(x) < 110 && z > 200) });
  // across the river: the new town's high-rises
  cityBlocks(scene, kit, rng, { x0: -2600, z0: -2800, x1: 2600, z1: -660, cell: 95, seed: 9, minH: 50, maxH: 420, pow: 2.6, fill: 0.8 });
  // avenue frontage (close detail for the hook)
  const rf = rng(21), FR = [], FW = [];
  for (let z = 330; z < 1700; z += 0) {
    const d = 26 + rf() * 22;
    for (const s of [-1, 1]) {
      const w = 22 + rf() * 18, h = 24 + rf() * 70, x = s * (30 + w / 2);
      FR.push({ p: [x, h / 2, z + d / 2], s: [w, h, d - 4] });
      for (let y = 5; y < h - 2; y += 6) FW.push({ p: [x, y, z + d / 2], s: [w + 0.4, 2.4, d - 6] });
    }
    z += d;
  }
  instBoxes(scene, mk(0xd8d2c8), FR); instBoxes(scene, mk(0x7f9db8, { roughness: 0.35 }), FW, false);
  // trees: avenue rows + park
  const trees = [], rt = rng(31);
  for (let z = 320; z < 1700; z += 17) for (const s of [-1, 1]) trees.push(kit.tree(scene, [s * 19, 0, z + rt() * 4], 1.6 + rt() * 0.5));
  for (let n = 0; n < 150; n++) { const a = rt() * Math.PI * 2, r = 125 + rt() * 165; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 12 && z > 0) continue; trees.push(kit.tree(scene, [x, 0, z], 2 + rt() * 1.2)); }
  for (let x = -1500; x < 1500; x += 24) trees.push(kit.tree(scene, [x + rt() * 6, 0, -374], 1.6));
  trees.forEach((tr, n) => (tr.userData.ph = n * 1.37));
  // traffic
  const cars = [];
  for (let n = 0; n < 34; n++) { const lane = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], lane > 0 ? Math.PI / 2 : -Math.PI / 2), kind: 'ave', lane, z0: (n * 83) % 1500, v: 14 + (n % 4) * 2 }); }
  for (let n = 0; n < 30; n++) { const lane = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % 7], lane > 0 ? 0 : Math.PI), kind: 'riv', lane, z0: (n * 97) % 3000, v: 15 + (n % 3) * 3 }); }
  on(t => cars.forEach(c => {
    if (c.kind === 'ave') { const z = 300 + (((c.z0 - c.lane * c.v * t) % 1500) + 1500) % 1500; c.g.position.set(c.lane * 5, 0, z); }
    else { const x = -1500 + (((c.z0 + c.lane * c.v * t) % 3000) + 3000) % 3000; c.g.position.set(x, 0, -360 + c.lane * 5); }
  }));
  // boats on the river
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [22, 3, 7], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -1, 0]);
    kit.box(g, [8, 4, 6], 0xf4f1ea, [-3, 2, 0]);
    boats.push({ g, z: -500 + ((n * 37) % 160) - 80, v: (n % 2 ? 1 : -1) * (6 + n), x0: n * 400 });
  }
  on(t => boats.forEach(b => { const x = -1600 + (((b.x0 + b.v * t) % 3200) + 3200) % 3200; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // people: plaza walkers + avenue sidewalks
  const walkers = [], rw = rng(41);
  for (let n = 0; n < 140; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); walkers.push({ p, a0: rw() * 6.28, r: 52 + rw() * 45, v: (rw() > 0.5 ? 1 : -1) * (0.02 + rw() * 0.02) }); }
  const side = [];
  for (let n = 0; n < 70; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); side.push({ p, x: (n % 2 ? 1 : -1) * (14 + rw() * 3), z0: rw() * 1300, v: (rw() > 0.5 ? 1 : -1) * 1.6 }); }
  on(t => {
    const scatter = t >= T0(2) && t < T0(4) ? prog(t, T0(2), 1.6, ease.out) : 0;
    walkers.forEach((w, n) => { const a = w.a0 + w.v * t * (1 + 4 * scatter), r = w.r + 40 * scatter; w.p.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 8 + n)) * 0.15, Math.sin(a) * r * 0.85); });
    side.forEach((s, n) => s.p.position.set(s.x, 0, 320 + (((s.z0 + s.v * t) % 1300) + 1300) % 1300));
  });

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const lat = new Lattice(tower, kit);
  // concrete core, aligned with the long axis of the waist
  const waistY = 281, ws = section(waistY);
  const far = ws.reduce((b, p) => (p.length() > b.length() ? p : b), ws[0]);
  const coreAng = Math.atan2(far.z, far.x), CR = [8.5, 7];
  const coreG = new THREE.Group(); coreG.rotation.y = -coreAng; tower.add(coreG);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40), mk(0xb9ab95)); core.castShadow = core.receiveShadow = true;
  core.scale.set(CR[0], H, CR[1]); core.position.y = H / 2; coreG.add(core);
  { // clearance check between core and columns
    let minGap = 1e9;
    for (let y = 10; y < H; y += 6) for (const p of section(y)) {
      const lx = p.x * Math.cos(coreAng) + p.z * Math.sin(coreAng), lz = -p.x * Math.sin(coreAng) + p.z * Math.cos(coreAng);
      const e = Math.hypot(lx / CR[0], lz / CR[1]); minGap = Math.min(minGap, (e - 1) * Math.min(...CR) - 1.15);
    }
    console.error(`canton: core-column clearance >= ${minGap.toFixed(1)} m`);
  }
  // lift cars running on the core
  const lifts = [];
  for (let n = 0; n < 4; n++) {
    const m = kit.box(coreG, [3, 4, 3], 0xffc94a, [0, 0, 0], { unique: true, emissive: 0xffa400, emissiveIntensity: 0.6, center: true });
    m.position.set((n % 2 ? 1 : -1) * (CR[0] + 1.2), 0, n < 2 ? 2 : -2); lifts.push(m);
  }
  // floors (three zones) + glass bands
  const floorMat = mk(0xf1ede4), glassMat = mk(0x7fb0d0, { roughness: 0.25, metalness: 0.2 });
  const floors = [];
  const addFloor = y => { const sec = section(y); const g = new THREE.Group(); tower.add(g);
    slab(g, sec, 0, 0.8, floorMat, 0.9); const gl = slab(g, sec, -3.6, 3.6, glassMat, 0.86); gl.castShadow = false;
    g.position.y = y; floors.push({ g, y }); };
  for (let y = 6; y <= 30; y += 6) addFloor(y);
  for (let y = 118; y <= 166; y += 6) addFloor(y);
  for (let y = 336; y <= 450; y += 5.7) addFloor(y);
  // tie beams core -> columns
  const ties = [], tieMat = mk(0x9aa3ab);
  for (const y of [30, 80, 130, 166, 210, 250, 300, 340, 390, 440]) section(y).forEach((p, i) => {
    if (i % 3) return; const d = p.clone().setY(0); const r = 7.8 / d.length();
    ties.push({ m: kit.rod(tower, [p.x * r, y, p.z * r], [p.x * 0.97, y, p.z * 0.97], 0.7, 0, { material: tieMat }), y });
  });
  // top deck, roof cone, antenna
  const topSec = section(H);
  const deck = new THREE.Group(); tower.add(deck);
  slab(deck, topSec, H - 1, 2.2, mk(0xe9e6e0), 0.99);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(9, 1, 16, 40), mk(0xdedad2)); roof.castShadow = true;
  const tFar = topSec.reduce((b, p) => (p.length() > b.length() ? p : b), topSec[0]); const topAng = Math.atan2(tFar.z, tFar.x);
  const hl = p => Math.hypot(p.x, p.z); const topA = hl(tFar), topB = topSec.reduce((b, p) => Math.min(b, hl(p)), 1e9);
  roof.geometry = new THREE.CylinderGeometry(0.3, 1, 1, 40); roof.scale.set(topA * 0.92, 7, topB * 0.92); roof.position.y = H + 1 + 3.5; roof.rotation.y = -topAng; deck.add(roof);
  const lid = new THREE.Group(); tower.add(lid); lid.add(deck);
  const mast = new THREE.Group(); lid.add(mast);
  const mMat = mk(0xf4f4f2, { roughness: 0.5 });
  [[H + 4.5, 510, 6.5, 4.2], [510, 562, 3.6, 2.2], [562, TIP, 1.6, 0.5]].forEach(([y0, y1, r0, r1]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, 10), mMat); m.position.y = (y0 + y1) / 2; m.castShadow = true; mast.add(m);
  });
  for (let y = 478; y < 560; y += 14) kit.box(mast, [y < 510 ? 15 : 9, 1.2, y < 510 ? 15 : 9], 0xe2e2df, [0, y, 0]);
  const tipLight = kit.box(mast, [1.6, 1.6, 1.6], 0xff3b2b, [0, TIP, 0], { unique: true, emissive: 0xff2010, emissiveIntensity: 1.2, center: true });
  // observation wheel: 16 glass capsules on an inclined track on the roof
  const trackPts = ellipsePts(topA * 0.86, topB * 0.86, 0, -topAng, 96).map((p, i) => p.setY(H + 1.6 + 1.6 * Math.sin((i / 96) * Math.PI * 2)));
  const track = loopMesh(lid, trackPts, 0.45, mk(0x6b7480)); track.castShadow = true;
  const capsules = [];
  const capGlass = mk(0x9fd0ec, { transparent: true, opacity: 0.62, roughness: 0.1 });
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); lid.add(g);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(3, 18, 12), capGlass); sph.position.y = 3; g.add(sph);
    kit.box(g, [3.6, 0.3, 3.6], 0x5d6670, [0, 0.4, 0]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.16, 6, 24), mk(0x4b5560)); ring.position.y = 3; ring.rotation.x = Math.PI / 2; g.add(ring);
    kit.person(g, [0.4, 0.55, 0.3], 1); if (n % 3) kit.person(g, [-0.6, 0.55, -0.4], 1);
    capsules.push(g);
  }
  const trackAt = s => { const n = trackPts.length, f = ((s % 1) + 1) % 1 * n, i = Math.floor(f), k = f - i; return trackPts[i].clone().lerp(trackPts[(i + 1) % n], k); };
  // water tanks (dampers) inside the top zone
  const tankY = 440, tanks = [];
  const tankGlass = mk(0xdfe7ec, { transparent: true, opacity: 0.35, roughness: 0.2 });
  const waterMat = mk(0x3f8fc4, { roughness: 0.2, transparent: true, opacity: 0.9 });
  const tDir = new THREE.Vector3(Math.cos(coreAng), 0, Math.sin(coreAng));
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.copy(tDir.clone().multiplyScalar(s * 16.5)).setY(tankY); tower.add(g);
    kit.box(g, [10, 8, 10], 0, [0, 0, 0], { material: tankGlass });
    kit.box(g, [10.4, 0.6, 10.4], 0x6b7480, [0, -0.3, 0]);
    for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) kit.box(g, [0.5, 8, 0.5], 0x6b7480, [x, 0, z]);
    const w = kit.box(g, [9.6, 4.8, 9.6], 0, [0, 2.7, 0], { material: waterMat, center: true });
    tanks.push({ g, w });
  }
  const lblDamp = kit.label(scene, 'WATER TANKS', [0, 0, 0], 8); lblDamp.visible = false;

  // naive version 1: concrete needle (chained segments so it can bend like a rod)
  const needle = new THREE.Group(); scene.add(needle);
  const segs = []; { let parent = needle;
    for (let i = 0; i < 12; i++) { const g = new THREE.Group(); g.position.y = i ? 50 : 0; parent.add(g);
      const r0 = lerp(14, 6, i / 12), r1 = lerp(14, 6, (i + 1) / 12);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 50, 20), mk(0xb9b5ad)); m.position.y = 25; m.castShadow = true; g.add(m);
      kit.box(g, [r1 * 2.05, 1.2, r1 * 2.05], 0x9c978e, [0, 49, 0]);
      segs.push(g); parent = g; } }
  const cracks = [], rc = rng(51);
  for (let n = 0; n < 16; n++) { const a = (n / 16) * 6.28 + rc() * 0.3, L = 35 + rc() * 50;
    const m = kit.box(scene, [L, 0.3, 1.4], 0x3b342e, [0, 0.1, 0]); m.geometry.translate(L / 2, 0, 0); m.position.set(Math.cos(a) * 14, 0.12, Math.sin(a) * 14); m.rotation.y = -a; m.visible = false; cracks.push(m); }
  const heavy = kit.label(scene, 'TOO HEAVY', [0, 0, 0], 34, { color: '#ff4a2e', stroke: '#ffffff' }); heavy.visible = false;

  // ghost 600 m marker for the hook
  const beam = kit.box(scene, [5, 1, 5], 0, [0, 0, 0], { material: mk(0xff8a3d, { transparent: true, opacity: 0.55, emissive: 0xff6a1a, emissiveIntensity: 0.6 }) });
  beam.castShadow = false;
  const lbl600 = kit.label(scene, '600 m', [0, 0, 0], 75); lbl600.visible = false;

  // guide ellipses (S7-S8)
  const guideMat = mk(0xff8a3d, { emissive: 0xff6a1a, emissiveIntensity: 0.9 });
  const gBase = loopMesh(scene, ellipsePts(BASE[0] + 1, BASE[1] + 1, 0.6), 1.1, guideMat);
  const topGuidePts = k => { const out = []; for (let i = 0; i < 64; i++) { const p = topPt(i * NC / 64, k, 1); out.push(p.multiplyScalar(1.04).setY(H)); } return out; };
  const gTop = loopMesh(scene, topGuidePts(0), 1.1, guideMat);
  const lbl450 = kit.label(scene, '450 m', [0, 0, 0], 26); lbl450.visible = false;
  const lbl24 = kit.label(camera, '24 COLUMNS', [0, -9.5, -30], 3.6); lbl24.visible = false;
  const lblExtra = kit.label(scene, 'EXTRA STEEL', [0, 0, 0], 22, { color: '#ffd2c4' }); lblExtra.visible = false;
  // waist dimension
  let wDir = new THREE.Vector3(1, 0, 0), wMin = 1e9;
  for (let k = 0; k < 180; k++) { const a = k * Math.PI / 180, d = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); const pr = ws.map(p => p.dot(d)); const w = Math.max(...pr) - Math.min(...pr); if (w < wMin) { wMin = w; wDir = d; } }
  const wNorm = new THREE.Vector3(-wDir.z, 0, wDir.x);
  const wFront = 0;
  const dimA = wDir.clone().multiplyScalar(-wMin / 2 - 2).addScaledVector(wNorm, wFront).setY(waistY), dimB = wDir.clone().multiplyScalar(wMin / 2 + 2).addScaledVector(wNorm, wFront).setY(waistY);
  const dimMat = mk(0xff8a3d, { emissive: 0xff6a1a, emissiveIntensity: 0.9 });
  dimMat.depthTest = false;
  const dim = kit.rod(scene, dimA.toArray(), dimB.toArray(), 0.9, 0, { material: dimMat }); dim.renderOrder = 9;
  const ticks = [dimA, dimB].map(p => kit.rod(scene, [p.x, p.y - 4, p.z], [p.x, p.y + 4, p.z], 0.8, 0, { material: dimMat })); ticks.forEach(m => (m.renderOrder = 9));
  const lbl22 = kit.label(scene, '≈ 22 m', [0, 0, 0], 16); lbl22.visible = false;
  console.error(`canton: waist ${wMin.toFixed(1)} m at ${waistY} m`);
  const lbl46 = kit.label(camera, '46 RINGS', [0, 8.6, -30], 3.6); lbl46.visible = false;

  // wind
  const wind = new Wind(scene, 320, 4, rng);

  // Gus + bubbles
  const gus = kit.pigeon(scene, 3); gus.visible = false;
  const huh = kit.bubble(scene, "That's it?", [0, 0, 0], 3.2); huh.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3); next.visible = false; next.center.set(0, 0.5);

  // HUD titles (children of the camera, so they sit at fixed screen heights above the caption band)
  const title = kit.label(camera, 'CANTON TOWER', [0, 9.2, -30], 4.4); title.visible = false;
  const sub = kit.label(camera, 'Guangzhou · 600 m', [0, 4.9, -30], 2.4); sub.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const wordT = (re, i, fb) => at(re, T0(i) - 0.05, fb ?? T0(i) + 0.5);
  const tW600 = wordT(/^600|^six/i, 0), tW450 = wordT(/^450|^four/i, 7), tW24 = wordT(/^24|^twenty/i, 7), tW22 = wordT(/^22|^twenty/i, 9), tW46 = wordT(/^46|^forty/i, 11), tW16 = wordT(/^16|^sixteen/i, 18);

  // tower state per time
  const twistK = t => prog(t, T0(8) + 0.15, 2.0, ease.inOut);
  const coreH = t => (t < T0(13) ? 0 : prog(t, T0(13) + 0.1, D(13) + D(14) * 0.6, ease.inOut));
  const swayDeg = t => {
    if (t >= T0(12) && t < T0(13)) return 2.4 * Math.sin((t - T0(12)) * 3.2) * prog(t, T0(12), 0.5) + 0.8;
    if (t >= T0(14) + D(14) * 0.65 && t < T0(15)) return 0.25 * Math.sin((t - T0(14)) * 3.2);
    if (t >= T0(16) && t < T0(17)) return 0.45 * Math.sin((t - T0(16)) * 2.6);
    return 0;
  };
  const windRegion = t => {
    if (t < T0(1)) return { c: [0, 40, 760], size: [260, 90, 900], speed: 260, len: 22, thick: 0.35 };
    if (t >= T0(3) && t < T0(4)) return { c: [0, 300, 0], size: [900, 600, 500], speed: 420, len: 60, thick: 1.2 };
    if (t >= T0(12) && t < T0(13)) return { c: [0, 240, 120], size: [800, 400, 360], speed: 420, len: 50, thick: 0.9 };
    if (t >= T0(14) + D(14) * 0.6 && t < T0(15)) return { c: [0, 300, 60], size: [500, 300, 200], speed: 380, len: 40, thick: 0.7 };
    if (t >= T0(16) && t < T0(17)) return { c: [0, 440, 0], size: [260, 60, 160], speed: 200, len: 14, thick: 0.3 };
    if (t >= T0(17) && t < T0(18)) return { c: [0, 600, 0], size: [160, 40, 80], speed: 150, len: 9, thick: 0.15 };
    return null;
  };
  const windTrees = t => (t < T0(1) ? 0.35 : (t >= T0(3) && t < T0(4)) || (t >= T0(12) && t < T0(13)) ? 0.25 : 0.05);

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(19) - 0.3, 1.6);
    setGolden(gold);
    const lightAt = (x, y, z, half) => { shadowAt(x, y, z, half); sun.position.set(x + (120 + 120 * gold) * 3, y + (200 - 140 * gold) * 3, z + 140 * 3); };
    // shadow focus per shot
    if (t < T0(1)) lightAt(0, 0, 650, 420);
    else if (t >= T0(15) && t < T0(19)) lightAt(0, 450, 0, 110);
    else if (t >= T0(19)) lightAt(0, 250, 0, t >= T0(20) ? 120 : 420);
    else lightAt(0, 150, 0, 360);

    const wr = windRegion(t); wind.update(t, !!wr, wr || {});
    const wt = windTrees(t);
    trees.forEach(tr => { tr.rotation.z = -wt * (0.6 + 0.4 * Math.sin(t * 6 + tr.userData.ph)); });

    // S0 ghost marker
    const bh = prog(t, 0.6, 3.2, ease.out) * TIP; beam.visible = t < T0(1) && bh > 1; beam.scale.y = Math.max(1, bh); beam.position.y = bh / 2;
    lbl600.position.set(0, Math.max(60, bh * 0.55), 0); showLbl(lbl600, t, Math.max(1.2, tW600 + 0.2), T0(1));

    // S1-S4 needle
    const nOn = t >= T0(1) && t < T0(4) + 1.6;
    needle.visible = nOn;
    if (nOn) {
      const rise = prog(t, T0(1) + 0.1, D(1) + 0.2, ease.out), sink = prog(t, T0(4) + 0.1, 1.4, ease.in);
      needle.scale.y = Math.max(0.001, rise); needle.position.y = -sink * 620;
      const bend = t >= T0(2) && t < T0(4) + 0.3 ? (t < T0(3) ? 0.012 * Math.sin((t - T0(2)) * 18) : 0.75 * Math.sin((t - T0(3)) * 2.6) * prog(t, T0(3), 0.6)) : 0;
      segs.forEach((g, i) => (g.rotation.z = -bend / 12 * (i / 6)));
    }
    cracks.forEach((c, n) => { c.visible = t >= T0(2) && t < T0(4) + 1.6; const k = prog(t, T0(2) + 0.1 + n * 0.04, 1.2 + (t >= T0(3) ? 0 : 0), ease.out) * (0.45 + 0.55 * prog(t, T0(3), 2.5)); c.scale.set(Math.max(0.01, k), 1, 1); });
    heavy.position.set(-40, 170, 60); showLbl(heavy, t, T0(3) + 0.9, T0(4));

    // lattice states
    let p;
    if (t < T0(4)) p = null;
    else if (t < T0(6)) p = { k: 0, sk: 0, red: t >= T0(5) ? 0.5 + 0.5 * Math.sin((t - T0(5)) * 7) : 0 };
    else if (t < T0(7)) { const k = prog(t, T0(6), 0.6, ease.in); p = { k: 0, sk: 0, rings: NR * (1 - k), diags: (NR + 1) * (1 - k), grow: () => 1 - prog(t, T0(6) + 0.2, 0.55) }; }
    else if (t < T0(8)) { p = { k: 0, sk: prog(t, T0(7), 0.3), rings: 0, diags: 0, grow: i => prog(t, T0(7) + 1.6 + i * 0.13, 1.3, ease.out) }; }
    else if (t < T0(11)) p = { k: twistK(t), sk: 1, rings: 0, diags: 0 };
    else if (t < T0(12)) { const r = prog(t, T0(11) + 0.1, D(11) - 0.3, ease.linear); p = { k: 1, sk: 1, rings: r * NR, diags: Math.max(0, r * (NR + 1) - 2.5) }; }
    else p = { k: 1, sk: 1 };
    const xr = t >= T0(13) && t < T0(15) ? prog(t, T0(13), 0.4) * (1 - prog(t, T0(14) + D(14) * 0.75, 0.6)) : 0;
    const stl = lat.cols.material; stl.transparent = xr > 0; stl.opacity = 1 - 0.72 * xr; stl.depthWrite = xr < 0.3;
    lat.g.visible = !!p;
    if (p) lat.update(p);
    lat.g.scale.y = t < T0(5) ? Math.max(0.001, prog(t, T0(4) + 0.4, 2.4, ease.out)) : 1;
    showLbl(lblExtra, t, T0(5) + 0.5, T0(6)); lblExtra.position.set(0, 395, 0);

    // guides
    gBase.visible = t >= T0(7) && t < T0(9); if (gBase.visible) gBase.userData.set(ellipsePts(BASE[0] + 1.5, BASE[1] + 1.5, 0.8), prog(t, T0(7) + 0.1, 0.9));
    gTop.visible = t >= T0(7) + 1.0 && t < T0(10); if (gTop.visible) gTop.userData.set(topGuidePts(t < T0(8) ? 0 : twistK(t)), prog(t, T0(7) + 1.0, 1.0));
    showLbl(lbl450, t, Math.max(T0(7) + 1.4, tW450), T0(8)); lbl450.position.set(-30, H + 30, 30);
    showLbl(lbl24, t, tW24, T0(8));

    // waist dimension
    const dimOn = t >= T0(9) && t < T0(10);
    const dk = prog(t, tW22 - 0.4, 0.6, ease.out);
    dim.visible = dimOn && dk > 0; kit.growRod(dim, dimOn ? dk : 0);
    ticks.forEach(m => (m.visible = dimOn && dk > 0.98));
    lbl22.position.copy(dimA.clone().lerp(dimB, 0.5)).setY(waistY + 16); showLbl(lbl22, t, tW22, T0(10));
    showLbl(lbl46, t, tW46, T0(12));

    // core, lifts, floors, ties
    const ch = coreH(t), coreTop = ch * H;
    const cTop = t >= T0(16) && t < T0(17) ? Math.min(coreTop, 441) : coreTop;
    core.visible = ch > 0.001; core.scale.y = Math.max(0.01, cTop); core.position.y = cTop / 2;
    lifts.forEach((m, n) => { const y = 6 + ((t * (16 + n * 3) + n * 120) % 900); const yy = y < 450 ? y : 900 - y; m.position.y = Math.min(yy, coreTop - 3); m.visible = ch > 0.05; });
    const built = t >= T0(13);
    floors.forEach(f => { const s = built ? prog(t, T0(13) + 0.1 + (f.y / H) * (D(13) + D(14) * 0.6), 0.35, ease.back) : 0; f.g.visible = s > 0.01; f.g.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s));
      if (t >= T0(16) && t < T0(17) && f.y > 441) f.g.visible = false; });
    ties.forEach(o => { const s = built ? prog(t, T0(13) + 0.3 + (o.y / H) * (D(13) + D(14) * 0.6), 0.3) : 0; kit.growRod(o.m, s); });
    const topOn = t >= T0(15) || (t >= T0(13) && ch > 0.97);
    lid.visible = topOn; lid.position.y = t >= T0(16) && t < T0(17) ? 70 * prog(t, T0(16) + 0.1, 0.9) * (1 - prog(t, T1(16) - 0.1, 0.6)) : 0;
    tipLight.material.emissiveIntensity = 0.6 + 0.8 * (Math.sin(t * 5) > 0 ? 1 : 0);
    capsules.forEach((c, n) => { c.visible = topOn; if (topOn) { const s = n / 16 + t * 0.008; c.position.copy(trackAt(s)); c.rotation.y = -s * 6.28; } });
    tanks.forEach((tk, n) => { tk.g.visible = t >= T0(15); });
    // sway + slosh
    const sw = THREE.MathUtils.degToRad(swayDeg(t));
    tower.rotation.z = -sw;
    const slosh = t >= T0(16) && t < T0(17) ? 0.22 * Math.sin((t - T0(16)) * 2.6 - 1.6) : 0;
    tanks.forEach(tk => (tk.w.rotation.z = slosh));
    lblDamp.position.copy(wd).multiplyScalar(-12).setY(H + 6); showLbl(lblDamp, t, T0(16) + 0.6, T0(17));

    // Gus: tip of the antenna (S17), on the rim (S20)
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17), 1.3, ease.out);
      gus.position.set(lerp(-40, 0, k), TIP + 0.4 + lerp(18, 0, k), lerp(25, 0, k));
      const brace = prog(t, T0(17) + 1.4, 0.5), meh = prog(t, T0(17) + 3.2, 0.6);
      gus.rotation.set(0, 0.9 - 0.4 * meh, -0.25 * brace * (1 - meh));
      gus.userData.flap(t, k < 0.98 || (brace > 0 && meh < 0.5 && Math.sin(t * 3) > 0.3));
      gus.scale.setScalar(3 * (1 - 0.08 * meh));
    } else if (t >= T0(20)) {
      gusOn = true; gus.position.copy(G20); gus.rotation.set(0, gusRY, 0); gus.scale.setScalar(3);
      const stretch = (t > T0(20) + 0.1 && t < T0(20) + 0.9) || (t > T0(20) + 1.6 && t < T0(20) + 2.1); gus.userData.flap(t * 0.35, stretch);
      const camA = Math.atan2(camera.position.x - G20.x, camera.position.z - G20.z);
      gus.rotation.y = camA - 0.5 + 0.25 * Math.sin((t - T0(20)) * 5);
      gus.position.y = G20.y + Math.abs(Math.sin(t * 6)) * 0.25;
    }
    gus.visible = gusOn;
    huh.position.set(-1, TIP + 6.5, 2); showLbl(huh, t, T0(17) + 3.0, T0(18));
    // titles + CTA bubble
    showLbl(title, t, T0(19) + 0.5, T0(20)); showLbl(sub, t, T0(19) + 1.0, T0(20));
    if (t >= T0(20)) {
      const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const head = G20.clone().add(new THREE.Vector3(0, 3.0, 0));
      const dist = camera.position.distanceTo(head);
      next.position.copy(head).addScaledVector(cr, 2.6 + dist * 0.02);
      const k = t < T0(20) + 0.5 ? 0 : prog(t, T0(20) + 0.5, 0.45, ease.back);
      next.visible = k > 0.001; const hh = 0.1 * 0.93 * dist * Math.max(0.001, k);
      next.scale.set(hh * next.userData.baseScale.x / next.userData.baseScale.y, hh, 1);
    } else next.visible = false;
  });

  // Gus's final perch: on the top ring at a column end, facing round the rim
  const tp7 = topPt(7, 1, 1); const out7 = tp7.clone().setY(0).normalize();
  const G20 = tp7.clone().add(new THREE.Vector3(0, 1.2, 0));
  const finA0 = Math.atan2(out7.x, out7.z) + 0.65, finA1 = finA0 - 1.3;
  const gusRY = (finA0 + finA1) / 2 - 0.45;

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const wn = wNorm.clone(), wd = wDir.clone();
  const aWn = Math.atan2(wn.x, wn.z);
  const finF = 6 / Math.max(0.5, END - T0(20));
  const tdir = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
  const capCam = sc => { const p = trackAt(sc); return p.clone().setY(0).multiplyScalar(1.9).setY(p.y + 13); };
  const centerG = G20.clone().add(new THREE.Vector3(0, 1.9, 0));
  dir.add({ t0: 0, from: { pos: [7, 9, 1120], look: [0, 16, 900] }, to: { pos: [4, 30, 430], look: [0, 230, 0] }, ease: ease.linear, push: 0, drift: 0.04 })
    .add({ t0: T0(1), from: { pos: [-215, 14, 195], look: [0, 90, 0] }, to: { pos: [-150, 190, 140], look: [0, 330, 0] }, ease: ease.linear, drift: 0.6 })
    .add({ t0: T0(2), from: { pos: [62, 7, 70], look: [0, 30, 0] }, to: { pos: [360, 140, 400], look: [-20, 270, 0] }, ease: ease.linear, drift: 0.35 })
    .add({ t0: T0(4), from: { pos: [210, 40, 190], look: [0, 110, 0] }, to: { pos: [150, 410, 150], look: [0, 340, 0] }, drift: 0.5 })
    .add({ t0: T0(6), from: { pos: [120, 26, 128], look: [0, 12, 0] }, to: { pos: [210, 500, 230], look: [0, 430, 0] }, drift: 0.5 })
    .add({ t0: T0(8), from: { pos: [250, 150, 150], look: [0, 270, 0] }, to: { pos: [150, 250, 250], look: [0, 280, 0] }, push: 0.1, drift: 0.7 })
    .add({ t0: T0(9), orbit: { center: [0, waistY, 0], radius: 190, radius2: 150, height: 95, height2: 60, a0: aWn - 0.45, a1: aWn + 0.45, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [92, 12, 92], look: [0, 40, 0] }, to: { pos: [80, 480, 80], look: [0, 470, 0] }, push: 0, drift: 0.6 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 300, radius2: 250, height: 110, height2: 330, a0: 0.2, a1: 1.3, lookY: 250 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [-60, 200, 360], look: [0, 240, 0] }, to: { pos: [60, 240, 320], look: [0, 250, 0] }, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: [58, 10, 62], look: [0, 22, 0] }, to: { pos: [105, 400, 95], look: [0, 380, 0] }, drift: 0.7 })
    .add({ t0: T0(15), from: { pos: wd.clone().multiplyScalar(150).add(wn.clone().multiplyScalar(-40)).setY(360).toArray(), look: [0, 410, 0] }, to: { pos: wd.clone().multiplyScalar(48).add(wn.clone().multiplyScalar(12)).setY(500).toArray(), look: [0, tankY + 2, 0] }, drift: 0.3 })
    .add({ t0: T0(17), from: { pos: [34, 626, 30], look: [0, 600, 0] }, to: { pos: [15, 609, 13], look: [0, 601, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(18), from: { pos: capCam(0.03).toArray(), look: trackAt(0.07).add(new THREE.Vector3(0, 2, 0)).toArray() }, to: { pos: capCam(0.21).toArray(), look: trackAt(0.25).add(new THREE.Vector3(0, 2, 0)).toArray() }, push: 0.1, drift: 0.3 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 620, radius2: 500, height: 180, height2: 250, a0: 0.5, a1: 1.15, lookY: 300 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: centerG.toArray(), radius: 30, radius2: 30 - 8 * finF, height: 2, height2: 2, a0: finA0, a1: finA0 + (finA1 - finA0) * finF, lookY: 5.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(6), T0(13), T0(15), tW600, tW450, tW24, tW22, tW46, tW16, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tW600 + 0.2, T0(3) + 0.9, T0(5) + 0.5, tW450, tW24, tW22, tW46, T0(16) + 0.6, T0(17) + 3.0, T0(19) + 0.5, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 1.6, type: 'thud' }, { t: T0(4) + 1.4, type: 'thud' }, { t: T0(8) + 2.1, type: 'ding' }, { t: T0(14) + D(14) * 0.7, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
