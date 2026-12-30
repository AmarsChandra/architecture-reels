// VIA 57 West (Manhattan, on the Hudson, 2016): a courtyard block with one corner pulled 142 m into the sky.
// Story: a plain box tower blocks the neighbour's river view; a low courtyard block is too small; lift the north-east
// corner, keep three corners low, the roof becomes a warped slope (a hyperbolic paraboloid), river views survive,
// the slope steps into terraces, the courtyard opens to the river and the low sun. Gus tries to gift-wrap it.
// One block per script sentence (T0(i) = start of sentence i). North is -z, the river is to the west (-x).
import { instBoxes, withFollow, placeHud, local, headPivot, winMat } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const wAt = (re, i) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s;
  const CLOTH = [0x2f6fb3, 0xb8323a, 0xf2c14e, 0x3a9a6a, 0xffffff, 0x8a4fb0, 0xe8762e, 0x1d3557];
  const r0 = rng(57);
  const _o = new THREE.Object3D();
  const solids = [];                                   // camera no-go boxes [x0,x1,z0,z1,h]

  // ---------------- site layout ----------------
  const BX = 40, BZ = 32, CS = 4, IX = 24, IZ = 16, FH = 3.2;   // block half sizes, cell, courtyard half sizes, storey
  const RIVER = -96, HWY = -64, PROM = -84;
  const NT = { x: 95, z: 26, w: 20, h: 130 };          // neighbour tower behind (south-east)

  // ---------------- ground, river, roads ----------------
  kit.box(scene, [3000, 2, 3000], 0xcfc9bd, [RIVER + 1500, -2, 0]);                  // land, top at y=0
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 4000), new THREE.MeshStandardMaterial({ color: 0x5f9fbd, roughness: 0.3, metalness: 0.15 }));
  water.rotation.x = -Math.PI / 2; water.position.set(RIVER - 1500, -1.6, 0); water.receiveShadow = true; scene.add(water);
  { const rip = []; const rr = rng(3); for (let n = 0; n < 500; n++) rip.push({ p: [RIVER - 8 - rr() * 700, -1.55, -900 + rr() * 1800], s: [0.5 + rr() * 1.2, 0.04, 6 + rr() * 14] }); instBoxes(scene, kit.mat(0x8cc2da), rip, false); }
  kit.box(scene, [2, 2.6, 4000], 0x9a958a, [RIVER - 0.5, -2.2, 0]);                    // embankment
  kit.box(scene, [600, 30, 4000], 0x86a07a, [-1500, -30, 0]);                          // far shore
  { const far = []; const rr = rng(8); for (let z = -1400; z < 1400; z += 26) { if (rr() < 0.2) continue; far.push({ p: [-1220 - rr() * 60, 0, z], s: [18, 10 + rr() * 50, 18] }); }
    far.forEach(o => { o.p[1] = o.s[1] / 2; }); instBoxes(scene, winMat(0xb9b8b2, 0x6a7a88, { FH: 4, BW: 3 }), far, false); }
  // promenade (park strip) + railing + lamps + trees
  kit.box(scene, [18, 0.12, 4000], 0x9bc47a, [PROM + 2, 0, 0]);
  kit.box(scene, [4.5, 0.16, 4000], 0xd8cdb5, [PROM - 1, 0, 0]);
  kit.box(scene, [2.2, 0.16, 4000], 0x5d8fc4, [PROM + 3.2, 0, 0]);                     // bike path
  { const posts = []; for (let z = -1000; z < 1000; z += 2.2) posts.push({ p: [RIVER + 1.2, 0.6, z], s: [0.12, 1.2, 0.12] }); instBoxes(scene, kit.mat(0x3d4247), posts, false); }
  kit.box(scene, [0.14, 0.1, 4000], 0x3d4247, [RIVER + 1.2, 1.2, 0]);
  { const lamps = []; for (let z = -1000; z < 1000; z += 22) lamps.push({ p: [PROM - 3.8, 2.4, z], s: [0.18, 4.8, 0.18] }, { p: [PROM - 3.4, 4.8, z], s: [0.9, 0.18, 0.3] }); instBoxes(scene, kit.mat(0x2f3439), lamps, false); }
  const trees = [];
  for (let z = -700; z < 700; z += 11) { trees.push(kit.tree(scene, [PROM + 6.5 + (r0() - 0.5) * 2, 0, z + r0() * 4], 1.5 + r0() * 0.6)); if (r0() < 0.6) trees.push(kit.tree(scene, [PROM - 6.6, 0, z + 5], 1.3 + r0() * 0.4)); }
  // highway + streets
  const roadM = kit.mat(0x4f5357), dash = [];
  kit.box(scene, [18, 0.06, 4000], 0, [HWY, 0, 0], { material: roadM });
  for (let z = -1500; z < 1500; z += 7) dash.push({ p: [HWY - 4.5, 0.08, z], s: [0.18, 0.02, 3] }, { p: [HWY + 4.5, 0.08, z], s: [0.18, 0.02, 3] }, { p: [HWY, 0.08, z], s: [0.3, 0.02, 3.4] });
  for (const z of [-BZ - 10, BZ + 10]) { kit.box(scene, [1400, 0.06, 10], 0, [HWY + 700, 0, z], { material: roadM }); for (let x = HWY + 10; x < 800; x += 6) dash.push({ p: [x, 0.08, z], s: [3, 0.02, 0.18] }); }
  kit.box(scene, [14, 0.06, 4000], 0, [BX + 14, 0, 0], { material: roadM });
  for (let z = -1500; z < 1500; z += 6) dash.push({ p: [BX + 14, 0.08, z], s: [0.18, 0.02, 3] });
  instBoxes(scene, kit.mat(0xf2f0e6), dash, false);
  // the plot (dirt before the building)
  const lot = kit.box(scene, [2 * BX + 2, 0.1, 2 * BZ + 2], 0xb79f80, [0, 0, 0]);

  // ---------------- city (instanced, procedural windows) ----------------
  const cityMats = [[0xc9c3b6, 0x34404c], [0xa9b2b8, 0x2b3a48], [0xd8cfc0, 0x3c4650], [0x8f9aa3, 0x263442], [0xb8a48c, 0x343c44]].map(([b, w]) => winMat(b, w));
  const cityLists = cityMats.map(() => []);
  const cR = rng(31);
  const addBlock = (x, z, w, d, h) => { cityLists[Math.floor(cR() * cityLists.length)].push({ p: [x, h / 2, z], s: [w, h, d] }); solids.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h]); };
  for (let x = -60; x < 720; x += 36) for (let z = -720; z < 720; z += 36) {
    const cx = x + 18, cz = z + 18;
    if (cx < BX + 32 && cz > -BZ - 34 && cz < BZ + 34) continue;              // our plot + streets
    if (Math.abs(cx - NT.x) < 30 && Math.abs(cz - NT.z) < 30) continue;          // neighbour tower
    if (cx < -40) continue;
    if (cR() < 0.1) continue;
    const dist = Math.hypot(cx, cz), tall = dist > 320 && cR() < 0.18;
    addBlock(cx, cz, 22 + cR() * 8, 20 + cR() * 10, tall ? 80 + cR() * 90 : 12 + cR() * (dist < 220 ? 22 : 40));
  }
  cityLists.forEach((L, i) => L.length && instBoxes(scene, cityMats[i], L));
  // neighbour tower (behind, its residents look west at the river)
  { const m = new THREE.Mesh(new THREE.BoxGeometry(NT.w, NT.h, NT.w), winMat(0xd3d0c8, 0x2c3a4a)); m.position.set(NT.x, NT.h / 2, NT.z); m.castShadow = m.receiveShadow = true; scene.add(m);
    solids.push([NT.x - NT.w / 2, NT.x + NT.w / 2, NT.z - NT.w / 2, NT.z + NT.w / 2, NT.h]); kit.box(scene, [NT.w - 4, 4, NT.w - 4], 0x8c9198, [NT.x, NT.h, NT.z]); }

  // ---------------- traffic, people, boats ----------------
  const cars = [];
  for (let n = 0; n < 40; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7], 0), z0: n * 37, v: n % 2 ? 16 : -15, lane: n % 2 ? HWY + 2.2 + (n % 4 > 1 ? 4 : 0) : HWY - 2.2 - (n % 4 > 1 ? 4 : 0) });
  on(t => cars.forEach(m => { const z = -740 + (((m.z0 + m.v * t) % 1480) + 1480) % 1480; m.c.position.set(m.lane, 0, z); m.c.rotation.y = m.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  const sCars = [];
  for (let n = 0; n < 16; n++) sCars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[(n + 3) % 7], 0), x0: n * 47, v: n % 2 ? 9 : -10, z: (n % 4 < 2 ? -BZ - 10 : BZ + 10) + (n % 2 ? 2.3 : -2.3) });
  on(t => sCars.forEach(m => { const x = HWY + 12 + (((m.x0 + m.v * t) % 700) + 700) % 700; m.c.position.set(x, 0, m.z); m.c.rotation.y = m.v > 0 ? 0 : Math.PI; }));
  const promFolk = [];
  for (let n = 0; n < 60; n++) promFolk.push({ p: local(kit, scene, [0, 0, 0], CLOTH[n % 8]), z0: n * 19, v: n % 3 === 0 ? (n % 2 ? 7.5 : -7) : (n % 2 ? 1.4 : -1.5), x: n % 3 === 0 ? PROM + 3.2 + (n % 2 ? 0.4 : -0.4) : PROM - 1 + (n % 2 ? 0.8 : -0.8) });
  on(t => promFolk.forEach(f => { const z = -420 + (((f.z0 + f.v * t) % 840) + 840) % 840, fast = Math.abs(f.v) > 3; f.p.position.set(f.x, 0.16 + Math.abs(Math.sin(t * (fast ? 11 : 8) + f.z0)) * (fast ? 0.12 : 0.05), z); f.p.rotation.y = f.v > 0 ? -Math.PI / 2 : Math.PI / 2; f.p.rotation.z = fast ? 0.18 * Math.sign(f.v) : 0; }));
  const boats = [];
  const boat = (len, col) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [len, 2.2, len * 0.3], 0xf4f2ec, [0, -1.6, 0]); kit.box(g, [len * 0.95, 0.5, len * 0.31], col, [0, -0.6, 0]); kit.box(g, [len * 0.55, 2.4, len * 0.24], 0xf4f2ec, [-len * 0.05, 0.4, 0]); kit.box(g, [len * 0.56, 0.7, len * 0.25], 0x2d3b48, [-len * 0.05, 1.5, 0]); return g; };
  for (let n = 0; n < 9; n++) boats.push({ g: boat(16 + (n % 3) * 8, [0x2f6fb3, 0xe8762e, 0x3a9a6a][n % 3]), z0: n * 260, v: n % 2 ? 6 : -5, x: RIVER - 60 - (n % 4) * 90 });
  on(t => boats.forEach(b => { const z = -1100 + (((b.z0 + b.v * t) % 2200) + 2200) % 2200; b.g.position.set(b.x, 0, z); b.g.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; b.g.position.y = 0.15 * Math.sin(t * 1.7 + b.z0); }));

  // ---------------- the courtscraper ----------------
  // corner heights at full lift (u: 0 west -> 1 east, v: 0 south -> 1 north)
  const HC = { sw: 10, se: 18, nw: 18, ne: 142 };
  let P = 0, RK = 0, TERR = false;                     // lift 0..1, rise 0..1, terraced?
  const cornerH = () => ({ sw: lerp(18, HC.sw, P), se: 18, nw: 18, ne: lerp(18, HC.ne, P) });
  const hb = (x, z, c = cornerH()) => { const u = clamp((x + BX) / (2 * BX)), v = clamp((BZ - z) / (2 * BZ)); return (1 - u) * (1 - v) * c.sw + u * (1 - v) * c.se + (1 - u) * v * c.nw + u * v * c.ne; };
  const cells = [];
  for (let i = 0; i < 2 * BX / CS; i++) for (let j = 0; j < 2 * BZ / CS; j++) {
    const cx = -BX + CS / 2 + i * CS, cz = -BZ + CS / 2 + j * CS;
    if (Math.abs(cx) < IX && Math.abs(cz) < IZ) continue;
    cells.push({ i, j, cx, cz, h: 0 });
  }
  const cellH = (c, cc = cornerH(), terr = TERR) => {
    let h = Math.min(hb(c.cx - CS / 2, c.cz - CS / 2, cc), hb(c.cx + CS / 2, c.cz - CS / 2, cc), hb(c.cx - CS / 2, c.cz + CS / 2, cc), hb(c.cx + CS / 2, c.cz + CS / 2, cc));
    if (terr) h = Math.max(FH * 2, Math.floor(h / FH) * FH);
    return h;
  };
  const bldMat = winMat(0xd9dde0, 0x34506a, { metal: 0.25, rough: 0.45 });
  const blk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), bldMat, cells.length); blk.castShadow = blk.receiveShadow = true; blk.frustumCulled = false; scene.add(blk);
  // the smooth warped skin over the wings (before terraces)
  const SG = 2, NXs = 2 * BX / SG, NZs = 2 * BZ / SG;
  const skinGeo = new THREE.BufferGeometry();
  const skinPos = new Float32Array((NXs + 1) * (NZs + 1) * 3), skinIdx = [];
  for (let a = 0; a < NXs; a++) for (let b = 0; b < NZs; b++) {
    const mx = -BX + (a + 0.5) * SG, mz = -BZ + (b + 0.5) * SG; if (Math.abs(mx) < IX && Math.abs(mz) < IZ) continue;
    const q = (A, B) => A * (NZs + 1) + B; skinIdx.push(q(a, b), q(a, b + 1), q(a + 1, b), q(a + 1, b), q(a, b + 1), q(a + 1, b + 1));
  }
  skinGeo.setAttribute('position', new THREE.BufferAttribute(skinPos, 3)); skinGeo.setIndex(skinIdx);
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xa9c3d6, roughness: 0.22, metalness: 0.45, side: THREE.DoubleSide, transparent: true, opacity: 1 });
  const skin = new THREE.Mesh(skinGeo, skinMat); skin.castShadow = true; skin.receiveShadow = true; skin.frustumCulled = false; scene.add(skin);
  // skin edge lines (mullions on the slope) to make the warp readable
  const skinLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x5d7a90 })); skinLines.frustumCulled = false; scene.add(skinLines);
  let poseKey = '';
  const poseBuilding = () => {
    const key = [P.toFixed(4), RK.toFixed(4), TERR].join('|'); if (key === poseKey) return; poseKey = key;
    const cc = cornerH();
    cells.forEach((c, n) => { c.h = cellH(c, cc) * RK; _o.position.set(c.cx, c.h / 2, c.cz); _o.rotation.set(0, 0, 0); _o.scale.set(CS, Math.max(0.01, c.h), CS); _o.updateMatrix(); blk.setMatrixAt(n, _o.matrix); });
    blk.instanceMatrix.needsUpdate = true;
    for (let a = 0; a <= NXs; a++) for (let b = 0; b <= NZs; b++) { const x = -BX + a * SG, z = -BZ + b * SG, k = (a * (NZs + 1) + b) * 3; skinPos[k] = x; skinPos[k + 1] = hb(x, z, cc) * RK + 0.12; skinPos[k + 2] = z; }
    skinGeo.attributes.position.needsUpdate = true; skinGeo.computeVertexNormals(); skinGeo.computeBoundingSphere();
    const lp = [];
    for (let a = 0; a <= NXs; a += 2) for (let b = 0; b < NZs; b++) { const x = -BX + a * SG, z0 = -BZ + b * SG, z1 = z0 + SG; if (Math.abs(x) < IX - 0.1 && Math.abs(z0 + 1) < IZ) continue; lp.push(x, hb(x, z0, cc) * RK + 0.2, z0, x, hb(x, z1, cc) * RK + 0.2, z1); }
    for (let b = 0; b <= NZs; b += 2) for (let a = 0; a < NXs; a++) { const z = -BZ + b * SG, x0 = -BX + a * SG, x1 = x0 + SG; if (Math.abs(z) < IZ - 0.1 && Math.abs(x0 + 1) < IX) continue; lp.push(x0, hb(x0, z, cc) * RK + 0.2, z, x1, hb(x1, z, cc) * RK + 0.2, z); }
    skinLines.geometry.dispose(); skinLines.geometry = new THREE.BufferGeometry(); skinLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  };
  // terraces: planters on the down-slope edge of every roof step + glass rail
  const planterL = cells.map(() => ({ p: [0, 0, 0], s: [0.01, 0.01, 0.01] }));
  const planters = instBoxes(scene, kit.mat(0x5f9a4a), planterL); planters.frustumCulled = false;
  const railM = instBoxes(scene, kit.mat(0xcfe6f2, { transparent: true, opacity: 0.55 }), planterL, false); railM.frustumCulled = false;
  const shrubM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x6faa55), cells.length); shrubM.castShadow = true; shrubM.frustumCulled = false; scene.add(shrubM);
  const terrPop = (c, t) => prog(t, tTerr + 0.15 + (c.cx + BX) / (2 * BX) * 1.0 + (BZ - c.cz) / (2 * BZ) * 0.5, 0.45, ease.back);
  const poseTerraces = t => {
    cells.forEach((c, n) => {
      const k = TERR ? Math.max(0.001, terrPop(c, t)) : 0.001, big = c.h > 7;
      // downslope = toward the south-west; put the planter on the west edge of the cell
      _o.rotation.set(0, 0, 0);
      _o.position.set(c.cx - CS / 2 + 0.45, c.h + 0.35 * k, c.cz); _o.scale.set(0.8 * k, 0.7 * k, (CS - 0.4) * k * (big ? 1 : 0.001)); _o.updateMatrix(); planters.setMatrixAt(n, _o.matrix);
      _o.position.set(c.cx, c.h + 0.55 * k, c.cz + CS / 2 - 0.1); _o.scale.set((CS - 0.2) * k, 1.1 * k, 0.08 * (big ? 1 : 0.001)); _o.updateMatrix(); railM.setMatrixAt(n, _o.matrix);
      _o.position.set(c.cx - CS / 2 + 0.5, c.h + 0.9 * k, c.cz + 1.1); _o.scale.setScalar(0.65 * k * (big && n % 2 ? 1 : 0.001)); _o.updateMatrix(); shrubM.setMatrixAt(n, _o.matrix);
    });
    [planters, railM, shrubM].forEach(m => (m.instanceMatrix.needsUpdate = true));
  };
  // people on terraces
  const terrFolk = [];
  { const pick = cells.filter(c => (c.i * 7 + c.j * 3) % 9 === 0); pick.forEach((c, n) => { const p = local(kit, scene, [0, 0, 0], CLOTH[n % 8]); p.visible = false; terrFolk.push({ p, c, ph: n }); }); }

  // naive box tower (S1-S3)
  const naive = new THREE.Mesh(new THREE.BoxGeometry(2 * BX, 1, 2 * BZ), winMat(0xc8ccd0, 0x3a4c5c)); naive.castShadow = naive.receiveShadow = true; scene.add(naive);
  const NAIVE_H = 135;
  let towerK = 0;

  // ---------------- courtyard garden ----------------
  const yard = new THREE.Group(); scene.add(yard);
  kit.box(yard, [2 * IX, 0.14, 2 * IZ], 0x8fc06a, [0, 0, 0]);
  const yPaths = []; for (let x = -IX + 1; x < IX; x += 2) yPaths.push({ p: [x, 0.16, Math.sin(x * 0.18) * 4], s: [2.1, 0.05, 2.2], r: Math.cos(x * 0.18) * 0.7 });
  instBoxes(yard, kit.mat(0xddd3bf), yPaths, false);
  const yTrees = [];
  for (const [x, z] of [[-17, -10], [-9, 9], [-2, -11], [6, 10], [14, -9], [19, 8], [-19, 7], [11, -2]]) yTrees.push(kit.tree(yard, [x, 0.1, z], 1.6 + r0() * 0.5));
  const benches = [[-12, 3], [3, -5], [15, 3]];
  benches.forEach(([x, z]) => { kit.box(yard, [2.6, 0.12, 0.7], 0xb98a55, [x, 0.45, z]); kit.box(yard, [0.12, 0.45, 0.6], 0x555b61, [x - 1.1, 0, z]); kit.box(yard, [0.12, 0.45, 0.6], 0x555b61, [x + 1.1, 0, z]); });
  const yardFolk = [];
  for (let n = 0; n < 14; n++) yardFolk.push({ p: local(kit, yard, [0, 0, 0], CLOTH[(n + 2) % 8]), ph: n * 0.9, v: n % 2 ? 0.9 : -1.0 });
  on(t => yardFolk.forEach(f => { const x = -IX + 2 + (((f.ph * 7 + f.v * t) % (2 * IX - 4)) + 2 * IX - 4) % (2 * IX - 4); f.p.position.set(x, 0.16 + Math.abs(Math.sin(t * 8 + f.ph)) * 0.05, Math.sin(x * 0.18) * 4 + (f.v > 0 ? 0.5 : -0.5)); f.p.rotation.y = f.v > 0 ? 0 : Math.PI; }));
  // sun shafts (S11)
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const shafts = [];
  for (let n = 0; n < 0; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(70, 1.2, 2.2), shaftMat); m.position.set(-30, 18, -12 + n * 5); m.rotation.z = -0.22; scene.add(m); shafts.push(m); }

  // queue of would-be residents (S4)
  const queue = [];
  for (let n = 0; n < 34; n++) queue.push(local(kit, scene, [0, 0, 0], CLOTH[n % 8]));

  // ---------------- sight lines from the neighbour tower ----------------
  const sl = [];
  const slRed = kit.mat(0xff5a3d, { emissive: 0xff3a1a, emissiveIntensity: 0.8 }), slGrn = kit.mat(0x58e07a, { emissive: 0x2fbf55, emissiveIntensity: 0.8 });
  for (const y of [38, 62, 86, 110]) for (const z of [19, 26, 33]) {
    const a = [NT.x - NT.w / 2 - 0.5, y, z], b = [-230, 6, z + (z - 26) * 2.5];
    const fr = (a[0] - BX) / (a[0] - b[0]);
    sl.push({ red: kit.rod(scene, a, b, 0.32, 0, { material: slRed }), grn: kit.rod(scene, a, b, 0.32, 0, { material: slGrn }), fr });
  }
  // corner markers (S7)
  const markers = [];
  for (const [x, z, hi] of [[-BX, BZ, 0], [BX, BZ, 0], [-BX, -BZ, 0], [BX, -BZ, 1]]) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.55, 8, 28), kit.mat(hi ? 0xffd34a : 0xff8a3d, { emissive: hi ? 0xffb000 : 0xff5a00, emissiveIntensity: 0.9 })); m.rotation.x = -Math.PI / 2; m.userData = { x, z, hi }; scene.add(m); markers.push(m);
  }

  // ---------------- gift-wrap paper + bow (S13-S14) ----------------
  const PN = 40, PM = 32;
  const papTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#3d7fd6'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffd34a';
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(x * 32 + 16 + (y % 2) * 8, y * 32 + 16, 6, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(14, 11); t.anisotropy = 4; return t; })();
  const papGeo = new THREE.PlaneGeometry(2 * BX + 2, 2 * BZ + 2, PN, PM); papGeo.rotateX(-Math.PI / 2);
  const papBase = papGeo.attributes.position.array.slice();
  const paper = new THREE.Mesh(papGeo, new THREE.MeshStandardMaterial({ map: papTex, roughness: 0.55, side: THREE.DoubleSide, flatShading: true })); paper.castShadow = true; paper.frustumCulled = false; scene.add(paper);
  const flatH = (x, z) => { const u = (x + BX) / (2 * BX), v = (BZ - z) / (2 * BZ); return 8 + 126 * u + 8 * v + 4; };    // plane through SW, NW, NE (+ clearance)
  const full = { sw: HC.sw, se: HC.se, nw: HC.nw, ne: HC.ne };
  const wrinkle = (x, z) => 1.1 * Math.sin(x * 0.9 + z * 0.4) * Math.sin(z * 0.7 - x * 0.3) + 0.6 * Math.sin(x * 2.1 + 1) * Math.cos(z * 1.7) + 1.2;
  const papY = (x, z, k, tug) => { const tgt = hb(x, z, full) + 0.8 + wrinkle(x, z) * k; const f = flatH(x, z) - tug * Math.max(0, (x - 20) / 21) * Math.max(0, (z - 12) / 21); return lerp(f, tgt, ease.inOut(k)); };
  let papKey = '';
  const posePaper = (k, tug) => { const key = k.toFixed(3) + tug.toFixed(3); if (key === papKey) return; papKey = key; const a = papGeo.attributes.position.array;
    for (let n = 0; n < a.length; n += 3) { const x = papBase[n], z = papBase[n + 2]; a[n] = x; a[n + 2] = z; a[n + 1] = papY(x, z, k, tug); }
    papGeo.attributes.position.needsUpdate = true; papGeo.computeVertexNormals(); };
  const bow = new THREE.Group(); scene.add(bow);
  { const bm = kit.mat(0xff8a1f, { roughness: 0.5 }); for (const s of [1, -1]) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.32, 8, 18), bm); l.position.set(s * 0.95, 0.9, 0); l.rotation.y = 0.3 * s; l.scale.set(1, 0.75, 1); l.castShadow = true; bow.add(l); }
    const k = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), bm); k.position.y = 0.6; bow.add(k);
    for (const s of [1, -1]) { const tl = kit.box(bow, [0.45, 1.5, 0.12], 0, [s * 0.5, -0.4, 0.1], { material: bm }); tl.rotation.z = 0.35 * s; } }
  bow.userData.baseScale = bow.scale.clone();
  const PEAK = V3(BX - 5.5, 0, -BZ + 5.5), BOWP = V3(BX - 4.1, 0, -BZ + 4.1);

  // ---------------- Gus ----------------
  const GS = 1.0, GSF = 1.25;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wingPivots = gus.children.filter(c => c.isGroup && c.userData.side);
  const fold = () => wingPivots.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  const unfold = () => wingPivots.forEach(c => c.scale.set(1, 1, 1));
  // ending terrace: north wing, outer row
  const endCell = cells.find(c => c.cz === -BZ + CS / 2 && c.cx === -6);
  const endH = cellH(endCell, full, true);
  const GUSF = V3(endCell.cx + 0.3, endH, endCell.cz - 0.9);

  // ---------------- overlays (HUD) ----------------
  const hud = [];
  const H = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, o) => kit.label(scene, text, [0, 0, 0], 1, o);
  const Y1 = 1.12, Y2 = 0.8;
  const YEL = { color: '#ffd34a' }, RED = { color: '#ff7a5c' }, GRN = { color: '#7dffa0' }, BLU = { color: '#8fd6ff' };
  const wn = {
    man: wAt(/^manhattan/i, 0), n709: wAt(/^(709|seven)/i, 0), view0: wAt(/^view/i, 0),
    tower: wAt(/^tower/i, 1), river1: wAt(/^riverbank/i, 1), wall: wAt(/^wall/i, 2), water2: wAt(/^water/i, 2),
    low3: wAt(/^low/i, 3), court3: wAt(/^courtyard/i, 3), enough: wAt(/^enough/i, 4), homes4: wAt(/^homes/i, 4),
    grab: wAt(/^grab/i, 5), sky: wAt(/^sky/i, 5), n142: wAt(/^(142|hundred|a)$/i, 6), metres: wAt(/^met/i, 6),
    three: wAt(/^three/i, 7), warped: wAt(/^warped/i, 7), lowest: wAt(/^lowest/i, 8), sees: wAt(/^sees/i, 8),
    nowhere: wAt(/^nowhere/i, 9), carve: wAt(/^carve/i, 10), terr: wAt(/^terraces/i, 10), balc: wAt(/^balconies/i, 10),
    opens: wAt(/^opens/i, 11), sun: wAt(/^sun/i, 11), oasis: wAt(/^oasis/i, 12), cph: wAt(/^copenhagen/i, 12),
    wrap: wAt(/^wrap/i, 13), flat: wAt(/^flat/i, 13), crumple: wAt(/^crumple/i, 14), bow: wAt(/^bow/i, 14), finished: wAt(/^finished/i, 14),
    pyr: wAt(/^pyramid/i, 15), spire: wAt(/^spire/i, 15), y2016: wAt(/^(2016|two)/i, 16), scraper: wAt(/^court/i, 16),
  };
  const n142 = W.find(w => /^(142|hundred)/i.test(w.w) && w.s >= T0(6) && w.s < T1(6))?.s;
  H(lbl('MANHATTAN'), 0.15, T0(1), 0, Y1, 0.11);
  H(lbl('709 HOMES', YEL), wn.n709 ?? 1.2, T0(1), 0, Y2, 0.085);
  H(lbl('BOX TOWER'), wn.tower ?? T0(1) + 1.6, T0(2), 0, Y1, 0.1);
  H(lbl('VIEW BLOCKED', RED), wn.wall ?? T0(2) + 2.0, T0(3), 0, Y1, 0.09);
  H(lbl('COURTYARD BLOCK', YEL), wn.low3 ?? T0(3) + 1.5, T0(4), 0, Y1, 0.075);
  H(lbl('TOO FEW HOMES', RED), (wn.enough ?? T0(4) + 1.6) - 0.6, T0(5), 0, Y1, 0.085);
  H(lbl('PULL ONE CORNER!', YEL), wn.grab ?? T0(5) + 2.2, T0(6), 0, Y1, 0.075);
  H(lbl('142 M', YEL), n142 ?? T0(6) + 1.7, T0(7), 0, Y1, 0.12);
  H(lbl('3 CORNERS LOW', BLU), wn.three ?? T0(7) + 0.6, T0(8), 0, Y1, 0.08);
  H(lbl('WARPED SLOPE', YEL), wn.warped ?? T0(7) + 2.6, T0(8), 0, Y2, 0.08);
  H(lbl('VIEW SAVED', GRN), wn.sees ?? T0(8) + 3.0, T0(9), 0, Y1, 0.1);
  H(lbl('NO OUTSIDE?', RED), (wn.nowhere ?? T0(9) + 2.0) - 0.3, T0(10), 0, Y1, 0.1);
  H(lbl('TERRACES', YEL), wn.terr ?? T0(10) + 2.4, T0(11), 0, Y1, 0.1);
  H(lbl('RIVER + SUN', YEL), wn.opens ?? T0(11) + 1.6, T0(12), 0, Y1, 0.1);
  H(lbl('GREEN OASIS', GRN), wn.oasis ?? T0(12) + 0.6, T0(13), 0, Y1, 0.1);
  H(lbl('PYRAMID', YEL), wn.pyr ?? T0(15) + 2.0, wn.spire ? wn.spire - 0.6 : T0(15) + 3.0, 0, Y1, 0.11);
  H(lbl('SPIRE', YEL), wn.spire ? wn.spire - 0.5 : T0(15) + 3.0, T0(16), 0, Y1, 0.11);
  H(lbl('OPENED 2016', YEL), wn.y2016 ?? T0(16) + 0.6, T0(17), 0, Y1, 0.1);
  H(lbl('COURTSCRAPER', BLU), wn.scraper ?? T0(16) + 3.6, T0(17), 0, Y2, 0.085);
  H(lbl('VIA 57 WEST'), T0(17) + 0.2, END + 1, 0, 1.3, 0.085);
  H(lbl('NEW YORK · 2016', { color: '#ffe9c2' }), T0(17) + 0.6, END + 1, 0, 1.02, 0.065);
  const tClose = wn.finished ? wn.finished - 0.4 : T1(14) - 1.0;
  H(kit.bubble(scene, 'Close enough!', [0, 0, 0], 1), tClose, T0(15), 0.05, -0.62, 0.09);
  H(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(18) + 0.6, END + 1, 0.3, -0.42, 0.11);

  // ---------------- timeline ----------------
  const tTower = T0(1) + 0.3, tSink = T0(3) + 0.15, tRing = T0(3) + 0.7;
  const tGrab = (wn.grab ?? T0(5) + 2.2) - 0.2, tLiftEnd = T0(6) + 2.6;
  const tTerr = (wn.carve ?? T0(10) + 1.0) - 0.1;
  const tSkinOff = tTerr;
  const tPapIn = T0(13) + 0.2, tCrumple = (wn.crumple ?? T0(14) + 0.6) - 0.3, tBow = (wn.bow ?? T0(14) + 2.0) - 0.15;
  const DAYSUN = V3(120, 200, 140), WESTSUN = V3(-260, 70, 60);
  on(t => {
    const g = prog(t, T0(16) - 0.2, 1.6);
    setGolden(g);
    if (t >= T0(11) && t < T0(13)) sun.position.copy(DAYSUN).lerp(WESTSUN, prog(t, T0(11) + 0.3, 2.2));
    else if (g > 0) sun.position.set(-220, lerp(200, 70, g), 130);
    else sun.position.copy(DAYSUN);
    // naive tower
    towerK = t < T0(1) ? 0 : t < T0(3) ? prog(t, tTower, 2.4, ease.out) : 1 - prog(t, tSink, 1.2, ease.in);
    naive.visible = towerK > 0.002; naive.scale.y = Math.max(0.01, towerK * NAIVE_H); naive.position.set(0, naive.scale.y / 2, 0);
    // ring block + lift
    RK = t < tRing ? 0 : prog(t, tRing, 1.3, ease.out);
    P = t < tGrab ? 0 : prog(t, tGrab, tLiftEnd - tGrab, ease.inOut);
    P = Math.round(P * 2000) / 2000;
    TERR = t >= tTerr;
    poseBuilding();
    blk.visible = RK > 0.002; lot.visible = RK < 0.5;
    poseTerraces(t);
    const sk = t >= tGrab && t < tSkinOff + 1.2 ? 1 - prog(t, tSkinOff, 1.0) : 0;
    skin.visible = skinLines.visible = sk > 0.01 && !(t >= tPapIn && t < T0(15));
    skinMat.opacity = sk; skinMat.depthWrite = sk > 0.98; skinLines.material.opacity = sk; skinLines.material.transparent = true;
    // corner markers
    markers.forEach((m, n) => { const vis = t >= T0(7) && t < T0(8); m.visible = vis; if (!vis) return;
      const k = prog(t, T0(7) + 0.2 + n * 0.25, 0.4, ease.back); const cc = cornerH(); const y = m.userData.hi ? cc.ne : hb(m.userData.x, m.userData.z, cc);
      m.position.set(m.userData.x * 0.94, y + 1.5, m.userData.z * 0.94); m.scale.setScalar(Math.max(0.01, k) * (1 + 0.12 * Math.sin(t * 7 + n)) * (m.userData.hi ? 1.5 : 1.1)); });
    // sight lines
    sl.forEach((s, n) => {
      const red = t >= T0(2) && t < T0(3), grn = t >= T0(8) && t < T0(9);
      const kr = red ? prog(t, T0(2) + 0.2 + n * 0.06, 0.7) * s.fr : 0, kg = grn ? prog(t, T0(8) + 0.4 + n * 0.08, 1.4) : 0;
      kit.growRod(s.red, kr); kit.growRod(s.grn, kg); });
    // sun shafts
    const sh = t >= T0(11) && t < T0(12) ? prog(t, T0(11) + 0.8, 1.2) * (1 - prog(t, T1(11) - 0.3, 0.3)) : 0;
    shaftMat.opacity = 0.28 * sh; shafts.forEach((m, n) => { m.visible = sh > 0.01; m.position.x = -30 + 3 * Math.sin(t * 1.3 + n); });
    // queue (S4)
    queue.forEach((p, n) => { p.visible = t >= T0(3) + 1 && t < T0(5); const s = 0.25 * Math.max(0, t - T0(4));
      p.position.set(-30 + n * 1.3 - s * (n % 2 ? 0.2 : 0), 0.16 + Math.abs(Math.sin(t * 6 + n)) * 0.04, BZ + 3.2 + (n % 2) * 0.5); p.rotation.y = Math.PI; p.rotation.z = 0.05 * Math.sin(t * 3 + n); });
    // terrace folk
    terrFolk.forEach(f => { f.p.visible = TERR && t >= tTerr + 1.0 && f.c.h > 8 && t < T0(13) || (t >= T0(15) && f.c.h > 8);
      f.p.position.set(f.c.cx - 0.6 + 0.4 * Math.sin(t * 0.8 + f.ph), f.c.h + 0.02, f.c.cz - 0.6); f.p.rotation.y = -Math.PI / 2 + 0.3 * Math.sin(t + f.ph); });
    yard.visible = RK > 0.5;
    // paper
    const pv = t >= tPapIn && t < T0(15); paper.visible = pv;
    if (pv) { const tug = t < T0(14) ? 2.2 * Math.max(0, Math.sin((t - tPapIn) * 6)) * prog(t, tPapIn + 0.8, 0.5) : 0; posePaper(prog(t, tCrumple, 1.6), tug); }
    const bk = t >= tBow && t < T0(15) ? ease.back(clamp((t - tBow) / 0.4)) : 0;
    bow.visible = bk > 0.01; bow.scale.setScalar(Math.max(0.01, bk) * 1.3);
    bow.position.set(BOWP.x, papY(BOWP.x, BOWP.z, 1, 0) + 0.2, BOWP.z); bow.rotation.y = Math.PI / 4;
  });

  // ---- Gus: gift wrap (S13-S14) and the ending (S18) ----
  const cornerSE = () => V3(BX + 1, papY(BX + 1, BZ + 1, 0, 0), BZ + 1);
    const endA = t => lerp(Math.PI + 0.55, Math.PI + 0.35, clamp((t - T0(18)) / D(18)));
  const endCam = t => { const u = clamp((t - T0(18)) / D(18)), a = endA(t), d = lerp(10.8, 10.1, u), cy = GUSF.y + 0.7 * GSF;
    return { pos: [GUSF.x + Math.sin(a) * d, cy + 1.6, GUSF.z + Math.cos(a) * d], look: [GUSF.x, cy + 0.2 * d - 0.07, GUSF.z] }; };
  on(t => {
    let vis = false; unfold(); head.rotation.set(0, 0, 0); gus.rotation.set(0, 0, 0); gus.scale.setScalar(GS);
    if (t >= tPapIn && t < T0(14)) {
      vis = true;
      const tug = 2.2 * Math.max(0, Math.sin((t - tPapIn) * 6)) * prog(t, tPapIn + 0.8, 0.5);
      const c = cornerSE(); c.y -= tug;
      gus.position.set(c.x + 0.6, c.y - 0.9 + 0.15 * Math.sin(t * 9), c.z + 0.6);
      gus.rotation.y = Math.PI * 0.75; gus.rotation.z = 0.35 + 0.1 * Math.sin(t * 6);
      gus.userData.flap(t, true);
    } else if (t >= T0(14) && t < T0(15)) {
      vis = true; gus.scale.setScalar(1.3);
      const y = papY(PEAK.x, PEAK.z, prog(t, tCrumple, 1.6), 0);
      const hop = t < tBow ? Math.abs(Math.sin(t * 7)) * 0.5 : 0;
      gus.position.set(PEAK.x, y + hop, PEAK.z);
      gus.rotation.y = -Math.PI / 4 + (t < tBow ? 0.5 * Math.sin(t * 3.5) : 0.6);
      if (t < tBow) { wingPivots.forEach(c => { c.rotation.x = (Math.sin(t * 14) > 0 ? -0.9 : 0.3) * c.userData.side; }); head.rotation.z = -0.35; }
      else { fold(); head.rotation.y = 0.5; }
    } else if (t >= T0(18) - 0.01) {
      vis = true; gus.scale.setScalar(GSF);
      const land = prog(t, T0(18), 0.6, ease.out);
      gus.position.copy(GUSF).add(V3(0, 1.8 * (1 - land), 0));
      if (land < 0.98) gus.userData.flap(t, true); else fold();
      const cp = endCam(t).pos, phi = Math.atan2(-(cp[2] - GUSF.z), cp[0] - GUSF.x);
      gus.rotation.y = phi + GTURN;
      head.rotation.y = -0.35 * Math.sign(GTURN) + 0.08 * Math.sin(t * 2.2);
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.03 * (land >= 0.98);
    }
    gus.visible = vis;
  });
  const GTURN = THREE.MathUtils.degToRad(65);
  sfx.push({ t: tGrab + 0.2, type: 'whoosh' }, { t: tLiftEnd, type: 'thud' }, { t: tBow, type: 'pop' }, { t: tClose, type: 'ding' }, { t: tTerr + 0.4, type: 'pop' }, { t: tSink + 1.1, type: 'thud' });

  // ---------------- camera ----------------
  const { Director } = anim;
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }));
  dir.post.push((t, cam) => { cam.rotateY(0.003 * Math.sin(t * 4.7) + 0.002 * Math.sin(t * 11.3)); cam.rotateX(0.0025 * Math.sin(t * 5.9 + 1)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const onn = t >= h.a && t < h.b;
    if (!onn) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, h.frac, ease.back(clamp((t - h.a) / 0.35)));
  }));
  const polar = (a, r, y, c = [0, 0, 0]) => [c[0] + Math.sin(a) * r, c[1] + y, c[2] + Math.cos(a) * r];
  const pkY = () => HC.ne;
  dir
    // S0 hook: fast low run north along the riverside promenade, then flare toward the empty plot
    .follow(0, (t, u) => { const z = 270 - 44 * t; return { pos: [PROM + 2.6 + 0.5 * Math.sin(t * 3), 1.9 + 5 * u * u, z], look: [lerp(PROM + 12, -10, ease.in(u)), lerp(2.4, 6, u), z - 24] }; }, { fov: 64 })
    // S1 box tower rises: from the river side, low and rising
    .follow(T0(1), (t, u) => ({ pos: [lerp(-150, -136, u), lerp(16, 34, u), lerp(120, 106, u)], look: [0, lerp(35, 65, u), 0] }), { fov: 60 })
    // S2 from the neighbour tower, looking west past the wall
    .follow(T0(2), (t, u) => ({ pos: [lerp(82, 77, u), lerp(70, 72, u), lerp(37, 39, u)], look: [lerp(10, -40, u), lerp(52, 40, u), 18] }), { fov: 64 })
    // S3 high orbit as the tower sinks and the low ring rises
    .follow(T0(3), (t, u) => ({ pos: polar(lerp(-0.82, -0.6, u), lerp(175, 160, u), lerp(115, 105, u)), look: [0, lerp(30, 8, ease.inOut(u)), 0] }), { fov: 58 })
    // S4 low along the queue on the south street
    .follow(T0(4), (t, u) => ({ pos: [lerp(-38, -18, u), 2.4, BZ + 10.5], look: [lerp(-22, -2, u), 4, BZ + 2] }), { fov: 62 })
    // S5 the north-east corner gets pulled up: from the south-west, rising
    .follow(T0(5), (t, u) => ({ pos: polar(lerp(-0.8, -0.65, u), lerp(175, 185, u), lerp(35, 75, u)), look: [10, lerp(15, 60, u), -10] }), { fov: 58 })
    // S6 ride up beside the high corner
    .follow(T0(6), (t, u) => { const y = lerp(40, 150, ease.inOut(u)); return { pos: [BX + 36 - 4 * u, y, -BZ - 34 + 3 * u], look: [BX - 6, y - 6 + 10 * u, -BZ + 6] }; }, { fov: 62 })
    // S7 high aerial: three low corners + one high
    .follow(T0(7), (t, u) => ({ pos: polar(lerp(-1.05, -0.7, u), 200, lerp(210, 190, u)), look: [0, 25, 0] }), { fov: 58 })
    // S8 from behind the neighbour tower, down the sight lines toward the river
    .follow(T0(8), (t, u) => ({ pos: [lerp(60, 20, u), lerp(100, 90, u), lerp(235, 215, u)], look: [lerp(10, -30, u), lerp(55, 45, u), 10] }), { fov: 60 })
    // S9 close over the smooth slope (north wing), sliding up it
    .follow(T0(9), (t, u) => { const x = lerp(-22, 0, u), z = -BZ - 11; return { pos: [x, hb(x, -BZ, full) + 10, z], look: [x + 22, hb(x + 22, -BZ + 8, full) + 3, -BZ + 10] }; }, { fov: 60 })
    // S10 terraces pop: same slope from the courtyard side, rising
    .follow(T0(10), (t, u) => { const x = lerp(-26, -2, u), z = -BZ + 26; return { pos: [x, hb(x, -BZ + 8, full) + 12, z], look: [x + 16, hb(x + 16, -BZ + 6, full) + 1, -BZ + 6] }; }, { fov: 62 })
    // S11 inside the courtyard, looking west to the river as the low sun comes in
    .follow(T0(11), (t, u) => ({ pos: [lerp(20, 8, u), lerp(30, 25, u), lerp(9, -5, u)], look: [-110, lerp(0, -4, u), lerp(-6, 6, u)] }), { fov: 62 })
    // S12 garden glide, looking up at the rising wings
    .follow(T0(12), (t, u) => ({ pos: [lerp(-17, -3, u), lerp(2.4, 3.2, u), lerp(11, 1, u)], look: [lerp(10, 30, u), lerp(16, 40, u), -BZ + 6] }), { fov: 64 })
    // S13 close on Gus at the floating paper corner, pulling back to reveal the gap
    .follow(T0(13), (t, u) => { const c = cornerSE(), k = ease.inOut(u); return { pos: [c.x + lerp(9, 75, k), c.y + lerp(1, -25, k), c.z + lerp(7, 90, k)], look: [lerp(c.x, 10, k), lerp(c.y - 1, 60, k), lerp(c.z, 10, k)] }; }, { fov: 58 })
    // S14 at the peak: crumpled paper and the bow
    .follow(T0(14), (t, u) => { const k = prog(t, tCrumple, 1.6), y = papY(PEAK.x, PEAK.z, k, 0), cx = PEAK.x + lerp(4.4, 5.6, u), cz = PEAK.z + lerp(4.8, 6.0, u);
      return { pos: [cx, Math.max(y + lerp(2.6, 3.4, u), papY(cx, cz, k, 0) + 2.5), cz], look: [PEAK.x + 0.7, y + 2.0, PEAK.z - 0.7] }; }, { fov: 56 })
    // S15 big swing: river side (pyramid) to the north-east street (spire)
    .follow(T0(15), (t, u) => ({ pos: polar(lerp(-Math.PI / 2 - 0.15, -1.25 * Math.PI, ease.inOut(u)), lerp(290, 250, u), lerp(70, 55, u)), look: [lerp(-10, 25, u), 60, lerp(5, -15, u)] }), { fov: 52 })
    // S16 golden hour: rise from the river
    .follow(T0(16), (t, u) => ({ pos: polar(lerp(-1.0, -0.75, u), lerp(230, 205, u), lerp(25, 90, ease.inOut(u))), look: [0, lerp(50, 40, u), 0] }), { fov: 58 })
    // S17 hero orbit
    .follow(T0(17), (t, u) => ({ pos: polar(lerp(-1.45, -0.95, u), lerp(300, 285, u), lerp(110, 120, u)), look: [0, 38, 0] }), { fov: 56 })
    // S18 Gus on a terrace on the north wing
    .follow(T0(18), (t, u) => endCam(t), { fov: 34 });

  dir.punch([wn.man, wn.n709, wn.tower, wn.wall, wn.low3, wn.enough, wn.sky, n142, wn.warped, wn.sees, wn.nowhere, wn.terr, wn.sun, wn.oasis, wn.flat, wn.bow, wn.pyr, wn.spire, wn.y2016, T0(17) + 0.2]
    .filter(x => x != null).map(t => ({ t, amount: 5 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));

  // keep trees away from the ending / gag views
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity checks (stderr) ----------------
  {
    const bad = [];
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const c = camera.position; let why = '';
      if (c.y < 0.6 && c.x > RIVER) why = 'ground';
      if (c.x < RIVER && c.y < -1) why = 'water';
      for (const [x0, x1, z0, z1, h] of solids) if (c.x > x0 - 0.6 && c.x < x1 + 0.6 && c.z > z0 - 0.6 && c.z < z1 + 0.6 && c.y < h + 0.6) why = 'city';
      if (naive.visible && Math.abs(c.x) < BX + 0.6 && Math.abs(c.z) < BZ + 0.6 && c.y < naive.scale.y + 0.6) why = 'naive';
      if (blk.visible) for (const ce of cells) if (Math.abs(c.x - ce.cx) < CS / 2 + 0.5 && Math.abs(c.z - ce.cz) < CS / 2 + 0.5 && c.y < ce.h + 0.6) { why = 'block'; break; }
      if (skin.visible && Math.abs(c.x) < BX + 0.5 && Math.abs(c.z) < BZ + 0.5 && !(Math.abs(c.x) < IX && Math.abs(c.z) < IZ) && c.y < hb(c.x, c.z) * RK + 0.8) why = 'skin';
      if (paper.visible && Math.abs(c.x) < BX + 1 && Math.abs(c.z) < BZ + 1 && Math.abs(c.y - papY(c.x, c.z, prog(t, tCrumple, 1.6), 0)) < 1.0) why = 'paper';
      for (const tr of [...trees, ...yTrees]) { const p = tr.getWorldPosition(new THREE.Vector3()); if (tr.visible && tr.parent.visible && Math.hypot(c.x - p.x, c.z - p.z) < 1.3 * tr.scale.x + 0.4 && c.y < p.y + 3.8 * tr.scale.x) why = 'tree'; }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    console.error(bad.length ? 'via57: camera inside geometry at ' + bad.join(' ') : 'via57: camera clear');
    const body0 = gus.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(18) + 0.7, T0(18) + 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t);
      const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gus.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const bx = pts.map(p => p.x), by = pts.map(p => p.y);
      const legs = gus.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const hd = head.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = hd.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * GSF * 1.05; const ht = hp.project(camera);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`via57 ending t=${t.toFixed(2)}: bodyW=${((Math.max(...bx) - Math.min(...bx)) / 2 * 100).toFixed(1)}% bodyC=${((1 - (Math.max(...by) + Math.min(...by)) / 2) / 2 * 100).toFixed(1)}% bodyX=${(((Math.max(...bx) + Math.min(...bx)) / 2 + 1) / 2 * 100).toFixed(0)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feet=${((1 - Math.min(...legs.map(p => p.y))) / 2 * 100).toFixed(1)}% turn=${THREE.MathUtils.radToDeg(Math.acos(clamp(toCam.dot(fwd), -1, 1))).toFixed(0)}deg`);
    }
    poseKey = ''; papKey = '';
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
