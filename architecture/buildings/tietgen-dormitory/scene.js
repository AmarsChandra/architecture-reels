// Tietgen Dormitory (Copenhagen, 2006): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Story: hundreds of students, how do you make them neighbours? A long corridor slab bends into a ring of seven storeys;
// private rooms face the city, shared kitchens face the courtyard as boxes sticking out by different amounts;
// five ground-level gaps link street and courtyard.
import { instBoxes, withFollow, placeHud, local, headPivot, boxUV, bike } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  renderer.localClippingEnabled = true;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xb8323a, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const col = new THREE.Color(), col2 = new THREE.Color();
  const r0 = rng(2006);
  const _o = new THREE.Object3D();

  // ---------------- ground, roads, city ----------------
  const VZ = -100, VH = 8;
  const PX = 125, PZ = 80;                                   // plot half-size; roads run just outside it
  kit.box(scene, [2400, 0.1, 2400], 0x9a9c96, [0, -0.3, 0]);
  const grassTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const rr = rng(77);
    g.fillStyle = '#8fb86a'; g.fillRect(0, 0, 256, 256);
    for (let n = 0; n < 60; n++) { g.fillStyle = rr() < 0.5 ? 'rgba(70,110,50,0.35)' : 'rgba(190,215,140,0.35)'; g.beginPath(); g.arc(rr() * 256, rr() * 256, 10 + rr() * 30, 0, 7); g.fill(); }
    for (let n = 0; n < 900; n++) { g.fillStyle = rr() < 0.5 ? 'rgba(50,90,40,0.6)' : 'rgba(220,235,170,0.5)'; g.fillRect(rr() * 256, rr() * 256, 2 + rr() * 3, 2 + rr() * 3); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const grassMat = repeat => { const t = grassTex.clone(); t.needsUpdate = true; t.repeat.set(repeat, repeat); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }); };
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * PX - 4, 2 * PZ - 4), grassMat(16)); m.material.map.repeat.set((2 * PX) / 12, (2 * PZ) / 12); m.rotation.x = -Math.PI / 2; m.position.y = 0.03; m.receiveShadow = true; scene.add(m); }
  // roads around the plot (with lane dashes) and pavements
  const roadM = kit.mat(0x4f5357), dashes = [], walks = [];
  for (const z of [-PZ - 7, PZ + 7]) { kit.box(scene, [1200, 0.06, 10], 0, [0, 0, z], { material: roadM }); for (let x = -600; x < 600; x += 6) dashes.push({ p: [x, 0.08, z], s: [3, 0.02, 0.18] }); walks.push({ p: [0, 0.07, z + (z < 0 ? 6.5 : -6.5)], s: [1200, 0.14, 3] }, { p: [0, 0.07, z + (z < 0 ? -6.5 : 6.5)], s: [1200, 0.14, 3] }); }
  for (const x of [-PX - 7, PX + 7]) { kit.box(scene, [10, 0.06, 1200], 0, [x, 0, 0], { material: roadM }); for (let z = -600; z < 600; z += 6) dashes.push({ p: [x, 0.08, z], s: [0.18, 0.02, 3] }); }
  instBoxes(scene, kit.mat(0xf2f0e6), dashes, false); instBoxes(scene, kit.mat(0xc9c4b8), walks, false);
  // bike lane (blue) on the south road
  kit.box(scene, [1200, 0.07, 2.0], 0x5d8fc4, [0, 0, -PZ - 1.2]);
  // city blocks with window textures
  const winTex = (base, seed) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const rr = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = rr() < 0.25 ? '#e9d9a8' : '#2f3c48'; g.fillRect(x * 32 + 7, y * 32 + 8, 18, 16); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const cityMats = ['#c9c3b6', '#a9b2b8', '#d8cfc0', '#8f9aa3', '#b8a48c'].map((b, i) => new THREE.MeshStandardMaterial({ map: winTex(b, 11 + i), roughness: 0.9 }));
  const solids = [];   // [x0,x1,z0,z1,h] for camera checks
  const cityR = rng(31);
  const addBlock = (x, z, w, d, h) => { const m = new THREE.Mesh(boxUV(w, h, d, 3.2), cityMats[Math.floor(cityR() * cityMats.length)]); m.position.set(x, h / 2, z); m.castShadow = m.receiveShadow = true; scene.add(m); solids.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h]); };
  for (let x = -420; x < 420; x += 34) for (let z = -420; z < 420; z += 34) {
    const cx = x + 17, cz = z + 17;
    if (Math.abs(cx) < PX + 30 && Math.abs(cz) < PZ + 30) continue;
    if (Math.abs(cz - VZ) < 14) continue;                 // metro viaduct corridor (south)
    if (cityR() < 0.12) continue;
    const far = Math.max(Math.abs(cx) - PX, Math.abs(cz) - PZ);
    addBlock(cx, cz, 18 + cityR() * 10, 16 + cityR() * 12, 12 + cityR() * (far < 80 ? 16 : 26));
  }
  // elevated metro: viaduct + moving train, along z = -112

  kit.box(scene, [1200, 1.0, 7], 0xd6d3cc, [0, VH - 1, VZ]);
  { const piers = []; for (let x = -600; x < 600; x += 30) piers.push({ p: [x, (VH - 1) / 2, VZ], s: [1.6, VH - 1, 2.4] }); instBoxes(scene, kit.mat(0xc4c0b8), piers); }
  const train = new THREE.Group(); scene.add(train);
  for (let c = 0; c < 3; c++) { kit.box(train, [12.6, 3.0, 2.8], 0xe9ecef, [c * 13.2, 0, 0]); kit.box(train, [12.0, 0.9, 2.9], 0x2d3b48, [c * 13.2, 1.5, 0]); kit.box(train, [12.7, 0.3, 2.9], 0xc23b3b, [c * 13.2, 0.4, 0]); }
  on(t => train.position.set(-600 + ((640 + 25 * t) % 1200), VH, VZ));
  // cars + cyclists on the south road
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), x0: n * 80, v: n % 2 ? 11 : -12 });
  on(t => cars.forEach(m => { const x = -560 + (((m.x0 + m.v * t) % 1120) + 1120) % 1120; m.c.position.set(x, 0, m.v > 0 ? -PZ - 4.6 : -PZ - 9.4); m.c.rotation.y = m.v > 0 ? 0 : Math.PI; }));
  const roadBikes = [];
  for (let n = 0; n < 12; n++) roadBikes.push({ b: bike(kit, scene, CLOTH[(n + 3) % 8], CLOTH[n % 8]), x0: n * 23 + (n % 3) * 5, v: -(5.5 + (n % 3) * 0.8), z: -PZ - 1.2 + (n % 2 ? 0.45 : -0.45) });
  on(t => roadBikes.forEach(r => { const x = -300 + (((r.x0 + r.v * t) % 600) + 600) % 600; r.b.position.set(x, 0.07, r.z); r.b.rotation.y = Math.PI; r.b.userData.wheels.forEach(w => (w.rotation.z = t * 9)); }));
  // street trees along the south pavement (outside the plot) + pedestrians
  const treePos = [];
  for (let x = -330; x < 330; x += 13) { if (Math.abs(x) < 4) continue; treePos.push([x, -PZ - 13]); }
  for (let x = -110; x <= 110; x += 22) treePos.push([x, PZ - 6]);
  const trees = treePos.map(([x, z]) => kit.tree(scene, [x, 0, z], 1.5 + r0() * 0.5));
  const walkersS = [];
  for (let n = 0; n < 16; n++) walkersS.push({ p: local(kit, scene, [0, 0, 0], CLOTH[n % 8]), x0: n * 31, v: n % 2 ? 1.3 : -1.4, z: -PZ - 14 + (n % 2) * 1.2 });
  on(t => walkersS.forEach(w => { const x = -250 + (((w.x0 + w.v * t) % 500) + 500) % 500; w.p.position.set(x, 0.14 + Math.abs(Math.sin(t * 8 + w.x0)) * 0.05, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }));

  // ---------------- the ring (bends from a straight slab) ----------------
  const Rm = 36, NSEG = 75, Ls = 2 * Math.PI * Rm / NSEG, FH = 3.2, NF = 7, HTOP = NF * FH;
  const NSEC = 5, PER = NSEG / NSEC;
  const isGap = j => j % PER === 0;
  const sOf = j => (j + 0.5 - NSEG / 2) * Ls;
  let Kb = 1;                                                // bend 0 = straight slab, 1 = ring
  const frame = (s, n, k) => {
    if (k < 1e-4) return [s, -Rm + n, 0];
    const rho = Rm / k, th = s / rho;
    return [(rho - n) * Math.sin(th), rho - (rho - n) * Math.cos(th) - Rm, -th];
  };
  // world polar helpers for the finished ring
  const ringPt = (s, n, y) => { const th = s / Rm; return V3((Rm - n) * Math.sin(th), y, -(Rm - n) * Math.cos(th)); };
  const clipA = new THREE.Plane(V3(0, 0, 1), 1e5), clipB = new THREE.Plane(V3(0, 0, 1), 1e5);
  const CM = (c, o = {}) => { const m = o.basic ? new THREE.MeshBasicMaterial({ color: c }) : kit.mat(c, { unique: true, ...o }); m.clippingPlanes = [clipA, clipB]; m.clipIntersection = true; m.clipShadows = true; return m; };
  const ring = new THREE.Group(); scene.add(ring);
  // element lists: {s, n, y, L, h, dn, ds?}
  const mkList = () => [];
  const E = { slab: mkList(), outer: mkList(), win: mkList(), inner: mkList(), corr: mkList(), part: mkList(), bed: mkList(), desk: mkList(), table: mkList(), gapSide: mkList(), screen: mkList() };
  const KIT_J = [4, 10];
  for (let j = 0; j < NSEG; j++) {
    const s = sOf(j), gap = isGap(j);
    for (let f = 0; f <= NF; f++) E.slab.push({ s, n: 0, y: f * FH, L: Ls + 0.02, h: f === NF ? 0.6 : 0.3, dn: 8.6, f });
    for (let f = 0; f < NF; f++) {
      if (gap && f === 0) { E.gapSide.push({ s: s - Ls / 2 + 0.15, n: 0, y: 0, L: 0.3, h: FH, dn: 8.2 }, { s: s + Ls / 2 - 0.15, n: 0, y: 0, L: 0.3, h: FH, dn: 8.2 }); continue; }
      const y = f * FH + 0.3, h = FH - 0.3;
      E.outer.push({ s, n: -3.85, y, L: Ls + 0.02, h, dn: 0.3, f, j });
      E.win.push({ s: s - 0.3, n: -4.05, y: y + 0.55, L: 1.6, h: 1.9, dn: 0.1, f, j });
      E.screen.push({ s: s + 0.5, n: -4.22, y: y + 0.4, L: 1.3, h: 2.2, dn: 0.08, f, j });
      E.inner.push({ s, n: 4, y, L: Ls + 0.02, h, dn: 0.12, f, j });
      E.corr.push({ s, n: 1, y, L: Ls, h, dn: 0.2 });
      E.part.push({ s: s + Ls / 2 - 0.08, n: -1.5, y, L: 0.16, h, dn: 5 });
      if (f > 0 && !gap) { E.bed.push({ s: s - 0.75, n: -2.7, y, L: 1.0, h: 0.5, dn: 2.0, f, j }); E.desk.push({ s: s + 0.6, n: -0.1, y, L: 1.2, h: 0.75, dn: 0.6, f, j }); }
      if (f > 0 && KIT_J.includes(j % PER)) E.table.push({ s, n: 2.6, y, L: 2.2, h: 0.75, dn: 1.0, f, j });
    }
  }
  const IM = (list, mat, cast = true) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, list.length); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; ring.add(m); m.userData.list = list; return m; };
  const FACADE0 = 0xd9d4ca, TOMBAC = 0xb07a45;
  const M = {
    slab: IM(E.slab, CM(0xcfcac0)), outer: IM(E.outer, CM(0xffffff)), win: IM(E.win, CM(0xffffff, { basic: true }), false), inner: IM(E.inner, CM(0x6a8496, { roughness: 0.3 })),
    corr: IM(E.corr, CM(0xe8e2d6)), part: IM(E.part, CM(0xe8e2d6)), bed: IM(E.bed, CM(0xffffff, { basic: true }), false), desk: IM(E.desk, CM(0xb98a55), false),
    table: IM(E.table, CM(0xffffff, { basic: true }), false), gapSide: IM(E.gapSide, CM(0xcfcac0)), screen: IM(E.screen, CM(0xb8864f)),
  };
  const poseEl = (m, k, extra) => { m.userData.list.forEach((e, i) => {
    const sh = extra ? extra(e, i) : null; const ds = sh?.ds || 0, sc = sh?.sc ?? 1;
    const [x, z, a] = frame(e.s + ds, e.n, k);
    _o.position.set(x, e.y + e.h / 2, z); _o.rotation.set(0, a, 0);
    _o.scale.set(Math.max(0.01, e.L * (1 - e.n * k / Rm)) * sc, e.h * sc, e.dn * sc); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
    m.instanceMatrix.needsUpdate = true; };
  let lastK = -1;
  const poseRing = () => { if (Math.abs(Kb - lastK) < 1e-4) return; lastK = Kb; ['slab', 'outer', 'win', 'inner', 'corr', 'bed', 'desk', 'table', 'gapSide'].forEach(k => poseEl(M[k], Kb)); };
  // ground floor of each gap: one solid block that sinks away at S12
  const gapBlocks = [];
  for (let j = 0; j < NSEG; j++) if (isGap(j)) { const th = sOf(j) / Rm; gapBlocks.push({ j, s: sOf(j), th }); }
  const gapMesh = IM(gapBlocks.map(g => ({ s: g.s, n: 0, y: 0.3, L: Ls + 0.02, h: FH - 0.3, dn: 8.0 })), CM(FACADE0));
  const gapWin = IM(gapBlocks.map(g => ({ s: g.s - 0.3, n: -4.05, y: 0.85, L: 1.6, h: 1.9, dn: 0.1 })), CM(0x2d3b48, { basic: true }), false);
  let gapDrop = 0;
  const poseGaps = () => { [gapMesh, gapWin].forEach(m => poseEl(m, Kb, () => null)); if (gapDrop > 0) [gapMesh, gapWin].forEach(m => { m.userData.list.forEach((e, i) => { m.getMatrixAt(i, _o.matrix); _o.matrix.decompose(_o.position, _o.quaternion, _o.scale); _o.position.y -= gapDrop * (FH + 0.5); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); }); m.instanceMatrix.needsUpdate = true; }); };

  // ---------------- kitchen boxes (cantilever into the courtyard) ----------------
  const kr = rng(12);
  const BENCH = V3(-9.5, 0, 12.5);
  const KB = [];  // {s, f, d, sec, idx}
  for (let f = 1; f < NF; f++) for (let sec = 0; sec < NSEC; sec++) KIT_J.forEach((jj, q) => { const j = sec * PER + jj; KB.push({ s: sOf(j), f, d: 2.2 + kr() * 6.0, sec, q, j }); });
  KB.forEach((b, i) => { b.th = b.s / Rm; b.ang = ((b.th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI); b.delay = ((b.sec * 2 + b.q) * 0.13 + (b.f - 1) * 0.06 + kr() * 0.1); });
  const KW = 3 * Ls * (1 - 4 / Rm);
  const kbList = name => KB.map(b => ({ b, name }));
  const KM = {
    floor: IM(kbList('floor'), CM(0xd8d3c8)), roof: IM(kbList('roof'), CM(0xeae6dd)), sideA: IM(kbList('sideA'), CM(0xeae6dd)), sideB: IM(kbList('sideB'), CM(0xeae6dd)),
    glass: IM(kbList('glass'), CM(0xffffff, { basic: true }), false), tab: IM(kbList('tab'), CM(0xf2c14e), false),
  };
  let kP = () => 0;           // protrusion 0..1 per box (set by timeline)
  let hideGlass = -1;
  const poseKB = () => { Object.values(KM).forEach(m => { m.userData.list.forEach(({ b, name }, i) => {
    const p = kP(b), dd = b.d * p, y0 = b.f * FH;
    let n, y, L, h, dn, ds = 0;
    if (name === 'floor') { n = 4 + dd / 2; y = y0; L = KW; h = 0.3; dn = dd; }
    else if (name === 'roof') { n = 4 + dd / 2; y = y0 + FH - 0.3; L = KW; h = 0.3; dn = dd; }
    else if (name === 'sideA' || name === 'sideB') { const de = Math.max(0, dd - 0.8); n = 4 + de / 2; y = y0 + 0.3; L = 0.25; h = FH - 0.6; dn = de; ds = (name === 'sideA' ? -1 : 1) * (KW / 2 - 0.12); }
    else if (name === 'glass') { n = 4 + Math.max(0, dd - 0.8); y = y0 + 0.3; L = KW - 0.4; h = FH - 0.6; dn = 0.1; if (i === hideGlass) dn = 0; }
    else { n = 4 + Math.max(0.6, dd * 0.45); y = y0 + 0.3; L = 2.6; h = 0.75; dn = 1.2; }
    const vis = p > 0.002 && dn > 0.001;
    const th = (b.s + ds) / Rm;
    _o.position.set((Rm - n) * Math.sin(th), y + h / 2, -(Rm - n) * Math.cos(th)); _o.rotation.set(0, -th, 0);
    _o.scale.set(vis ? L : 0, vis ? h : 0, vis ? Math.max(0.01, dn) : 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); });
    m.instanceMatrix.needsUpdate = true; }); };
  // people in the kitchen loggias
  const kFolk = KB.map((b, i) => { const p = local(kit, scene, [0, 0, 0], CLOTH[i % 8]); p.visible = false; return p; });

  // ---------------- courtyard ----------------
  const yard = new THREE.Group(); scene.add(yard);
  { const m = new THREE.Mesh(new THREE.CircleGeometry(Rm - 3.9, 64), grassMat(6)); m.rotation.x = -Math.PI / 2; m.position.y = 0.08; m.receiveShadow = true; yard.add(m); }
  { const m = new THREE.Mesh(new THREE.CircleGeometry(6, 40), kit.mat(0xd9d2c3)); m.rotation.x = -Math.PI / 2; m.position.y = 0.12; m.receiveShadow = true; yard.add(m); }
  const paths = []; gapBlocks.forEach(g => { const c = V3(Math.sin(g.th), 0, -Math.cos(g.th)); const a = -g.th; for (let r = 6; r < 70; r += 2.0) { const p = c.clone().multiplyScalar(r + 1); paths.push({ p: [p.x, 0.1, p.z], s: [2.4, 0.06, 2.05], r: a }); } });
  instBoxes(yard, kit.mat(0xd9d2c3), paths, false);
  // mounds + a few trees + benches in the courtyard
  const mounds = []; for (let n = 0; n < 7; n++) { const a = n / 7 * Math.PI * 2 + 0.35, r = 15 + (n % 2) * 4; if (Math.hypot(Math.cos(a) * r + 9.5, Math.sin(a) * r - 12.5) < 8) continue; mounds.push([Math.cos(a) * r, Math.sin(a) * r]); }
  mounds.forEach(([x, z], n) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), kit.mat(0x79a95a)); m.scale.set(4.5, 1.1, 3.4); m.position.set(x, -0.2, z); m.rotation.y = n; m.receiveShadow = true; yard.add(m); });
  const yardTrees = mounds.filter(([x, z], n) => n % 2 === 0 && z > -6).map(([x, z]) => kit.tree(yard, [x, 0.6, z], 1.6));
  // ending bench (courtyard, near the north-east kitchens)
  const bench = new THREE.Group(); bench.position.copy(BENCH); yard.add(bench);
  kit.box(bench, [3.0, 0.12, 0.8], 0xb98a55, [0, 0.45, 0]); kit.box(bench, [0.15, 0.45, 0.7], 0x555b61, [-1.3, 0, 0]); kit.box(bench, [0.15, 0.45, 0.7], 0x555b61, [1.3, 0, 0]);
  // courtyard people + cyclists (enter through the gaps at S12)
  const yardFolk = [];
  for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2, r = 8 + (n % 3) * 6; yardFolk.push({ p: local(kit, yard, [Math.cos(a) * r, 0.05, Math.sin(a) * r], CLOTH[(n + 1) % 8]), a, r, ph: n }); }
  const gapBikes = gapBlocks.map((g, n) => ({ g, b: bike(kit, scene, CLOTH[(n + 5) % 8], CLOTH[(n + 2) % 8]), lag: n * 0.35 }));
  // outside walkers on a path around the ring (S11)
  const outFolk = [];
  for (let n = 0; n < 18; n++) outFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[n % 8]), a0: n / 18 * Math.PI * 2, v: (n % 2 ? 1 : -1) * 0.028, r: 45 + (n % 3) * 1.2 });
  { const L = []; for (let n = 0; n < 120; n++) { const a = n / 120 * Math.PI * 2; L.push({ p: [Math.cos(a) * 46, 0.05, Math.sin(a) * 46], s: [2.6, 0.06, 3.2], r: -a }); } instBoxes(scene, kit.mat(0xd9d2c3), L, false); }

  // ---------------- S2: the corridor set (far away) ----------------
  const corr = new THREE.Group(); corr.position.set(0, 0, -900); scene.add(corr); corr.visible = false;
  const CL = 70, CW = 2.4, CH = 2.8;
  { const wm = kit.mat(0x77716a);
    kit.box(corr, [CL, 0.1, CW + 1], 0x4a4540, [0, -0.1, 0]); kit.box(corr, [CL, 0.2, CW + 1], 0x5a5650, [0, CH, 0]);
    for (const s of [-1, 1]) kit.box(corr, [CL, CH, 0.3], 0, [0, 0, s * (CW / 2 + 0.15)], { material: wm });
    kit.box(corr, [0.3, CH, CW], 0x3a3632, [CL / 2, 0, 0]); kit.box(corr, [0.3, CH, CW], 0x3a3632, [-CL / 2, 0, 0]);
    const L = []; for (let x = -CL / 2 + 3; x < CL / 2; x += 6) L.push({ p: [x, CH - 0.06, 0], s: [0.5, 0.06, 0.25] });
    instBoxes(corr, kit.mat(0xfff0c0, { emissive: 0xffe6a0, emissiveIntensity: 1.2 }), L, false);
    const lino = []; for (let x = -CL / 2; x < CL / 2; x += 1.2) lino.push({ p: [x, 0.001, 0], s: [0.04, 0.01, CW] }); instBoxes(corr, kit.mat(0x3a3530), lino, false); }
  const cDoors = [];
  for (let x = -CL / 2 + 2.5; x < CL / 2 - 1; x += 4) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(x - 0.45, 0, s * (CW / 2 - 0.02)); corr.add(piv);
    kit.box(piv, [0.9, 2.1, 0.06], [0x5a3d2b, 0x2c3e5a, 0x3e4a2f][Math.floor(r0() * 3)], [0.45, 0, 0]);
    kit.box(corr, [0.9, 2.1, 0.04], 0x15110e, [x, 0, s * (CW / 2 + 0.01)]);
    cDoors.push({ piv, s, open: r0() < 0.75 });
  }
  const cFolk = [];
  for (let n = 0; n < 7; n++) cFolk.push({ p: local(kit, corr, [0, 0, 0], CLOTH[(n + 2) % 8]), x0: n * 9, v: n % 2 ? 1.3 : -1.2, z: n % 2 ? 0.55 : -0.55 });

  // ---------------- Gus ----------------
  const GS = 0.9, GSF = 1.25;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wingPivots.forEach(c => c.scale.set(1, 1, 1));
  const GUSF = V3(BENCH.x, 0.57, BENCH.z);

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.8;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, BLU = { color: '#8fd6ff' };
  const wn = {
    cph: wAt(/^copenhagen/i, 0), strangers: wAt(/^strangers/i, 0), long: wAt(/^long/i, 1), corridor: wAt(/^corridor/i, 1),
    past: wAt(/^past/i, 2), hello: wAt(/^hello/i, 2), bend: wAt(/^bend/i, 3), ring: wAt(/^ring/i, 3),
    seven: wAt(/^(7|seven)/i, 4), court: wAt(/^courtyard/i, 4), split: wAt(/^split/i, 5), priv: wAt(/^private/i, 5),
    shared: wAt(/^shared/i, 6), inner: wAt(/^inner/i, 6), smooth: wAt(/^smooth/i, 7), flat: wAt(/^flat/i, 7),
    boxes: wAt(/^boxes/i, 8), stick: wAt(/^stick/i, 8), different: wAt(/^different/i, 8), see: wAt(/^see/i, 9), dozens: wAt(/^dozens/i, 9),
    twelve: wAt(/^(12|twelve)/i, 10), n360: wAt(/^(360|three)/i, 10), thirty: wAt(/^(30|thirty)/i, 10),
    fortress: wAt(/^fortress/i, 11), five: wAt(/^(5|five)/i, 12), paths: wAt(/^paths/i, 12),
    empty: wAt(/^empty/i, 13), secret: wAt(/^secret/i, 13), light: wAt(/^light/i, 13),
    copper: wAt(/^copper/i, 14), wooden: wAt(/^wooden/i, 14), opened: wAt(/^opened/i, 15), y2006: wAt(/^(2006|two)/i, 15),
  };
  H(lbl('COPENHAGEN'), 0.15, T0(1), 0, Y1, 0.1);
  H(lbl('HUNDREDS OF STUDENTS', YEL), wn.strangers ? wn.strangers - 1.2 : 2.6, T0(1), 0, Y2, 0.065);
  H(lbl('LONG BLOCK'), wn.long ?? T0(1) + 1.2, T0(2), 0, Y1, 0.1);
  H(lbl('STRANGERS', RED), wn.past ?? T0(2) + 1.6, T0(3), 0, Y1, 0.1);
  H(lbl('BEND IT', YEL), wn.bend ?? T0(3) + 1.0, wn.ring ?? T0(3) + 3.0, 0, Y1, 0.1);
  H(lbl('A RING', YEL), wn.ring ?? T0(3) + 3.0, T0(4), 0, Y1, 0.11);
  H(lbl('7 STOREYS', YEL), wn.seven ?? T0(4) + 0.3, T0(5), 0, Y1, 0.1);
  H(lbl('PRIVATE ROOMS', BLU), wn.priv ?? T0(5) + 2.0, T0(6), 0, Y1, 0.085);
  H(lbl('SHARED KITCHENS', YEL), wn.shared ?? T0(6) + 0.2, T0(7), 0, Y1, 0.08);
  H(lbl('FLAT WALL', RED), wn.flat ? wn.flat - 0.6 : T0(7) + 2.0, T0(8), 0, Y1, 0.1);
  H(lbl('STICK OUT!', YEL), wn.stick ?? T0(8) + 2.2, T0(9), 0, Y1, 0.1);
  H(lbl('EVERYONE IN VIEW', YEL), wn.see ?? T0(9) + 2.0, T0(10), 0, Y1, 0.07);
  H(lbl('12 ROOMS', BLU), wn.twelve ?? T0(10) + 0.4, T0(11), 0, Y1, 0.09);
  H(lbl('1 KITCHEN', YEL), (wn.twelve ?? T0(10) + 0.4) + 0.7, (wn.n360 ?? T0(10) + 2.0) - 0.05, 0, Y2, 0.08);
  H(lbl('360 ROOMS', BLU), wn.n360 ?? T0(10) + 2.0, T0(11), 0, Y2, 0.08);
  H(lbl('30 GROUPS', YEL), wn.thirty ?? T0(10) + 3.4, T0(11), 0, Y2 - 0.26, 0.08);
  H(lbl('FORTRESS?', RED), wn.fortress ?? T0(11) + 1.6, T0(12), 0, Y1, 0.1);
  H(lbl('5 GAPS', YEL), wn.five ?? T0(12) + 0.5, T0(13), 0, Y1, 0.11);
  H(lbl('COPPER + OAK', YEL), wn.copper ?? T0(14) + 2.0, T0(15), 0, Y1, 0.09);
  H(lbl('OPENED 2006', YEL), wn.opened ?? T0(15) + 0.4, T0(16), 0, Y1, 0.1);
  H(lbl('TIETGEN DORMITORY'), T0(16) + 0.2, END + 1, 0, 1.3, 0.075);
  H(lbl('COPENHAGEN', { color: '#ffe9c2' }), T0(16) + 0.5, END + 1, 0, 1.04, 0.075);
  H(lbl('Denmark · 2006', { color: '#ffe9c2' }), T0(16) + 0.9, T0(17), 0, 0.8, 0.06);
  const bubNext = H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(17) + 0.6, END + 1, 0.2, -0.36, 0.085);
  const tSaw = Math.min(T1(13) - 1.3, T0(13) + 4.6);
  H(kit.bubble(scene, 'Nobody saw that.', [0, 0, 0], 1), tSaw, T0(14), -0.05, -0.62, 0.075);

  // ---------------- timeline ----------------
  const tRise = T0(1) + 0.3, tBend = (wn.bend ?? T0(3) + 1.0) - 0.2, tWedge = T0(5) + 0.3, tClose = T0(7) + 0.1;
  const tOut = (wn.boxes ?? T0(8) + 1.5) - 0.3, tLit = T0(10) + 0.2, tGap = (wn.five ?? T0(12) + 0.6) - 0.1;
  const tDance = T0(13) + 0.2, tLights = (wn.light ?? T0(13) + 4.0) - 1.6, tSkin = T0(14) + 0.4;
  const kitOrder = KB.map((b, i) => i).sort((a, b) => KB[a].ang - KB[b].ang || KB[a].f - KB[b].f);
  const litRank = new Array(KB.length); kitOrder.forEach((i, r) => (litRank[i] = r));
  const litAt = (i, t) => {
    if (t >= T0(13) && t < T0(14)) return t >= tLights + litRank[i] * (Math.max(0.6, tSaw - 0.3 - tLights) / KB.length);
    if (t >= T0(10) && t < T0(13)) return t >= tLit + litRank[i] * 0.045;
    return t >= T0(15);
  };
  const S9BOX = KB.reduce((best, b, i) => (b.f === 4 && Math.abs(b.ang - Math.PI) < Math.abs(KB[best].ang - Math.PI) ? i : best), 0);
  let key = '';
  on(t => {
    setGolden(prog(t, T0(15) - 0.2, 1.6));
    // slab rise + bend
    ring.visible = t >= T0(1);
    ring.scale.y = t < T0(2) ? Math.max(0.01, prog(t, tRise, 2.2, ease.out)) : 1;
    Kb = t < tBend ? 0 : prog(t, tBend, 2.6, ease.inOut); Kb = Math.round(Kb * 300) / 300;
    poseRing();
    // cutaway wedge
    const wk = t >= T0(5) && t < T0(7) + 0.6 ? prog(t, tWedge, 1.2, ease.out) * (1 - prog(t, tClose, 0.5, ease.in)) : 0;
    if (wk > 0.001) { const a2 = -Math.PI / 2, a1 = a2 - 1.05 * wk; clipA.normal.set(Math.sin(a1), 0, -Math.cos(a1)); clipA.constant = 0; clipB.normal.set(-Math.sin(a2), 0, Math.cos(a2)); clipB.constant = 0; }
    else { clipA.normal.set(0, 0, 1); clipA.constant = 1e5; clipB.normal.set(0, 0, 1); clipB.constant = 1e5; }
    // gaps
    gapDrop = t < tGap ? 0 : prog(t, tGap, 0.9, ease.in);
    // kitchen protrusion
    kP = b => t < tOut ? 0 : prog(t, tOut + b.delay, 0.9, ease.out);
    hideGlass = t >= T0(9) && t < T0(10) ? S9BOX : -1;
    // colours: windows, beds, tables, facade, screens
    const bedGlow = t >= T0(5) && t < T0(7) ? prog(t, (wn.priv ?? T0(5) + 2) - 0.3, 0.5) : 0;
    const tabGlow = t >= T0(6) && t < T0(7) + 0.6 ? prog(t, (wn.shared ?? T0(6) + 0.2) - 0.1, 0.5) : 0;
    const skin = t < tSkin ? 0 : 1;
    const lit = KB.map((b, i) => litAt(i, t));
    const k2 = [Kb, ring.scale.y.toFixed(3), wk.toFixed(3), gapDrop.toFixed(3), t < tOut ? 0 : Math.min(1, (t - tOut) / 2.2).toFixed(3), hideGlass, bedGlow.toFixed(2), tabGlow.toFixed(2), skin ? (t * 30 | 0) * (t < tSkin + 3 ? 1 : 0) : 0, lit.join('')].join('|');
    if (k2 !== key) {
      key = k2;
      poseGaps(); poseKB();
      poseEl(M.part, Kb, () => ({ sc: wk > 0.001 ? 0.0001 : 1 }));
      E.bed.forEach((e, i) => M.bed.setColorAt(i, col.set(0x7f8c99).lerp(col2.set(0x45a3ff), bedGlow)));
      E.table.forEach((e, i) => M.table.setColorAt(i, col.set(0x9a8f7a).lerp(col2.set(0xffc93a), tabGlow)));
      E.win.forEach((e, i) => M.win.setColorAt(i, col.set(t >= T0(15) && ((e.j * 7 + e.f * 3) % 5 === 0) ? 0xffd27a : 0x2d3b48)));
      E.outer.forEach((e, i) => { const th = ((e.s / Rm) + Math.PI) / (2 * Math.PI); const k = skin ? prog(t, tSkin + th * 2.2 + e.f * 0.05, 0.4) : 0; M.outer.setColorAt(i, col.set(FACADE0).lerp(col2.set(TOMBAC), k)); });
      // oak screens slide in across the windows at S14
      poseEl(M.screen, Kb, (e, i) => { const th = ((e.s / Rm) + Math.PI) / (2 * Math.PI); const k = skin ? prog(t, tSkin + th * 2.2 + e.f * 0.05 + 0.25, 0.6, ease.out) : 0; return { ds: lerp(0, -0.8, k) * ((e.j + e.f) % 2), sc: k > 0.001 ? 1 : 0.0001 }; });
      KB.forEach((b, i) => KM.glass.setColorAt(i, col.set(lit[i] ? 0xffd56a : 0xa9c6d8)));
      [M.bed, M.table, M.win, M.outer, KM.glass].forEach(m => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    }
    // kitchen people (in the loggia, in front of the glass)
    KB.forEach((b, i) => { const p = kP(b), fp = kFolk[i];
      fp.visible = p > 0.95 && lit[i] && t >= T0(9) && !(i === S9BOX && t < T0(10));
      if (!fp.visible) return;
      const n = 4 + b.d - 0.4, th = (b.s + ((i % 3) - 1) * 1.6) / Rm;
      fp.position.set((Rm - n) * Math.sin(th), b.f * FH + 0.3 + Math.abs(Math.sin(t * 6 + i)) * 0.08, -(Rm - n) * Math.cos(th)); fp.rotation.y = -th + Math.PI / 2;
      fp.rotation.z = 0.12 * Math.sin(t * 5 + i); });
    // corridor set
    corr.visible = t >= T0(2) && t < T0(3);
    // courtyard life
    yardFolk.forEach((y, n) => { y.p.visible = t >= T0(4) && !(t >= T0(13) && t < T0(14)) && t < T0(17); const a = y.a + t * 0.05 * (n % 2 ? 1 : -1); y.p.position.set(Math.cos(a) * y.r, 0.05, Math.sin(a) * y.r); y.p.rotation.y = -a + (n % 2 ? 0 : Math.PI); });
    outFolk.forEach(o => { o.p.visible = t >= T0(1) && !(t >= T0(5) && t < T0(7)); const a = o.a0 + o.v * t; o.p.position.set(Math.cos(a) * o.r, 0.1 + Math.abs(Math.sin(t * 8 + o.a0 * 9)) * 0.05, Math.sin(a) * o.r); o.p.rotation.y = -a + (o.v > 0 ? 0 : Math.PI); });
    gapBikes.forEach(gb => { const go = t >= (gb === gapBikes[2] ? T0(12) : tGap + 0.2) && t < T0(13); gb.b.visible = go || (t >= T0(14) && t < T0(17));
      const r = go ? (gb === gapBikes[2] ? 72 - (t - T0(12)) * 12 : 68 - (t - tGap - 0.2 - gb.lag) * 8) : 60 - ((t * 5 + gb.lag * 20) % 50);
      const rr = Math.max(7, r), th = gb.g.th;
      gb.b.position.set(rr * Math.sin(th), 0.07, -rr * Math.cos(th)); gb.b.userData.wheels.forEach(w => (w.rotation.z = t * 9)); });
  });
  // fix bike heading: bike faces +x local; moving inward (toward centre) = direction (-sin th, +cos th)
  on(t => gapBikes.forEach(gb => { gb.b.rotation.y = Math.atan2(-Math.cos(gb.g.th), -Math.sin(gb.g.th)); }));
  // corridor life
  on(t => { if (!corr.visible) return;
    cDoors.forEach((d, n) => { const shut = T0(2) + 0.8 + (n % 9) * 0.35; d.piv.rotation.y = d.s * (d.open ? 1.3 * (1 - prog(t, shut, 0.18, ease.in)) : 0); });
    cFolk.forEach(f => { const x = -CL / 2 + 2 + (((f.x0 + f.v * t) % (CL - 4)) + (CL - 4)) % (CL - 4); f.p.position.set(x, Math.abs(Math.sin(t * 8 + f.x0)) * 0.05, f.z); f.p.rotation.y = f.v > 0 ? 0 : Math.PI; }); });
  for (let k = 0; k < 9; k++) sfx.push({ t: T0(2) + 0.8 + k * 0.35, type: 'thud' });

  // ---- Gus: the secret dance (S13), and the ending (S17) ----
  const GAGP = V3(0, 0.12, 0);
  const a13 = t => lerp(-2.7, -0.6, clamp((t - T0(13)) / D(13)));
  on(t => {
    let vis = false; unfold(); head.rotation.set(0, 0, 0); gus.rotation.set(0, 0, 0);
    if (t >= T0(13) && t < T0(14)) {
      vis = true; gus.scale.setScalar(GS);
      const freeze = t >= tSaw - 0.35;
      const tt = freeze ? tSaw - 0.35 : t;
      const dancing = t >= tDance;
      const sx = dancing ? 0.55 * Math.sin((tt - tDance) * 5.2) : 0;
      gus.position.set(GAGP.x + sx, GAGP.y + (dancing ? Math.abs(Math.sin((tt - tDance) * 10.4)) * 0.28 : 0), GAGP.z);
      gus.rotation.y = -a13(tt) - 0.45 + (dancing ? 0.35 * Math.sin((tt - tDance) * 5.2) : 0);
      gus.rotation.z = dancing ? 0.18 * Math.sin((tt - tDance) * 10.4) : 0;
      // wings: alternate one wing up, then both up (jazz hands); fully folded when caught
      wingPivots.forEach(c => { c.rotation.x = freeze ? 0.75 * c.userData.side : (Math.sin((tt - tDance) * 5.2 + (c.userData.side > 0 ? 0 : Math.PI)) > 0 ? -1.1 : 0.2) * c.userData.side; });
      if (freeze) { fold(); gus.rotation.y = -a13(t) - 0.3; head.rotation.y = 0.3; gus.position.y = GAGP.y; }
      else head.rotation.z = 0.25 * Math.sin((tt - tDance) * 10.4);
    } else if (t >= T0(17) - 0.01) {
      vis = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(17), 0.6, ease.out);
      gus.position.copy(GUSF).add(V3(0, 1.8 * (1 - land), 0));
      if (land < 0.98) gus.userData.flap(t, true); else fold();
      const a = endA(t);
      gus.rotation.y = a - Math.PI / 2 + 1.12;
      head.rotation.y = -0.35 + 0.12 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = vis;
    yardTrees.forEach(tr => { if (tr.userData.keep === undefined) tr.userData.keep = tr.visible; tr.visible = tr.userData.keep && t < T0(17); });
  });
  sfx.push({ t: tSaw, type: 'ding' }, { t: tDance, type: 'pop' }, { t: tGap + 0.3, type: 'thud' }, { t: tBend + 2.6, type: 'thud' }, { t: tOut + 0.4, type: 'whoosh' });

  // ---------------- camera ----------------
  const { Director } = anim;
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.003 * Math.sin(t * 4.7) + 0.002 * Math.sin(t * 11.3)); cam.rotateX(0.0025 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const endA = t => lerp(1.05, 0.65, clamp((t - T0(17)) / D(17)));
  // S9 camera: inside a 4th-floor kitchen box on the far side, sliding out over the courtyard
  const b9 = KB[S9BOX], th9 = b9.s / Rm, p9 = n => [(Rm - n) * Math.sin(th9), 0, -(Rm - n) * Math.cos(th9)];
  // S12 gap the camera rides through
  const G12 = gapBlocks[2];
  const gBike = gapBikes[2];
  dir
    // S0 hook: fast low run along the south road under the metro, cyclists and trees
    .follow(0, (t, u) => { const x = 190 - 210 * u + 40 * u * u; return { pos: [x, 3.6 + 1.2 * u + 0.15 * Math.sin(u * 12), -PZ - 9.2], look: [x - 9, 4.6, -PZ - 19] }; }, { fov: 66 })
    // S1 the long slab rises on the plot
    .follow(T0(1), (t, u) => { const x = lerp(95, -25, u); return { pos: [x, lerp(18, 26, u), -64], look: [x - 22, 9, -36] }; }, { fov: 62 })
    // S2 inside the corridor
    .follow(T0(2), (t, u) => { const x = lerp(-27, 7, u); return { pos: [x, 1.65, -900 + 0.3 * Math.sin(u * 3)], look: [x + 9, 1.35, -900.2] }; }, { fov: 70 })
    // S3 high orbit while the slab bends into a ring
    .follow(T0(3), (t, u) => { const a = lerp(-1.95, -1.25, u), r = lerp(175, 150, u); return { pos: [Math.cos(a) * r, lerp(125, 110, u), Math.sin(a) * r], look: [0, 0, lerp(-20, 0, ease.inOut(u))] }; }, { fov: 60 })
    // S4 courtyard: rise up the inner wall
    .follow(T0(4), (t, u) => ({ pos: [lerp(-9, 6, u), lerp(2.0, 26, ease.inOut(u)), lerp(-6, -2, u)], look: [lerp(-2, 3, u), lerp(9, 16, u), -31] }), { fov: 60 })
    // S5-S6 cutaway: look at the cut face (plane x = 0, south side), slide from the rooms to the kitchens
    .follow(T0(5), (t) => { const u = clamp((t - T0(5)) / (T0(7) - T0(5))); return { pos: [lerp(-26, -12, ease.out(u)), lerp(21, 5, u), lerp(-41, -29, ease.inOut(u))], look: [0, lerp(17, 6, u), lerp(-39, -31, ease.inOut(u))] }; }, { fov: 52 })
    // S7 courtyard: the flat inner glass
    .follow(T0(7), (t, u) => ({ pos: [lerp(-12, 10, u), lerp(4, 6, u), lerp(-10, -14, u)], look: [lerp(-6, 5, u), 10, -31] }), { fov: 58 })
    // S8 boxes slide out: rising sweep in the courtyard
    .follow(T0(8), (t, u) => { const a = lerp(-1.1, 0.7, u) + Math.PI / 2; return { pos: [Math.cos(a) * 12, lerp(3, 19, u), Math.sin(a) * 12], look: [Math.cos(a + Math.PI) * 26, 11, Math.sin(a + Math.PI) * 26] }; }, { fov: 60 })
    // S9 from inside a kitchen box, out over the courtyard
    .follow(T0(9), (t, u) => { const n = lerp(4 + Math.max(0.9, b9.d - 1.6), 4 + b9.d + 4, ease.inOut(u)), p = p9(n), q = p9(lerp(40, 55, u)); return { pos: [p[0] + lerp(-1.5, 1.5, u), b9.f * FH + lerp(1.9, 0.9, u), p[2]], look: [q[0] + lerp(-18, 16, u), b9.f * FH + lerp(2.5, -2, u), q[2]] }; }, { fov: 64 })
    // S10 aerial over the courtyard, kitchens light up
    .follow(T0(10), (t, u) => { const a = lerp(-2.2, -1.2, u); return { pos: [Math.cos(a) * 52, lerp(66, 52, u), Math.sin(a) * 52], look: [0, 6, 0] }; }, { fov: 60 })
    // S11 outside, street level, walking along the closed ring
    .follow(T0(11), (t, u) => { const a = lerp(2.2, 2.55, u); return { pos: polar(a, 52, lerp(2.2, 3.0, u)), look: polar(a + 0.45, 40, 7) }; }, { fov: 62 })
    // S12 ride through a gap behind a cyclist
    .follow(T0(12), (t, u) => { const th = G12.th, c = (r, y) => [r * Math.sin(th), y, -r * Math.cos(th)];
      const rc = 72 - (t - T0(12)) * 12 + 6.5;
      const y = rc > 30 && rc < 42.5 ? 1.9 : (rc >= 42.5 ? lerp(1.9, 4.5, clamp((rc - 42.5) / 25)) : lerp(1.9, 4, clamp((30 - rc) / 14)));
      return { pos: c(rc, y), look: c(rc - 12, 1.6) }; }, { fov: 66 })
    // S13 Gus dances, camera circles him low, then rises to show the lit kitchens
    .follow(T0(13), (t, u) => { const a = a13(t), r = lerp(3.8, 9.5, ease.inOut(u)); return { pos: [Math.cos(a) * r, lerp(1.0, 3.6, ease.inOut(u)), Math.sin(a) * r], look: [0, lerp(0.9, 4.2, ease.inOut(u)), 0] }; }, { fov: 60 })
    // S14 outside: glide along the facade as it turns copper and oak screens slide
    .follow(T0(14), (t, u) => { const a = lerp(-0.9, -0.35, u); return { pos: polar(a, 55, lerp(9, 13, u)), look: polar(a + 0.5, 40, 11) }; }, { fov: 58 })
    // S15 golden hour: rise over the ring from the south-east
    .follow(T0(15), (t, u) => { const a = lerp(-0.35, 0.25, u); return { pos: polar(a, lerp(78, 92, u), lerp(14, 48, ease.inOut(u))), look: [0, lerp(14, 6, u), 0] }; }, { fov: 58 })
    // S16 hero orbit
    .follow(T0(16), (t, u) => { const a = lerp(0.6, 1.5, u); return { pos: polar(a, lerp(120, 132, u), lerp(70, 80, u)), look: [0, 4, 0] }; }, { fov: 58 })
    // S17 Gus on the bench, camera gliding alongside
    .follow(T0(17), (t, u) => { const a = endA(t), d = lerp(11.2, 10.4, u), cy = GUSF.y + 0.7 * GSF;
      return { pos: [GUSF.x + Math.sin(a) * d, cy + 0.9, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.2 * d - 0.5, GUSF.z] }; }, { fov: 34 });

  dir.punch([wn.cph, wn.long, wn.past, wn.ring, wn.seven, wn.priv, wn.shared, wn.flat, wn.stick, wn.dozens, wn.twelve, wn.n360, wn.thirty, wn.fortress, wn.five, tSaw, wn.copper, wn.y2006, T0(16) + 0.2]
    .filter(x => x != null).map(t => ({ t, amount: 5 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));

  // remove yard trees near camera paths / ending view
  yardTrees.forEach(tr => { const p = tr.position; if (Math.hypot(p.x - BENCH.x, p.z - BENCH.z) < 9) tr.visible = false; });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity checks (debug output to stderr) ----------------
  {
    const bad = [];
    const fw = new THREE.Vector3();
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const c = camera.position; let why = '';
      if (c.y < 0.5 && !corr.visible) why = 'ground';
      for (const [x0, x1, z0, z1, h] of solids) if (c.x > x0 - 0.5 && c.x < x1 + 0.5 && c.z > z0 - 0.5 && c.z < z1 + 0.5 && c.y < h + 0.5) why = 'city';
      if (!why && ring.visible && !corr.visible) {
        if (Kb > 0.999) {
          const r = Math.hypot(c.x, c.z), th = Math.atan2(c.x, -c.z);
          const inWedge = clipA.constant < 1e4 && clipA.distanceToPoint(c) < 0 && clipB.distanceToPoint(c) < 0;
          const inGap = gapDrop > 0.99 && c.y < FH - 0.2 && gapBlocks.some(g => Math.abs(((th - g.th + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * Rm < Ls / 2 - 0.4);
          if (r > Rm - 4.3 && r < Rm + 4.4 && c.y < HTOP + 0.8 * ring.scale.y && !inWedge && !inGap) why = 'ring';
          if (!why && !(t >= T0(9) && t < T0(10))) for (const b of KB) { const dd = b.d * kP(b); if (dd < 0.01) continue;
            const dth = Math.abs(((th - b.th + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * (Rm - 4);
            if (r < Rm - 3.6 && r > Rm - 4 - dd - 0.4 && dth < KW / 2 + 0.4 && c.y > b.f * FH - 0.4 && c.y < (b.f + 1) * FH + 0.4) { why = 'kitchen'; break; } }
        } else if (Kb < 0.001) { if (Math.abs(c.z + Rm) < 4.6 && Math.abs(c.x) < NSEG * Ls / 2 + 0.5 && c.y < HTOP * ring.scale.y + 0.8) why = 'slab'; }
      }
      if (!why) for (const tr of trees) if (Math.hypot(c.x - tr.position.x, c.z - tr.position.z) < 2.6 && c.y < 6) why = 'tree';
      if (!why && Math.abs(c.z - VZ) < 4.5 && c.y > VH - 2 && c.y < VH + 4) why = 'viaduct';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('tietgen: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gus.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(17) + 0.7, T0(17) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const bx = pts.map(p => p.x);
      const legs = gus.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const hd = head.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = hd.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * GSF * 1.05; const ht = hp.project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`tietgen ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...bx) - Math.min(...bx)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...legs.map(p => p.y))) / 2 * 100).toFixed(1)}%`);
    }
    key = ''; lastK = -1;
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
