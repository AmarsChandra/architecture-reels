// VM Houses, Ørestad, Copenhagen — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { NS, L, D, NF, FL, H, NC, BLOCKS, pathAt, slice, kinks, cellPos, withFollow, merged, boxGeo, personArms, metroCar, bike, cow, makeRod, setRod } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D_ = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after - 0.3 && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const [VB, MB] = BLOCKS;
  scene.fog.near = 320; scene.fog.far = 1200;

  // ---------------- world ----------------
  kit.box(scene, [6000, 0.2, 6000], 0xa9cf88, [0, -0.2, 0]);                       // flat Amager fields
  const pave = kit.box(scene, [150, 0.12, 140], 0xdcd6ca, [0, 0, 0]);             // site paving (appears with the blocks)
  // site chalk outlines + survey stakes for the hook
  const chalk = new THREE.Group(); scene.add(chalk);
  for (const b of BLOCKS) {
    for (const [w, d, x, z] of [[L, 0.4, 0, b.z0 - D / 2], [L, 0.4, 0, b.z0 + D / 2], [0.4, D, -L / 2, b.z0], [0.4, D, L / 2, b.z0]]) kit.box(chalk, [w, 0.06, d], 0xffffff, [x, 0.02, z]);
    for (const x of [-L / 2, L / 2]) for (const z of [b.z0 - D / 2, b.z0 + D / 2]) { kit.box(chalk, [0.15, 1.4, 0.15], 0xc9a26b, [x, 0, z]); kit.box(chalk, [0.5, 0.3, 0.05], 0xff6b3d, [x + 0.3, 1.1, z]); }
  }
  // metro viaduct (x = -95, along z), road (x = -78), bike lane (x = -68)
  const MX = -95, DECK = 8;
  kit.box(scene, [9, 1.2, 2400], 0xd9d4cb, [MX, DECK - 1.2, 0]);
  for (const x of [MX - 2, MX + 2]) for (const dx of [-0.75, 0.75]) kit.box(scene, [0.12, 0.15, 2400], 0x6f777f, [x + dx, DECK, 0]);
  for (const x of [MX - 4.4, MX + 4.4]) kit.box(scene, [0.2, 1.0, 2400], 0xbfbab2, [x, DECK, 0]);
  const pil = []; for (let z = -1200; z <= 1200; z += 24) pil.push(boxGeo(2.2, DECK - 1.2, 2.2, MX, 0, z));
  merged(kit, scene, pil, 0xcfcac1);
  kit.box(scene, [14, 0.12, 2400], 0x50555c, [-78, 0, 0]);
  const dash = []; for (let z = -1200; z < 1200; z += 9) dash.push(boxGeo(0.2, 0.05, 3, -78, 0.12, z));
  merged(kit, scene, dash, 0xf4f1ea);
  kit.box(scene, [3.2, 0.1, 2400], 0x7d8a96, [-68, 0, 0]);
  for (let z = -600; z < 600; z += 9) { kit.tree(scene, [-63.5, 0, z], 1.6 + ((z * 7) % 5 + 5) % 5 * 0.12); kit.tree(scene, [-87, 0, z + 4.5], 1.5); }
  // city to the west and north (offices of the new district)
  kit.city(scene, [-420, -700, -122, 700], { seed: 4, minH: 12, maxH: 55, cell: 30, fill: 0.7 });
  kit.city(scene, [-60, -700, 420, -150], { seed: 9, minH: 10, maxH: 45, cell: 34, fill: 0.55 });
  // field edges: rows of trees east and south
  for (let z = -140; z < 300; z += 7) kit.tree(scene, [150 + ((z * 13) % 5), 0, z], 2.0);
  for (let x = -60; x < 150; x += 7) kit.tree(scene, [x, 0, 190 + ((x * 11) % 4)], 2.1);
  // trains: two 3-car sets
  const trains = [];
  for (const [dirz, off, xo] of [[-1, 1260, MX + 2], [1, 600, MX - 2]]) {
    const g = new THREE.Group(); scene.add(g);
    for (let c = 0; c < 3; c++) { const car = metroCar(kit, g); car.position.x = c * 18.6; }
    g.rotation.y = dirz < 0 ? Math.PI / 2 : -Math.PI / 2; trains.push({ g, dirz, off, xo });
  }
  // cars, cyclists
  const cars = [];
  for (let n = 0; n < 60; n++) {
    const dz = n % 2 ? 1 : -1, x = -78 + (dz > 0 ? 3.5 : -3.5);
    const g = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], dz > 0 ? -Math.PI / 2 : Math.PI / 2);
    cars.push({ g, x, dz, z0: (n * 53.7) % 1200, v: 12 + (n % 4) * 1.5 });
  }
  const bikes = [];
  for (let n = 0; n < 24; n++) { const b = bike(kit, scene, P.cars[(n + 2) % P.cars.length]); const dz = n % 2 ? 1 : -1; b.g.rotation.y = dz > 0 ? -Math.PI / 2 : Math.PI / 2; bikes.push({ ...b, dz, x: -68 + dz * 0.7, z0: (n * 71.3) % 800, v: 5 + (n % 3) }); }
  on(t => {
    trains.forEach(o => { const z = -1100 + (((o.off + o.dirz * 18 * t + (o.dirz < 0 ? 2000 : 0)) % 2200) + 2200) % 2200; o.g.position.set(o.xo, DECK + 0.2, z); });
    cars.forEach(c => { const z = -600 + (((c.z0 + c.dz * c.v * t) % 1200) + 1200) % 1200; c.g.position.set(c.x, 0.05, z); });
    bikes.forEach(b => { const z = -400 + (((b.z0 + b.dz * b.v * t) % 800) + 800) % 800; b.g.position.set(b.x, 0.05, z); b.wheels.forEach(w => (w.rotation.z = -t * b.v * 2.9)); });
  });
  // cows: herd east (the gag) + a few south
  const rC = rng(12), cows = [];
  const HERD = V(96, 0, -36);
  for (let n = 0; n < 14; n++) { const c = cow(kit, scene, n); const a = rC() * 6.28, r = 2 + rC() * 13; c.g.position.set(HERD.x + Math.cos(a) * r, 0, HERD.z + Math.sin(a) * r); c.g.rotation.y = rC() * 6.28; cows.push(c); }
  for (let n = 0; n < 8; n++) { const c = cow(kit, scene, n + 1); c.g.position.set(-20 + n * 14 + rC() * 5, 0, 120 + rC() * 30); c.g.rotation.y = rC() * 6.28; cows.push(c); }
  const star = cows[0]; star.g.position.set(HERD.x - 9, 0, HERD.z + 7);
  on(t => cows.forEach((c, n) => { c.head.rotation.z = -0.35 + 0.3 * Math.sin(t * 1.3 + n); }));

  // ---------------- the two blocks ----------------
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const NB = 2 * NS + 4;                                                         // slices + 4 joints
  const bodyM = new THREE.InstancedMesh(unit, kit.mat(0xeeebe4, { unique: true }), NB); bodyM.castShadow = bodyM.receiveShadow = true; scene.add(bodyM);
  const roofM = new THREE.InstancedMesh(unit, kit.mat(0xffffff, { unique: true }), NB); roofM.castShadow = false; roofM.receiveShadow = true; scene.add(roofM);
  const NCELL = 2 * NS * NC * NF * 2;
  const panelM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), NCELL); panelM.castShadow = false; panelM.receiveShadow = true; scene.add(panelM);
  const glassMat = kit.mat(0x2e4256, { unique: true, roughness: 0.25, metalness: 0.3, emissive: 0xffc77a, emissiveIntensity: 0 });
  const glassM = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), glassMat, NCELL); glassM.castShadow = false; glassM.receiveShadow = true; scene.add(glassM);
  [bodyM, roofM, panelM, glassM].forEach(m => (m.frustumCulled = false));
  const cells = [];
  BLOCKS.forEach((b, bi) => { for (let j = 0; j < NS; j++) for (let c = 0; c < NC; c++) for (let f = 0; f < NF; f++) for (const side of [1, -1]) cells.push({ b, bi, j, c, f, side }); });
  // flat groups for the "many layouts" beat: rectangles of 1-2 columns x 1-3 floors per facade
  const rG = rng(33), FLATCOL = [0xf3efe6, 0xd9cbb3, 0xbfc9cf, 0xe8d9c0, 0x9fb3bf, 0xcdb89a, 0xf6e7cf, 0xa9b8a6, 0xe3c9a8, 0xc6ccd4];
  const groupOf = new Map(); let gid = 0; const groupCol = [], groupT = [];
  const ck = (bi, side, col, f) => `${bi}|${side}|${col}|${f}`;
  for (let bi = 0; bi < 2; bi++) for (const side of [1, -1]) for (let col = 0; col < NS * NC; col++) for (let f = 0; f < NF; f++) {
    if (groupOf.has(ck(bi, side, col, f))) continue;
    let w = rG() < 0.45 ? 2 : 1, h = [1, 1, 2, 2, 3][Math.floor(rG() * 5)];
    if (col + w > NS * NC || groupOf.has(ck(bi, side, col + 1, f))) w = 1;
    while (f + h > NF) h--;
    for (let a = 0; a < w; a++) for (let e = 0; e < h; e++) groupOf.set(ck(bi, side, col + a, f + e), gid);
    groupCol.push(FLATCOL[Math.floor(rG() * FLATCOL.length)]); groupT.push(rG()); gid++;
  }
  cells.forEach(o => { o.g = groupOf.get(ck(o.bi, o.side, o.j * NC + o.c, o.f)); });
  // balconies on the V block's south face (side +1): one per slice per floor, staggered columns
  const balc = [];
  for (let j = 0; j < NS; j++) for (let f = 1; f < NF; f++) balc.push({ j, f, c: (f + j * 3 + (j >> 2)) % 2, jit: ((j * 37 + f * 11) % 7 - 3) * 0.07, ts: ((j * 13 + f * 7) % 17) / 17 });
  const flatM = new THREE.InstancedMesh(new THREE.BoxGeometry(2.3, 0.22, 1).translate(0, 0.11, 0.5), kit.mat(0xf4f2ee, { unique: true }), balc.length);
  const triShape = new THREE.Shape([new THREE.Vector2(-1.3, 0), new THREE.Vector2(1.3, 0), new THREE.Vector2(0.2, 4.4)]);
  const triGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.24, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 0.24, 0);
  const triM = new THREE.InstancedMesh(triGeo, kit.mat(0xf7f5f0, { unique: true }), balc.length);
  const railGeo = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-1.25, 0.05), new THREE.Vector2(1.25, 0.05), new THREE.Vector2(0.2, 4.3)]), { depth: 1.0, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, 1.22, 0);
  const railM = new THREE.InstancedMesh(railGeo, new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.32, roughness: 0.1, depthWrite: false }), balc.length);
  [flatM, triM].forEach(m => { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  railM.frustumCulled = false; scene.add(railM);

  const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _S = new THREE.Vector3(), _P = new THREE.Vector3(), _C = new THREE.Color();
  const ZERO = new THREE.Vector3(1e-4, 1e-4, 1e-4);
  const set = (m, i, p, th, s) => { _E.set(0, th, 0); _Q.setFromEuler(_E); _M.compose(p, _Q, s); m.setMatrixAt(i, _M); };

  // state functions
  const tBend0 = T0(4) + 0.5;
  const bendK = t => 0.3 * prog(t, tBend0, D_(4) - 0.4) + 0.7 * prog(t, T0(5) + 0.15, 2.6);
  const growK = (t, bi) => t < T0(1) ? 0 : prog(t, T0(1) + 0.1 + bi * 0.35, 2.1, ease.out);
  const tColor = T0(11) + 0.2;
  let lastKey = '';
  function updateBlocks(t) {
    const k = bendK(t), g0 = growK(t, 0), g1 = growK(t, 1);
    const colPhase = t >= tColor ? Math.min(1, (t - tColor) / 2.6) : 0;
    const popPhase = t >= tColor && t < tColor + 3.6;
    const balPhase = t >= T0(13) ? Math.round((t - T0(13)) * 30) : -1;
    const key = `${k.toFixed(4)}|${g0.toFixed(3)}|${g1.toFixed(3)}|${popPhase ? t.toFixed(3) : colPhase >= 1 ? 'c' : colPhase.toFixed(3)}|${balPhase > 400 ? 'b' : balPhase}`;
    if (key === lastKey) return; lastKey = key;
    const gk = [g0, g1];
    let i = 0;
    BLOCKS.forEach((b, bi) => {
      const hgt = Math.max(0.01, H * gk[bi]);
      for (let j = 0; j < NS; j++) { const s = slice(b, j, k); _P.set(s.x, 0, s.z); set(bodyM, i, _P, s.th, gk[bi] > 0 ? _S.set(s.len + 0.25, hgt, D) : ZERO); _P.y = hgt; set(roofM, i, _P, s.th, gk[bi] > 0 ? _S.set(s.len + 0.3, 0.6, D + 0.3) : ZERO); i++; }
    });
    // joints at the kinks
    for (const b of BLOCKS) for (const kx of kinks(b)) { const bi = BLOCKS.indexOf(b), p = pathAt(b, (kx + L / 2) / L, k); _P.set(p[0], 0, p[1]); const hg = Math.max(0.01, H * gk[bi]); set(bodyM, i, _P, Math.PI / 4, gk[bi] > 0 ? _S.set(D * 0.72, hg, D * 0.72) : ZERO); _P.y = hg; set(roofM, i, _P, Math.PI / 4, gk[bi] > 0 ? _S.set(D * 0.75, 0.6, D * 0.75) : ZERO); i++; }
    while (i < NB) { set(bodyM, i, _P.set(0, -50, 0), 0, ZERO); set(roofM, i, _P, 0, ZERO); i++; }
    bodyM.instanceMatrix.needsUpdate = roofM.instanceMatrix.needsUpdate = true;
    // facade cells
    cells.forEach((o, n) => {
      const vis = gk[o.bi] * NF > o.f + 0.5;
      const s = slice(o.b, o.j, k);
      const pp = popPhase ? Math.sin(Math.PI * clamp((t - tColor - groupT[o.g] * 2.2) / 0.7)) * 0.9 : 0;
      const p = cellPos(o.b, o.j, o.c, o.f, o.side, k, 0.08 + pp);
      const cw = s.len / NC;
      set(panelM, n, p, s.th, vis ? _S.set(cw * 0.93, FL * 0.9, 0.16) : ZERO);
      const pg = cellPos(o.b, o.j, o.c, o.f, o.side, k, 0.16 + pp, 0.55);
      set(glassM, n, pg, s.th, vis ? _S.set(cw * 0.58, FL * 0.56, 0.12) : ZERO);
      const grey = 0xd6d3cd;
      const kc = clamp(colPhase * 1.6 - groupT[o.g] * 0.6);
      _C.setHex(grey).lerp(_C.clone().setHex(groupCol[o.g]), kc); panelM.setColorAt(n, _C);
    });
    panelM.instanceMatrix.needsUpdate = glassM.instanceMatrix.needsUpdate = true; if (panelM.instanceColor) panelM.instanceColor.needsUpdate = true;
    // balconies: flat ones slide out (S13), then sharpen into triangles (S14)
    balc.forEach((o, n) => {
      const s = slice(VB, o.j, k), p = cellPos(VB, o.j, o.c, o.f, 1, k, 0.1, 0);
      const kf = t < T0(13) ? 0 : prog(t, T0(13) + 1.2 + o.ts * 1.6, 0.5, ease.out);
      const tm = T0(14) + 1.0 + o.ts * 2.0, km = t < T0(14) ? 0 : prog(t, tm, 0.45, ease.out);
      set(flatM, n, p, s.th, kf > 0.001 && km < 0.999 ? _S.set(1, 1, Math.max(0.01, 2.4 * kf * (1 - km))) : ZERO);
      const kt = t < tm ? 0 : prog(t, tm, 0.6, ease.back);
      set(triM, n, p, s.th + o.jit, kt > 0.001 ? _S.set(Math.max(0.01, 0.6 + 0.4 * kt), 1, Math.max(0.01, kt)) : ZERO);
      set(railM, n, p, s.th + o.jit, kt > 0.001 ? _S.set(Math.max(0.01, 0.6 + 0.4 * kt), 1, Math.max(0.01, kt)) : ZERO);
    });
    flatM.instanceMatrix.needsUpdate = triM.instanceMatrix.needsUpdate = railM.instanceMatrix.needsUpdate = true;
  }
  const balcPos = (j, f, along = 0) => { const o = balc.find(b => b.j === j && b.f === f); const s = slice(VB, j, 1); const p = cellPos(VB, j, o.c, f, 1, 1, 0.1, 0); const th = s.th + o.jit; return p.add(V(Math.sin(th) * along, 0.24, Math.cos(th) * along)); };
  const balcDir = (j, f) => { const o = balc.find(b => b.j === j && b.f === f); const th = slice(VB, j, 1).th + o.jit; return V(Math.sin(th), 0, Math.cos(th)); };

  // ---------------- sight-line rods ----------------
  const rodMat = kit.mat(0xff7a3d, { unique: true, emissive: 0xff7a3d, emissiveIntensity: 0.7 });
  const rayMat = kit.mat(0xffb13d, { unique: true, emissive: 0xffa020, emissiveIntensity: 1.0 });
  const straightRods = [];
  for (const j of [2, 5, 8, 11, 14, 17]) for (const f of [2, 5, 8]) { const m = makeRod(rodMat, 0.18); scene.add(m); straightRods.push({ m, j, f, ts: ((j * 3 + f) % 7) / 7 }); }
  // diagonal views: rays along each facade's normal that clear the other block
  const inBlock = (b, x, z) => { if (x < -L / 2 - 3 || x > L / 2 + 3) return false; for (let j = 0; j < NS; j++) { const s = slice(b, j, 1); const dx = x - s.x, dz = z - s.z; const u = dx * s.tx + dz * s.tz, w = dx * s.nx + dz * s.nz; if (Math.abs(u) <= s.len / 2 + 0.5 && Math.abs(w) <= D / 2 + 1) return true; } return false; };
  const rays = [];
  for (const [b, other, side] of [[MB, VB, -1], [VB, MB, 1]]) for (let j = 1; j < NS; j += 2) {
    const s = slice(b, j, 1), a = cellPos(b, j, 0, 6, side, 1, 0.3), dx = s.nx * side, dz = s.nz * side;
    let len = 0; for (; len < 75; len += 1) if (inBlock(other, a.x + dx * len, a.z + dz * len)) break;
    if (len >= 60) { const m = makeRod(rayMat, 0.6); scene.add(m); rays.push({ m, a, b: V(a.x + dx * 60, a.y - 6, a.z + dz * 60), ts: rays.length * 0.13 }); }
  }

  // ---------------- people, bubbles, labels ----------------
  const pV = personArms(kit, scene, 1), pM = personArms(kit, scene, 2);
  const ledgeV = kit.box(scene, [2.2, 0.15, 1.2], 0xeeebe4, [0, 0, 0]), ledgeM = kit.box(scene, [2.2, 0.15, 1.2], 0xeeebe4, [0, 0, 0]);
  const WJ = 9, WF = 4;
  const posV = cellPos(VB, WJ, 0, WF, 1, 0, 0.75, 0), posM = cellPos(MB, WJ, 0, WF, -1, 0, 0.75, 0);
  ledgeV.position.copy(posV).add(V(0, -0.08, 0)); ledgeM.position.copy(posM).add(V(0, -0.08, 0));
  pV.position.copy(posV); pV.rotation.y = -Math.PI / 2; pM.position.copy(posM); pM.rotation.y = Math.PI / 2;
  const bubHi = kit.bubble(scene, 'Hi... again.', [0, 0, 0], 1.5); bubHi.visible = false;
  // balcony chatters (S15+)
  const chat = [[4, 2], [6, 5], [9, 3], [12, 6], [15, 4], [17, 7], [2, 6], [13, 2]].map(([j, f], n) => { const p = personArms(kit, scene, n + 3); p.visible = false; return { p, j, f, n }; });
  // labels
  const Lb = (txt) => { const s = kit.label(scene, txt, [0, 0, 0], 5); s.visible = false; return s; };
  const lbl230 = Lb('230 HOMES'), lblV = Lb('V'), lblM = Lb('M'), lblShort = Lb('SHORT CORRIDORS'), lbl80 = Lb('80+ LAYOUTS'), title = Lb('VM HOUSES'), sub = Lb('Copenhagen · 2005');

  // corridor glow (S9): one bar per M arm, light at both ends
  const corrMat = kit.mat(0xffd27a, { unique: true, emissive: 0xffc35a, emissiveIntensity: 0.9 });
  const sunMat = kit.mat(0xffffff, { unique: true, emissive: 0xfff3c4, emissiveIntensity: 1.2 });
  const corrBars = [];
  for (let a = 0; a < 4; a++) {
    const A = pathAt(MB, (a * 25 + 3) / L, 1), B = pathAt(MB, (a * 25 + 22) / L, 1), y = H + 1.2;
    const m = makeRod(corrMat, 1.5); scene.add(m);
    const e1 = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 8), sunMat), e2 = e1.clone(); scene.add(e1, e2); e1.visible = e2.visible = false;
    corrBars.push({ m, a: V(A[0], y, A[1]), b: V(B[0], y, B[1]), e1, e2, ts: a * 0.25 });
  }

  // ---------------- interior sets (far west, hidden behind the city) ----------------
  // S8 long dark corridor
  const CX = -1500, CZ = 0;
  const corr = new THREE.Group(); corr.position.set(CX, 0, CZ); scene.add(corr);
  kit.box(corr, [130, 0.1, 2.6], 0x5a3a34, [0, 0, 0]);
  kit.box(corr, [130, 0.3, 2.8], 0x3d3a38, [0, 2.7, 0]);
  for (const z of [-1.4, 1.4]) kit.box(corr, [130, 2.9, 0.2], 0x6b6a60, [0, 0, z]);
  kit.box(corr, [0.2, 2.9, 2.8], 0x111111, [65, 0, 0]);
  kit.box(corr, [0.2, 2.9, 2.8], 0x111111, [-65, 0, 0]);
  const doorG = [], frameG = [];
  for (let x = -62; x < 62; x += 4.2) for (const z of [-1.28, 1.28]) { doorG.push(boxGeo(1.0, 2.1, 0.08, x + (z > 0 ? 1.4 : 0), 0, z)); frameG.push(boxGeo(1.2, 2.25, 0.05, x + (z > 0 ? 1.4 : 0), 0, z * 1.02)); }
  merged(kit, corr, frameG, 0x2f2c29); merged(kit, corr, doorG, 0x7a5236);
  const lampMat = kit.mat(0xfff0c8, { unique: true, emissive: 0xfff0c8, emissiveIntensity: 0.9 });
  const lamps = [];
  for (let x = -60; x < 62; x += 7) lamps.push(kit.box(corr, [0.9, 0.06, 0.5], 0, [x, 2.62, 0], { material: x === -32 ? kit.mat(0xfff0c8, { unique: true, emissive: 0xfff0c8, emissiveIntensity: 0.9 }) : lampMat }));
  const flick = lamps.find(l => Math.abs(l.position.x + 32) < 0.1);
  for (let x = -60; x < 62; x += 9) kit.box(corr, [0.5, 0.5, 0.3], 0x24201e, [x + 2, 0, -1.15]);    // trash bins / clutter
  const walker = personArms(kit, corr, 5); walker.position.set(30, 0, 0.4); walker.rotation.y = Math.PI;

  // S12 double-height flat (cut-away), looking out to the fields in the south
  const FXo = -1500, FZo = 400;
  const flat = new THREE.Group(); flat.position.set(FXo, 0, FZo); scene.add(flat);
  kit.box(flat, [9, 0.3, 13], 0xc9a77c, [0, -0.3, 0]);                      // oak floor
  kit.box(flat, [9, 0.3, 13], 0xf2efe8, [0, 6.2, 0]);                       // roof
  kit.box(flat, [0.3, 6.5, 13], 0xf4f1ea, [4.6, 0, 0]);                     // east wall
  kit.box(flat, [0.3, 6.5, 13], 0xf4f1ea, [-4.6, 0, 0]);                    // west wall
  // north wall with a tall window (double height)
  kit.box(flat, [3, 6.5, 0.3], 0xf4f1ea, [-3.1, 0, -6.5]); kit.box(flat, [3, 6.5, 0.3], 0xf4f1ea, [3.1, 0, -6.5]);
  kit.box(flat, [3.2, 6.0, 0.08], 0, [0, 0.2, -6.5], { material: new THREE.MeshStandardMaterial({ color: 0xbfe0f5, transparent: true, opacity: 0.25 }) });
  for (let y = 1.5; y < 6; y += 1.5) kit.box(flat, [3.2, 0.08, 0.12], 0x333333, [0, y, -6.5]);
  // south wall: full-width glass
  kit.box(flat, [9, 0.5, 0.3], 0xf4f1ea, [0, 0, 6.5]); kit.box(flat, [9, 0.4, 0.3], 0xf4f1ea, [0, 5.8, 6.5]);
  for (const x of [-4.4, -1.5, 1.5, 4.4]) kit.box(flat, [0.12, 6, 0.14], 0x333333, [x, 0, 6.5]);
  // mezzanine over the south half, glass balustrade, stair
  kit.box(flat, [9, 0.3, 6.3], 0xeeeae0, [0, 3.0, 3.2]);
  kit.box(flat, [9, 1.0, 0.06], 0, [0, 3.3, 0.05], { material: new THREE.MeshStandardMaterial({ color: 0xcfe6f2, transparent: true, opacity: 0.3 }) });
  for (let s = 0; s < 10; s++) kit.box(flat, [1.0, 0.3, 0.35], 0x8c6a4a, [3.8, s * 0.3, -0.6 - s * 0.35]);
  // furniture
  kit.box(flat, [3.0, 0.45, 1.0], 0x4f8fd6, [-1.5, 0, -3.6]); kit.box(flat, [3.0, 0.5, 0.25], 0x4f8fd6, [-1.5, 0.45, -4.0]);
  kit.box(flat, [1.4, 0.4, 0.8], 0xc79a58, [-1.5, 0, -2.3]);
  kit.box(flat, [0.6, 1.2, 0.6], 0x6faa55, [-3.8, 0, -5.6]); kit.box(flat, [2.2, 0.75, 1.0], 0xd9cbb3, [-1.5, 3.3, 4.5]);
  kit.box(flat, [0.4, 2.2, 3.6], 0xb98b4e, [-4.3, 3.3, 3.5]);                    // bookshelf upstairs
  const mezP = personArms(kit, flat, 6); mezP.position.set(1.4, 3.15, 4.8);
  const downP = personArms(kit, flat, 0); downP.position.set(-3.0, 0, -4.6);
  for (let n = 0; n < 6; n++) { const c = cow(kit, scene, n); c.g.position.set(FXo - 25 + n * 9, 0, FZo + 40 + (n % 3) * 8); c.g.rotation.y = n * 1.1; cows.push(c); }
  for (let x = -60; x < 60; x += 8) kit.tree(scene, [FXo + x, 0, FZo + 75 + (x % 3)], 2.0);
  for (let x = -40; x < 40; x += 10) kit.tree(scene, [FXo + x, 0, FZo - 30], 1.8);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const bino = new THREE.Group(); gus.add(bino); bino.position.set(0.98, 1.28, 0);
  for (const s of [1, -1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.32, 10), kit.mat(0x2b2f36)); c.rotation.z = Math.PI / 2; c.position.set(0, 0, 0.12 * s); bino.add(c); }
  bino.visible = false;
  const bubCow = kit.bubble(scene, 'Hi!', [0, 0, 0], 1.6); bubCow.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.42); bubNext.visible = false;
  // gag spot: M block, outer east arm, north face, floor 5
  const GJ = 17, GF = 5, gs = slice(MB, GJ, 1);
  const gusLedge = cellPos(MB, GJ, 0, GF, -1, 1, 0.9, 0);
  const ledgeG = kit.box(scene, [2.4, 0.15, 1.6], 0xeeebe4, [0, 0, 0]); ledgeG.position.copy(gusLedge).add(V(0, -0.1, 0)); ledgeG.rotation.y = gs.th; ledgeG.visible = false;
  const gDir = V(-gs.nx, 0, -gs.nz);                                             // outward from the north face
  const gusAt = gusLedge.clone().add(V(0, 0.05, 0));
  // ending spot: V balcony tip, west arm
  const EJ = 6, EF = 3;
  const gusEnd = balcPos(EJ, EF, 2.9), eDir = balcDir(EJ, EF);

  // ---------------- sky overrides (day/night flicker in S3) ----------------
  const skyDay = new THREE.Color(P.sky), skyNight = new THREE.Color(0x1b2440), fogDay = new THREE.Color(P.skyHorizon);
  let savedBg = null;
  function skyOverride(col, k) {
    if (k > 0.001) { if (!savedBg) savedBg = scene.background; scene.background = skyDay.clone().lerp(col, k); scene.fog.color.copy(fogDay.clone().lerp(col, k)); }
    else if (savedBg) { scene.background = savedBg; savedBg = null; scene.fog.color.copy(fogDay); }
  }

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(15) - 0.2, 1.4);
    const nightK = t >= T0(3) + 1.4 && t < T0(4) ? 0.5 - 0.5 * Math.cos(2 * Math.PI * 2 * clamp((t - T0(3) - 1.4) / (T1(3) - T0(3) - 1.4))) : 0;
    if (nightK > 0.001) skyOverride(skyNight, nightK * 0.9); else { skyOverride(skyDay, 0); setGolden(gk); }
    hemi.intensity = (1.5 - 0.5 * gk) * (1 - 0.65 * nightK);
    // sun: follows the area being filmed; from the south, fairly high
    const inCorr = t >= T0(8) && t < T0(9), inFlat = t >= T0(12) && t < T0(13);
    const f = inCorr ? V(CX, 0, CZ) : inFlat ? V(FXo, 0, FZo) : t < T0(1) ? V(-60, 0, 0) : V(0, 0, 0);
    sun.target.position.copy(f); sun.position.set(f.x + 90 + 120 * gk, 190 - 120 * gk, f.z + 150);
    sun.intensity = 2.6 * (1 - 0.85 * nightK);
    glassMat.emissiveIntensity = nightK * 1.4 + (t >= T0(16) ? 0.35 * gk : 0);
    chalk.visible = t < T0(1) + 1.5; pave.visible = t >= T0(1);
    updateBlocks(t);
    // roof tint for the letters (S5)
    const tV = at(/^V\b|^V,|^vee/i, T0(5)) ?? T0(5) + 1, tM = at(/^M\b|^M,|^em/i, T0(5) + 0.5) ?? T0(5) + 2.4;
    const lit = t >= T0(5) && t < T0(6);
    for (let i = 0; i < NB; i++) { const bi = i < NS ? 0 : i < 2 * NS ? 1 : (i - 2 * NS < 1 ? 0 : 1); const on_ = lit && (bi === 0 ? t >= tV : t >= tM); roofM.setColorAt(i, _C.setHex(on_ ? (bi === 0 ? 0xff7a3d : 0x4fa3e0) : 0xffffff)); }
    roofM.instanceColor.needsUpdate = true;
    // straight sight lines (S2-S3)
    const tSt = at(/^stares/i, T0(2)) ?? T0(2) + 1.4;
    straightRods.forEach(o => { const on_ = t >= tSt - 0.2 && t < T0(4); if (!on_) { o.m.visible = false; return; } setRod(o.m, cellPos(VB, o.j, 0, o.f, 1, 0, 0.3), cellPos(MB, o.j, 0, o.f, -1, 0, 0.3), prog(t, tSt - 0.2 + o.ts * 0.6, 0.5, ease.out)); });
    // diagonal views (S6)
    rays.forEach(o => { const on_ = t >= T0(6) + 0.4 && t < T0(7); if (!on_) { o.m.visible = false; return; } setRod(o.m, o.a, o.b, prog(t, T0(6) + 0.4 + o.ts, 1.0, ease.out)); });
    // corridor bars (S9)
    corrBars.forEach(o => { const on_ = t >= T0(9) + 0.6 && t < T0(10); o.e1.visible = o.e2.visible = on_ && t > T0(9) + 1.4 + o.ts; if (!on_) { o.m.visible = false; return; }
      const k = prog(t, T0(9) + 0.6 + o.ts, 0.7, ease.out), mid = o.a.clone().lerp(o.b, 0.5);
      setRod(o.m, mid.clone().lerp(o.a, k), mid.clone().lerp(o.b, k), 1);
      const pz = 1 + 0.25 * Math.sin(t * 6 + o.ts * 9); o.e1.position.copy(o.a); o.e2.position.copy(o.b); o.e1.scale.setScalar(pz); o.e2.scale.setScalar(pz); });
    // S3 the wave
    const s3 = t >= T0(2) && t < T0(4);
    pV.visible = pM.visible = ledgeV.visible = ledgeM.visible = s3;
    if (s3) { const w = t >= T0(3) ? 0.55 + 0.3 * Math.sin(t * 9) : 0, w2 = t >= T0(3) + 0.5 ? 0.55 + 0.3 * Math.sin(t * 9 + 1) : 0; pV.userData.pose(w, 0); pM.userData.pose(w2, 0); }
    bubHi.position.copy(posM).add(V(0.4, 2.1, 0)); bubHi.visible = t >= T0(3) + 0.9 && t < T0(4); if (bubHi.visible) pop(bubHi, t, T0(3) + 0.9);
    // corridor: flickering lamp, walker
    if (flick) flick.material.emissiveIntensity = Math.sin(t * 37) > 0.2 ? 0.9 : 0.05;
    walker.position.x = 30 - 1.1 * (t - T0(8)); walker.userData.pose(0.08 * Math.sin(t * 6), 0);
    mezP.userData.pose(0.25 + 0.2 * Math.sin(t * 2), 0); downP.rotation.y = 0.4 * Math.sin(t * 0.8);
    // balcony chatters
    chat.forEach(o => { o.p.visible = t >= T0(15) - 0.1; if (!o.p.visible) return; const p = balcPos(o.j, o.f, 1.3), d = balcDir(o.j, o.f); o.p.position.copy(p); o.p.rotation.y = Math.atan2(-d.z, d.x) + (o.n % 2 ? 0.9 : -0.9); o.p.userData.pose(0.3 + 0.25 * Math.sin(t * 4 + o.n), 0.1); });
    // Gus: gag (S7) and ending (S17)
    gus.visible = false; bino.visible = false; ledgeG.visible = t >= T0(6) && t < T0(9);
    star.leg.rotation.z = 0; star.leg.rotation.x = 0;
    if (t >= T0(7) && t < T0(8)) {
      gus.visible = true;
      const k = prog(t, T0(7) - 0.1, 0.7, ease.out);
      gus.position.copy(gusAt).add(V(gDir.x * 3 * (1 - k), 2.5 * (1 - k), gDir.z * 3 * (1 - k)));
      gus.rotation.set(0, Math.atan2(-gDir.z, gDir.x) - 0.15, 0);
      gus.userData.flap(t, k < 0.98);
      if (k >= 0.98 && t > T0(7) + 1.1 && t < T0(7) + 2.8) { gus.children.filter(c => c.isGroup && c.userData.side === 1).forEach(w => (w.rotation.x = -1.2 + 0.5 * Math.sin(t * 12))); }
      bino.visible = t > T0(7) + 0.7; if (bino.visible) { const kb = prog(t, T0(7) + 0.7, 0.3, ease.back); bino.scale.setScalar(Math.max(0.01, kb)); bino.rotation.z = -0.25; gus.rotation.z = -0.12; }
      // the cow waves back
      const tw = T0(7) + D_(7) * 0.62;
      if (t > tw) { star.leg.rotation.z = 1.9 + 0.35 * Math.sin((t - tw) * 10); }
      star.g.rotation.y = Math.atan2(-(gusAt.z - star.g.position.z), gusAt.x - star.g.position.x);
      star.head.rotation.z = t > tw - 0.6 ? 0.35 : star.head.rotation.z;
    } else if (t >= T0(17)) {
      gus.visible = true; const k = 1;
      gus.position.copy(gusEnd).add(V(eDir.x * 2.5 * (1 - k), 2.2 * (1 - k), eDir.z * 2.5 * (1 - k)));
      const c = camera.position; gus.rotation.set(0, Math.atan2(-(c.z - gus.position.z), c.x - gus.position.x) + 0.3 + 0.08 * Math.sin(t * 3.1), 0);
      gus.position.y += t > T0(17) + 1.2 ? Math.abs(Math.sin((t - T0(17) - 1.2) * 5)) * 0.1 : 0;
      gus.userData.flap(t, k < 0.98);
      gus.children.filter(c => c.isGroup).forEach(w => (w.rotation.x = w.userData.side === 1 && t > T0(17) + 0.5 ? -1.0 + 0.25 * Math.sin(t * 14) : w.userData.side * 1.3));
    }
    const cp = star.g.position; bubCow.position.set(cp.x + 0.6, 2.8, cp.z); bubCow.visible = t >= T0(7) + D_(7) * 0.66 && t < T0(8); if (bubCow.visible) pop(bubCow, t, T0(7) + D_(7) * 0.66);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: race under the metro viaduct against an oncoming train, then crane up over the empty field
  dir.follow(0, (t, u) => {
    const up = prog(t, 2.9, 2.1, ease.inOut);
    const z = -190 + 48 * t;
    const yaw = 0.6 * Math.sin(t * 3.0 + 0.3);                               // weave between the train and the tree row
    const pos = V(lerp(MX + 6.2, -80, up), lerp(8.6 + 0.6 * Math.sin(t * 3.1), 36, up), z + lerp(0, 20, up));
    const near = V(pos.x + Math.sin(yaw) * 12 - 3, lerp(7.5, 8, up), z + Math.cos(yaw) * 12);
    const look = near.lerp(V(0, 2, -20), up);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 two slabs rise
  dir.add({ t0: T0(1), from: { pos: [-62, 34, 112], look: [5, 10, 0] }, to: { pos: [-44, 26, 84], look: [8, 14, 0] }, drift: 0.2, push: 0.05 });
  // S2 along the gap, facing the M facade obliquely as the sight lines shoot across
  dir.follow(T0(2), (t, u) => { const x = lerp(-72, -30, ease.cruise(u)); return { pos: [x, lerp(16, 12, u), -13], look: [x + 26, 11, 22.5] }; });
  // S3 over the shoulder of the waving resident (long lens)
  dir.follow(T0(3), (t, u) => {
    const k = ease.cruise(u), p = posV.clone().add(V(lerp(-2.4, 1.4, k), 1.9 + 0.5 * Math.sin(t * 1.7), lerp(-0.2, 0.1, k)));
    return { pos: p.toArray(), look: posM.clone().add(V(lerp(-2.6, 1.0, k), 1.0 + 0.6 * Math.sin(t * 2.3), 0)).toArray() };
  }, 10);
  // S4 high from the south-east, the bend begins
  dir.add({ t0: T0(4), orbit: { center: [0, 8, 0], radius: 105, radius2: 85, height: 80, height2: 66, a0: 1.0, a1: 0.2, lookY: 0 }, push: 0 });
  // S5 straight down: they spell their name
  dir.follow(T0(5), (t, u) => { const a = lerp(-1.15, 0.12, ease.out(u)); return { pos: [0, lerp(160, 130, ease.cruise(u)), 1], look: [0, 0, 0], up: [Math.sin(a), 0, -Math.cos(a)] }; });
  // S6 views slide past the neighbours
  dir.add({ t0: T0(6), orbit: { center: [20, 8, 0], radius: 85, radius2: 62, height: 46, height2: 34, a0: 1.35, a1: 0.35, lookY: 0 }, push: 0 });
  // S7 Gus and his binoculars, then along his sight line to the cows
  dir.follow(T0(7), (t, u) => {
    const side = V(-gDir.z, 0, gDir.x);
    const ph = prog(t, T0(7) + D_(7) * 0.45, D_(7) * 0.4, ease.inOut);
    const p1 = gusAt.clone().addScaledVector(gDir, lerp(2.4, 1.8, u)).addScaledVector(side, 0.9).add(V(0, 0.75, 0));
    const l1 = gusAt.clone().add(V(0, 0.3, 0)).addScaledVector(gDir, 0.1);
    const sc = star.g.position.clone();
    const p2 = sc.clone().add(V(-9, 3.2, 6)).lerp(sc.clone().add(V(-6, 2.4, 4)), clamp((u - 0.85) / 0.15));
    const l2 = sc.clone().add(V(0, 1.3, 0));
    return { pos: p1.lerp(p2, ph).toArray(), look: l1.lerp(l2, ph).toArray() };
  });
  // S8 down an endless dark corridor
  dir.follow(T0(8), (t, u) => { const x = CX - 60 + 17 * (t - T0(8)); return { pos: [x, 1.65 + 0.1 * Math.sin(t * 7), CZ + 0.4 * Math.sin(t * 2.2)], look: [x + 10, 1.4 + 0.3 * Math.sin(t * 1.9), CZ - 0.6 * Math.sin(t * 2.2)] }; });
  // S9 over the M: short corridors, light at both ends
  dir.add({ t0: T0(9), orbit: { center: [0, 20, 30], radius: 52, radius2: 42, height: 92, height2: 80, a0: 0.3, a1: -0.3, lookY: 0 }, push: 0 });
  // S10 close along the M's south face: identical boxes
  const camAlong = (j, out, f) => cellPos(MB, Math.min(NS - 1, Math.max(0, Math.floor(j))), 0, f, 1, 1, out);
  dir.follow(T0(10), (t, u) => {
    const jj = lerp(5.2, 9.2, ease.cruise(u)), s = slice(MB, Math.floor(jj), 1), fr = jj - Math.floor(jj);
    const base = camAlong(jj, 9, 2).addScaledVector(V(s.tx, 0, s.tz), (fr - 0.5) * s.len);
    const look = camAlong(jj, 0, 5).addScaledVector(V(s.tx, 0, s.tz), (fr - 0.5) * s.len + 10);
    return { pos: base.add(V(0, lerp(1, 4, u), 0)).toArray(), look: look.toArray() };
  });
  // S11 the facade shuffles into many layouts
  dir.follow(T0(11), (t, u) => {
    const jj = lerp(10.2, 14.4, ease.cruise(u)), s = slice(MB, Math.floor(jj), 1), fr = jj - Math.floor(jj);
    const base = camAlong(jj, lerp(14, 20, u), 3).addScaledVector(V(s.tx, 0, s.tz), (fr - 0.5) * s.len);
    const look = camAlong(jj, 0, 5).addScaledVector(V(s.tx, 0, s.tz), (fr - 0.5) * s.len + 6);
    return { pos: base.add(V(0, lerp(2, 9, u), 0)).toArray(), look: look.toArray() };
  });
  // S12 inside a flat: up through the double-height space to the southern view
  dir.follow(T0(12), (t, u) => {
    const k = ease.cruise(u);
    const zz = lerp(1.0, -2.2, ease.inOut(clamp(u / 0.42))) + lerp(0, 6.0, ease.inOut(clamp((u - 0.42) / 0.58)));
    const pos = V(FXo + lerp(1.2, -0.6, k), lerp(1.5, 4.9, ease.inOut(clamp((u - 0.1) / 0.4))), FZo + zz);
    const look = V(FXo + lerp(-0.5, 0.2, k), lerp(5.2, 4.2, k), FZo + lerp(-8, 30, ease.inOut(clamp((u - 0.25) / 0.5))));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S13-S14 up the V's south face: flat balconies, then shark teeth
  dir.follow(T0(13), (t, u) => {
    const uu = clamp((t - T0(13)) / (T1(14) - T0(13))), k = ease.cruise(uu);
    const s = slice(VB, 13, 1), n = V(s.nx, 0, s.nz), tg = V(s.tx, 0, s.tz);
    const c = V(s.x, 0, s.z);
    const pos = c.clone().addScaledVector(n, lerp(22, 16, k)).addScaledVector(tg, lerp(-14, 8, k)).add(V(0, lerp(4, 22, k), 0));
    const look = c.clone().addScaledVector(n, 3).addScaledVector(tg, lerp(4, 16, k)).add(V(0, lerp(14, 16, k), 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S15 golden hero of the spiky facade
  dir.follow(T0(15), (t, u) => {
    const k = ease.cruise(u), s = slice(VB, 5, 1), n = V(s.nx, 0, s.nz), tg = V(s.tx, 0, s.tz), c = V(s.x, 0, s.z);
    const pos = c.clone().addScaledVector(n, lerp(30, 24, k)).addScaledVector(tg, lerp(-22, 10, k)).add(V(0, lerp(20, 13, k), 0));
    const look = c.clone().addScaledVector(n, 2).addScaledVector(tg, lerp(-4, 14, k)).add(V(0, lerp(13, 12, k), 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S16 orbit both blocks
  dir.add({ t0: T0(16), orbit: { center: [0, 10, 0], radius: 150, radius2: 128, height: 70, height2: 52, a0: -0.9, a1: -0.35, lookY: 0 }, push: 0 });
  // S17 alongside Gus on a balcony tip; he sits low in frame and faces the lens
  dir.follow(T0(17), (t, u) => {
    const k = ease.linear(u), dist = lerp(3.25, 3.0, k), ang = lerp(1.6, -0.4, k);
    const side = V(-eDir.z, 0, eDir.x);
    const pos = gusEnd.clone().addScaledVector(eDir, Math.cos(ang) * dist).addScaledVector(side, Math.sin(ang) * dist).add(V(0, lerp(1.05, 0.45, k), 0));
    const g = gusEnd.clone().add(V(0, 0.32, 0));
    const dv = g.clone().sub(pos).normalize(), ax = dv.clone().cross(V(0, 1, 0)).normalize();
    dv.applyAxisAngle(ax, Math.atan(0.38 * 0.829));
    return { pos: pos.toArray(), look: pos.clone().addScaledVector(dv, 10).toArray() };
  });

  const t230 = at(/^230|^thirty/i), t80 = at(/^80|^eighty/i, T0(11)), t2005 = at(/^2005|^two/i, T0(15));
  dir.punch([t230, T0(2) + 0.3, at(/^V\b|^V,/i, T0(5)), at(/^M\b|^M,/i, T0(5) + 0.5), T0(8) + 0.2, t80, T0(14) + 0.9, t2005].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // ---------------- post-camera: HUD labels, bubble guards ----------------
  const fwd = V(0, 0, 0), upV = V(0, 0, 0), rightV = V(0, 0, 0), v = V(0, 0, 0);
  dir.post.push(t => { if (t < T0(1)) { const r = 0.2 * Math.sin(t * 3.8) * (1 - prog(t, 3.0, 1.3)); camera.rotateZ(r); camera.updateMatrixWorld(); } });
  dir.post.push(t => {
    const halfV = Math.tan(Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * 16 / 9));
    const Hd = (o, t0, t1, fy, hf, fx = 0.5) => { if (t0 == null || t < t0 || t >= t1) { o.visible = false; return; }
      const d = 20; camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1); rightV.setFromMatrixColumn(camera.matrixWorld, 0);
      o.position.copy(camera.position).addScaledVector(fwd, d).addScaledVector(upV, (1 - 2 * fy) * d * halfV).addScaledVector(rightV, (2 * fx - 1) * d * halfV * 9 / 16);
      const bs = o.userData.baseScale || (o.userData.baseScale = o.scale.clone()); const asp = bs.x / bs.y;
      const k = prog(t, t0, 0.45, ease.back), h = 2 * d * halfV * hf * k; o.scale.set(Math.max(1e-3, h * asp), Math.max(1e-3, h), 1); o.visible = k > 0.001;
      const maxW = 2 * d * halfV * (9 / 16) * 0.86; if (o.scale.x > maxW) o.scale.multiplyScalar(maxW / o.scale.x);
    };
    Hd(lbl230, (t230 ?? 1.2) - 0.1, T0(1), 0.2, 0.06);
    Hd(lblV, at(/^V\b|^V,/i, T0(5)) ?? T0(5) + 1, T0(6), 0.15, 0.09, 0.5);
    Hd(lblM, at(/^M\b|^M,/i, T0(5) + 0.5) ?? T0(5) + 2.4, T0(6), 0.85, 0.09, 0.5);
    Hd(lblShort, at(/^short/i, T0(9)) ?? T0(9) + 2, T0(10), 0.2, 0.05);
    Hd(lbl80, (t80 ?? T0(11) + 1.3) - 0.1, T0(12), 0.2, 0.06);
    Hd(title, T0(15) + 0.4, T0(16), 0.15, 0.065);
    Hd(sub, T0(15) + 0.9, T0(16), 0.25, 0.04);
    // Gus faces the lens in the final shot (camera is final here)
    if (t >= T0(17)) { const c = camera.position; gus.rotation.set(0, Math.atan2(-(c.z - gus.position.z), c.x - gus.position.x) + 0.3 + 0.08 * Math.sin(t * 3.1), 0); }
    // Next? bubble beside Gus, kept below the caption band
    if (t >= T0(17) + 0.6) {
      rightV.setFromMatrixColumn(camera.matrixWorld, 0);
      bubNext.position.copy(gus.position).add(V(0, 0.2, 0)).addScaledVector(rightV, 0.42);
      bubNext.visible = true; pop(bubNext, t, T0(17) + 0.6);
      bubNext.updateMatrixWorld(); const ndc = bubNext.position.clone().project(camera);
      camera.getWorldDirection(fwd); v.copy(bubNext.position).sub(camera.position); const d = v.dot(fwd), half = d * halfV;
      const top = ndc.y + bubNext.scale.y / half; upV.setFromMatrixColumn(camera.matrixWorld, 1);
      if (top > -0.16) bubNext.position.addScaledVector(upV, (-0.16 - top) * half);
      bubNext.userData.home = bubNext.position.clone();
    } else bubNext.visible = false;
    // world bubbles: keep out of the caption band (push above)
    camera.getWorldDirection(fwd); upV.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const o of [bubHi, bubCow]) {
      if (!o.visible) continue;
      v.copy(o.position).sub(camera.position); const d = v.dot(fwd); if (d <= 0.5) continue;
      const half = d * halfV, ndc = o.position.clone().project(camera);
      const hN = o.scale.y / half, bottom = ndc.y - o.center.y * hN, top = bottom + hN;
      if (bottom > 0.2 || top < -0.2) continue;
      o.position.addScaledVector(upV, (0.2 - bottom) * half);
    }
  });

  // framing checks
  const blockers = [bodyM, panelM, flatM, triM];
  const check = (name, tt, target) => { dir.apply(tt); if (!kit.isClear(blockers, camera.position.toArray(), target, 1.0)) console.error(`blocked: ${name} @${tt.toFixed(1)}`); };
  updaters.forEach(f => f(T0(17) + 1)); check('gusEnd', T0(17) + 1, gusEnd.toArray()); check('gusEnd2', END - 0.1, gusEnd.toArray());
  updaters.forEach(f => f(T0(7) + 1)); check('gusGag', T0(7) + 1, gusAt.toArray());
  updaters.forEach(f => f(0)); lastKey = '';

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.2, type: 'thud' }, { t: T0(5) + 2.7, type: 'thud' }, { t: T0(9) + 1.4, type: 'ding' }, { t: T0(14) + 2.0, type: 'ding' });
  [t230, T0(2) + 1.4, T0(3) + 0.9, at(/^V\b|^V,/i, T0(5)), at(/^M\b|^M,/i, T0(5) + 0.5), T0(7) + 0.7, T0(7) + D_(7) * 0.66, at(/^short/i, T0(9)), t80, T0(15) + 0.4, T0(17) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  console.error(`vm-houses: ${cells.length} cells, ${balc.length} balconies, ${rays.length} rays, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
