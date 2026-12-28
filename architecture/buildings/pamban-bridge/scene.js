// Pamban Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridges along X, sea level y = 0. Old 1914 bridge on z = 0, new 2025 bridge on z = ZN (north).
import { OY, NY, ZN, XM, XI, HC, R, LEAF, XH, LIFT, HS, TX, TTOP, sm, waveH, boxes, beams, aimRod, withFollow, fishingBoat, ship, train, palm } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  scene.fog.near = 500; scene.fog.far = 3200;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- word times ----------------
  const wSea = tw(/sea/i, 0, 1.2), wShips = tw(/ships/i, 0, 2.6);
  const wHigh = tw(/high/i, 1, T0(1) + 1.8), wMast = tw(/mast/i, 1, T0(1) + 2.8);
  const wFlat = tw(/flat/i, 2, T0(2) + 1.2), wGently = tw(/gently/i, 2, T0(2) + 3.0);
  const wKm = tw(/kilomet/i, 3, T0(3) + 1.2), wCost = tw(/costing/i, 3, T0(3) + 1.9);
  const wLow = tw(/low/i, 4, T0(4) + 1.5), wMove = tw(/move/i, 4, T0(4) + 2.8);
  const w1914 = tw(/1914|nineteen/i, 5, T0(5) + 0.5), wSplit = tw(/split/i, 5, T0(5) + 1.8), wLeaves = tw(/leaves/i, 5, T0(5) + 3.2);
  const wHeel = tw(/heel/i, 6, T0(6) + 1.4), wChair = tw(/chair/i, 6, T0(6) + 2.4);
  const w16 = tw(/16|sixteen/i, 7, T0(7) + 0.9), w45 = tw(/45|forty/i, 7, T0(7) + 3.6);
  const wSalty = tw(/salty/i, 8, T0(8) + 0.8), wCyc = tw(/cyclones/i, 8, T0(8) + 1.4);
  const w1964 = tw(/1964|nineteen/i, 9, T0(9) + 0.3), wGird = tw(/girders/i, 9, T0(9) + 1.9), wHeld = tw(/held|helped/i, 9, T0(9) + 3.8);
  const wRebuilt = tw(/rebuilt/i, 10, T0(10) + 0.4), wCentury = tw(/century/i, 10, T0(10) + 1.8), wSalt = tw(/salt/i, 10, T0(10) + 2.6);
  const wBeside = tw(/beside/i, 11, T0(11) + 1.3), w2km = tw(/two/i, 11, T0(11) + 2.3), w99 = tw(/99|ninety/i, 11, T0(11) + 3.4);
  const w70 = tw(/70|seventy/i, 12, T0(12) + 2.4), wLifts = tw(/lifts/i, 12, T0(12) + 3.0);
  const wCW = tw(/counterweights/i, 13, T0(13) + 0.1), w17 = tw(/17|seventeen/i, 13, T0(13) + 2.4), w6 = tw(/six/i, 13, T0(13) + 3.4);
  const wFirst = tw(/first/i, 14, T0(14) + 1.4);
  const wWait = tw(/wait/i, 15, T0(15) + 1.0), wLimbo = tw(/limbo/i, 15, T0(15) + 1.6);
  const wSaltF = tw(/salt/i, 16, T0(16) + 1.8), wLayer = tw(/layered/i, 16, T0(16) + 2.4), wSteel = tw(/stainless/i, 16, T0(16) + 3.3);
  const w2025 = tw(/2025|twenty/i, 17, T0(17) + 0.5), w3m = tw(/three/i, 17, T0(17) + 1.7), wTracks = tw(/tracks/i, 17, T0(17) + 3.4);

  // ---------------- sea: animated swell mesh, far sea, whitecaps ----------------
  const farSea = new THREE.Mesh(new THREE.PlaneGeometry(14000, 14000), kit.mat(0x3a9db3, { roughness: 0.4, metalness: 0.1 }));
  farSea.rotation.x = -Math.PI / 2; farSea.position.y = -0.4; farSea.receiveShadow = true; scene.add(farSea);
  const WX = 1300, WZ = 900, WCX = -80, WCZ = -40;
  const swellGeo = new THREE.PlaneGeometry(WX, WZ, 150, 104); swellGeo.rotateX(-Math.PI / 2);
  const swellMat = new THREE.MeshStandardMaterial({ color: 0x3fa6bb, roughness: 0.35, metalness: 0.1, flatShading: true });
  const swell = new THREE.Mesh(swellGeo, swellMat); swell.position.set(WCX, 0, WCZ); swell.receiveShadow = true; scene.add(swell);
  const sp = swellGeo.attributes.position;
  const caps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xf4fbff, roughness: 0.6 }), 1700);
  caps.castShadow = false; scene.add(caps);
  const capList = []; const rcp = rng(41);
  for (let n = 0; n < 1100; n++) capList.push({ x: WCX - 600 + rcp() * 1200, z: WCZ - 420 + rcp() * 840, ph: rcp(), s: 0.8 + rcp() * 1.4, r: rcp() * 3 });
  for (let n = 0; n < 600; n++) capList.push({ x: -175 + rcp() * 190, z: 2 + rcp() * 50, ph: rcp(), s: 0.3 + rcp() * 0.5, r: rcp() * 3 });
  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _S = new THREE.Vector3(), _P = new THREE.Vector3();

  // ---------------- island (east) and mainland (west) ----------------
  const sand = 0xe8d7ad;
  kit.box(scene, [6000, 1.2, 7000], sand, [XI + 3000, -0.7, 0]);
  kit.box(scene, [5000, 1.2, 7000], sand, [XM - 2500, -0.7, 0]);
  kit.box(scene, [40, 0.6, 7000], 0xf3e6c4, [XI + 6, -0.3, 0]);
  const rpm = rng(5);
  for (let n = 0; n < 160; n++) { const x = XI + 15 + rpm() * 700, z = -700 + rpm() * 1400; if (Math.abs(z) < 12 || Math.abs(z - ZN) < 12) continue; palm(kit, scene, [x, 0.5, z], 0.9 + rpm() * 0.6, n); }
  for (let n = 0; n < 60; n++) { const x = XI + 60 + rpm() * 500, z = -400 + rpm() * 800; if (Math.abs(z) < 25 || Math.abs(z - ZN) < 25) continue; kit.box(scene, [7 + rpm() * 5, 3 + rpm() * 3, 6 + rpm() * 4], [0xf6f1e6, 0xf3d6a4, 0xc9e3e8, 0xf0c8b8, 0xe2e8c9][n % 5], [x, 0.5, z]); }
  for (let n = 0; n < 60; n++) palm(kit, scene, [XM - 10 - rpm() * 400, 0.5, -500 + rpm() * 1000], 0.9 + rpm() * 0.5, n + 99);
  // embankments carrying the tracks onto land
  for (const [z, y] of [[0, OY], [ZN, NY]]) { kit.box(scene, [500, y, 9], 0xcdb88e, [XI + 250, 0, z]); kit.box(scene, [500, y, 9], 0xcdb88e, [XM - 250, 0, z]); kit.box(scene, [500, 0.25, 3], 0x6b5a48, [XI + 250, y, z + (z ? 1.7 : 0)]); }

  // ---------------- naive concept: one high bridge + ramps (S1-S4) ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const conc = kit.mat(0xd4cfc6);
  const npiers = [-60, -20, 20, 60].map(x => { const m = kit.box(naive, [4, 28, 5], 0, [x, -2, 0], { material: conc }); return m; });
  const ndeck = kit.box(naive, [160, 1.6, 7], 0, [0, 26, 0], { material: conc });
  kit.box(ndeck, [160, 0.1, 0.2], 0x555555, [0, 0.8, 0.6]); kit.box(ndeck, [160, 0.1, 0.2], 0x555555, [0, 0.8, -0.6]);
  const steepA = Math.atan2(26.8, 80), steepL = Math.hypot(80, 26.8);
  const steep = new THREE.Group(); steep.position.set(80, 27.6, 0); steep.rotation.z = -steepA; naive.add(steep);
  const sRamp = kit.box(steep, [steepL, 1.4, 7], 0xe8a090, [steepL / 2, -1.4, 0]);
  kit.box(steep, [steepL, 0.12, 0.2], 0x555555, [steepL / 2, 0, 0.6]); kit.box(steep, [steepL, 0.12, 0.2], 0x555555, [steepL / 2, 0, -0.6]);
  const steepPiers = [100, 120, 140].map(x => kit.box(naive, [3, 27.6 - (x - 80) * 26.8 / 80, 4], 0, [x, -1.4, 0], { material: conc }));
  const RL = 2700, rA = Math.atan2(26.8, RL);
  const ramps = [1, -1].map(s => {
    const g = new THREE.Group(); g.position.set(s * 80, 27.6, 0); g.rotation.z = -s * rA; naive.add(g);
    const geo = new THREE.BoxGeometry(1, 1.4, 7).translate(0.5, -0.7, 0);
    const m = new THREE.Mesh(geo, conc); m.scale.x = s; m.castShadow = m.receiveShadow = true; g.add(m);
    const list = []; for (let a = 40; a < RL; a += 40) list.push([s * (80 + a), -2, 0, 3, 27.6 - a * 26.8 / RL + 2 - 1.4, 4]);
    const pm = boxes(naive, list, 0, { material: conc });
    return { g, m, pm, n: list.length };
  });
  const nTrain = train(kit, scene, 1, [0x2f5fa8, 0xf1ead8]);

  // ---------------- old 1914 bridge (z = 0) ----------------
  const old = new THREE.Group(); scene.add(old);
  const stone = kit.mat(0xbcae90), girderMat = kit.mat(0x4a5058, { unique: true, roughness: 0.7, metalness: 0.2 }), woodM = kit.mat(0x6e5640), railM = kit.mat(0x9aa0a6, { metalness: 0.5, roughness: 0.4 });
  const oldPierX = []; for (let x = -58.6; x > XM; x -= 14.6) oldPierX.push(x); for (let x = 58.6; x < XI; x += 14.6) oldPierX.push(x);
  boxes(old, oldPierX.map(x => [x, -2, 0, 2.2, 5.2, 4.8]), 0, { material: stone });
  const oldSegs = [], farOld = { g: [], d: [], r: [] };
  const spanEdges = [];
  { const L = [-44, ...oldPierX.filter(x => x < 0)], Rr = [44, ...oldPierX.filter(x => x > 0)];
    for (let k = 0; k < L.length - 1; k++) spanEdges.push([L[k + 1], L[k]]);
    for (let k = 0; k < Rr.length - 1; k++) spanEdges.push([Rr[k], Rr[k + 1]]); }
  const rRust = rng(13);
  for (const [a, b] of spanEdges) {
    const xc = (a + b) / 2, len = b - a;
    if (xc > -430) {
      const g = new THREE.Group(); g.position.set(xc, 0, 0); old.add(g);
      for (const z of [-1.1, 1.1]) kit.box(g, [len, 1.0, 0.45], 0, [0, 3.2, z], { material: girderMat });
      kit.box(g, [len, 0.16, 3.0], 0, [0, 4.2, 0], { material: woodM });
      for (const z of [-0.55, 0.55]) kit.box(g, [len, 0.14, 0.14], 0, [0, 4.36, z], { material: railM });
      const rust = []; for (let n = 0; n < 3; n++) { const m = kit.box(g, [1.2 + rRust() * 2, 0.6 + rRust() * 0.3, 0.1], [0xb5562a, 0xc66a33, 0x9a4a25][n], [(rRust() - 0.5) * (len - 3), 3.35, 1.36], { center: true }); m.castShadow = false; m.visible = false; rust.push(m); }
      oldSegs.push({ g, xc, rust, d: rRust() });
    } else { for (const z of [-1.1, 1.1]) farOld.g.push([xc, 3.2, z, len, 1.0, 0.45]); farOld.d.push([xc, 4.2, 0, len, 0.16, 3.0]); for (const z of [-0.55, 0.55]) farOld.r.push([xc, 4.36, z, len, 0.14, 0.14]); }
  }
  boxes(old, farOld.g, 0, { material: girderMat }); boxes(old, farOld.d, 0, { material: woodM }); boxes(old, farOld.r, 0, { material: railM });
  // heel piers, rolling tracks, short fixed girders behind the heels
  for (const s of [-1, 1]) {
    kit.box(old, [15, 3.65, 7.4], 0, [s * 36.5, -2, 0], { material: stone });
    for (const z of [-2.2, 2.2]) kit.box(old, [10, 0.16, 0.8], 0x2b2f33, [s * 36.5, HC - R - 0.16, z]);
    for (const z of [-1.1, 1.1]) kit.box(old, [6, 1.0, 0.45], 0, [s * 41, 3.2, z], { material: girderMat });
    kit.box(old, [6, 0.16, 3], 0, [s * 41, 4.2, 0], { material: woodM });
  }
  // the two Scherzer leaves: origin at the heel-circle centre, truss reaching +x
  const leafMat = kit.mat(0x4a5058, { unique: true, roughness: 0.6, metalness: 0.25 });
  function makeLeaf() {
    const g = new THREE.Group();
    const L = [], topY = x => 4.2 - 4.4 * Math.min(1, x / 30);
    for (const z of [-2.2, 2.2]) {
      L.push([[-1, -1.6, z], [LEAF, -1.6, z], 0.5]);
      L.push([[0, 4.2, z], [30, -0.2, z], 0.45], [[30, -0.2, z], [LEAF, -1.4, z], 0.4]);
      for (let x = 0; x <= 30; x += 3) { L.push([[x, -1.6, z], [x, topY(x), z], 0.28]); if (x < 30) L.push([[x, -1.6, z], [x + 3, topY(x + 3), z], 0.22]); }
    }
    for (let x = 0; x <= 21; x += 3) L.push([[x, topY(x), -2.2], [x, topY(x), 2.2], 0.2]);
    beams(g, L, 0, { material: leafMat });
    kit.box(g, [LEAF + 1, 0.5, 4.6], 0, [LEAF / 2 - 0.5, -1.8, 0], { material: leafMat });
    kit.box(g, [LEAF + 1, 0.15, 3.0], 0, [LEAF / 2 - 0.5, -1.15, 0], { material: woodM });
    for (const z of [-0.55, 0.55]) kit.box(g, [LEAF + 1, 0.14, 0.14], 0, [LEAF / 2 - 0.5, -0.99, z], { material: railM });
    const segGeo = new THREE.CylinderGeometry(R, R, 0.5, 28, 1, false, -Math.PI / 2 - 0.15, Math.PI / 2 + 0.35); segGeo.rotateX(Math.PI / 2);
    for (const z of [-2.2, 2.2]) { const m = new THREE.Mesh(segGeo, leafMat); m.position.z = z; m.castShadow = true; g.add(m); }
    kit.box(g, [3, 4, 4.8], 0x9b958a, [-2, -0.2, 0]);
    return g;
  }
  const leafL = makeLeaf(); old.add(leafL);
  const mirror = new THREE.Group(); mirror.scale.x = -1; old.add(mirror);
  const leafR = makeLeaf(); mirror.add(leafR);
  const setLeaves = th => { for (const lf of [leafL, leafR]) { lf.position.set(-XH - R * th, HC, 0); lf.rotation.z = th; } };
  // crank crew (S7): walkway + 4 crank wheels + 16 workers beside the left heel
  const crankG = new THREE.Group(); old.add(crankG);
  kit.box(crankG, [16, 0.3, 3.2], 0x6e5640, [-37, 3.9, 4.0]);
  for (const x of [-45, -29]) kit.box(crankG, [1.2, 6, 1.2], 0xbcae90, [x, -2, 4.0]);
  const wheels = [], workers = [];
  for (let k = 0; k < 4; k++) {
    const x = -42 + k * 3.4;
    kit.box(crankG, [0.25, 1.3, 0.25], 0x333333, [x, 4.2, 3.4]);
    const wg = new THREE.Group(); wg.position.set(x, 5.6, 3.4); crankG.add(wg);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.07, 6, 18), kit.mat(0x8a3b2b)); wg.add(rim);
    for (let a = 0; a < 3; a++) { const sp2 = kit.box(wg, [1.4, 0.07, 0.07], 0x8a3b2b, [0, 0, 0], { center: true }); sp2.rotation.z = a * Math.PI / 3; }
    kit.box(wg, [0.08, 0.08, 0.6], 0x333333, [0.7, 0, 0.3], { center: true });
    wheels.push(wg);
    for (let j = 0; j < 4; j++) { const p = kit.person(crankG, [x + (j % 2 ? 0.75 : -0.75), 4.2, 4.2 + (j < 2 ? 0 : 1.2)], 1); if (j % 2) kit.box(p, [0.5, 0.2, 0.5], 0xf6f2e8, [0, 1.65, 0]); workers.push({ p, ph: k * 0.7 + j * 0.4 }); }
  }

  // ---------------- new 2025 bridge (z = ZN) ----------------
  const nb = new THREE.Group(); scene.add(nb);
  const nconc = kit.mat(0xd9d5cc), deckM = kit.mat(0xcfcac0), parM = kit.mat(0xe9e5dc), ballast = kit.mat(0x7d746a);
  const newPierX = []; for (let x = -58.3; x > XM; x -= 18.3) newPierX.push(x); for (let x = 58.3; x < XI; x += 18.3) newPierX.push(x);
  const nSpans = []; { const L = [-44.5, ...newPierX.filter(x => x < 0)], Rr = [44.5, ...newPierX.filter(x => x > 0)]; for (let k = 0; k < L.length - 1; k++) nSpans.push([L[k + 1], L[k]]); for (let k = 0; k < Rr.length - 1; k++) nSpans.push([Rr[k], Rr[k + 1]]); }
  const newPiers = [], newDecks = [], farN = { p: [], c: [], d: [], par: [], b: [], r: [] };
  for (const x of newPierX) {
    if (x > -430) { const g = new THREE.Group(); g.position.set(x, 0, ZN); nb.add(g); kit.box(g, [2.4, 7.4, 6], 0, [0, -2, 0], { material: nconc }); kit.box(g, [3, 0.9, 8.6], 0, [0, 5.4, 0], { material: nconc }); newPiers.push({ g, x }); }
    else { farN.p.push([x, -2, ZN, 2.4, 7.4, 6]); farN.c.push([x, 5.4, ZN, 3, 0.9, 8.6]); }
  }
  for (const [a, b] of nSpans) {
    const xc = (a + b) / 2, len = b - a;
    if (xc > -430) {
      const g = new THREE.Group(); g.position.set(xc, 0, ZN); nb.add(g);
      kit.box(g, [len, 1.2, 7.6], 0, [0, 6.3, 0], { material: deckM });
      for (const z of [-3.7, 3.7]) kit.box(g, [len, 1.0, 0.3], 0, [0, NY, z], { material: parM });
      kit.box(g, [len, 0.25, 3.2], 0, [0, NY, 1.7], { material: ballast });
      for (const z of [1.15, 2.25]) kit.box(g, [len, 0.14, 0.14], 0, [0, NY + 0.25, z], { material: railM });
      newDecks.push({ g, xc });
    } else { farN.d.push([xc, 6.3, ZN, len, 1.2, 7.6]); for (const z of [-3.7, 3.7]) farN.par.push([xc, NY, ZN + z, len, 1.0, 0.3]); farN.b.push([xc, NY, ZN + 1.7, len, 0.25, 3.2]); for (const z of [1.15, 2.25]) farN.r.push([xc, NY + 0.25, ZN + z, len, 0.14, 0.14]); }
  }
  const farNew = new THREE.Group(); nb.add(farNew);
  boxes(farNew, farN.p, 0, { material: nconc }); boxes(farNew, farN.c, 0, { material: nconc }); boxes(farNew, farN.d, 0, { material: deckM }); boxes(farNew, farN.par, 0, { material: parM }); boxes(farNew, farN.b, 0, { material: ballast }); boxes(farNew, farN.r, 0, { material: railM });
  // tower piers + towers + counterweights + sheaves
  const towerM = kit.mat(0xc4ccd4, { roughness: 0.6, metalness: 0.2 });
  const tpierMat = kit.mat(0xd9d5cc, { unique: true, transparent: true, opacity: 1 });
  const tpiers = [-1, 1].map(s => kit.box(nb, [9, 8.3, 12], 0, [s * TX, -2, ZN], { material: tpierMat }));
  const towers = [-1, 1].map(s => {
    const g = new THREE.Group(); g.position.set(s * TX, 6.3, ZN); nb.add(g);
    const H = TTOP - 6.3, L = [];
    for (const dx of [-2.2, 2.2]) for (const dz of [-4.6, 4.6]) L.push([[dx, 0, dz], [dx, H + 1, dz], 1.5]);
    for (const y of [10, 20, H]) { for (const dz of [-4.6, 4.6]) L.push([[-2.2, y, dz], [2.2, y, dz], 0.8]); for (const dx of [-2.2, 2.2]) L.push([[dx, y, -4.6], [dx, y, 4.6], 0.8]); }
    for (const dx of [-2.2, 2.2]) for (let y = 0; y < H - 1; y += 10) L.push([[dx, y, -4.6], [dx, Math.min(H, y + 10), 4.6], 0.4], [[dx, y, 4.6], [dx, Math.min(H, y + 10), -4.6], 0.4]);
    beams(g, L, 0, { material: towerM });
    kit.box(g, [7, 2.6, 11.4], 0xe9ecef, [0, H + 1, 0]);
    kit.box(g, [7.2, 0.4, 11.6], 0x8a3b2b, [0, H + 3.6, 0]);
    return g;
  });
  const cws = [], sheaves = [], cables = [];
  for (const s of [-1, 1]) for (const dz of [-4.6, 4.6]) {
    cws.push({ m: kit.box(nb, [1.5, 4, 2.0], 0x7f868d, [s * (TX + 1.3), 0, ZN + dz]), s, dz });
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.4, 16), kit.mat(0x8a3b2b)); sh.rotation.x = Math.PI / 2; sh.position.set(s * TX, TTOP + 1.6, ZN + dz + (dz > 0 ? -1.1 : 1.1)); nb.add(sh); sheaves.push({ m: sh, s });
    cables.push({ a: kit.rod(nb, [0, 0, 0], [0, 1, 0], 0.07, 0x222222), b: kit.rod(nb, [0, 0, 0], [0, 1, 0], 0.07, 0x222222), s, dz });
  }
  // lift span: deck + two trusses, origin at (0, 0, ZN); raised by position.y
  const span = new THREE.Group(); span.position.set(0, 0, ZN); nb.add(span);
  const spanM = kit.mat(0xb8c2cc, { roughness: 0.55, metalness: 0.3 });
  { const L = [], tY = x => Math.abs(x) <= 30 ? 14 : 14 - (Math.abs(x) - 30) * (6.5 / 6.25);
    for (const z of [-3.7, 3.7]) {
      L.push([[-HS, 6.3, z], [HS, 6.3, z], 0.6], [[-30, 14, z], [30, 14, z], 0.6], [[-30, 14, z], [-HS, 7.5, z], 0.6], [[30, 14, z], [HS, 7.5, z], 0.6]);
      for (let x = -30; x <= 30; x += 6) { L.push([[x, 6.3, z], [x, 14, z], 0.35]); if (x < 30) L.push([[x, 6.3, z], [x + 6, 14, z], 0.3]); }
    }
    for (let x = -30; x <= 30; x += 6) L.push([[x, 14, -3.7], [x, 14, 3.7], 0.3]);
    beams(span, L, 0, { material: spanM });
    void tY; }
  kit.box(span, [2 * HS, 0.9, 7.2], 0, [0, 6.6, 0], { material: spanM });
  kit.box(span, [2 * HS, 0.25, 3.2], 0, [0, NY, 1.7], { material: ballast });
  for (const z of [1.15, 2.25]) kit.box(span, [2 * HS, 0.14, 0.14], 0, [0, NY + 0.25, z], { material: railM });
  // coatings demo shells on the north bottom chord (S16)
  const coats = [[0xc7cdd2, 12, 0.78], [0x9c4a3a, 9, 0.94], [0xeef1f3, 6, 1.1]].map(([c, l, w], k) => kit.box(span, [l, w, w], c, [-31 + l / 2 + k * 0.01, 6.3, -3.7], { center: true }));
  // stainless rebar cage inside the west tower pier (S16)
  const rebar = new THREE.Group(); nb.add(rebar); rebar.position.set(-TX, 0, ZN);
  { const L = [], steelM = kit.mat(0xe6edf2, { metalness: 0.85, roughness: 0.2, emissive: 0x334455, emissiveIntensity: 0.4 });
    for (let x = -3.6; x <= 3.6; x += 1.2) for (const z of [-5.2, 5.2]) L.push([[x, -1.8, z], [x, 6.0, z], 0.12]);
    for (let z = -5.2; z <= 5.2; z += 1.3) for (const x of [-3.6, 3.6]) L.push([[x, -1.8, z], [x, 6.0, z], 0.12]);
    for (let y = -1.0; y <= 6; y += 1.0) { for (const z of [-5.2, 5.2]) L.push([[-3.6, y, z], [3.6, y, z], 0.1]); for (const x of [-3.6, 3.6]) L.push([[x, y, -5.2], [x, y, 5.2], 0.1]); }
    beams(rebar, L, 0, { material: steelM }); }

  // ---------------- boats, ship, trains, gulls ----------------
  const boatCols = [0x2f6fb5, 0xd8553f, 0x3f9b6e, 0xf2b632, 0x6c5fb0, 0x2f6fb5, 0xe86a5c, 0x3fa0c8, 0xf6f2e8, 0x2f6fb5];
  const boatsBg = [
    { x: -122, z: 16, h: 1.2, v: 1.0 }, { x: -90, z: 31, h: -0.4, v: 0.8 }, { x: -58, z: 13, h: 0.8, v: 1.0 }, { x: -24, z: 31, h: 2.2, v: 0.8 }, { x: -150, z: 42, h: 1.9, v: 1.0 },
    { x: 90, z: -70, h: -1.2, v: 1.6 }, { x: -60, z: -80, h: 0.4, v: 1.3 }, { x: 160, z: 30, h: 2.8, v: 1.0 }, { x: -200, z: -60, h: 1.0, v: 1.5 }, { x: 20, z: -110, h: -0.8, v: 1.2 },
  ].map((b, n) => ({ ...b, g: fishingBoat(kit, scene, boatCols[n], 5.5 + (n % 3)) }));
  const passBoat = fishingBoat(kit, scene, 0x3f9b6e, 6);
  const gusBoat = fishingBoat(kit, scene, 0x2f6fb5, 4.6);
  const vessel = ship(kit, scene);
  const oTrain = train(kit, scene, 4, [0x7a2e2a, 0xe9dcc0]);
  const nTrain2 = train(kit, scene, 5, [0x2f5fa8, 0xf1ead8]);
  const gulls = [];
  for (let n = 0; n < 16; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.2, 0.32, 0.38], 0xf6f6f2, [0, 0, 0], { center: true }); kit.box(g, [0.3, 0.12, 0.24], 0xf2b632, [0.7, 0, 0], { center: true });
    const wl = []; for (const sd of [1, -1]) { const pv = new THREE.Group(); pv.position.set(0, 0.1, 0.18 * sd); g.add(pv); const w = kit.box(pv, [0.55, 0.05, 1.4], 0xe9e9e4, [0, 0, 0.7 * sd], { center: true }); w.castShadow = false; pv.userData.sd = sd; wl.push(pv); }
    gulls.push({ g, wl, ph: n * 0.83, r: n < 8 ? 14 + (n % 5) * 6 : 6 + (n % 5) * 3.5, y: n < 8 ? 9 + (n % 4) * 4 : 11 + (n % 4) * 2.5, cx: n < 8 ? -70 : -77, cz: n < 8 ? 22 : ZN + 10, v: 0.35 + (n % 3) * 0.08 });
  }

  // ---------------- storm: dark dome, rain, spray ----------------
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 12), new THREE.MeshBasicMaterial({ color: 0x3f4a55, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
  scene.add(dome);
  const rain = new THREE.Group(); scene.add(rain);
  const rainMat = kit.mat(0xe9f2fa, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const drops = []; const rr = rng(77);
  for (let n = 0; n < 260; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.4, 0.04), rainMat); rain.add(m); drops.push({ m, x: (rr() - 0.5) * 24, z: -2 - rr() * 24, ph: rr() }); }
  const spray = []; const rsp = rng(91);
  for (let n = 0; n < 90; n++) { const m = kit.box(scene, [0.6, 0.6, 0.6], 0xf4fbff, [0, 0, 0], { center: true }); m.castShadow = false; spray.push({ m, x: -150 + rsp() * 120, ph: rsp(), h: 3 + rsp() * 5 }); }

  const hookSpray = new THREE.Group(); scene.add(hookSpray);
  const hsd = []; const rh = rng(17);
  for (let n = 0; n < 650; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.8), rainMat); hookSpray.add(m); hsd.push({ m, x: (rh() < 0.5 ? -1 : 1) * (0.8 + rh() * 6), y: -4.5 + rh() * 5, ph: rh() }); }
  const hookGulls = [];
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); hookSpray.add(g);
    kit.box(g, [0.38, 0.32, 1.2], 0xf6f6f2, [0, 0, 0], { center: true }); kit.box(g, [0.24, 0.12, 0.3], 0xf2b632, [0, 0, -0.7], { center: true });
    const wl = []; for (const sd of [1, -1]) { const pv = new THREE.Group(); pv.position.set(0.18 * sd, 0.1, 0); g.add(pv); const w = kit.box(pv, [1.4, 0.05, 0.55], 0xe9e9e4, [0.7 * sd, 0, 0], { center: true }); w.castShadow = false; pv.userData.sd = sd; wl.push(pv); }
    hookGulls.push({ g, wl, x: [-2.6, 2.2, -1.2, 3.0, -3.2, 1.0, 0.2, -1.8, 2.8, -3.6, 1.6, -0.6][n], y: [0.9, 1.6, -0.6, 0.4, 2.0, 1.2, -1.2, 2.4, -0.2, 0.2, 2.6, 1.8][n], ph: n / 12 });
  }
  // ---------------- Gus (gag + ending) ----------------
  const gusYaw = new THREE.Group(); scene.add(gusYaw);
  const gus = kit.pigeon(gusYaw, 1.3);
  const bLimbo = kit.bubble(scene, 'Limbo!', [0, 0, 0], 0.9), bNow = kit.bubble(scene, 'NOW it lifts?!', [0, 0, 0], 1.15);
  const gusEnd = kit.pigeon(scene, 1.9);
  const GT = V(-77, NY + 1.0, ZN - 3.7);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8);

  // ---------------- dimension rods, ghost track ----------------
  const rodMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.4 });
  const rod17 = kit.rod(scene, [-HS + 2, NY, ZN - 6], [-HS + 2, NY + LIFT, ZN - 6], 0.35, 0, { material: rodMat });
  const cap17 = [kit.box(scene, [3, 0.35, 0.35], 0, [-HS + 2, NY, ZN - 6], { material: rodMat, center: true }), kit.box(scene, [3, 0.35, 0.35], 0, [-HS + 2, NY + LIFT, ZN - 6], { material: rodMat, center: true })];
  const rod70 = kit.rod(scene, [-HS, 15.5, ZN - 4.5], [HS, 15.5, ZN - 4.5], 0.4, 0, { material: rodMat });
  const rod3 = kit.rod(scene, [-52, OY, -13.5], [-52, NY, -13.5], 0.45, 0, { material: rodMat });
  const bar3 = [kit.rod(scene, [-52, OY, 2.4], [-52, OY, -13.5], 0.2, 0, { material: rodMat }), kit.rod(scene, [-52, NY, -13.5], [-52, NY, ZN + 3.8], 0.2, 0, { material: rodMat })];
  const ghostMat = kit.mat(0xffd24a, { unique: true, transparent: true, opacity: 0.85, emissive: 0xffb000, emissiveIntensity: 0.6 });
  const ghostTrack = new THREE.Group(); scene.add(ghostTrack);
  for (const z of [-1.15, -2.25]) kit.box(ghostTrack, [260, 0.16, 0.16], 0, [-40, NY + 0.1, ZN + z], { material: ghostMat });
  const glowSeam = kit.box(scene, [0.6, 6, 5], 0xffb000, [0, 2.5, 0], { material: kit.mat(0xffd24a, { unique: true, transparent: true, opacity: 0.8, emissive: 0xffb000, emissiveIntensity: 1 }) });

  // ---------------- labels (HUD-placed in the upper frame) ----------------
  const Lb = (txt, h = 3.6, color) => { const s = kit.label(scene, txt, [0, 0, 0], h, color ? { color } : {}); s.visible = false; return s; };
  const huds = [], hud = (o, a, b, y = 0.58, x = 0) => huds.push({ o, a, b, y, x });
  const lSea = Lb('OPEN SEA', 4.4), lShips = Lb('SHIPS PASS', 3.6, '#ffd27a');
  const lHigh = Lb('HIGH BRIDGE', 4.2), lSteep = Lb('TOO STEEP', 4.6, '#ffd27a');
  const lRamp = Lb('KILOMETRES OF RAMP', 3.0), costs = ['$', '$$', '$$$', '$$$$'].map(c => Lb('COST ' + c, 3.8, '#ffd27a'));
  const lLow = Lb('LOW + MOVING', 4.2, '#ffd27a');
  const l1914 = Lb('1914', 5.4), lLeaves = Lb('TWO LEAVES', 3.6, '#ffd27a');
  const lRock = Lb('ROLLS BACK', 4.2, '#ffd27a');
  const l16 = Lb('16 WORKERS', 4.0), l45 = Lb('≈ 45 MIN', 4.4, '#ffd27a');
  const lSalt = Lb('SALT', 4.6), lCyc = Lb('CYCLONES', 4.2, '#ffd27a');
  const l1964 = Lb('1964', 5.4), lHeld = Lb('SPAN HELD', 3.8, '#ffd27a');
  const lCent = Lb('OVER A CENTURY', 3.4), lWorn = Lb('WORN OUT', 4.0, '#ffd27a');
  const l2km = Lb('≈ 2 km', 4.8), spans = [20, 40, 60, 80, 99].map(v => Lb(`${v} SPANS`, 3.8, '#ffd27a'));
  const l70 = Lb('70+ m SPAN', 4.0), lLevel = Lb('STAYS LEVEL', 3.6, '#ffd27a');
  const l17 = Lb('17 m UP', 4.8), l6 = Lb('< 6 MIN', 4.0, '#ffd27a');
  const lFirst = Lb("INDIA'S FIRST", 4.0), lFirst2 = Lb('VERTICAL LIFT SEA BRIDGE', 2.6, '#ffd27a');
  const lCoat = Lb('LAYERED COATINGS', 3.2), lSteel = Lb('STAINLESS STEEL', 3.2, '#ffd27a');
  const l2025 = Lb('2025', 5.4), l3m = Lb('+3 m', 4.4, '#ffd27a'), l2t = Lb('2 TRACKS', 3.8);
  const title = Lb('PAMBAN BRIDGE', 3.3), sub = Lb('1914 · 2025', 3.2, '#ffd27a');
  hud(lSea, wSea - 0.2, T0(1), 0.62); hud(lShips, wShips - 0.1, T0(1), 0.38);
  hud(lHigh, wHigh - 0.1, T0(2), 0.6);
  hud(lSteep, wGently - 0.3, T0(3), 0.6);
  hud(lRamp, wKm - 0.1, T0(4), 0.64); costs.forEach((o, n) => hud(o, wCost - 0.1 + n * 0.35, n < 3 ? wCost - 0.1 + (n + 1) * 0.35 : T0(4), 0.4));
  hud(lLow, wLow - 0.1, T0(5), 0.6);
  hud(l1914, w1914 - 0.1, T0(6), 0.64); hud(lLeaves, wLeaves - 0.2, T0(6), 0.4);
  hud(lRock, wHeel - 0.1, T0(7), 0.6);
  hud(l16, w16 - 0.1, T0(8), 0.64); hud(l45, w45 - 0.1, T0(8), 0.4);
  hud(lSalt, wSalty - 0.1, T0(9), 0.64); hud(lCyc, wCyc - 0.1, T0(9), 0.4);
  hud(l1964, w1964 - 0.1, T0(10), 0.64); hud(lHeld, wHeld - 0.2, T0(10), 0.4);
  hud(lCent, wCentury - 0.1, T0(11), 0.64); hud(lWorn, wSalt + 0.1, T0(11), 0.4);
  hud(l2km, w2km - 0.1, T0(12), 0.64); spans.forEach((o, n) => hud(o, w99 - 1.0 + n * 0.25, n < 4 ? w99 - 1.0 + (n + 1) * 0.25 : T0(12), 0.4));
  hud(l70, w70 - 0.1, T0(13), 0.64); hud(lLevel, wLifts + 0.3, T0(13), 0.4);
  hud(l17, w17 - 0.1, T0(14), 0.64); hud(l6, w6 - 0.1, T0(14), 0.4);
  hud(lFirst, wFirst - 0.1, T0(15), 0.64); hud(lFirst2, wFirst + 0.2, T0(15), 0.44);
  hud(lCoat, wLayer - 0.1, T0(17), 0.64); hud(lSteel, wSteel - 0.1, T0(17), 0.4);
  hud(l2025, w2025 - 0.1, T0(18), 0.66); hud(l3m, w3m - 0.1, T0(18), 0.44); hud(l2t, wTracks - 0.1, T0(18), 0.25);
  hud(title, T0(18) + 0.3, T0(19), 0.64); hud(sub, T0(18) + 0.8, T0(19), 0.44);

  // ---------------- schedules ----------------
  const leafTh = t => {
    if (t < T0(5)) return 0;
    if (t < T0(6)) return 0.1 * prog(t, wSplit, 0.6, ease.out);
    if (t < T0(7)) return lerp(0.1, 1.18, prog(t, T0(6) + 0.15, D(6) - 0.2, ease.inOut));
    if (t < T0(8)) return lerp(0.04, 0.62, clamp((t - T0(7) - 0.3) / (D(7) - 0.3)));
    if (t < T0(11)) return 0;
    return 1.2;
  };
  const liftH = t => {
    if (t < T0(12)) return 0;
    if (t < T0(13)) return 8 * prog(t, wLifts - 0.6, T1(12) - wLifts + 0.6 + 0.12, ease.linear);
    if (t < T0(14)) return lerp(8, LIFT, prog(t, T0(13), D(13) - 0.4, ease.out));
    if (t < T0(15)) return LIFT;
    if (t < T0(16)) return 6 * prog(t, T0(15) + 2.5, 1.6, ease.inOut);
    if (t < T0(18)) return 0;
    return LIFT * prog(t, T0(18) - 0.2, 1.2, ease.inOut);
  };
  const storm = t => (t >= T0(8) - 0.05 && t < T0(10) + 0.6) ? Math.min(prog(t, T0(8) - 0.05, 0.5), 1 - prog(t, T0(10), 0.6)) : 0;
  const dayHor = new THREE.Color(P.skyHorizon), goldHor = new THREE.Color('#ffe2b8'), stormC = new THREE.Color(0x77818b);
  const gusDur = D(15) + 0.12, gz = t => ZN - 15 + 34 * clamp((t - T0(15)) / gusDur) + 1.2;
  const shipZ = t => {
    if (t >= T0(1) && t < T0(2)) return lerp(-60, 50, (t - T0(1)) / D(1));
    if (t >= T0(0) && t < T0(1)) return lerp(-90, -30, t / D(0));
    if (t >= T0(13) && t < T0(15)) return lerp(-150, 70, (t - T0(13)) / (T0(15) - T0(13)));
    if (t >= T0(18)) return lerp(-110, 40, (t - T0(18)) / (timing.duration - T0(18)));
    return null;
  };

  on(t => {
    const gk = prog(t, T0(18) - 0.2, 1.4);
    setGolden(gk);
    const golden = t >= T0(18);
    sun.target.position.set(golden ? -30 : 0, 0, golden ? -10 : 0);
    const st = storm(t);
    scene.fog.color.copy(dayHor).lerp(goldHor, gk).lerp(stormC, st);
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.4 * st); sun.intensity = 2.6 * (1 - 0.65 * st);
    dome.material.opacity = 0.8 * st; dome.visible = st > 0.001; dome.position.copy(camera.position);

    // sea swell + whitecaps
    const amp = 1 + 2.4 * st;
    for (let i = 0; i < sp.count; i++) { const x = sp.getX(i) + WCX, z = sp.getZ(i) + WCZ; sp.setY(i, waveH(x, z, t, amp)); }
    sp.needsUpdate = true; swellGeo.computeVertexNormals();
    swellMat.color.setHex(st > 0.5 ? 0x3b7f8f : 0x3fa6bb);
    capList.forEach((c, n) => {
      const u = (t * 0.35 + c.ph) % 1, k = Math.sin(u * Math.PI) * (1 + 0.3 * st);
      _E.set(0, c.r, 0); _Q.setFromEuler(_E); _S.set(2.2 * c.s * k + 0.01, 0.08, 0.7 * c.s * k + 0.01);
      _P.set(c.x + u * 6, waveH(c.x, c.z, t, amp) + 0.12, c.z); _M.compose(_P, _Q, _S); caps.setMatrixAt(n, _M);
    });
    caps.instanceMatrix.needsUpdate = true;

    // naive concept
    const sink = prog(t, T0(4) + 0.3, 1.4, ease.in);
    naive.visible = t >= T0(1) && t < T0(5);
    naive.position.y = -36 * sink;
    npiers.forEach((m, n) => { const k = t < T0(2) ? prog(t, T0(1) + 0.1 + n * 0.25, 0.7, ease.out) : 1; m.scale.y = Math.max(0.01, k); });
    const dk = t < T0(2) ? prog(t, wHigh - 0.3, 0.8, ease.out) : 1;
    ndeck.visible = dk > 0.01; ndeck.position.x = -170 * (1 - dk);
    steep.visible = t >= T0(2) && t < T0(3); steepPiers.forEach(m => (m.visible = steep.visible));
    const rk = t >= T0(3) ? prog(t, T0(3) + 0.2, wCost + 1.0 - T0(3), ease.inOut) : 0;
    ramps.forEach(r => { r.g.visible = rk > 0.002; r.m.scale.x = Math.sign(r.m.scale.x || 1) * Math.max(0.01, RL * rk); r.pm.count = Math.floor(r.n * rk); });
    nTrain.g.visible = t >= T0(2) && t < T0(3);
    if (nTrain.g.visible) {
      const u = (t - T0(2)) / D(2), s = u < 0.55 ? lerp(34, 20, ease.out(u / 0.55)) : lerp(20, 44, ease.in((u - 0.55) / 0.45));
      nTrain.g.position.set(80 + s * Math.cos(steepA), 27.6 - s * Math.sin(steepA) + 0.05, 0); nTrain.g.rotation.set(0, Math.PI, steepA);
      nTrain.g.position.y += Math.sin(t * 40) * 0.05;
    }

    // old bridge
    old.visible = t >= T0(4) + 0.3;
    old.position.y = -7 * (1 - prog(t, T0(4) + 0.3, 1.4, ease.out));
    setLeaves(leafTh(t));
    const glow = t >= wMove - 0.2 && t < T0(6) ? 0.5 + 0.5 * Math.sin((t - wMove) * 9) : 0;
    leafMat.emissive.setHex(0xff8a2b); leafMat.emissiveIntensity = glow * 0.6;
    glowSeam.visible = t >= wSplit - 0.1 && t < T0(6); glowSeam.material.opacity = 0.5 + 0.4 * Math.sin(t * 14); glowSeam.position.y = 2 + leafTh(t) * 10;
    crankG.visible = t >= T0(7) && t < T0(8);
    wheels.forEach((w, n) => (w.rotation.z = -(t - T0(7)) * 5 - n));
    workers.forEach(w => { w.p.rotation.z = 0.35 * Math.sin((t - T0(7)) * 5 + w.ph); w.p.position.y = 4.2 + Math.abs(Math.sin((t - T0(7)) * 5 + w.ph)) * 0.15; });
    // girders: rust (S8), fall (S9), fly back (S10)
    const fall0 = wGird - 0.4;
    oldSegs.forEach(sg => {
      const near = sg.xc < -30 && sg.xc > -330;
      const tf = fall0 + clamp((-sg.xc - 50) / 280) * 2.4 + sg.d * 0.2;
      const tb = wRebuilt - 0.2 + clamp((-sg.xc - 50) / 280) * 1.0;
      let y = 0, rz = 0, rx = 0;
      if (near && t >= tf && t < tb + 0.7) {
        const f = clamp((t - tf) / 1.1), back = prog(t, tb, 0.7, ease.out);
        y = (-9 * f * f) * (1 - back); rz = (sg.d - 0.5) * 0.9 * f * (1 - back); rx = 0.6 * f * (1 - back) * (sg.d > 0.5 ? 1 : -1);
      }
      sg.g.position.y = y; sg.g.rotation.set(rx, 0, rz);
      sg.rust.forEach((m, k) => { const a = t >= T0(8) && t < T0(10) ? wSalty + sg.d * 1.4 + k * 0.3 : wSalt - 0.2 + sg.d * 1.0 + k * 0.2; const vis = t >= T0(8) && t >= a && near; kit.popScale(m, vis ? prog(t, a, 0.35, ease.back) : 0); });
    });
    const rustK = t >= T0(10) ? prog(t, wSalt - 0.3, 1.4) : 0;
    girderMat.color.setHex(0x4a5058).lerp(new THREE.Color(0x8a4a2a), rustK);

    // new bridge: piers march, decks land (S11), towers rise (S12)
    nb.visible = t >= T0(11);
    const bt = clamp((t - T0(11) - 0.2) / (D(11) - 0.6));
    newPiers.forEach(p => { const order = clamp((p.x + 330) / 630), k = t >= T0(12) ? 1 : prog(t, T0(11) + 0.2 + order * (D(11) - 1.2), 0.5, ease.back); p.g.scale.y = Math.max(0.01, k); p.g.visible = k > 0.01; });
    newDecks.forEach(d => { const order = clamp((d.xc + 330) / 630), a = T0(11) + 0.5 + order * (D(11) - 1.2), k = t >= T0(12) ? 1 : prog(t, a, 0.5, ease.out); d.g.visible = k > 0.01; d.g.position.y = 6 * (1 - k); });
    farNew.visible = t >= T0(12) || bt > 0.98;
    const tk = t >= T0(12) ? prog(t, T0(12) + 0.1, 1.2, ease.out) : 0;
    towers.forEach(g => { g.scale.y = Math.max(0.01, tk); g.visible = tk > 0.01; });
    const showSpan = t >= T0(12);
    span.visible = showSpan; tpiers.forEach(m => (m.visible = t >= T0(11)));
    const lh = liftH(t);
    span.position.y = lh;
    cws.forEach(c => { c.m.visible = tk > 0.98; c.m.position.y = TTOP - 6 - lh; });
    sheaves.forEach(s => { s.m.visible = tk > 0.98; s.m.rotation.y = s.s * lh / 1.3; });
    cables.forEach(c => { const v = tk > 0.98; c.a.visible = c.b.visible = v; if (v) { aimRod(c.a, [c.s * HS, 14 + lh, ZN + c.dz * 0.8], [c.s * (TX - 1.3), TTOP + 1.6, ZN + c.dz * 0.8]); aimRod(c.b, [c.s * (TX + 1.3), TTOP + 1.6, ZN + c.dz], [c.s * (TX + 1.3), TTOP - 2 - lh, ZN + c.dz]); } });
    // coatings + rebar (S16)
    coats.forEach((m, k) => { const a = T0(16) + 0.5 + k * 0.45; const vis = t >= T0(16) && t < T0(17); kit.popScale(m, vis && t >= a ? prog(t, a, 0.35, ease.back) : 0); });
    const xr = t >= T0(16) && t < T0(17) ? prog(t, wSteel - 0.4, 0.5) : 0;
    tpierMat.opacity = 1 - 0.75 * xr; tpierMat.depthWrite = xr < 0.05; rebar.visible = xr > 0.02;

    // dimension rods + ghost track
    const k17 = t >= T0(13) && t < T0(14) ? prog(t, w17 - 0.3, 0.6, ease.out) : 0;
    kit.growRod(rod17, k17); cap17[0].visible = k17 > 0; cap17[1].visible = k17 > 0.98;
    const k70 = t >= T0(12) && t < T0(13) ? prog(t, w70 - 0.3, 0.6, ease.out) : 0;
    rod70.position.y = 15.5 + lh; kit.growRod(rod70, k70);
    const k3 = t >= T0(17) && t < T0(18) ? prog(t, w3m - 0.3, 0.5, ease.out) : 0;
    kit.growRod(rod3, k3); bar3.forEach(b => kit.growRod(b, k3));
    ghostTrack.visible = t >= wTracks - 0.2 && t < T0(18); if (ghostTrack.visible) ghostMat.opacity = 0.5 + 0.4 * Math.sin(t * 10);

    // boats bob and drift
    const bob = (g, x, z, h) => { g.position.set(x, waveH(x, z, t, amp) * 0.8 + 0.2, z); g.rotation.set(Math.sin(t * 1.3 + x) * 0.06 * amp, h, Math.sin(t * 1.7 + z) * 0.08 * amp); if (g.userData.flag) g.userData.flag.rotation.y = Math.sin(t * 9 + x) * 0.5; };
    boatsBg.forEach(b => { const d = t * b.v; bob(b.g, b.x + Math.sin(b.h) * d, b.z + Math.cos(b.h) * d, b.h); b.g.visible = !(t >= T0(8) && t < T0(10)); });
    passBoat.visible = t >= T0(6) && t < T0(7);
    if (passBoat.visible) bob(passBoat, 0, lerp(46, -40, (t - T0(6)) / D(6)), Math.PI);
    gusBoat.visible = t >= T0(15) && t < T0(16);
    if (gusBoat.visible) { bob(gusBoat, 8, gz(t) - 1.2, 0); gusBoat.rotation.set(0, 0, 0); gusBoat.position.y = 0.2 + waveH(8, gz(t), t) * 0.3; }
    const szv = shipZ(t); vessel.visible = szv !== null;
    if (vessel.visible) { const x = (t < T0(2)) ? 0 : (t >= T0(18) ? 6 : 2); vessel.position.set(x, waveH(x, szv, t) * 0.25 + 0.1, szv); vessel.rotation.set(0, 0, Math.sin(t * 0.9) * 0.015); }

    // trains
    oTrain.g.visible = t >= T0(10) && t < T0(11);
    if (oTrain.g.visible) { const x = lerp(-125, 10, (t - T0(10)) / D(10)); oTrain.g.position.set(x, OY - 0.05, 0); oTrain.g.rotation.set(0, 0, 0); }
    nTrain2.g.visible = t >= T0(17) && t < T0(18);
    if (nTrain2.g.visible) { const x = lerp(-95, 15, (t - T0(17)) / D(17)); nTrain2.g.position.set(x, NY + 0.32, ZN + 1.7); }

    // gulls circle
    gulls.forEach(g => { g.g.visible = t < T0(8) || t >= T0(10); const a = t * g.v + g.ph; g.g.position.set(g.cx + Math.cos(a) * g.r, g.y + Math.sin(t * 1.3 + g.ph) * 1.2, g.cz + Math.sin(a) * g.r * 0.6); g.g.rotation.y = -a - Math.PI / 2; g.wl.forEach(w => (w.rotation.x = w.userData.sd * Math.sin(t * 8 + g.ph * 5) * 0.7)); });

    // storm spray over the old deck
    spray.forEach(s => { const on = st > 0.3 && t < T0(9); s.m.visible = on; if (on) { const u = (t * 0.9 + s.ph) % 1; s.m.position.set(s.x + u * 4, OY - 2 + s.h * Math.sin(u * Math.PI), 2.5 - u * 5); s.m.scale.setScalar(0.4 + u * 1.6); } });
    rain.visible = st > 0.2;

    // Gus limbo (S15)
    const gOn = t >= T0(15) && t < T0(16);
    gusYaw.visible = gOn;
    if (gOn) {
      const tt = t - T0(15), z = gz(t);
      gusYaw.position.set(8, gusBoat.position.y + 4.6 + 0.12, z); gusYaw.rotation.y = -Math.PI / 2;
      const lean = 1.48 * prog(tt, 0.55, 0.45, ease.out) * (1 - prog(tt, 2.25, 0.3, ease.back));
      gus.rotation.z = lean + (lean > 1 ? Math.sin(t * 7) * 0.05 : 0);
      gus.position.x = -0.25 * lean;
      gus.userData.flap(t, tt < 0.5 || tt > 2.9);
      if (tt > 2.6) gusYaw.rotation.y = -Math.PI / 2 + Math.min(1, (tt - 2.6) * 3) * 2.6;
    }
    showAt(bLimbo, t, T0(15) + 0.3, T0(15) + 1.9); if (bLimbo.visible) bLimbo.position.set(8.6, gusYaw.position.y + 2.2, gz(t) + 0.3);
    showAt(bNow, t, T0(15) + 2.7, T0(16)); if (bNow.visible) bNow.position.set(8.6, gusYaw.position.y + 2.3, gz(t) + 0.3);

    // final Gus on the parapet
    gusEnd.visible = t >= T0(18) + 1.2;
    if (gusEnd.visible) {
      const k = prog(t, T0(18) + 1.2, 1.4, ease.out);
      gusEnd.position.set(GT.x + lerp(20, 0, k), GT.y + lerp(14, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 6)) * 0.1 : 0), GT.z + lerp(-12, 0, k));
      gusEnd.rotation.y = lerp(-1.5, 0.75, k) + (k > 0.98 ? Math.sin(t * 2.2) * 0.15 : 0);
      gusEnd.userData.flap(t, k < 0.98 || (t > T0(19) && t < T0(19) + 0.9) || (t > T0(19) + 1.2 && t < T0(19) + 2.1) || (t > T0(19) + 2.4 && t < T0(19) + 3.1));
      if (k > 0.98) gusEnd.position.y += Math.max(0, Math.sin((t - T0(19)) * 2.6)) * 0.4;
    }
    showAt(nextB, t, T0(19) + 0.4, 1e9);
    huds.forEach(h => showAt(h.o, t, h.a, h.b));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const B = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  dir.follow(0, (t, u) => { const d = ease.out(clamp(t / 1.1)), x = lerp(-178, -35, u * 0.85 + ease.out(u) * 0.15), bob = d * Math.sin(t * 7) * 0.9; return { pos: [x, lerp(48, 2.3, d) + bob, lerp(40, 22, d)], look: [x + lerp(22, 60, d), lerp(0, 1.5, d) + Math.sin(t * 7 + 0.8) * 2.2 * d, lerp(22, 14, d) + 30 * Math.sin(t * 4.6) * d] }; }, 58)        // S0 dive to the sea, skim past boats
    .follow(T0(1), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-70, -14, k), lerp(2.5, 7, k), lerp(40, 22, k)], look: [lerp(-20, 0, k), lerp(8, 18, k), 0] }; })                                        // S1 high bridge rises, ship under
    .follow(T0(2), (t, u) => {                                                                                                                                                                                      // S2-S3 steep ramp, then the long ramps
      const k = sm(0.47, 1, u), u2 = clamp(u * 2.1), tp = nTrain.g.position, a = [tp.x + lerp(-16, 18, u2), tp.y + lerp(10, 6, u2), lerp(22, 12, u2)], b = [lerp(50, 30, k), lerp(46, 80, k), lerp(46, 70, k)];
      const la = [tp.x - 4, tp.y + 1, 0], lb = [lerp(600, 1600, k), 0, 0];
      return { pos: B(a, b, k), look: B(la, lb, k) };
    })
    .follow(T0(4), (t, u) => { const a = lerp(-0.25, 1.25, u), r = lerp(46, 38, u); return { pos: [Math.sin(a) * r, lerp(14, 7, u), Math.cos(a) * r], look: [0, lerp(14, 4, u), 0] }; })                              // S4 sink to low, span glows
    .follow(T0(5), (t, u) => { const k = ease.inOut(u) * 0.5 + u * 0.5; return { pos: [lerp(-150, -55, k), 5.8, 5.5], look: [lerp(-120, -10, k), 4.2, -1] }; })                                         // S5 along the 1914 girders
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-27, -20, k), lerp(4.5, 9, k), lerp(11, 16, k)], look: [lerp(-36, -24, k), lerp(3, 12, k), 0] }; })                                             // S6 the rolling heel
    .follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-30, -45, k), lerp(7.8, 6.6, k), lerp(11.5, 8.5, k)], look: [lerp(-37, -41, k), 5.0, 3.8] }; })                                              // S7 crank crew
    .follow(T0(8), (t, u) => {                                                                                                                                                                                       // S8-S9 storm, girders fall
      const k = sm(0.38, 0.55, u), q = Math.sin(t * 31) * 0.25 * (1 - k * 0.5);
      const a = [lerp(-170, -130, u * 2), 6.5 + q, 6.5], b = [lerp(-36, -46, u), lerp(8, 10, u), lerp(20, 25, u)];
      const la = [lerp(-110, -70, u * 2), 4.5, 0], lb = [lerp(-105, -115, u), 1.5, 0];
      return { pos: B(a, b, k), look: B(la, lb, k) };
    })
    .follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-175, -120, k), lerp(8, 10, k), lerp(17, 15, k)], look: [lerp(-110, -40, k), 4.5, 0] }; })                                                     // S10 rebuilt, train, rust
    .follow(T0(11), (t, u) => { const k = ease.inOut(u) * 0.7 + u * 0.3; return { pos: [lerp(-260, -90, k), lerp(4.0, 8.5, k), -18], look: [lerp(-215, -30, k), 4.5, ZN + 1] }; })                                              // S11 new piers march
    .follow(T0(12), (t, u) => {                                                                                                                                                                                      // S12-S13 span rises; up to the tower top
      const k = sm(0.5, 0.75, u);
      const a = [lerp(-28, -6, u * 2), lerp(2.6, 4, u * 2), lerp(-64, -56, u * 2)], b = [lerp(-74, -66, u), lerp(40, 34, u), lerp(-58, -52, u)];
      const la = [0, lerp(12, 18, u), ZN], lb = [-TX, lerp(24, 18, u), ZN];
      return { pos: B(a, b, k), look: B(la, lb, k) };
    })
    .follow(T0(14), (t, u) => { const sz = shipZ(t) ?? 0; return { pos: [lerp(22, 18, u), lerp(17, 21, u), sz - 30], look: [0, lerp(17, 20, u), sz + 6] }; })                                                   // S14 ride along the ship under the span
    .follow(T0(15), (t, u) => { const z = gz(t); const k = sm(0.62, 1, u); return { pos: [lerp(14.8, 18.5, k), lerp(5.5, 7, k), z + lerp(1.2, -1, k)], look: [8, lerp(5.7, 7.5, k), z + lerp(0.3, -5, k)] }; }, 54)                                                                             // S15 Gus limbo
    .follow(T0(16), (t, u) => { const k = prog(t, wSteel - 0.6, 0.9, ease.inOut); return { pos: [lerp(-20 - 3 * u, -33, k), lerp(4.6, 3.4, k), lerp(ZN - 9, ZN - 17, k)], look: [lerp(-24 - 2 * u, -40, k), lerp(6.4, 2.4, k), lerp(ZN - 3.7, ZN, k)] }; })     // S16 coatings, rebar
    .follow(T0(17), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-92, -72, k), lerp(13, 15, k), lerp(16, 12, k)], look: [lerp(-46, -30, k), 6, -14] }; })                                                          // S17 train on the new bridge, +3 m
    .add({ t0: T0(18), orbit: { center: [0, 8, -14], radius: 85, radius2: 65, height: 16, height2: 11, a0: 0.2, a1: 1.25, lookY: 8 }, push: 0, drift: 0 })                                                          // S18 golden reveal
    .follow(T0(19), (t, u) => {                                                                                                                                                                                      // S19 Gus CTA
      const d = lerp(17, 15.5, u), a = lerp(Math.PI + 0.75, Math.PI - 0.05, u), c = new THREE.Vector3(GT.x, GT.y + 1.15, GT.z);
      return { pos: [c.x + Math.sin(a) * d, c.y + 0.6, c.z + Math.cos(a) * d], look: [c.x, c.y + 0.31 * d, c.z] };
    });
  { const ap = dir.apply; dir.apply = t => { const i = ap(t); if (t < T0(1)) camera.rotateZ(0.3 * Math.sin(t * 4.6 + 0.9) * clamp(0.4 + t)); return i; }; }
  dir.punch([wSea, wHigh, wGently, wCost, wMove, w1914, wHeel, w16, w45, wCyc, w1964, wHeld, wCentury, w2km, w99, w70, w17, w6, wFirst, wLimbo, wLayer, w2025, w3m, T0(18) + 0.3].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wSea, wShips, wHigh, wGently, wKm, wCost, wLow, w1914, wLeaves, wHeel, w16, w45, wSalty, wCyc, w1964, wHeld, wCentury, w2km, w99, w70, w17, w6, wFirst, wLayer, wSteel, w2025, w3m, wTracks, T0(18) + 0.3, T0(19) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 1.6, type: 'thud' }, { t: wGird + 0.6, type: 'thud' }, { t: wRebuilt + 0.6, type: 'ding' }, { t: T0(12) + 1.3, type: 'thud' }, { t: T0(15) + 2.3, type: 'ding' }, { t: wSteel, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // HUD placement: labels ride in front of the camera in the upper frame; rain follows the camera; Next? beside final Gus.
  const fwd = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  const place = t => {
    dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
    up.setFromMatrixColumn(camera.matrixWorld, 1); right.setFromMatrixColumn(camera.matrixWorld, 0);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanV = tanH * 16 / 9, Dd = 40;
    huds.forEach(h => { if (!h.o.visible) return; h.o.position.copy(camera.position).addScaledVector(fwd, Dd).addScaledVector(up, h.y * Dd * tanV).addScaledVector(right, h.x * Dd * tanH); });
    if (nextB.visible) nextB.position.copy(gusEnd.position).add(new THREE.Vector3(0, 2.6, 0)).addScaledVector(right, 1.6);
    hookSpray.visible = t < T0(1);
    if (hookSpray.visible) { hookSpray.position.copy(camera.position); hookSpray.quaternion.copy(camera.quaternion); hsd.forEach(d => { const u = (t * 2.4 + d.ph) % 1; d.m.position.set(d.x * (0.3 + u), d.y + 1.2 * Math.sin(u * Math.PI), -24 + 21.5 * u); }); hookGulls.forEach(g => { const u = (t * 0.55 + g.ph) % 1; g.g.position.set(g.x * (0.6 + 0.6 * u), g.y + Math.sin(t * 3 + g.ph * 6) * 0.3, -26 + 27 * u); g.g.rotation.set(0, Math.PI, Math.sin(t * 2 + g.ph * 9) * 0.3); g.wl.forEach(w => (w.rotation.z = w.userData.sd * Math.sin(t * 11 + g.ph * 7) * 0.8)); }); }
    if (rain.visible) {
      rain.position.copy(camera.position); rain.quaternion.copy(camera.quaternion);
      drops.forEach(d => { const u = (t * 2.2 + d.ph) % 1; d.m.position.set(d.x * (0.4 + 0.6 * (-d.z / 24)), 9 - 18 * u, d.z); d.m.rotation.z = 0.3; });
    }
  };
  return { director: dir, update: t => { updaters.forEach(f => f(t)); place(t); }, sfx };
}
