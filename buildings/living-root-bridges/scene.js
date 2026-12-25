// Living root bridges (Meghalaya) — scene + shot list. One block per script sentence (T0(i) = sentence start).
import { strand, figTree, palm, hut, rain } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // tighter shadow frustum: the whole story happens within ~60 m of the gorge
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90 }); sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = 120; scene.fog.far = 520;

  // ---------------- world: a jungle gorge ----------------
  const water = kit.water(scene, [2000, 2000], [0, 0.2, 0]);
  const rock = 0x8a8f86, moss = 0x6f9a55;
  kit.box(scene, [190, 10, 700], rock, [-107.5, -3, 0]);                 // left bank (top y = 7)
  kit.box(scene, [190, 10, 700], rock, [107.5, -3, 0]);                  // right bank
  kit.box(scene, [190, 0.3, 700], moss, [-107.5, 7, 0]);
  kit.box(scene, [190, 0.3, 700], moss, [107.5, 7, 0]);
  const ledge = kit.box(scene, [40, 6.8, 40], 0xa3a493, [38.5, 7, 0]);    // rock step on the far bank (top y = 13.8)
  kit.box(scene, [40, 0.3, 40], moss, [38.5, 13.8, 0]);
  for (let i = 0; i < 6; i++) kit.box(scene, [2.4, 1.1 * (i + 1), 1.6], 0x9a9488, [13.5 + i * 0.9, 7, 7 + i * 1.6]);   // stone steps up to the ledge
  // hills behind
  const rH = rng(21);
  for (let i = 0; i < 26; i++) {
    const a = rH() * Math.PI * 2, d = 230 + rH() * 260, h = 60 + rH() * 120;
    const m = new THREE.Mesh(new THREE.ConeGeometry(70 + rH() * 70, h, 7), kit.mat(rH() > 0.5 ? 0x5f9a4c : 0x6faa55));
    m.position.set(Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d); scene.add(m);
  }
  // boulders on the gorge walls and in the river
  const rB = rng(8), boulders = [];
  for (let i = 0; i < 90; i++) {
    const side = rB() < 0.5 ? -1 : 1, z = -140 + rB() * 280;
    if (Math.abs(z) < 4 && rB() < 0.7) continue;
    const r = 0.8 + rB() * 2.2, m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat(rB() > 0.5 ? 0x8d918a : 0x767c74));
    m.position.set(side * (11 + rB() * 2.5), rB() * 6, z); m.rotation.set(rB() * 3, rB() * 3, 0); m.castShadow = m.receiveShadow = true; scene.add(m); boulders.push(m);
  }
  // jungle: trees and areca (betel nut) palms on both banks, keeping the bridge corridor clear
  const rT = rng(5), jungle = [];
  for (let i = 0; i < 260; i++) {
    const side = rT() < 0.5 ? -1 : 1, x = side * (15 + rT() * 85), z = -160 + rT() * 320;
    if (Math.abs(z) < 12 && Math.abs(x) < 45) continue;
    if (side > 0 && x < 60 && Math.abs(z) < 21) continue;
    if (rT() < 0.4) jungle.push(palm(kit, scene, [x, 7, z], 9 + rT() * 6, rT() * 6));
    else jungle.push(kit.tree(scene, [x, 7, z], 2 + rT() * 2.2));
  }
  for (const [x, z] of [[-24, -14], [-30, 18], [-38, -22], [26, -16], [24, 16], [32, 24]]) jungle.push(palm(kit, scene, [x, 7, z], 12, x));
  // villages on both banks
  const huts = [];
  for (const [x, z, r] of [[-32, 6, 0.3], [-40, -6, -0.2], [-46, 14, 1.2], [-55, 0, 0.1], [-36, 26, 0.6], [62, 10, -0.4], [68, -6, 0.2], [72, 14, 1.0]])
    huts.push(hut(kit, scene, [x, x > 0 ? 13.8 : 7, z], r));
  const villagers = [];
  const rV = rng(4);
  for (let i = 0; i < 26; i++) {
    const side = i < 16 ? -1 : 1;
    const p = kit.person(scene, [side * (18 + rV() * 22), side > 0 ? 13.8 : 7, -12 + rV() * 30]);
    p.userData.base = p.position.clone(); p.userData.ph = rV() * 6; villagers.push(p);
  }
  // villagers waiting at the gorge edge (hook)
  const waiting = [];
  for (let i = 0; i < 7; i++) { const p = kit.person(scene, [-13.6 - (i % 3) * 1.1, 7, 2.5 + i * 1.3]); p.userData.base = p.position.clone(); waiting.push(p); }
  for (let i = 0; i < 4; i++) { const p = kit.person(scene, [13.6 + (i % 2) * 1.2, 7, 3 + i * 1.5]); p.userData.base = p.position.clone(); waiting.push(p); }

  // river foam (makes the water read as moving)
  const foamN = 420, foam = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.08, 0.35), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.6 }), foamN);
  foam.frustumCulled = false; scene.add(foam);
  const rF = rng(12), foamD = []; for (let i = 0; i < foamN; i++) foamD.push([-10 + rF() * 20, rF() * 300, 5 + rF() * 5, rF() * 3]);
  const _M = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();

  // rain
  const rainFx = rain(scene, 1100, 7);
  const rainNear = rain(scene, 500, 19); rainNear.mesh.scale.set(0.3, 1, 0.3);

  // ---------------- the rubber fig ----------------
  const FX = -20.5;
  const fig = figTree(kit, scene, [FX, 7, 0]);
  const rootMat = kit.mat(0x8b7356, { unique: true });
  // curtain of aerial roots hanging from the branches (S6)
  const curtain = fig.branches.map((b, i) => strand(scene, [b.toArray(), [b.x * 0.98 + (i % 2 ? 0.6 : -0.4), (b.y + 7) / 2 + 1, b.z * 0.98], [b.x * 0.96, 7.1, b.z * 0.96]], 0.14, rootMat, 10));
  fig.branches.forEach((b, i) => curtain.push(strand(scene, [[b.x * 0.7, b.y - 0.5, b.z * 0.7], [b.x * 0.68, (b.y + 7) / 2, b.z * 0.72 + 0.4], [b.x * 0.66, 7.1, b.z * 0.66]], 0.1, rootMat, 8)));
  // S7: one root finds a rock and wraps it
  const gripRock = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), kit.mat(0x8d918a)); gripRock.position.set(-14.5, 7.6, 6); gripRock.castShadow = true; scene.add(gripRock);
  const wrapPts = [[-16.2, 17, 4.5], [-15.6, 12, 5.4], [-14.9, 9.4, 6.0]];
  for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI * 2.4; wrapPts.push([-14.5 + Math.cos(a) * 1.35, 9.0 - k * 0.16, 6 + Math.sin(a) * 1.35]); }
  const gripRoot = strand(scene, wrapPts, 0.13, rootMat, 26);
  // S8: lost roots dangling over the river
  const lostG = new THREE.Group(); lostG.position.set(-12.5, 16, 0); scene.add(lostG);
  const lost = [-2.4, -0.8, 0.8, 2.4].map((z, i) => strand(lostG, [[0, 0, z], [1.5 + i * 0.4, -5, z + 0.5], [2.5 + i * 0.6, -11 - i, z - 0.3], [3 + i * 0.5, -15.5, z]], 0.12, rootMat, 12));

  // ---------------- naive timber bridge ----------------
  const plankMat = kit.mat(0xc49a6c, { unique: true });
  const beamMat = kit.mat(0x9a7650, { unique: true });
  const beams = [-1, 1].map(s => kit.box(scene, [29, 0.45, 0.45], 0, [0, 6.75, s * 1.0], { material: beamMat }));
  const planks = [];
  for (let i = 0; i < 44; i++) { const p = kit.box(scene, [0.52, 0.14, 2.6], 0, [-13.3 + i * 0.62, 7.2, 0], { material: plankMat }); p.userData.base = p.position.clone(); p.userData.ph = i; planks.push(p); }
  const mould = [], rM = rng(33);
  for (let i = 0; i < 160; i++) { const pl = planks[Math.floor(rM() * planks.length)]; const m = kit.box(scene, [0.3 + rM() * 0.3, 0.05, 0.3 + rM() * 0.6], rM() > 0.5 ? 0x4c6b3a : 0x3b4a32, [0, 0, 0]); m.userData = { pl, dx: (rM() - 0.5) * 0.3, dz: (rM() - 0.5) * 2.2, t: rM() }; m.castShadow = false; mould.push(m); }

  // ---------------- the grown bridge ----------------
  const X = u => -12.5 + 25 * u, DY = u => 7.4 - 1.6 * 4 * u * (1 - u);
  const US = [0, 0.25, 0.5, 0.75, 1];
  const lower = new THREE.Group(); scene.add(lower);
  const deckZ = [-0.8, -0.4, 0, 0.4, 0.8], railZ = [-1.5, 1.5];
  const deckStrands = deckZ.map(z => strand(lower, [[-18.9, 10.8, z * 0.5], [-15.8, 8.6, z * 0.85], ...US.map(u => [X(u), DY(u), z]), [15, 7.1, z], [17.2, 6.2, z]], 0.15, rootMat, 30));
  const railStrands = railZ.map(z => strand(lower, [[-18.8, 12.8, z * 0.45], [-15.6, 10.2, z * 0.9], ...US.map(u => [X(u), DY(u) + 1.25, z]), [15, 8.0, z], [17.5, 6.3, z]], 0.13, rootMat, 30));
  const mainStrands = [...deckStrands, ...railStrands];
  // net: diagonals between handrails and deck edges + rungs under the deck (S14)
  const net = [], nodes = [];
  const nodeMat = kit.mat(0xffd36a, { unique: true, emissive: 0xffa21a, emissiveIntensity: 1.2 });
  const nodeGeo = new THREE.SphereGeometry(0.2, 10, 8);
  const addNode = (p, t) => { const m = new THREE.Mesh(nodeGeo, nodeMat); m.position.copy(p); m.userData.t = t; scene.add(m); nodes.push(m); };
  for (let k = 0; k < 12; k++) {
    const u0 = 0.02 + k * 0.08, u1 = u0 + 0.04, u2 = u0 + 0.08, ord = k / 12;
    for (const s of [-1, 1]) {
      const d1 = V(X(u1), DY(u1), s * 0.8);
      net.push({ st: strand(lower, [[X(u0), DY(u0) + 1.25, s * 1.5], d1.toArray()], 0.07, rootMat, 3), ord });
      net.push({ st: strand(lower, [[X(u2), DY(u2) + 1.25, s * 1.5], d1.toArray()], 0.07, rootMat, 3), ord: ord + 0.03 });
      addNode(d1, ord + 0.08); addNode(V(X(u0), DY(u0) + 1.25, s * 1.5), ord + 0.05);
    }
    net.push({ st: strand(lower, [[X(u1), DY(u1) - 0.05, -0.85], [X(u1), DY(u1) - 0.18, 0], [X(u1), DY(u1) - 0.05, 0.85]], 0.08, rootMat, 4), ord: ord + 0.05 });
    addNode(V(X(u1), DY(u1) - 0.1, 0), ord + 0.1);
  }
  // stones packed into the deck (S15)
  const stones = [], rS = rng(77);
  for (let k = 0; k < 24; k++) for (const z of [-0.4, 0.4]) {
    const u = 0.02 + k * 0.04 + (z > 0 ? 0.01 : 0);
    const st = kit.box(scene, [0.95, 0.2, 0.78], [0x9c9a92, 0x8a8a84, 0xa9a297][(k + (z > 0)) % 3], [X(u), DY(u) + 0.05, z + (rS() - 0.5) * 0.08], { center: true });
    st.rotation.y = (rS() - 0.5) * 0.3; st.rotation.z = Math.atan2(DY(u + 0.01) - DY(u - 0.01), 0.5);
    st.userData = { y0: st.position.y, ord: (k + (z > 0 ? 0.5 : 0)) / 24 }; stones.push(st);
  }
  // betel nut trunk: a log that rolls in (S9), splits, and becomes a half-pipe guide across the river (S10)
  const shellGeo = new THREE.CylinderGeometry(0.42, 0.42, 1, 12, 1, true, 0, Math.PI);
  const trunkMat = kit.mat(0xa58a5f, { unique: true }); trunkMat.side = THREE.DoubleSide;
  const log = new THREE.Group(); scene.add(log);
  const logHalves = [0, Math.PI].map(r => { const m = new THREE.Mesh(shellGeo, trunkMat); m.scale.set(1, 6, 1); m.rotation.set(r, 0, Math.PI / 2); m.position.x = 3; m.castShadow = true; const g = new THREE.Group(); g.add(m); log.add(g); return g; });
  const guide = [];
  for (let k = 0; k < 24; k++) {
    const u0 = -0.06 + k * 0.05, u1 = u0 + 0.05, A = V(X(u0), DY(u0) - 0.4, 0), B = V(X(u1), DY(u1) - 0.4, 0);
    const m = new THREE.Mesh(shellGeo, trunkMat); m.position.copy(A).lerp(B, 0.5); m.castShadow = true;
    m.quaternion.setFromUnitVectors(V(0, 1, 0), B.clone().sub(A).normalize()); m.scale.set(1.6, A.distanceTo(B) + 0.05, 1.6);
    m.userData.ord = k / 24; scene.add(m); guide.push(m);
  }
  // bamboo scaffolding (S11)
  const bamboo = new THREE.Group(); scene.add(bamboo);
  const bMat = kit.mat(0xc9c06a, { unique: true });
  for (const u of [0.15, 0.35, 0.55, 0.75, 0.92]) {
    for (const z of [-1.2, 1.2]) kit.rod(bamboo, [X(u), 0, z], [X(u), DY(u) - 0.6, z], 0.12, 0, { material: bMat, shadow: true });
    kit.rod(bamboo, [X(u), DY(u) - 0.7, -1.4], [X(u), DY(u) - 0.7, 1.4], 0.1, 0, { material: bMat });
    kit.rod(bamboo, [X(u), 2.5, -1.2], [X(u), DY(u) - 0.7, 1.2], 0.08, 0, { material: bMat });
  }
  for (const z of [-1.2, 1.2]) kit.rod(bamboo, [X(0.1), 3.2, z], [X(0.97), 3.2, z], 0.09, 0, { material: bMat });
  // builders
  const builders = [[-14.2, 7, -2.8], [-15.8, 7, -3.6], [-13.0, 7, -4.2], [14.2, 7, -2.6]].map(p => { const b = kit.person(scene, p); b.userData.base = b.position.clone(); return b; });
  const tester = kit.person(scene, [0, 0, 0]); tester.visible = false;

  // upper deck (Nongriat-style double decker, S19)
  const X2 = u => -18.6 + 38.6 * u, DY2 = u => 14.4 - 1.4 * 4 * u * (1 - u);
  const upper = new THREE.Group(); scene.add(upper);
  const upStrands = [...deckZ.map(z => strand(upper, [[-19.0, 15.6, z * 0.6], ...US.map(u => [X2(u), DY2(u), z]), [22, 13.7, z], [24, 13.0, z]], 0.17, rootMat, 34)),
    ...railZ.map(z => strand(upper, [[-19.0, 17.4, z * 0.5], ...US.map(u => [X2(u), DY2(u) + 1.25, z]), [22.5, 14.5, z], [24.5, 13.1, z]], 0.14, rootMat, 34))];
  const upNet = [];
  for (let k = 0; k < 16; k++) { const u = 0.04 + k * 0.06; for (const s of [-1, 1]) upNet.push({ st: strand(upper, [[X2(u), DY2(u) + 1.25, s * 1.5], [X2(u + 0.03), DY2(u + 0.03), s * 0.8]], 0.08, rootMat, 3), u }); }
  const upStones = [];
  for (let k = 0; k < 32; k++) for (const z of [-0.4, 0.4]) { const u = 0.03 + k * 0.03; const st = kit.box(scene, [0.95, 0.2, 0.78], [0x9c9a92, 0x8a8a84][(k + (z > 0)) % 2], [X2(u), DY2(u) + 0.05, z], { center: true }); st.rotation.z = Math.atan2(DY2(u + 0.01) - DY2(u - 0.01), 0.39); st.userData.u = u; upStones.push(st); }

  // Gus gag: ribbon + sign (S17)
  const ribbon = kit.box(scene, [0.08, 0.18, 3.4], 0xe8402f, [-12.2, 8.2, 0]);
  const signG = new THREE.Group(); signG.position.set(-11.2, 7.2, 2.4); scene.add(signG);
  for (const x of [-1.1, 1.1]) kit.box(signG, [0.14, 2.4, 0.14], 0x6b5642, [x, -0.3, 0]);
  kit.box(signG, [3.0, 1.1, 0.12], 0xf2c14e, [0, 1.6, 0]);
  const signTxt = kit.label(scene, 'OPEN: NEXT GENERATION', [-11.2, 9.35, 2.52], 0.42, { color: '#222222', stroke: 'rgba(255,255,255,0)', depthTest: false });
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const gusBubble = kit.bubble(scene, 'Next WHAT?!', [0, 0, 0], 0.8);
  const crowdX = [];
  for (let i = 0; i < 9; i++) { const p = kit.person(scene, [0, 0, 0]); p.userData = { o: i / 9, v: i % 2 ? 1 : -1, z: i % 2 ? 0.35 : -0.35 }; crowdX.push(p); }

  // ---------------- labels ----------------
  // rain gauge (S1)
  const GX = -27, GZ = 13;
  const gauge = new THREE.Group(); gauge.position.set(GX, 7, GZ); scene.add(gauge);
  const glass = kit.box(gauge, [1.8, 12.2, 1.8], 0xdfeefa, [0, 0, 0], { unique: true, transparent: true, opacity: 0.25 });
  const gFill = kit.box(gauge, [1.5, 12, 1.5], 0x3d8fd0, [0, 0, 0], { unique: true, roughness: 0.3 });
  for (let m = 2; m <= 12; m += 2) kit.box(gauge, [2.2, 0.08, 0.08], 0x222222, [0, m, 0.95]);
  const gPerson = kit.person(scene, [GX + 2.2, 7, GZ + 0.6]);
  const lbl12 = kit.label(scene, '≈ 12 m RAIN / YEAR', [GX, 7 + 12 + 2.6, GZ], 1.9);
  const years = [0, 5, 10, 15, 20, 25, 30].map(y => kit.label(scene, `YEAR ${y}`, [0, 0, 0], 1, { depthTest: false }));
  const lblStrong = kit.label(scene, 'STRONGER WITH AGE', [0, 0, 0], 1, { depthTest: false });
  const lblDecks = kit.label(scene, '2 DECKS', [0, 0, 0], 1, { depthTest: false });
  const lbl200 = kit.label(scene, '≈ 200 YEARS OLD', [0, 0, 0], 1, { depthTest: false });
  const title = kit.label(scene, 'LIVING ROOT BRIDGES', [0, 0, 0], 1, { depthTest: false });
  const sub = kit.label(scene, 'Nongriat · Meghalaya, India', [0, 0, 0], 1, { depthTest: false });
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9);
  const hudList = [...years, lblStrong, lblDecks, lbl200, title, sub];
  [lbl12, ...hudList, gusBubble, nextB, signTxt].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  // screen-anchored label: x,y in NDC (-1..1), h = fraction of frame height
  const _f = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const hud = (s, t, t0, x, y, h) => {
    if (!s.visible) return;
    camera.updateMatrixWorld();
    camera.getWorldDirection(_f); _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1);
    const Dd = 6, half = Dd * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    s.position.copy(camera.position).addScaledVector(_f, Dd).addScaledVector(_r, x * half).addScaledVector(_u, y * half);
    const b = s.userData.baseScale, k = t < t0 ? 0 : prog(t, t0, 0.45, ease.back), sc = (h * 2 * half) / b.y * Math.max(0.001, k);
    s.scale.set(b.x * sc, b.y * sc, 1);
  };

  // ---------------- timeline ----------------
  let dir;
  on(t => {
    dir.apply(t);
    const gold = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gold);
    // sun: time-lapse sweep during S16
    const lap = t >= T0(16) && t < T0(17) ? (t - T0(16)) / D(16) : 0;
    const sa = lap * Math.PI * 4;
    sun.position.set(120 + 120 * gold + (lap ? Math.sin(sa) * 140 : 0), 200 - 140 * gold - (lap ? (1 - Math.cos(sa)) * 40 : 0), 140);
    sun.target.position.set(0, 0, 0);

    // flood: water level
    const flood = prog(t, T0(4) + 1.6, 1.6, ease.inOut) * (1 - prog(t, T0(5) + 0.2, 1.6));
    const wy = 0.2 + 5.2 * flood; water.position.y = wy;
    const fv = 1 + 2.5 * flood;
    for (let i = 0; i < foamN; i++) {
      const [x, z0, v, ph] = foamD[i];
      const z = -150 + (((z0 + t * v * fv) % 300) + 300) % 300;
      _p.set(x + Math.sin(t * 1.3 + ph) * 0.4, wy + 0.06, z); _q.setFromAxisAngle(V(0, 1, 0), ph + Math.sin(t + ph) * 0.3);
      _M.compose(_p, _q, _s); foam.setMatrixAt(i, _M);
    }
    foam.instanceMatrix.needsUpdate = true;

    // people idle motion
    villagers.forEach(p => { const b = p.userData.base, ph = p.userData.ph; p.position.set(b.x + Math.sin(t * 0.6 + ph) * 2.5, b.y + Math.abs(Math.sin(t * 7 + ph)) * 0.1, b.z + Math.cos(t * 0.5 + ph) * 1.5); });
    waiting.forEach((p, i) => { const b = p.userData.base; p.visible = t < T0(5); p.position.set(b.x, b.y + Math.abs(Math.sin(t * 8 + i)) * 0.25, b.z); });
    builders.forEach((p, i) => { const b = p.userData.base; p.visible = t >= T0(9) && t < T0(16); p.position.set(b.x + Math.sin(t * 2 + i) * 0.3, b.y + Math.abs(Math.sin(t * 6 + i * 2)) * 0.15, b.z); });

    // S1 gauge
    gauge.visible = t >= T0(1) && t < T0(2) + 0.1; gPerson.visible = gauge.visible;
    const gf = prog(t, T0(1) + 0.1, D(1) - 0.3, ease.out); gFill.scale.y = Math.max(0.001, gf);
    vis(lbl12, t, T0(1) + 1.0, T0(2)); if (lbl12.visible) pop(lbl12, t, T0(1) + 1.0);

    // S2-S4 timber bridge: build, rot, wash away
    const timberOn = t >= T0(2) && t < T0(5) + 0.8;
    const snap = T0(4) + 2.8;
    beams.forEach((b, s) => {
      b.visible = timberOn; const tt = Math.max(0, t - snap);
      b.position.set(0, t < snap ? 6.75 : Math.max(wy - 0.2, 6.75 - tt * tt * 6), (s ? 1 : -1) * 1.0 + tt * (4 + s * 2));
      b.rotation.y = tt * 0.25 * (s ? 1 : -1); b.rotation.z = Math.min(0.5, tt * 0.4) * (s ? 1 : -1);
    });
    const rot = prog(t, T0(3), D(3) + 1.6);
    plankMat.color.setHex(0xc49a6c).lerp(new THREE.Color(0x4e4a34), rot * 0.75);
    beamMat.color.setHex(0x9a7650).lerp(new THREE.Color(0x4a3f2c), rot * 0.75);
    planks.forEach((p, i) => {
      const b = p.userData.base, ta = T0(2) + 0.2 + i * 0.05;
      p.visible = timberOn && t >= ta;
      if (t < snap) { p.position.set(b.x, b.y + 5 * (1 - prog(t, ta, 0.3, ease.in)), b.z); p.rotation.set(0, 0, 0); }
      else { const tt = t - snap - (i % 7) * 0.05, f = Math.max(0, tt); p.position.set(b.x + Math.sin(i) * f * 0.8, Math.max(wy + 0.08, b.y - f * f * 7), b.z + f * (5 + (i % 5))); p.rotation.set(f * (i % 3 - 1) * 0.8, f * (i % 4 - 1.5) * 0.6, f * 0.3); }
    });
    mould.forEach(m => { const pl = m.userData.pl, ta = T0(3) + m.userData.t * (D(3) + 1.8); m.visible = pl.visible && t >= ta && t < snap; if (m.visible) { m.position.set(pl.position.x + m.userData.dx, pl.position.y + 0.15, pl.position.z + m.userData.dz); m.scale.setScalar(Math.max(0.01, prog(t, ta, 0.3, ease.back))); } });

    // S6 aerial-root curtain unfurls, S7 grip root, S8 lost roots
    curtain.forEach((c, i) => c.grow(prog(t, T0(6) + 0.1 + (i % 6) * 0.12, 1.4, ease.out)));
    curtain.forEach((c, i) => (c.group.rotation.z = Math.sin(t * 1.4 + i) * 0.004));
    gripRoot.grow(t < T0(7) ? 0 : prog(t, T0(7) + 0.1, D(7) - 0.2, ease.inOut)); gripRoot.group.visible = gripRock.visible = t < T0(9);
    lostG.visible = t >= T0(8) && t < T0(10);
    lost.forEach((l, i) => l.grow(prog(t, T0(8) - 0.2, 1.0, ease.out)));
    lostG.rotation.x = Math.sin(t * 2.2) * 0.12; lostG.rotation.z = Math.sin(t * 1.7) * 0.1;

    // S9-S10 betel nut log rolls in, splits; guide extends across the river
    const logIn = prog(t, T0(9) - 0.1, 0.9, ease.out);
    log.visible = t >= T0(9) - 0.1 && t < T0(10) + 1.2;
    log.position.set(-17.5, 7.45, lerp(10, 0, logIn)); log.rotation.set(0, 0, 0);
    logHalves.forEach((h, i) => { h.rotation.x = -(1 - logIn) * 9; });
    const split = prog(t, T0(10) + 0.2, 0.7, ease.out);
    logHalves[1].position.set(0, split * 2.5, split * 2); logHalves[1].rotation.x = split * 1.2;
    logHalves[1].visible = split < 0.98;
    const gk = prog(t, T0(10) + 0.8, D(10) - 0.9, ease.inOut);
    const decay = prog(t, T0(16) + 0.5, D(16) * 0.6);
    guide.forEach(m => { const on = t >= T0(10) && gk > m.userData.ord; m.visible = on && decay < 0.98; if (m.visible) { const s = Math.min(1, (gk - m.userData.ord) * 12) * (1 - decay); m.scale.x = m.scale.z = 1.6 * Math.max(0.01, s); } });

    // S11 bamboo scaffold rises; roots creep along the guide
    bamboo.visible = t >= T0(11) && decay < 0.98;
    bamboo.scale.y = Math.max(0.01, prog(t, T0(11), 0.7, ease.back) * (1 - decay));
    const growK = 0.22 * prog(t, T0(10) + 1.2, D(10) - 1.2) + 0.78 * prog(t, T0(11) + 0.4, D(11) - 0.6, ease.inOut);
    const thickF = 1 + 0.5 * prog(t, T0(16), D(16)) + 0.8 * prog(t, T0(18) + 0.5, D(18) - 1);
    mainStrands.forEach((st, i) => { st.grow(t < T0(10) ? 0 : clamp(growK * 1.05 - (i % 4) * 0.02)); st.thick(thickF); });
    // S12 tester steps out, strands wobble
    const tst = t >= T0(12) && t < T0(13);
    tester.visible = tst;
    const wob = tst ? Math.sin((t - T0(12)) * 18) * 0.18 * prog(t, T0(12) + 0.8, 0.3) : 0;
    lower.position.y = wob * 0.6;
    if (tst) { const u = lerp(-0.12, 0.12, prog(t, T0(12), D(12) * 0.8, ease.out)); tester.position.set(X(u), (u < 0 ? 7 : DY(u) + 0.05) + wob, 0); tester.rotation.z = wob * 0.8; }

    // S14 the net knits together; fusion nodes flash
    const nk = prog(t, T0(14) + 0.2, D(14) - 0.6, ease.linear);
    net.forEach(n => { n.st.grow(clamp((nk - n.ord) * 6)); n.st.thick(thickF); });
    nodes.forEach(m => {
      const k = t < T0(14) ? 0 : clamp((nk - m.userData.t) * 8);
      const flash = k > 0 && k < 1 ? 1.5 : 1;
      const fade = 1 - prog(t, T0(15) + 0.4, 0.8);
      let s = k > 0 ? Math.max(0.01, (t < T0(15) ? flash : fade)) : 0;
      // S18: load points glow under walkers
      if (t >= T0(18) && t < T0(19)) { let near = 0; crowdX.forEach(p => { if (p.visible) near = Math.max(near, 1 - Math.min(1, p.position.distanceTo(m.position) / 2.6)); }); s = near * 1.4; }
      m.visible = s > 0.02; m.scale.setScalar(Math.max(0.01, s));
    });
    nodeMat.color.setHex(t >= T0(18) ? 0xff7a3a : 0xffd36a); nodeMat.emissive.setHex(t >= T0(18) ? 0xff4a1a : 0xffa21a);

    // S15 stones
    stones.forEach(st => { const ta = T0(15) + 0.25 + st.userData.ord * (D(15) - 1.0); st.visible = t >= ta; if (st.visible) st.position.y = st.userData.y0 + 6 * (1 - prog(t, ta, 0.35, ease.in)); });

    // S16 time-lapse: jungle and fig grow, year counter
    const tl = prog(t, T0(16), D(16), ease.linear);
    jungle.forEach(j => { const b = j.userData.s0 ?? (j.userData.s0 = j.scale.x); j.scale.setScalar(b * (0.8 + 0.2 * tl)); });
    years.forEach((y, i) => { const a = T0(16) + 0.1 + i * (D(16) - 0.3) / 7, b = i < 6 ? T0(16) + 0.1 + (i + 1) * (D(16) - 0.3) / 7 : T0(17); vis(y, t, a, b); hud(y, t, i === 0 ? a : a - 1, 0, 0.74, 0.1); });

    // S17 Gus + ribbon + sign
    const gusOn17 = t >= T0(17) && t < T0(18);
    ribbon.visible = t >= T0(15) && t < T0(18); signG.visible = t >= T0(15) && t < T0(18);
    vis(signTxt, t, T0(15), T0(18)); signTxt.scale.copy(signTxt.userData.baseScale);
    const sgTop = V(-11.2, 9.0 + 0.05, 2.4);
    let gusOn = false;
    if (gusOn17) {
      gusOn = true; const k = prog(t, T0(17), 1.5, ease.out);
      gus.position.set(sgTop.x + lerp(10, 0, k), sgTop.y + 0.55 + lerp(6, 0, k), sgTop.z + lerp(6, 0, k));
      gus.rotation.y = k < 0.98 ? -2.4 : 0.9 + Math.sin(t * 9) * 0.25 * (t > T0(17) + 2.6); gus.userData.flap(t, k < 0.98);
      // double take: head bob
      gus.position.y += t > T0(17) + 2.4 ? Math.abs(Math.sin(t * 10)) * 0.12 : 0;
    }
    gusBubble.position.set(sgTop.x - 0.4, sgTop.y + 1.7, sgTop.z);
    vis(gusBubble, t, T0(17) + 2.4, T0(18)); if (gusBubble.visible) pop(gusBubble, t, T0(17) + 2.4);

    // S18 crowd crosses
    crowdX.forEach((p, i) => {
      p.visible = t >= T0(18) && t < T0(19) + 2;
      const u = (((p.userData.o + (t - T0(18)) * 0.07 * p.userData.v) % 1) + 1) % 1;
      p.position.set(X(u), DY(u) + 0.15 + Math.abs(Math.sin(t * 8 + i)) * 0.08, p.userData.z);
    });
    vis(lblStrong, t, T0(18) + 0.4, T0(19)); hud(lblStrong, t, T0(18) + 0.4, 0, 0.74, 0.085);

    // S19 upper deck grows
    const uk = t < T0(19) ? 0 : prog(t, T0(19) + 0.1, 3.0, ease.inOut);
    upper.visible = uk > 0.001;
    upStrands.forEach(st => { st.grow(uk); st.thick(thickF * 1.1); });
    upNet.forEach(n => { n.st.grow(clamp((uk * 1.1 - n.u) * 8)); n.st.thick(thickF); });
    upStones.forEach(st => { st.visible = uk > st.userData.u + 0.12; });
    vis(lblDecks, t, T0(19) + 1.6, T0(20)); hud(lblDecks, t, T0(19) + 1.6, 0, 0.76, 0.095);
    vis(lbl200, t, T0(19) + 4.2, T0(20)); hud(lbl200, t, T0(19) + 4.2, 0, 0.5, 0.075);

    // S20-S21 title, Gus on the upper deck
    vis(title, t, T0(20) + 0.6, T0(21)); hud(title, t, T0(20) + 0.6, 0, 0.76, 0.1);
    vis(sub, t, T0(20) + 1.1, T0(21)); hud(sub, t, T0(20) + 1.1, 0, 0.5, 0.06);
    const gp = V(X2(0.35), DY2(0.35) + 1.25 + 0.12, 1.5);
    if (t >= T0(20) + 1.5) {
      gusOn = true; const k = prog(t, T0(20) + 1.5, 1.8, ease.out);
      gus.position.set(gp.x + lerp(-14, 0, k), gp.y + lerp(9, 0, k), gp.z + lerp(10, 0, k));
      gus.rotation.y = k < 0.98 ? -0.6 : 0.8 + Math.sin(t * 2) * 0.2; gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nextB.position.set(gp.x - 0.2, gp.y + 1.1, gp.z); vis(nextB, t, T0(21) + 0.3, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 0.3);

    // rain follows the camera
    const amt = t < T0(5) ? 1 : t < T0(16) ? 0.6 : t < T0(19) ? 0.35 : 0.3 * (1 - prog(t, T0(20) - 0.5, 1.2));
    rainFx.update(t, camera.position.x, camera.position.y, camera.position.z, amt);
    rainNear.update(t * 1.2, camera.position.x / 0.3, camera.position.y, camera.position.z / 0.3, t < T0(5) ? 1 : 0);
  });

  // ---------------- camera ----------------
  dir = new Director(camera);
  const gp = [X2(0.35), DY2(0.35) + 1.25, 1.5];
  dir.add({ t0: 0, from: { pos: [4, 2.4, 74], look: [0, 4, 40] }, to: { pos: [-3, 7.8, 14], look: [-11, 9, 0] }, ease: ease.linear, push: 0, drift: -0.7 })
    .add({ t0: T0(1), from: { pos: [GX + 11, 9, GZ + 15], look: [GX, 11, GZ] }, to: { pos: [GX + 13, 15, GZ + 17], look: [GX, 14.5, GZ] }, push: 0.05 })
    .add({ t0: T0(2), orbit: { center: [0, 7, 0], radius: 26, radius2: 6, height: 9, height2: 2.2, a0: 0.95, a1: 0.3, lookY: 0.2 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [7, 10, 22], look: [0, 6.5, 0] }, to: { pos: [3, 7.5, 15], look: [0, 5.5, 4] }, push: 0.05 })
    .add({ t0: T0(5), from: { pos: [-4, 26, 22], look: [FX, 23, 0] }, to: { pos: [-8, 11, 17], look: [FX, 12, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(7), orbit: { center: [-14.5, 8.4, 6], radius: 7, radius2: 4.2, height: 3.2, height2: 1.2, a0: 1.3, a1: 0.1, lookY: 0.4 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-1, 11, 13], look: [-10.5, 7, 0] }, to: { pos: [2, 6, 8], look: [-10, 5.5, 0] } })
    .add({ t0: T0(9), from: { pos: [-11, 10, 9], look: [-16.5, 7.5, 2] }, to: { pos: [1, 12.5, 21], look: [0, 6.5, 0] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(11), from: { pos: [-10, 4.5, 8], look: [-5, 6, 0] }, to: { pos: [14, 7.5, 8], look: [15, 6.5, 0] }, ease: ease.inOut, push: 0, drift: 0.1 })
    .add({ t0: T0(12), from: { pos: [-17, 9.8, 4.5], look: [-11, 7.8, 0] }, to: { pos: [-14.5, 9.2, 3.5], look: [-9, 7.6, 0] }, push: 0.05 })
    .add({ t0: T0(13), from: { pos: [-13.5, 10.2, 3.2], look: [-5, 8, 0] }, to: { pos: [5, 10, 5.5], look: [9, 7.6, 0] }, push: 0, drift: 0.15 })
    .add({ t0: T0(15), from: { pos: [-7, 12.5, 6], look: [-3, 7.2, 0] }, to: { pos: [5, 10.5, 5], look: [6, 7, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(16), orbit: { center: [-2, 8, 0], radius: 34, radius2: 26, height: 14, height2: 7, a0: -0.7, a1: 0.75, lookY: 0.8 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [-3.5, 11, 12.5], look: [-11.2, 8.2, 2.4] }, to: { pos: [-8.6, 9.5, 7.0], look: [-11.2, 8.4, 2.4] }, push: 0.04, drift: 0.35 })
    .add({ t0: T0(18), from: { pos: [9, 5, 11], look: [1, 7, 0] }, to: { pos: [-6, 8.5, 7], look: [0, 7.4, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [-8, 8, 22], look: [0, 10.5, 0] }, to: { pos: [15, 14, 15], look: [2, 11, 0] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(20), from: { pos: [-26, 11, 34], look: [0, 11, 0] }, to: { pos: [gp[0] + 4.5, gp[1] + 0.6, gp[2] + 5], look: [gp[0], gp[1] - 0.6, gp[2]] }, ease: ease.inOut, push: 0, drift: 0.3 });

  // hide jungle trees/palms that block any shot (sample every shot's camera path)
  {
    scene.updateMatrixWorld(true);
    const ray = new THREE.Raycaster(), meshes = [];
    jungle.forEach(j => j.traverse(o => { if (o.isMesh) { o.userData.root = j; meshes.push(o); } }));
    const L = (a, b, k) => new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), k);
    let hidden = 0;
    for (const sh of dir.shots) for (let k = 0; k <= 1.001; k += 0.05) {
      let pos, look;
      if (sh.orbit) { const o = sh.orbit, a = lerp(o.a0, o.a1, k), r = lerp(o.radius, o.radius2 ?? o.radius, k), h = lerp(o.height, o.height2 ?? o.height, k); pos = new THREE.Vector3(o.center[0] + Math.sin(a) * r, o.center[1] + h, o.center[2] + Math.cos(a) * r); look = new THREE.Vector3(o.center[0], o.center[1] + (o.lookY ?? 0), o.center[2]); }
      else { pos = L(sh.from.pos, sh.to.pos, k); look = L(sh.from.look, sh.to.look, k); }
      for (const dx of [-3, 0, 3]) for (const dy of [-2, 0, 2]) {
        const tg = look.clone().add(new THREE.Vector3(dx, dy, 0)), d = tg.clone().sub(pos), len = d.length();
        ray.set(pos, d.normalize()); ray.far = len;
        ray.intersectObjects(meshes, false).forEach(h => { const j = h.object.userData.root; if (j.visible) { j.visible = false; hidden++; } });
      }
      jungle.forEach(j => { if (j.visible && j.position.distanceTo(pos) < 6) { j.visible = false; hidden++; } });
    }
    console.error(`living-root-bridges: hid ${hidden} blocking trees`);
  }
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(3), T0(5), T0(9), T0(13), at(/^12/), at(/^15/), at(/^30/), at(/^hundred/i), at(/^200/), T0(18), T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 1.0, T0(14) + 0.5, T0(16) + 0.1, T0(17) + 2.4, T0(18) + 0.4, T0(19) + 1.6, T0(19) + 4.2, T0(20) + 0.6, T0(21) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.8, type: 'thud' }, { t: T0(9) + 0.7, type: 'thud' }, { t: T0(15) + 0.6, type: 'thud' }, { t: T0(11) + D(11) - 0.3, type: 'ding' }, { t: T0(19) + 3, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
