// Leeza SOHO — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Frame: x = east (Lize Road runs along x at z = +100), z = south, y = up. Tower centred on the origin.
// The subway service tunnel runs diagonally under the plot along d = (1, 0, -1)/sqrt2 (floor rotation ROT0 = 45 deg).
import { withFollow, inst, NF, FH, TOP, A, B, W, ROT0, sF, xEnd, rotFinal, halfGeo, toW, bike, filler } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const mk = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const Wd = words || [];
  const at = (re, after = 0, fb = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s ?? fb;
  const _o = new THREE.Object3D();
  const DIR = [Math.SQRT1_2, 0, -Math.SQRT1_2], NRM = [Math.SQRT1_2, 0, Math.SQRT1_2];   // tunnel direction, its normal
  const along = (s, n, y) => [DIR[0] * s + NRM[0] * n, y, DIR[2] * s + NRM[2] * n];

  // ---------------- world: Lize Financial District, Beijing ----------------
  const PL = 75;                                                                     // plot half-size
  const G = 0xe3dccb;
  kit.plane(scene, [3000, 1500 - PL], G, [0, -0.02, -(PL + (1500 - PL) / 2)]);
  kit.plane(scene, [3000, 1500 - PL], G, [0, -0.02, PL + (1500 - PL) / 2]);
  kit.plane(scene, [1500 - PL, 2 * PL], G, [-(PL + (1500 - PL) / 2), -0.02, 0]);
  kit.plane(scene, [1500 - PL, 2 * PL], G, [PL + (1500 - PL) / 2, -0.02, 0]);
  const lidMat = mk(0xd6d0c4, { roughness: 0.9 });
  const lid = kit.box(scene, [2 * PL, 0.6, 2 * PL], 0, [0, -0.6, 0], { material: lidMat });
  const paveMat = mk(0xcfc7b8);
  const paving = [];
  for (let x = -PL + 5; x < PL; x += 10) for (let z = -PL + 5; z < PL; z += 10) if ((Math.abs(x) + Math.abs(z)) % 20 === 0 && Math.hypot(x, z) > 40) paving.push(kit.box(scene, [9.6, 0.05, 9.6], 0, [x, 0, z], { material: paveMat }));
  // pit under the plot (seen when the lid goes x-ray)
  const earth = 0x9b7b5a, pit = new THREE.Group(); scene.add(pit);
  kit.box(pit, [2 * PL, 1, 2 * PL], 0x8a6c4e, [0, -33, 0]);
  const piles = [];
  for (let u = -PL + 2.5; u < PL; u += 5) for (const [x, z] of [[u, -PL + 0.8], [u, PL - 0.8], [-PL + 0.8, u], [PL - 0.8, u]]) piles.push({ p: [x, -32.5, z], s: [1.6, 32.4, 1.6] });
  inst(pit, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0x7a7268), piles);
  for (let y = -28; y < 0; y += 6) for (const [w, d, x, z] of [[2 * PL, 1.2, 0, -PL + 1.6], [2 * PL, 1.2, 0, PL - 1.6], [1.2, 2 * PL, -PL + 1.6, 0], [1.2, 2 * PL, PL - 1.6, 0]]) kit.box(pit, [w, 0.8, d], 0xc9a227, [x, y, z]);
  for (const [w, d, x, z] of [[2 * PL, 1, 0, -PL], [2 * PL, 1, 0, PL], [1, 2 * PL, -PL, 0], [1, 2 * PL, PL, 0]]) kit.box(pit, [w, 32.5, d], earth, [x, -32.5, z]);

  // roads
  const RZ = 100, RX1 = -112, RX2 = 116;
  kit.plane(scene, [2400, 20], 0x8e8c88, [0, 0.03, RZ]);
  kit.plane(scene, [14, 2400], 0x8e8c88, [RX1, 0.035, 0]);
  kit.plane(scene, [14, 2400], 0x8e8c88, [RX2, 0.035, 0]);
  for (let x = -900; x < 900; x += 9) kit.box(scene, [4, 0.05, 0.3], 0xffffff, [x, 0.04, RZ]);
  for (const z of [RZ - 12, RZ + 12]) kit.plane(scene, [2400, 3.4], 0x7e9fbf, [0, 0.045, z]);        // bike lanes
  for (const z of [RZ - 15.5, RZ + 15.5]) kit.plane(scene, [2400, 3.6], 0xd2cbbd, [0, 0.05, z]);     // pavements
  filler(scene, kit, rng, { r0: 230, r1: 760, skip: (x, z) => Math.abs(z - RZ) < 26 || Math.abs(x - RX1) < 16 || Math.abs(x - RX2) < 16, hMax: 80 });
  // Lize district neighbours + construction
  const nb = new THREE.Group(); scene.add(nb);
  for (const [x, z, w, d, h, c] of [[-190, -150, 40, 34, 150, 0x7f9db6], [-150, -210, 30, 30, 112, 0xc8cdd2], [180, -160, 46, 30, 132, 0x8aa6bd], [210, -90, 26, 26, 96, 0xd8d2c6],
    [175, 40, 30, 30, 72, 0xd0c8ba], [-40, -200, 60, 34, 64, 0xc9c1b2], [60, -190, 34, 34, 120, 0x93abc0], [-30, 190, 70, 34, 52, 0xd4cdbf], [90, 200, 36, 36, 104, 0x8fa8bd]]) {
    kit.box(nb, [w, h, d], c, [x, 0, z]);
    for (let y = 8; y < h - 2; y += 8) kit.box(nb, [w + 0.4, 0.8, d + 0.4], 0xe9ecef, [x, y, z]);
  }
  const cranes = [kit.crane(scene, [150, -40], 118, 44), kit.crane(scene, [-150, -60], 100, 40)];
  kit.box(scene, [30, 54, 30], 0xbdb6aa, [150, 0, -62]); kit.box(scene, [28, 40, 28], 0xbdb6aa, [-150, 0, -82]);
  const trees = [];
  for (let x = -400; x <= 400; x += 14) for (const z of [RZ - 19, RZ + 19]) if (Math.abs(x - RX1) > 12 && Math.abs(x - RX2) > 12) trees.push(kit.tree(scene, [x, 0, z], 1.5 + ((x / 14) % 3) * 0.15));
  const plotTrees = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + 0.2; if (Math.abs(Math.sin(a - ROT0 + Math.PI / 2)) < 0.25) continue; plotTrees.push(kit.tree(scene, [Math.cos(a) * 58, 0, Math.sin(a) * 58], 1.7)); }

  // traffic + cyclists + walkers
  const cars = [];
  [['x', RZ - 6, 1], ['x', RZ - 2, 1], ['x', RZ + 2, -1], ['x', RZ + 6, -1], ['z', RX1 - 3, 1], ['z', RX1 + 3, -1], ['z', RX2 - 3, 1], ['z', RX2 + 3, -1]].forEach(([ax, l, d], li) => {
    for (let n = 0; n < 9; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n * 3 + li) % 7]), ax, l, d, x0: n * 53 + li * 23, v: 12 + (n % 3) * 2.5 });
  });
  const cyclists = [];
  for (let n = 0; n < 22; n++) {
    const g = new THREE.Group(); scene.add(g);
    const b = bike(g, kit, P.cars[n % 7]); const p = kit.person(g, [-0.15, 0.55, 0], 0.95); p.rotation.z = -0.2;
    cyclists.push({ g, b, z: n % 2 ? RZ + 12 + (n % 3 - 1) * 0.8 : RZ - 12 + (n % 3 - 1) * 0.8, d: n % 2 ? -1 : 1, x0: n * 37, v: 4.5 + (n % 4) * 0.6 });
  }
  const walkers = [];
  for (let n = 0; n < 36; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: n % 2 ? RZ + 15.5 + (n % 3) * 0.6 : RZ - 15.5 - (n % 3) * 0.6, x0: n * 23.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) });
  const plaza = [];
  for (let n = 0; n < 18; n++) plaza.push({ p: kit.person(scene, [0, 0, 0]), r: 44 + (n % 4) * 4, a0: n * 0.37, v: (n % 2 ? 1 : -1) * 0.035 });

  // ---------------- underground ----------------
  // service tunnel (diagonal)
  const tunG = new THREE.Group(); tunG.rotation.y = ROT0; scene.add(tunG);
  kit.box(tunG, [230, 0.8, 13], 0xb9b4aa, [0, -15.8, 0]);
  for (const z of [-6.5, 6.5]) kit.box(tunG, [230, 8, 0.8], 0xcfcac0, [0, -15, z]);
  const glowMat = mk(0xff8a3d, { emissive: 0xff6b2e, emissiveIntensity: 0.9 });
  for (const z of [-6.5, 6.5]) kit.box(tunG, [230, 0.5, 0.9], 0, [0, -7.2, z], { material: glowMat });
  const ribs = [];
  for (let x = -114; x <= 114; x += 4) { for (const z of [-6.0, 6.0]) ribs.push({ p: [x, -15, z], s: [0.7, 8, 0.4] }); }
  inst(tunG, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0x6d6a64), ribs);
  const sleepers = []; for (let x = -114; x <= 114; x += 2) sleepers.push({ p: [x, -15.4, 0], s: [0.5, 0.25, 4.2] });
  inst(tunG, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0x5a4a3c), sleepers);
  for (const z of [-1.5, 1.5]) kit.box(tunG, [230, 0.25, 0.25], 0x9aa3ad, [0, -15.15, z]);
  const lamps = []; for (let x = -112; x <= 112; x += 8) for (const z of [-5.4, 5.4]) lamps.push({ p: [x, -9.5, z], s: [1.6, 0.4, 0.4] });
  inst(tunG, new THREE.BoxGeometry(1, 1, 1), mk(0xfff2c0, { emissive: 0xffe08a, emissiveIntensity: 1 }), lamps, false);
  const train = new THREE.Group(); tunG.add(train);
  for (let k = 0; k < 5; k++) {
    kit.box(train, [15, 3.4, 3.2], 0xf4f2ed, [k * 16, -15, 0]);
    kit.box(train, [15.1, 0.6, 3.3], 0xd94a3a, [k * 16, -13.6, 0]);
    kit.box(train, [15.1, 0.9, 3.25], 0x2d3a46, [k * 16, -12.6, 0]);
  }
  // metro lines 14 (along x) and 16 (along z), only shown in the S17 cut-away
  const metro = new THREE.Group(); scene.add(metro);
  const mkLine = (rotY, y, col) => {
    const g = new THREE.Group(); g.rotation.y = rotY; g.position.y = y; metro.add(g);
    kit.box(g, [150, 0.8, 11], 0xb9b4aa, [0, 0, 0]);
    for (const z of [-5.5, 5.5]) kit.box(g, [150, 5, 0.6], 0xcfcac0, [0, 0.8, z]);
    for (const z of [-5.5, 5.5]) kit.box(g, [150, 0.5, 0.7], col, [0, 5.8, z], { emissive: col, emissiveIntensity: 0.4 });
    const tr = new THREE.Group(); g.add(tr);
    for (let k = 0; k < 4; k++) { kit.box(tr, [14, 3.2, 3], 0xf4f2ed, [k * 15, 0.8, 0]); kit.box(tr, [14.1, 0.7, 3.1], col, [k * 15, 2.0, 0]); }
    return tr;
  };
  const tr14 = mkLine(0, -28, 0xc98f86), tr16 = mkLine(Math.PI / 2, -21, 0x6aa33a);
  // bike basement (S17)
  const bikeHall = new THREE.Group(); tunG.add(bikeHall);
  for (const z of [-56, 56]) kit.box(bikeHall, [215, 0.8, 96], 0xd9d4cb, [0, -5.8, z]);
  const bikeList = [];
  for (let x = -PL + 3; x < PL - 2; x += 1.25) for (let z = -PL + 3; z < PL - 2; z += 2.6) {
    const lz = -x * Math.sin(-ROT0) + z * Math.cos(-ROT0);
    if (Math.abs(lz) < 10 || (Math.floor((x + PL) / 10) % 4 === 3)) continue;
    bikeList.push([x, z, Math.hypot(x, z)]);
  }
  bikeList.sort((a, b) => a[2] - b[2]); bikeList.length = Math.min(bikeList.length, 2680);
  const NBK = bikeList.length;
  const bikeColors = [0x2d6fc4, 0xf2c14e, 0xe86a5c, 0x3a3f47, 0x6cc3a0];
  const bkFrame = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.5, 0.1), kit.mat(0xffffff), NBK);
  const bkWheel = new THREE.InstancedMesh(new THREE.TorusGeometry(0.33, 0.06, 5, 10), kit.mat(0x222222), NBK * 2);
  for (const m of [bkFrame, bkWheel]) { m.frustumCulled = false; scene.add(m); }
  bikeList.forEach((b, i) => bkFrame.setColorAt(i, new THREE.Color(bikeColors[i % 5])));
  let bikeState = -1;
  function poseBikes(t, t0, dur) {
    const st = t < t0 ? 0 : t > t0 + dur + 0.5 ? 2 : 1;
    if (st === bikeState && st !== 1) return; bikeState = st;
    bikeList.forEach(([x, z], i) => {
      const k = st === 0 ? 0 : st === 2 ? 1 : prog(t, t0 + (i / NBK) * dur, 0.3, ease.back), s = k > 0.002 ? k : 1e-4;
      _o.rotation.set(0, Math.PI / 2, 0); _o.scale.set(s, s, s);
      _o.position.set(x, -5 + 0.62 * s, z); _o.updateMatrix(); bkFrame.setMatrixAt(i, _o.matrix);
      for (const [w, dz] of [[0, -0.55], [1, 0.55]]) { _o.position.set(x, -5 + 0.33 * s, z + dz * s); _o.updateMatrix(); bkWheel.setMatrixAt(2 * i + w, _o.matrix); }
    });
    bkFrame.instanceMatrix.needsUpdate = bkWheel.instanceMatrix.needsUpdate = true;
  }
  // tunnel route painted on the ground (x-ray marker)
  const dashMat = mk(0xff6b2e, { emissive: 0xff6b2e, emissiveIntensity: 0.6 });
  const dashes = [];
  for (let s = -260; s <= 260; s += 8) { const m = kit.box(scene, [5, 0.12, 1.4], 0, along(s, 0, 0.06), { material: dashMat }); m.rotation.y = ROT0; dashes.push(m); }

  // ---------------- the tower: floors split into two halves ----------------
  const slabMat = mk(0xf1efe9, { roughness: 0.6 });
  const glassMat = mk(0x7fa6c4, { roughness: 0.3, metalness: 0.15, emissive: 0xffc173, emissiveIntensity: 0 });
  const slabG = halfGeo(A + 0.9, B + 0.9, W / 2, 0.8), glassG = halfGeo(A, B, W / 2 + 0.4, FH - 0.8), roofG = halfGeo(A + 0.9, B + 0.9, W / 2, 1.2);
  glassG.translate(0, 0.8, 0);
  const floors = [];
  for (let f = 0; f <= NF; f++) {
    const fg = new THREE.Group(); scene.add(fg);
    const halves = [0, 1].map(h => {
      const hg = new THREE.Group(); hg.rotation.y = h ? 0 : Math.PI; fg.add(hg);
      const s = sF(f);
      const sl = new THREE.Mesh(f < NF ? slabG : roofG, slabMat); sl.scale.set(s, 1, s); sl.castShadow = sl.receiveShadow = true; hg.add(sl);
      if (f < NF) { const gl = new THREE.Mesh(glassG, glassMat); gl.scale.set(s, 1, s); gl.receiveShadow = true; hg.add(gl); }
      return hg;
    });
    floors.push({ f, fg, halves });
  }
  // atrium end glazing ("one glass skin") + skylight
  const paneMat = mk(0xbfe6ff, { transparent: true, opacity: 0.3, roughness: 0.05, emissive: 0xffd9a0, emissiveIntensity: 0 }); paneMat.depthWrite = false;
  const paneFrame = mk(0xf1efe9, { roughness: 0.5 });
  const panes = [];
  for (let f = 0; f < NF; f++) for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * (xEnd(f) + 0.3), 0, 0); floors[f].fg.add(g);
    const m = kit.box(g, [0.25, FH - 0.2, W + 1.4], 0, [0, 0.1, 0], { material: paneMat }); m.castShadow = false; m.receiveShadow = false;
    kit.box(g, [0.5, 0.35, W + 1.4], 0, [0, 0, 0], { material: paneFrame });
    panes.push({ f, g, sx });
  }
  const sky = kit.box(floors[NF].fg, [2 * xEnd(NF - 1), 0.3, W + 1.2], 0, [0, 0.9, 0], { material: paneMat }); sky.castShadow = false;

  // stepped facade louvres (S15): instanced, world matrices computed from the final floor transforms
  const louv = [];
  for (let f = 1; f < NF; f++) for (let i = 0; i < 64; i++) {
    const th = (i + 0.5) / 64 * Math.PI * 2, s = sF(f), lx = (A + 1.2) * s * Math.cos(th), lz = (B + 1.2) * s * Math.sin(th);
    if (Math.abs(lz) < W / 2 + 1.6) continue;
    const tx = -(A * s) * Math.sin(th), tz = (B * s) * Math.cos(th);
    louv.push({ f, lx, lz, psi: Math.atan2(-tz, tx), th });
  }
  const louvMat = mk(0xd8efff, { roughness: 0.15, metalness: 0.3, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const louvI = new THREE.InstancedMesh(new THREE.BoxGeometry(2.9, FH - 1.4, 0.14), louvMat, louv.length); louvI.frustumCulled = false; scene.add(louvI);
  const tLouv = L => T0(15) + 0.15 + (L.f / NF) * 1.6 + ((L.th * 3) % (Math.PI * 2)) * 0.08;
  let louvState = -1;
  function poseLouv(t) {
    const st = t < T0(15) ? 0 : t > T0(15) + 3.4 ? 2 : 1;
    if (st === louvState && st !== 1) return; louvState = st;
    louv.forEach((L, i) => {
      const k = st === 0 ? 0 : st === 2 ? 1 : prog(t, tLouv(L), 0.45, ease.back), r = rotFinal(L.f);
      const [x, , z] = toW(L.lx, 0, L.lz, r);
      _o.position.set(x, L.f * FH + 0.8 + (FH - 0.8) / 2, z);
      _o.rotation.set(0.42 * k, L.psi + r, 0, 'YXZ');
      const s = k > 0.002 ? 1 : 1e-4; _o.scale.set(s, s, s); _o.updateMatrix(); louvI.setMatrixAt(i, _o.matrix);
    });
    louvI.instanceMatrix.needsUpdate = true; _o.rotation.set(0, 0, 0, 'XYZ');
  }

  // naive-block columns (S3), in the tunnel frame
  const colG = new THREE.Group(); colG.rotation.y = ROT0; scene.add(colG);
  const cols = [];
  const colRed = mk(0xff3b2e, { emissive: 0xff3b2e, emissiveIntensity: 0.8 }), colGrey = kit.mat(0x9aa3ad);
  for (const x of [-24, -12, 0, 12, 24]) for (const z of [-15, 0, 15]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(z === 0 ? 1.8 : 1.1, z === 0 ? 1.8 : 1.1, TOP, 8), z === 0 ? colRed : colGrey); m.position.set(x, TOP / 2, z); colG.add(m);
    cols.push({ m, x, z, bad: z === 0 });
  }

  // bridges at levels 13, 24, 35, 45 (S10)
  const BR = [13, 24, 35, 45];
  const brMat = mk(0xf6f4ef, { roughness: 0.45, emissive: 0xffd9a0, emissiveIntensity: 0 });
  const railMat = mk(0xbfe6ff, { transparent: true, opacity: 0.45 }); railMat.depthWrite = false;
  const bridges = BR.map((L, k) => {
    const f = L - 1, g = new THREE.Group(); g.position.set([-9, 11, -13, 7][k], 0, -(W / 2 + 1)); floors[f].fg.add(g);
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [8, 1.1, W + 2], 0, [0, -0.3, (W + 2) / 2], { material: brMat });
    for (const x of [-3.9, 3.9]) kit.box(body, [0.15, 1.2, W + 2], 0, [x, 0.8, (W + 2) / 2], { material: railMat });
    const ppl = [kit.person(g, [-1.5, 0.8, 2], 1), kit.person(g, [1.6, 0.8, 6.5], 1)];
    return { L, f, g, body, ppl };
  });

  // slot workers (S6)
  const slotPpl = [[24, 1, 6], [20, 0, -4], [27, 1, -10], [17, 0, 12], [22, 1, 14], [30, 0, 3]].map(([f, h, x]) => ({ f, h, p: kit.person(floors[f].halves[h], [x, 0.8, W / 2 + 1.2], 1) }));
  const dark = kit.bubble(floors[24].halves[1], 'So dark!', [6, 3.2, W / 2 + 1.2], 2.0);
  const windy = kit.bubble(floors[20].halves[0], 'Brrr!', [4, 3.2, W / 2 + 1.2], 2.0);
  const streaks = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [4 + (n % 3), 0.12, 0.12], 0xffffff, [0, 0, 0], { opacity: 0.7, transparent: true }); m.castShadow = false; streaks.push({ m, y: 40 + (n * 37) % 120, off: (n * 13.7) % 50, v: 30 + (n % 5) * 6, z: ((n % 5) - 2) * 1.5 }); }

  // warm air (S14-S16)
  const NAIR = 260, air = [], ra = rng(31);
  for (let n = 0; n < NAIR; n++) air.push({ y0: ra() * 230, lx: (ra() * 2 - 1) * A * 0.85, lz: (ra() * 2 - 1) * 3, v: 10 + ra() * 8, s: 0.5 + ra() * 0.5 });
  const airMat = mk(0xffa24a, { emissive: 0xff7a2e, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
  const airI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.7, 0), airMat, NAIR); airI.frustumCulled = false; scene.add(airI);
  function poseAir(t) {
    _o.rotation.set(0, 0, 0);
    air.forEach((p, i) => {
      const y = (p.y0 + t * p.v) % 230, r = rotFinal(y / FH), [x, , z] = toW(p.lx * sF(y / FH) + Math.sin(t * 2 + i) * 0.8, y, p.lz, r);
      const s = y > TOP + 25 ? 1e-4 : p.s * (y > TOP ? 1 - (y - TOP) / 25 : 1);
      _o.position.set(x, y, z); _o.scale.set(s, s * 1.6, s); _o.updateMatrix(); airI.setMatrixAt(i, _o.matrix);
    });
    airI.instanceMatrix.needsUpdate = true;
  }
  // fresh-air streaks into the facade (S15)
  const fresh = [];
  for (let n = 0; n < 50; n++) { const m = kit.box(scene, [0.12, 0.12, 2.6], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; fresh.push({ m, f: 6 + (n % 9), th: 0.95 + ((n * 0.37) % 1.1), ph: (n * 0.61) % 1 }); }

  // dust ring (S1)
  const dustMat = new THREE.MeshBasicMaterial({ color: 0xe8dcc6, transparent: true, opacity: 0, depthWrite: false });
  const dust = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 48), dustMat); dust.rotation.x = -Math.PI / 2; dust.position.y = 0.4; scene.add(dust);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const wheee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 2.2);
  const GUSR = [6, TOP + 1.2, W / 2 + 6];
  const nextB = kit.bubble(scene, 'Next?', [GUSR[0] + 0.4, GUSR[1] + 2.6, GUSR[2]], 1.6);

  // ---------------- labels ----------------
  const lab = (txt, p, h, o = {}, parent = scene) => { const s = kit.label(parent, txt, p, h, { depthTest: false, ...o }); s.visible = false; return s; };
  const lTun = lab('SUBWAY TUNNEL', [0, 0, 0], 2.6, { color: '#ffb07a' });
  const warns = [[-12, 60], [0, 110], [12, 80]].map(([x, y]) => lab('!', [x, y, 0], 18, { color: '#ff4a2e', stroke: '#ffffff' }, colG));
  const lHalves = lab('TWO HALVES', [0, 0, 0], 2.6);
  const lSkin = lab('ONE GLASS SKIN', [0, 0, 0], 2.6);
  const l194 = lab('194 m', [0, 0, 0], 5, { color: '#ffd84a' });
  const lTall = lab("WORLD'S TALLEST ATRIUM", [0, 0, 0], 1.9);
  const brLab = bridges.map(b => lab(String(b.L), [-(xEnd(b.f) + 9), b.L === 45 ? -9 : 3, 0], 16, { color: '#ffd84a' }, floors[b.f].fg));
  const l45 = lab('45°', [0, 0, 0], 5, { color: '#ffd84a' });
  const lRoad = lab('LIZE ROAD', [-70, 3, RZ], 16);
  const lTunG = lab('TUNNEL', along(-95, 0, 3), 16, { color: '#ffb07a' });
  const lChim = lab('THERMAL CHIMNEY', [0, 0, 0], 2.4);
  const lBreath = lab('BREATHING FACADE', [0, 0, 0], 2.4);
  const l14 = lab('LINE 14', [-48, -16, 0], 12, { color: '#ffd0c8' });
  const l16 = lab('LINE 16', [0, -2, 52], 12, { color: '#c8f0a8' });
  const lBikes = lab('2,680 BIKES', [0, 0, 0], 3.4, { color: '#ffd84a' });
  const l45f = lab('45 FLOORS', [0, 0, 0], 3.0);
  const l2019 = lab('2019', [0, 0, 0], 3.0, { color: '#ffd84a' });
  const title = lab('LEEZA SOHO', [0, 0, 0], 4.6);
  const sub = lab('Beijing · 2019', [0, 0, 0], 2.2);

  // ---------------- helpers + key times ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const tDrop = at(/^drop/i, T0(1), T0(1) + 1.2) + 0.15, tLand = tDrop + 0.5;
  const tColDrop = T0(3) + 1.4;
  const t194 = at(/^194/, T0(8), T0(8) + 0.3);
  const tBr = [at(/^13/, T0(10), T0(10) + 3.2), at(/^24/, T0(10), T0(10) + 3.8), at(/^35/, T0(10), T0(10) + 4.4), at(/^45/, T0(10), T0(10) + 5.0)];
  const t45 = at(/^45/, T0(12), T0(12) + 5), tLaunch = at(/^launch/i, T0(16), T0(16) + 1.8);
  const t14 = at(/^14/, T0(17), T0(17) + 3.5), t16 = at(/^16/, T0(17), T0(17) + 4.2), t2680 = at(/^2$/, T0(17) + 3, T0(17) + 5);
  const t2019 = at(/^2019/, T0(18), T0(18) + 0.8), t45f = at(/^45/, T0(18), T0(18) + 1.6);
  const tTw = f => T0(12) + 0.4 + f * 0.1;
  const rotAt = (f, t) => ROT0 * (1 - (Math.min(f, NF - 1) / (NF - 1)) * prog(t, tTw(Math.min(f, NF - 1)), 0.7, ease.inOut));
  const skinT = f => T0(7) + 0.4 + f * 0.06;
  const gusY0 = 6 * FH + 1.4;
  const gusY = t => gusY0 + 175 * prog(t, tLaunch, T1(16) - tLaunch + 0.5, ease.in);
  const gusPos = t => {
    const y = gusY(t), f = y / FH, xe = xEnd(Math.min(f, NF - 1)), r = rotFinal(f);
    const lx = t < tLaunch ? lerp(xe + 7, xe - 3.5, prog(t, T0(16) + 0.2, tLaunch - T0(16) - 0.3, ease.inOut)) : xe - 3.5;
    return toW(lx, y, 0, r);
  };

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(19) - 0.2, 1.5);
    setGolden(gold);
    hemi.intensity = 1.5 - 0.5 * gold - 0.3 * gold;
    glassMat.emissiveIntensity = 0.7 * gold; paneMat.emissiveIntensity = 0.5 * gold; brMat.emissiveIntensity = 0.4 * gold; louvMat.emissiveIntensity = 0.3 * gold;

    // traffic, cyclists, walkers
    cars.forEach(c => {
      const s = -420 + (((c.x0 + c.v * t * c.d) % 840) + 840) % 840;
      if (c.ax === 'z') { c.g.position.set(c.l, 0, s); c.g.rotation.y = c.d > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { c.g.position.set(s, 0, c.l); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; }
    });
    cyclists.forEach(c => {
      const s = -300 + (((c.x0 + c.v * t * c.d) % 600) + 600) % 600;
      c.g.position.set(s, 0, c.z); c.g.rotation.y = c.d > 0 ? 0 : Math.PI;
      c.b.userData.wheels.forEach(w => (w.rotation.z = -t * c.v * 3));
    });
    walkers.forEach(w => { const x = -250 + (((w.x0 + w.v * t) % 500) + 500) % 500; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    cranes.forEach((c, n) => { const a = t * 0.45 + n * 2; c.aim(c.group.position.x + Math.cos(a) * 36, 40 + Math.sin(t * 1.2 + n) * 10, c.group.position.z + Math.sin(a) * 36); });

    // lid x-ray (S0, S3, S17)
    const xl = Math.max(t < T0(1) + 0.3 ? 1 - prog(t, T0(1) - 0.2, 0.5) : 0,
      t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.3) : 0,
      t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.4) : 0);
    lidMat.transparent = xl > 0; lidMat.opacity = 1 - 0.86 * xl; lidMat.depthWrite = xl < 0.5; lid.castShadow = xl < 0.5;
    const plazaOn = xl < 0.3;
    paving.forEach(p => (p.visible = plazaOn)); plotTrees.forEach(p => (p.visible = plazaOn));
    plaza.forEach(w => { w.p.visible = plazaOn; const a = w.a0 + w.v * t * 10; w.p.position.set(Math.cos(a) * w.r, 0, Math.sin(a) * w.r); });
    pit.visible = tunG.visible = xl > 0.01;
    train.position.x = t < T0(1) ? 70 - t * 42 : ((t * 34 + 60) % 380) - 230;
    metro.visible = bikeHall.visible = bkFrame.visible = bkWheel.visible = t >= T0(17) && t < T0(18);
    tr14.position.x = ((t * 26) % 260) - 160; tr16.position.x = 100 - ((t * 22 + 70) % 260);
    poseBikes(t, Math.max(T0(17) + 0.6, t2680 - 2.2), 2.8);
    dashes.forEach(m => (m.visible = t < T0(1) + 0.3 || (t >= T0(12) && t < T0(13))));
    show(lTun, t, 0.7, T0(1));

    // tower floors
    const split = prog(t, T0(5) + 0.4, 1.6, ease.inOut);
    const swayK = prog(t, T0(9) + 0.2, 0.4) * (1 - prog(t, tBr[0] - 0.1, 0.6));
    const shake = t >= tColDrop && t < T0(4) ? Math.sin(t * 47) * 0.5 * (1 - prog(t, tColDrop + 1.2, 1.2)) : 0;
    const drop = t < tDrop ? 1e9 : 140 * (1 - prog(t, tDrop, tLand - tDrop, ease.in));
    floors.forEach(F => {
      F.fg.visible = t >= tDrop;
      F.fg.position.set(shake * (F.f / NF), F.f * FH + drop, 0);
      F.fg.rotation.y = rotAt(F.f, t);
      const sw = 1.4 * (F.f / NF) * Math.sin(t * 7.5) * swayK;
      F.halves[1].position.z = -(W / 2) * (1 - split) + sw;
      F.halves[0].position.z = (W / 2) * (1 - split) + sw * 0.4;
    });
    // x-ray of the tower (S3, S17)
    const xr = Math.max(t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.4) : 0, t >= T0(17) && t < T0(18) ? 0.85 * prog(t, T0(17), 0.4) : 0);
    for (const m of [slabMat, glassMat]) { m.transparent = xr > 0; m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.5; }
    // columns (S3)
    colG.visible = t >= T0(3) && t < T0(4);
    colRed.emissiveIntensity = 0.8 + 0.6 * Math.max(0, Math.sin(t * 12));
    cols.forEach((c, n) => { if (!c.bad) return; const k = prog(t, tColDrop + Math.abs(c.x) * 0.012, 0.8, ease.in); c.m.position.y = TOP / 2 - k * 38; c.m.rotation.z = k * 0.25 * Math.sin(n * 2.1); });
    warns.forEach((w, n) => show(w, t, tColDrop + 0.5 + n * 0.3, T0(4)));
    // dust
    const dk = prog(t, tLand, 1.4, ease.out); dust.visible = t >= tLand && t < tLand + 1.4;
    dust.scale.setScalar(36 + dk * 70); dustMat.opacity = 0.75 * (1 - dk);

    show(lHalves, t, T0(5) + 1.4, T0(6));
    // slot people + wind
    slotPpl.forEach(s => { s.p.visible = t >= T0(6) && t < T0(7); s.p.rotation.y = Math.sin(t * 3 + s.f) * 0.5; });
    show(dark, t, T0(6) + 0.7, T0(7)); show(windy, t, T0(6) + 1.5, T0(7));
    streaks.forEach(s => {
      s.m.visible = t >= T0(6) && t < T0(7);
      if (!s.m.visible) return;
      const x = -50 + ((s.off + t * s.v) % 100);
      const p = toW(x, s.y, s.z, ROT0); s.m.position.set(...p); s.m.rotation.y = ROT0;
    });

    // glass skin
    panes.forEach(p => { const k = prog(t, skinT(p.f), 0.35, ease.out); p.g.visible = k > 0.01; p.g.scale.set(1, Math.max(0.01, k), 1); });
    sky.visible = t >= skinT(NF - 1) + 0.2;
    show(lSkin, t, T0(7) + 1.2, T0(8));
    show(l194, t, t194, T0(9)); show(lTall, t, t194 + 0.6, T0(9));

    // bridges
    bridges.forEach((b, k) => {
      const s = prog(t, tBr[k] - 0.15, 0.55, ease.out); b.g.visible = s > 0.01; b.body.scale.z = Math.max(0.01, s);
      b.ppl.forEach((p, n) => { p.visible = t >= tBr[k] + 0.6; p.position.z = 1 + ((t * 1.3 + n * 5) % (W + 1)); });
      show(brLab[k], t, tBr[k], T0(11));
    });

    // twist
    show(l45, t, t45, T0(13)); show(lRoad, t, T0(12) + 2.2, T0(13)); show(lTunG, t, T0(12) + 0.6, T0(13));

    // air + louvres
    airI.visible = t >= T0(14) - 0.3 && t < T0(17);
    if (airI.visible) poseAir(t);
    show(lChim, t, T0(14) + 0.9, T0(15));
    louvI.visible = t >= T0(15);
    poseLouv(t);
    show(lBreath, t, T0(15) + 1.4, T0(16));
    fresh.forEach(s => {
      s.m.visible = t >= T0(15) && t < T0(16);
      if (!s.m.visible) return;
      const k = (s.ph + t * 0.9) % 1, r = rotFinal(s.f), sf = sF(s.f);
      const rad = 1 + 14 * (1 - k);
      const p = toW((A + rad) * sf * Math.cos(s.th), s.f * FH + 2.2, (B + rad) * sf * Math.sin(s.th), r);
      s.m.position.set(...p); s.m.rotation.y = Math.atan2(p[0], p[2]); s.m.scale.setScalar(k < 0.9 ? 1 : 1e-3);
    });

    // underground labels + finale numbers
    show(l14, t, t14, T0(18)); show(l16, t, t16, T0(18)); show(lBikes, t, t2680, T0(18));
    show(l45f, t, t45f, T0(19)); show(l2019, t, t2019, T0(19));
    show(title, t, T0(19) + 0.4, T0(20) + 0.6); show(sub, t, T0(19) + 0.9, T0(20) + 0.6);

    // Gus: through the slot and up the chimney (S16), on the roof (S20)
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const p = gusPos(t); gus.position.set(...p);
      const r = rotFinal(p[1] / FH);
      const sq = t < tLaunch ? 1 - 0.45 * Math.sin(Math.PI * prog(t, tLaunch - 0.9, 0.7, ease.linear)) : 1;
      gus.scale.set(1.3, 1.3 * (2 - sq) * 0.75 + 0.33, 1.3 * sq);
      if (t < tLaunch) gus.rotation.set(0, Math.PI + r, 0);
      else gus.rotation.set(0, r + (t - tLaunch) * 9, Math.PI / 2.4 * prog(t, tLaunch, 0.3));
      gus.userData.flap(t, true);
    } else if (t >= T0(20) - 0.2) {
      gOn = true; const k = prog(t, T0(20) - 0.2, 1.1, ease.out);
      gus.scale.setScalar(1.3);
      gus.position.set(GUSR[0] + lerp(16, 0, k), GUSR[1] + lerp(10, 0, k), GUSR[2] + lerp(14, 0, k));
      gus.rotation.set(0, 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    wheee.position.set(gus.position.x, gus.position.y + 1.8, gus.position.z); show(wheee, t, tLaunch + 0.15, T0(17));
    show(nextB, t, T0(20) + 0.9, 1e9);

    // screen-pinned labels
    dir.apply(t);
    hud(lTun, 0, 9.5); hud(lHalves, 0, 9.5); hud(lSkin, 0, 9.5);
    hud(l194, 0, 10); hud(lTall, 0, 4.6); hud(l45, 0, 10); hud(lChim, 0, 9.5); hud(lBreath, 0, 9.5); hud(lBikes, 0, 10);
    hud(l45f, 0, 10.5); hud(l2019, 0, 4.5); hud(title, 0, 10.2); hud(sub, 0, 4.4);
  });
  const _f = new THREE.Vector3(), _u = new THREE.Vector3(), _r = new THREE.Vector3();
  function hud(o, dx, dy, dist = 30) {
    camera.getWorldDirection(_f); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); _r.set(1, 0, 0).applyQuaternion(camera.quaternion);
    o.position.copy(camera.position).addScaledVector(_f, dist).addScaledVector(_u, dy).addScaledVector(_r, dx);
  }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orbitPos = (c, r, h, a) => [c[0] + Math.sin(a) * r, c[1] + h, c[2] + Math.cos(a) * r];
  // S0 hook: fast low slide alongside the x-rayed tunnel, train racing underneath, Lize Road behind
  dir.follow(0, (t, u) => ({ pos: along(lerp(-100, 35, u), 10, lerp(5, 3.5, u)), look: along(lerp(-60, 75, u), -1, -11) }))
    // S1 the fat block slams down
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 175, radius2: 150, height: 10, height2: 40, a0: 1.25, a1: 0.45, lookY: 78 }, push: 0, drift: 0 })
    // S2 whip down the face
    .add({ t0: T0(2), from: { pos: [48, 175, 62], look: [14, 165, 10] }, to: { pos: [44, 16, 58], look: [10, 10, 10] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S3 x-ray: columns over the tunnel fall in
    .follow(T0(3), (t, u) => ({ pos: along(lerp(-50, 15, u), 175, lerp(55, 40, u)), look: along(lerp(-10, 5, u), 0, lerp(55, 45, u)) }))
    // S4-S5 whip round the corner, watch the split from along the slot
    .follow(T0(4), t => {
      const a = lerp(-Math.PI / 4 + 1.5, -Math.PI / 4 - 0.3, ease.out(clamp((t - T0(4)) / (D(4) + 1.2)))) - 0.15 * clamp((t - T0(5)) / D(5));
      const k = ease.smooth(clamp((t - T0(4)) / (D(4) + 2)));
      return { pos: orbitPos([0, 0, 0], lerp(110, 215, k), lerp(30, 70, k), a), look: [0, lerp(60, 92, k), 0] };
    })
    // S6 fly down the dark slot
    .follow(T0(6), (t, u) => ({ pos: along(lerp(-26, -8, u), 0.5, lerp(140, 70, u)), look: along(lerp(10, 28, u), 0, lerp(120, 66, u)) }))
    // S7 glass skin climbs the slot end
    .follow(T0(7), (t, u) => { const y = clamp((t - skinT(0)) / (skinT(NF - 1) - skinT(0))) * TOP; return { pos: along(-110 + 20 * u, -40, y * 0.85 + 22), look: along(0, 0, y * 0.8 + 6) }; })
    // S8 rocket up the atrium
    .follow(T0(8), (t, u) => { const y = lerp(6, 160, ease.cruise(u)), r = rotFinal(-1), rr = ROT0; return { pos: toW(-12, y, 0, rr), look: toW(16, y + 40, 0, rr) }; })
    // S9-S10 halves wobble, then the bridges lock them
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 200, radius2: 190, height: 70, height2: 130, a0: -Math.PI / 4 - 0.6, a1: -Math.PI / 4 + 0.45, lookY: 130 }, push: 0, drift: 0 })
    // S11 whip up to the top
    .add({ t0: T0(11), from: { pos: [-130, 70, 170], look: [0, 90, 0] }, to: { pos: [-40, 280, 200], look: [0, 150, 0] }, ease: ease.linear, push: 0, drift: 0 })
    // S12 the twist
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 235, radius2: 215, height: 250, height2: 205, a0: -0.25, a1: 0.45, lookY: 70 }, push: 0, drift: 0 })
    // S13-S14 push into the atrium base, then ride the warm air up
    .follow(T0(13), t => {
      const k1 = ease.out(clamp((t - T0(13)) / (D(13) + 0.4))), k2 = clamp((t - T0(14)) / (T1(14) - T0(14) + 0.2));
      const x = lerp(xEnd(0) + 40, xEnd(0) - 9, k1), y = lerp(5, 12, k1) + 50 * k2 * k2 * 0.7 + 18 * k2;
      return { pos: toW(x, y, 0.5, rotFinal(y / FH)), look: toW(x - 30, y + 18 + 40 * k2, 0, rotFinal((y + 30) / FH)) };
    })
    // S15 slide along the breathing facade
    .follow(T0(15), (t, u) => { const f = 10, r = rotFinal(f), th = lerp(0.9, 1.6, u); const p = toW((A + 26) * Math.cos(th), f * FH + 6 - 3 * u, (B + 26) * Math.sin(th), r); const l = toW(A * Math.cos(th + 0.25), f * FH + 1, B * Math.sin(th + 0.25), r); return { pos: p, look: l }; })
    // S16 Gus through the slot and up the chimney
    .follow(T0(16), t => {
      const g = gusPos(t), y = g[1], r = rotFinal(y / FH), xe = xEnd(Math.min(y / FH, NF - 1));
      const pre = 1 - prog(t, tLaunch - 0.3, 0.6);
      const c = toW(xe + 11 + 4 * pre, y + 1.5 + 1.5 * pre, 6 + 2 * pre, r);
      return { pos: c, look: [g[0], g[1] + 1 + 1.5 * (1 - pre), g[2]] };
    })
    // S17 underground cut-away: metro lines and bikes
    .add({ t0: T0(17), orbit: { center: [0, -14, 0], radius: 150, radius2: 120, height: 95, height2: 70, a0: 2.1, a1: 1.45, lookY: 0 }, push: 0, drift: 0 })
    // S18 pull out up the finished tower
    .add({ t0: T0(18), from: { pos: [50, 6, 95], look: [0, 30, 0] }, to: { pos: [170, 160, 270], look: [0, 110, 0] } })
    // S19-S20 golden hour hero orbit spiralling in on Gus on the roof
    .follow(T0(19), (t, u) => {
      const u1 = (T0(20) - T0(19)) / (timing.duration - T0(19));
      const k = u < u1 ? 0.12 * u / u1 : 0.12 + 0.88 * ease.out((u - u1) / (1 - u1));
      const c = [lerp(0, GUSR[0], k), lerp(95, GUSR[1], Math.min(1, k * 1.6)), lerp(0, GUSR[2], k)];
      const r = lerp(280, 11, k), h = lerp(20, 3.2, k), a = lerp(-0.2, 1.1, u);
      return { pos: orbitPos(c, r, h, a), look: [c[0], c[1] + lerp(0, 1, k), c[2]] };
    });

  // ---------------- visibility checks for the close shots (kit.isClear) ----------------
  updaters.forEach(f => f(timing.duration - 0.01));
  scene.updateMatrixWorld(true);
  const occ = []; floors.forEach(F => F.halves.forEach(h => h.children.forEach(m => m.isMesh && occ.push(m))));
  const gusRoof = orbitPos(GUSR, 11, 3.2, 1.1);
  const checks = [
    ['S20 gus', gusRoof, GUSR],
    ['S15 facade', toW((A + 26) * Math.cos(1.2), 10 * FH + 4, (B + 26) * Math.sin(1.2), rotFinal(10)), toW(A * Math.cos(1.45), 10 * FH + 1, B * Math.sin(1.45), rotFinal(10))],
  ];
  for (const [name, a, b] of checks) if (!kit.isClear(occ, a, b, 1.5)) console.error(`leeza: view blocked for ${name}`);

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // punch-zooms
  dir.punch([T0(2), T0(4), T0(11), T0(13), tLand, tColDrop + 0.4, t194, ...tBr, t45, tLaunch, t14, t2680, t45f, t2019, T0(19) + 0.4].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.7, T0(5) + 1.4, T0(6) + 0.7, T0(6) + 1.5, T0(7) + 1.2, t194, ...tBr, t45, T0(14) + 0.9, T0(15) + 1.4, tLaunch + 0.15, t14, t16, t2680, t45f, t2019, T0(19) + 0.4, T0(20) + 0.9]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tLand, type: 'thud' }, { t: tColDrop + 0.6, type: 'thud' }, { t: skinT(NF - 1), type: 'ding' }, { t: tBr[3] + 0.4, type: 'ding' }, { t: tTw(NF - 1) + 0.7, type: 'ding' }, { t: T0(19) + 0.4, type: 'ding' });

  console.error(`leeza: ${floors.length} floors, ${louv.length} louvres, ${NBK} bikes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
