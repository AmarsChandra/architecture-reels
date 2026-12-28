// Melnikov House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sentences: 0 hook (brick + wood), 1 naive brick box, 2 bricks scarce, 3 make it round, 4 second taller cylinder,
// 5 honeycomb lattice, 6 fewer bricks, 7 glaze ~60 / clay plugs, 8 move windows, 9 column problem, 10 timber grid,
// 11 no columns, 12 studio 38 windows, 13 shared bedroom, 14 Gus sofa gag, 15 giant front window, 16 reveal, 17 Gus finale.
// World (metres): east = +x, south = +z. The lane runs east-west at z ≈ 22; the plot is north of it, behind a low garden
// wall at z = 16.5. Front cylinder C1 centre (0, 0, 3.5), rear (taller) cylinder C2 centre (0, 0, -3.5).
// The cutaway (S9-S11) and the interior rooms (S12-S14) are built in place of C2 while the exterior is hidden.
import { withFollow, hudPlace, aimAt, brickTexture, stuccoTexture, boardTexture, honeyWallTextures, facadeTexture, cobbleTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wHome = wAt(/home/i, 0, 1.2), wBrick0 = wAt(/brick/i, 0, 3.5);
  const wBox = wAt(/box/i, 1, 1.8), wSquare = wAt(/square/i, 1, 2.9);
  const wScarce = wAt(/scarce/i, 2, 1.4), wMountain = wAt(/mountain/i, 2, 3.4);
  const wRound = wAt(/round/i, 3, 1.2), wLeast = wAt(/least/i, 3, 3.6);
  const wSecond = wAt(/second/i, 4, 0.4), wTwo = wAt(/two/i, 4, 2.5), wLock = wAt(/lock/i, 4, 3.4);
  const wTwist = wAt(/twist/i, 5, 0.3), wHoney = wAt(/honeycomb/i, 5, 2.1), wSix = wAt(/six/i, 5, 3.3);
  const wFrame = wAt(/frame/i, 6, 0.4), wFewer = wAt(/fewer/i, 6, 2.2), wRigid = wAt(/rigid/i, 6, 3.8);
  const wGlaze = wAt(/glaze/i, 7, 1.3), w60 = wAt(/60|sixty/i, 7, 1.8), wClay = wAt(/clay/i, 7, 4.3);
  const wMove = wAt(/move/i, 8, 2.2), wSwap = wAt(/swap/i, 8, 3.6);
  const wBeams = wAt(/beams/i, 9, 1.0), wColumn = wAt(/column/i, 9, 3.3);
  const wLay = wAt(/lay/i, 10, 0.9), wGrid = wAt(/grid/i, 10, 2.4), wTimber = wAt(/timber/i, 10, 2.9);
  const wSpans = wAt(/spans/i, 11, 0.3), wVanish = wAt(/vanish/i, 11, 2.4);
  const w38 = wAt(/38|thirty/i, 12, 0.5), wLight = wAt(/light/i, 12, 3.5);
  const wFamily = wAt(/family/i, 13, 0.9), wRoom = wAt(/room/i, 13, 2.2), wPart = wAt(/partitions/i, 13, 3.6);
  const wShoves = wAt(/shoves/i, 14, 0.6), wSofa = wAt(/sofa/i, 14, 1.3), wRocks = wAt(/rocks/i, 14, 3.3), wSeesaw = wAt(/seesaw/i, 14, 3.9);
  const wFinale = wAt(/finale/i, 15, 0.4), wGiant = wAt(/giant/i, 15, 2.0), w5 = wAt(/five/i, 15, 3.3);

  // ---------------- materials ----------------
  const brickMat = (rx, ry) => new THREE.MeshStandardMaterial({ map: brickTexture(rx, ry), roughness: 0.9 });
  const stuccoMat = (rx, ry) => new THREE.MeshStandardMaterial({ map: stuccoTexture(rx, ry), roughness: 0.85, side: THREE.DoubleSide });
  const glassC = new THREE.Color(0x8fb3cc), glassGold = new THREE.Color(0xffc46a);

  // ---------------- ground, lane, neighbours ----------------
  kit.plane(scene, [3000, 3000], 0x9aa58a, [0, -0.05, 0]);
  const LZ = 22;                                        // lane centre
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(600, 8), new THREE.MeshStandardMaterial({ map: cobbleTexture(150, 2), roughness: 0.95 }));
  lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.02, LZ); lane.receiveShadow = true; scene.add(lane);
  for (const z of [LZ - 5, LZ + 5]) kit.box(scene, [600, 0.18, 2], 0xc9c2b5, [0, 0, z]);
  // plot: grass + path
  kit.box(scene, [30, 0.06, 32], 0x8fbf6a, [0, 0, 0.5]);
  kit.box(scene, [2.4, 0.08, 9], 0xd8cdb8, [0, 0, 12]);
  // neighbour buildings (old Moscow pastel blocks)
  const facCols = ['#e8c9a0', '#d9b0a0', '#c9d3b8', '#e6dcb0', '#b8c6d6', '#e3b98f', '#d6c3d9'];
  const facTex = facCols.map(c => facadeTexture(c));
  const neighMeshes = [];
  const neigh = (x0, x1, zFace, dir, rr) => {
    let x = x0;
    while (x < x1 - 6) {
      let w = 10 + Math.floor(rr() * 3) * 4; if (x + w > x1) w = x1 - x; const fl = 3 + Math.floor(rr() * 4), h = fl * 3.4, d = 12;
      const tex = facTex[Math.floor(rr() * facTex.length)].clone(); tex.needsUpdate = true; tex.repeat.set(w / 3.4, fl);
      const m = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, h, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
      m.position.set(x + w / 2, h / 2, zFace + dir * d / 2); m.castShadow = m.receiveShadow = true; scene.add(m); neighMeshes.push(m);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(w - 0.2, 0.5, d + 0.4), kit.mat(0x6f7a73)); roof.position.set(x + w / 2, h + 0.25, zFace + dir * d / 2); scene.add(roof);
      kit.box(scene, [w - 0.4, 0.4, 0.3], 0xf6f1e6, [x + w / 2, 3.2, zFace + dir * -0.1]);
      x += w;
    }
  };
  const rN = rng(17);
  neigh(-160, -17, 15, -1, rN); neigh(17, 160, 15, -1, rN); neigh(-160, 160, LZ + 7, 1, rN);
  // tall apartment slabs behind the plot
  for (const [x, w, h] of [[-26, 22, 24], [0, 26, 30], [27, 22, 21]]) {
    const tex = facTex[4].clone(); tex.needsUpdate = true; tex.repeat.set(w / 3.4, h / 3);
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 12), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); m.position.set(x, h / 2, -32); m.castShadow = true; scene.add(m);
  }
  kit.city(scene, [-300, -260, 300, -45], { seed: 5, minH: 10, maxH: 45, cell: 22, fill: 0.7 });
  kit.city(scene, [-300, 45, 300, 260], { seed: 8, minH: 10, maxH: 40, cell: 22, fill: 0.7 });
  // garden wall along the lane (gate gap in the middle), plot side walls
  const GWY = 1.3;
  for (const [x0, x1] of [[-15, -1.6], [1.6, 15]]) {
    kit.box(scene, [x1 - x0, GWY, 0.45], 0xe9e2d4, [(x0 + x1) / 2, 0, 16.5]);
    kit.box(scene, [x1 - x0 + 0.1, 0.12, 0.6], 0xbfb5a2, [(x0 + x1) / 2, GWY, 16.5]);
  }
  for (const x of [-15, 15]) kit.box(scene, [0.45, GWY, 32], 0xe9e2d4, [x, 0, 0.5]);
  for (const x of [-1.6, 1.6]) kit.box(scene, [0.6, 1.9, 0.6], 0xd8cfbf, [x, 0, 16.5]);
  // birch-ish garden trees
  const birch = (x, z, s) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.box(g, [0.3 * s, 4 * s, 0.3 * s], 0xf0ede4, [0, 0, 0]); for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.4 * s - k * 0.2, 0), kit.mat([0x7fae55, 0x93bf5f, 0x6f9e4a][k])); c.position.set((k - 1) * 0.6 * s, (3.6 + k * 0.9) * s, ((k * 7) % 3 - 1) * 0.4 * s); c.castShadow = true; g.add(c); } };
  for (const [x, z, s] of [[-11, 12, 1.2], [11.5, 13, 1.0], [-12, -9, 1.3], [-11.5, 2, 1.0], [-7, -13, 0.9], [7, 14, 0.8]]) birch(x, z, s);
  // street props: trees, lamps, parked cars on both sidewalks
  for (let x = -150; x < 150; x += 9) {
    for (const [z, off] of [[LZ - 5.2, 0], [LZ + 5.2, 4.5]]) {
      const xx = x + off; if (Math.abs(xx) < 16 && z < LZ) continue;
      if ((Math.round(xx / 9) % 2) === 0) kit.tree(scene, [xx, 0.1, z], 1.0 + ((xx * 13) % 5) * 0.06);
      else { kit.rod(scene, [xx, 0, z], [xx, 4.4, z], 0.07, 0x2f3438); kit.box(scene, [0.7, 0.25, 0.4], 0x2f3438, [xx, 4.3, z + (z < LZ ? 0.3 : -0.3)]); kit.box(scene, [0.5, 0.08, 0.3], 0xfff0c0, [xx, 4.25, z + (z < LZ ? 0.3 : -0.3)], { emissive: 0xffe0a0, emissiveIntensity: 0.6 }); }
    }
  }
  for (let x = -140; x < 140; x += 7.5) { if (((x * 7) % 11) < 3) continue; kit.car(scene, [x, 0.05, LZ + 2.8], kit.mat ? [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1, 0x3a3f47][Math.abs(Math.round(x)) % 7] : 0xffffff, 0); }
  const movers = [0, 1, 2].map(n => kit.car(scene, [0, 0.05, LZ - 1.2], [0x4f8fd6, 0xf2c14e, 0xe86a5c][n], n % 2 ? Math.PI : 0));
  on(t => movers.forEach((c, n) => { c.visible = t < T0(17); const v = n % 2 ? -9 : 8; const x = -150 + (((n * 110 + v * t) % 300) + 300) % 300; c.position.set(x, 0.05, LZ + (n % 2 ? 0.9 : -1.3)); }));
  // pedestrians on the sidewalks
  const peds = []; { const rp = rng(41); for (let n = 0; n < 40; n++) { const p = kit.person(scene, [0, 0, 0], 0.95 + rp() * 0.1); peds.push({ p, x0: -150 + rp() * 300, v: (rp() < 0.5 ? -1 : 1) * (1.1 + rp() * 0.5), z: rp() < 0.5 ? LZ - 5.3 + rp() * 0.6 : LZ + 5 + rp() * 0.6, ph: rp() * 6 }); } }
  on(t => peds.forEach(q => { const x = -150 + (((q.x0 + q.v * t) % 300) + 300) % 300 ; q.p.position.set(x, 0.18 + Math.abs(Math.sin(t * 6 + q.ph)) * 0.06, q.z); q.p.visible = !(t >= T0(17) && x > -3 && x < 10); }));

  // ---------------- brick piles + timber stack ----------------
  const brickBlockMat = kit.mat(0xb5553d, { roughness: 0.9 });
  const mkPile = (x, z, layers) => {
    const list = [];
    for (let L = 0; L < layers; L++) { const n = layers - L; for (let i = 0; i < n * 2; i++) for (let j = 0; j < n; j++) list.push({ p: [x + (i - n + 0.5) * 0.47, 0.2 + L * 0.38, z + (j - (n - 1) / 2) * 0.95], s: [0.45, 0.36, 0.9], c: [0xb5553d, 0xa84b35, 0xc0624a][(i + j + L) % 3] }); }
    const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), list.length);
    const d = new THREE.Object3D(), c = new THREE.Color();
    list.forEach((o, i) => { d.position.set(...o.p); d.scale.set(...o.s); d.updateMatrix(); m.setMatrixAt(i, d.matrix); m.setColorAt(i, c.set(o.c)); });
    m.castShadow = m.receiveShadow = true; scene.add(m); m.userData.N = list.length; return m;
  };
  const pileA = mkPile(9.5, 11, 7), pileB = mkPile(10.5, -11, 5);
  const timber = new THREE.Group(); timber.position.set(3.6, 0, 13.5); scene.add(timber);
  for (let L = 0; L < 5; L++) for (let k = 0; k < 5 - (L % 2); k++) kit.box(timber, [4.2, 0.28, 0.32], [0xc99a62, 0xb98a55][(L + k) % 2], [0, L * 0.3, (k - 2) * 0.38 + (L % 2) * 0.19]);

  // ---------------- naive brick box (S1-S2) ----------------
  const BX = 11, BD = 17;
  const boxG = new THREE.Group(); scene.add(boxG);
  const boxLow = kit.box(boxG, [BX, 6, BD], 0, [0, 0, 0], { material: brickMat(4, 2) });
  const boxTop = kit.box(boxG, [BX, 3, BD], 0, [0, 0, 0], { material: brickMat(4, 1) }); boxTop.geometry.translate(0, 1.5, 0); boxTop.position.y = 6;
  kit.box(boxTop, [BX + 0.3, 0.35, BD + 0.3], 0x8a7a66, [0, 3, 0]);
  const boxWins = [];
  for (let r = 0; r < 3; r++) {
    const row = [];
    for (const [nx, nz, cnt, len] of [[0, 1, 3, BX], [0, -1, 3, BX], [1, 0, 5, BD], [-1, 0, 5, BD]]) for (let j = 0; j < cnt; j++) {
      const off = -len / 2 + (j + 0.5) * len / cnt;
      const g = new THREE.Group(); g.position.set(nx ? nx * (BX / 2 + 0.05) : off, 0.9 + r * 3, nz ? nz * (BD / 2 + 0.05) : off); g.rotation.y = nx ? Math.PI / 2 : 0; boxG.add(g);
      kit.box(g, [1.7, 1.9, 0.12], 0xf2ede2, [0, -0.95, 0]); kit.box(g, [1.35, 1.55, 0.16], 0x2e3a48, [0, -0.78, 0]);
      row.push(g);
    }
    boxWins.push(row);
  }

  // ---------------- the house ----------------
  const R = 5.2, H1 = 8.4, H2 = 11, C1 = new THREE.Vector3(0, 0, 3.5), C2 = new THREE.Vector3(0, 0, -3.5);
  const GAP = 0.7;                                          // half-angle of the flat front facade on C1
  const house = new THREE.Group(); scene.add(house);
  const cylWall = (c, r, h, mat, th0 = 0, thL = Math.PI * 2) => { const g = new THREE.CylinderGeometry(r, r, h, 64, 1, true, th0, thL); g.translate(0, h / 2, 0); const m = new THREE.Mesh(g, mat); m.position.copy(c); m.castShadow = m.receiveShadow = true; return m; };
  // C1 group (front, lower) with flat facade
  const c1G = new THREE.Group(); house.add(c1G);
  const c1Brick = cylWall(C1, R, H1, brickMat(14, 4), GAP, Math.PI * 2 - 2 * GAP); c1G.add(c1Brick);
  const c1Stuc = cylWall(C1, R + 0.03, H1, stuccoMat(6, 2), GAP, Math.PI * 2 - 2 * GAP); c1G.add(c1Stuc);
  const fz = C1.z + R * Math.cos(GAP) - 0.2, fw = 2 * R * Math.sin(GAP) + 0.1;
  const facBrick = kit.box(c1G, [fw, H1, 0.4], 0, [0, 0, fz], { material: brickMat(3, 4) });
  const facStuc = kit.box(c1G, [fw + 0.04, H1, 0.44], 0, [0, 0, fz], { material: stuccoMat(2, 2) }); facStuc.geometry.translate(0, H1 / 2, 0); facStuc.position.y = 0;
  const dShape = (r, gap) => { const s = new THREE.Shape(); const n = 48; for (let i = 0; i <= n; i++) { const a = gap + (Math.PI * 2 - 2 * gap) * i / n; const x = r * Math.sin(a), z = r * Math.cos(a); if (i === 0) s.moveTo(x, -z); else s.lineTo(x, -z); } s.closePath(); return s; };
  const roof1 = new THREE.Mesh(new THREE.ShapeGeometry(dShape(R + 0.05, GAP)), kit.mat(0xd9d2c4, { side: THREE.DoubleSide })); roof1.rotation.x = -Math.PI / 2; roof1.position.set(C1.x, H1 + 0.02, C1.z); c1G.add(roof1);
  const rail1 = cylWall(new THREE.Vector3(C1.x, H1, C1.z), R + 0.05, 0.6, kit.mat(0xe9e3d7, { side: THREE.DoubleSide }), GAP, Math.PI * 2 - 2 * GAP); c1G.add(rail1);
  kit.box(c1G, [fw, 0.6, 0.3], 0xe9e3d7, [0, H1, fz + 0.1]);
  // giant front window (S15) + door + low windows
  const bigWin = new THREE.Group(); bigWin.position.set(0, 3.0, fz + 0.24); c1G.add(bigWin);
  kit.box(bigWin, [3.9, 4.9, 0.08], 0x2c3a4c, [0, 0, 0], { roughness: 0.25, metalness: 0.3 });
  for (const x of [-1.3, 0, 1.3]) kit.box(bigWin, [0.1, 4.9, 0.12], 0xf8f5ee, [x, 0, 0.02]);
  for (const y of [1.2, 2.45, 3.7]) kit.box(bigWin, [3.9, 0.1, 0.12], 0xf8f5ee, [0, y, 0.02]);
  for (const x of [-2.0, 2.0]) kit.box(bigWin, [0.18, 4.9, 0.18], 0xf8f5ee, [x, 0, 0.03]);
  kit.box(bigWin, [4.2, 0.18, 0.18], 0xf8f5ee, [0, 4.9, 0.03]);
  const winGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 4.8), new THREE.MeshBasicMaterial({ color: 0xffc46a, transparent: true, opacity: 0 })); winGlow.position.set(0, 2.45, 0.05); bigWin.add(winGlow);
  kit.box(c1G, [1.3, 2.3, 0.1], 0x5a3d2a, [0, 0, fz + 0.24]);
  for (const x of [-2.1, 2.1]) kit.box(c1G, [1.0, 1.2, 0.1], 0x2c3a4c, [x, 1.0, fz + 0.24]);
  // C2 group (rear, taller)
  const c2G = new THREE.Group(); house.add(c2G);
  const c2Brick = cylWall(C2, R, H2, brickMat(14, 5)); c2G.add(c2Brick);
  const c2Stuc = cylWall(C2, R + 0.03, H2, stuccoMat(6, 3)); c2G.add(c2Stuc);
  const roof2 = new THREE.Mesh(new THREE.CircleGeometry(R + 0.05, 48), kit.mat(0xd9d2c4, { side: THREE.DoubleSide })); roof2.rotation.x = -Math.PI / 2; roof2.position.set(C2.x, H2 + 0.02, C2.z); c2G.add(roof2);
  const rail2 = cylWall(new THREE.Vector3(C2.x, H2, C2.z), R + 0.05, 0.7, kit.mat(0xe9e3d7, { side: THREE.DoubleSide })); c2G.add(rail2);
  const floorGlow = new THREE.Mesh(new THREE.CircleGeometry(R - 0.1, 48), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.0, depthWrite: false })); floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(C1.x, 0.12, C1.z); scene.add(floorGlow);

  // honeycomb cells on C2 (instanced frame + infill)
  const hexShape = (w, h) => { const s = new THREE.Shape(); s.moveTo(0, h / 2); s.lineTo(w / 2, h / 4); s.lineTo(w / 2, -h / 4); s.lineTo(0, -h / 2); s.lineTo(-w / 2, -h / 4); s.lineTo(-w / 2, h / 4); s.closePath(); return s; };
  const CW = 1.0, CH = 1.42, COLS = 26, ROWS = 8, Y0 = 1.35, DY = 1.17;
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) {
    const th = (k + 0.5 * (r % 2)) * Math.PI * 2 / COLS, y = Y0 + r * DY;
    const n = new THREE.Vector3(Math.sin(th), 0, Math.cos(th));
    const p = C2.clone().addScaledVector(n, R + 0.16); p.y = y;
    if (Math.hypot(p.x - C1.x, p.z - C1.z) < R + 0.75 && y < H1 + 0.9) continue;
    cells.push({ th, y, r, k, n, p, hash: ((Math.sin(k * 12.9898 + r * 78.233) * 43758.5453) % 1 + 1) % 1 });
  }
  // ~60 glazed: window bands on each floor, scored by a hash
  const bandBonus = r => ([1, 2, 4, 5, 6].includes(r) ? 0.5 : 0);
  [...cells].sort((a, b) => (b.hash + bandBonus(b.r)) - (a.hash + bandBonus(a.r))).forEach((c, i) => (c.glazed = i < 60));
  // swap pairs (S8): near the back (th ≈ PI), a glazed cell and a plugged neighbour in the same row
  const LIT = 1.55;                                         // sunlit east face of C2
  const swaps = [];
  for (const c of cells.filter(c => c.glazed && Math.abs(c.th - LIT) < 0.5 && c.r >= 2 && c.r <= 5).sort((a, b) => Math.abs(a.th - LIT) - Math.abs(b.th - LIT))) {
    if (swaps.length >= 3) break;
    const nb = cells.find(o => o.r === c.r && !o.glazed && !o.swap && (o.k === c.k + 1 || o.k === c.k - 1));
    if (nb && !c.swap) { const i = swaps.length; c.swap = { to: false, i }; nb.swap = { to: true, i }; swaps.push([c, nb]); }
  }
  // glaze order: sweep around from the S7 camera side
  cells.forEach(c => (c.ord = clamp((c.th - 0.9) / 1.6 + c.r * 0.015)));
  const frameGeo = new THREE.ShapeGeometry(hexShape(CW * 1.2, CH * 1.13)), inGeo = new THREE.ShapeGeometry(hexShape(CW, CH));
  const cellFrame = new THREE.InstancedMesh(frameGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }), cells.length);
  const cellIn = new THREE.InstancedMesh(inGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.1 }), cells.length);
  cellFrame.receiveShadow = cellIn.receiveShadow = true; c2G.add(cellFrame, cellIn);
  const _o = new THREE.Object3D(), _c = new THREE.Color();
  cells.forEach(c => { _o.position.copy(c.p); _o.lookAt(c.p.clone().add(c.n)); c.q = _o.quaternion.clone(); });
  const placeCell = (i, c, s, out = 0) => { _o.position.copy(c.p).addScaledVector(c.n, out + Math.max(0, s - 1) * 0.3); _o.quaternion.copy(c.q); _o.scale.setScalar(Math.max(0.001, s)); _o.updateMatrix(); return _o.matrix; };
  const COL = { open: new THREE.Color(0x2c3240), brickF: new THREE.Color(0x8e4634), clay: new THREE.Color(0xb88a5e), stucF: new THREE.Color(0xddd5c5), plug: new THREE.Color(0xe6dfd1) };

  // ---------------- cutaway set (S9-S11), in place of C2 ----------------
  const cut = new THREE.Group(); cut.position.copy(C2); scene.add(cut);
  const FY = 3.0;
  { const w = cylWall(new THREE.Vector3(0, 0, 0), R, FY, stuccoMat(6, 1)); cut.add(w); const w2 = cylWall(new THREE.Vector3(0, FY + 0.3, 0), R, 0.9, stuccoMat(6, 1)); cut.add(w2);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(R - 0.05, 48), new THREE.MeshStandardMaterial({ map: boardTexture(4, 4) })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.1; fl.receiveShadow = true; cut.add(fl);
    kit.box(cut, [1.2, 2.0, 0.3], 0x5a3d2a, [0, 0, R - 0.1]); }
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, FY, 12), kit.mat(0xb8afa0)); column.geometry.translate(0, FY / 2, 0); column.castShadow = true; cut.add(column);
  const beams = [-2, 0, 2].map(z => { const g = new THREE.Group(); g.position.set(0, FY - 0.15, z); cut.add(g); const half = Math.sqrt(R * R - z * z); const parts = [-1, 1].map(s => { const p = new THREE.Group(); p.position.x = s * half; g.add(p); kit.box(p, [half, 0.32, 0.26], 0x9a6a3e, [-s * half / 2, -0.16, 0]); return { p, s }; }); return { g, parts }; });
  const boards = [];
  for (let k = -4; k <= 4; k++) { const off = k * 1.05; const len = 2 * Math.sqrt(Math.max(0.1, (R - 0.1) ** 2 - off * off)); for (const ax of [0, 1]) { const m = kit.box(cut, ax ? [0.1, 0.34, len] : [len, 0.34, 0.1], ax ? 0xc28d55 : 0xb07d48, [0, 0, 0], { center: true }); boards.push({ m, ax, off, k }); } }
  const deck = new THREE.Mesh(new THREE.CircleGeometry(R - 0.05, 48), new THREE.MeshStandardMaterial({ map: boardTexture(5, 5), side: THREE.DoubleSide })); deck.rotation.x = -Math.PI / 2; deck.position.y = FY + 0.2; deck.receiveShadow = true; cut.add(deck);
  const cutPeople = [0, 1, 2, 3].map(n => kit.person(cut, [0, 0, 0], 1));

  // ---------------- interior rooms (S12-S14), in place of C2 ----------------
  const room = new THREE.Group(); room.position.copy(C2); scene.add(room);
  const RR = R - 0.15;
  const pick = (n, total, seed) => { const ids = [...Array(total).keys()].map(i => [i, ((Math.sin(i * 91.7 + seed) * 43758.5) % 1 + 1) % 1]).sort((a, b) => a[1] - b[1]).slice(0, n).map(a => a[0]); return new Set(ids); };
  const studioOpen = pick(38, 22 * 4, 3);
  const studioTex = honeyWallTextures(22, 4, (k, r) => studioOpen.has(r * 22 + k));
  const studioWall = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(RR, RR, 7.2, 64, 1, true); g.translate(0, 3.6, 0); return g; })(), new THREE.MeshStandardMaterial({ map: studioTex.map, emissiveMap: studioTex.emissive, emissive: 0xfff0c8, emissiveIntensity: 0.9, side: THREE.BackSide, roughness: 0.9 }));
  room.add(studioWall);
  const lowOpen = pick(12, 22 * 2, 9);
  const lowTex = honeyWallTextures(22, 2, (k, r) => lowOpen.has(r * 22 + k));
  const lowWall = new THREE.Mesh((() => { const g = new THREE.CylinderGeometry(RR, RR, 3.4, 64, 1, true); g.translate(0, 1.7, 0); return g; })(), new THREE.MeshStandardMaterial({ map: lowTex.map, emissiveMap: lowTex.emissive, emissive: 0xfff0c8, emissiveIntensity: 0.8, side: THREE.BackSide, roughness: 0.9 }));
  room.add(lowWall);
  const roomFloor = new THREE.Mesh(new THREE.CircleGeometry(RR, 48), new THREE.MeshStandardMaterial({ map: boardTexture(5, 5) })); roomFloor.rotation.x = -Math.PI / 2; roomFloor.position.y = 0.1; roomFloor.receiveShadow = true; room.add(roomFloor);
  const ceilHi = new THREE.Mesh(new THREE.CircleGeometry(RR, 48), kit.mat(0xf3efe6, { side: THREE.DoubleSide })); ceilHi.rotation.x = Math.PI / 2; ceilHi.position.y = 7.2; room.add(ceilHi);
  const ceilLo = new THREE.Mesh(new THREE.CircleGeometry(RR, 48), kit.mat(0xf3efe6, { side: THREE.DoubleSide })); ceilLo.rotation.x = Math.PI / 2; ceilLo.position.y = 3.4; room.add(ceilLo);
  // grid ceiling battens under the low ceiling (shows the timber grid from below)
  const battens = new THREE.Group(); room.add(battens);
  for (let k = -4; k <= 4; k++) { const off = k * 1.05, len = 2 * Math.sqrt(Math.max(0.1, (RR - 0.05) ** 2 - off * off)); kit.box(battens, [len, 0.12, 0.08], 0xc28d55, [0, 3.28, off]); kit.box(battens, [0.08, 0.12, len], 0xc28d55, [off, 3.28, 0]); }
  const roomLight = new THREE.PointLight(0xffe2b0, 0, 18, 1.2); roomLight.position.set(0, 3, 0); room.add(roomLight);
  // studio: light beams + hex light spots on the floor + an easel-free worktable and stools
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beamG = new THREE.Group(); room.add(beamG);
  for (let n = 0; n < 9; n++) { const a = n / 9 * Math.PI * 2, y = 2.2 + (n % 3) * 1.4; const A = new THREE.Vector3(Math.sin(a) * RR, y, Math.cos(a) * RR), B = new THREE.Vector3(-Math.sin(a + 0.5) * 1.6, 0.05, -Math.cos(a + 0.5) * 1.6); const len = A.distanceTo(B); const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, len, 0.35), beamMat); m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); beamG.add(m); }
  const spotMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0.5, depthWrite: false });
  const spots = []; for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.ShapeGeometry(hexShape(0.7, 1.0)), spotMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.13; room.add(m); spots.push(m); }
  const studioProps = new THREE.Group(); room.add(studioProps);
  kit.box(studioProps, [2.4, 0.9, 1.1], 0x9a6a3e, [-0.8, 0, -1.4]); kit.box(studioProps, [2.6, 0.08, 1.3], 0xc28d55, [-0.8, 0.9, -1.4]);
  for (const [x, z] of [[1.6, 0.6], [-2.6, 1.2]]) { kit.box(studioProps, [0.5, 0.6, 0.5], 0x6a4c34, [x, 0, z]); }
  kit.box(studioProps, [0.9, 1.6, 0.9], 0xefe9dc, [2.2, 0, -1.8]);        // plaster plinth
  { const bust = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), kit.mat(0xf5f2ea)); bust.position.set(2.2, 2.05, -1.8); bust.castShadow = true; studioProps.add(bust); }
  // spiral stair in the studio (detail)
  const stair = new THREE.Group(); stair.position.set(2.6, 0, 1.9); room.add(stair);
  kit.rod(stair, [0, 0, 0], [0, 7, 0], 0.08, 0x4a4a4a);
  for (let k = 0; k < 22; k++) { const st = kit.box(stair, [0.9, 0.08, 0.35], 0x9a6a3e, [0.45, k * 0.32, 0]); st.position.x = 0; st.geometry.translate(0.45, 0, 0); st.rotation.y = k * 0.5; }
  // bedroom: beds + partitions
  const bedR = new THREE.Group(); room.add(bedR);
  const BED_A = [-1.5, -0.75, 0.0, 0.75, 1.5];           // radial positions round the north half
  const beds = BED_A.map((a, n) => {
    const g = new THREE.Group(); bedR.add(g);
    kit.box(g, [0.95, 0.4, 2.0], 0x8a5a38, [0, 0, 0]); kit.box(g, [0.85, 0.18, 1.9], 0xf4f1ea, [0, 0.4, 0]);
    kit.box(g, [0.88, 0.1, 1.25], [0xc85a4a, 0x4f7fb8, 0xe0ae2e, 0x6cae7a, 0x9b7fd1][n], [0, 0.56, 0.32]); kit.box(g, [0.6, 0.14, 0.35], 0xffffff, [0, 0.6, -0.7]);
    kit.box(g, [0.95, 0.9, 0.08], 0x8a5a38, [0, 0, -1.0]);
    return { g, a };
  });
  const parts = BED_A.slice(0, -1).map((a, n) => { const g = new THREE.Group(); bedR.add(g); const am = a + 0.375; g.position.set(Math.sin(am + Math.PI) * (RR - 1.3), 0, Math.cos(am + Math.PI) * (RR - 1.3)); g.rotation.y = am; const m = kit.box(g, [0.07, 1.9, 2.4], 0xe8dcc4, [0, 0, 0]); kit.box(g, [0.1, 0.1, 2.4], 0x8a5a38, [0, 1.9, 0]); return { g, m }; });
  // sofa (S14)
  const sofaPivot = new THREE.Group(); sofaPivot.position.set(0, 0, -RR); room.add(sofaPivot);
  const sofa = new THREE.Group(); sofaPivot.add(sofa);
  const SL = 3.6;
  kit.box(sofa, [SL, 0.42, 1.0], 0x2f7d7a, [0, 0.08, 0.55]); kit.box(sofa, [SL, 0.85, 0.28], 0x276967, [0, 0.08, 0.14]);
  for (const s of [1, -1]) kit.box(sofa, [0.25, 0.7, 1.0], 0x276967, [s * (SL / 2 - 0.12), 0.08, 0.55]);
  const cushions = [-1, 0, 1].map(k => kit.box(sofa, [1.05, 0.16, 0.8], 0x3a9592, [k * 1.08, 0.5, 0.6]));
  for (const [x, z] of [[-1.6, 0.2], [1.6, 0.2], [-1.6, 0.95], [1.6, 0.95]]) kit.box(sofa, [0.1, 0.08, 0.1], 0x2a2a2a, [x, 0, z]);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.1, 6), kit.mat(0xb8574a)); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.12, -1.2); room.add(rug);

  // ---------------- Gus ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const bGus = kit.bubble(scene, 'Need a curvy sofa!', [0, 0, 0], 0.42), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));
  const GF = new THREE.Vector3(3.4, GWY + 0.12, 16.5);

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' };
  H('HOME + STUDIO', wHome - 0.1, T0(1), 1.12, 0.95);
  H('ONLY BRICK + WOOD', wBrick0 - 0.1, T0(1), 0.74, 0.9, 0, GOLD);
  H('BRICK BOX', wBox - 0.1, T0(2), 0.74, 1.1);
  H('OUT OF BRICKS!', wMountain - 0.3, T0(3), 0.74, 1.1, 0, RED);
  H('LESS WALL', wLeast - 0.2, T0(4), 0.74, 1.2, 0, GOLD);
  H('2 CYLINDERS', wTwo - 0.1, T0(5), 0.74, 1.15, 0, GOLD);
  H('HONEYCOMB', wHoney - 0.1, T0(6), 1.12, 1.05);
  H('6 SIDES', wSix - 0.1, T0(6), 0.74, 1.15, 0, GOLD);
  H('FEWER BRICKS', wFewer - 0.2, T0(7), 0.74, 1.05, 0, GOLD);
  H('STILL RIGID', wRigid - 0.3, T0(7), 1.12, 0.95);
  H('~60 WINDOWS', w60 - 0.1, T0(8), 0.74, 1.15, 0, GOLD);
  H('REST: CLAY + SCRAP', wClay - 0.2, T0(8), 1.12, 0.85);
  H('MOVE ANY WINDOW', wMove - 0.2, T0(9), 0.74, 0.95, 0, GOLD);
  H('COLUMN?', wColumn - 0.1, T0(10), 0.74, 1.2, 0, RED);
  H('TIMBER GRID', wGrid - 0.1, T0(11), 0.74, 1.1, 0, GOLD);
  H('NO COLUMNS', wVanish - 0.1, T0(12), 0.74, 1.2, 0, GOLD);
  H('STUDIO', T0(12) + 0.2, T0(13), 1.12, 1.0);
  H('38 WINDOWS', w38 - 0.1, T0(13), 0.74, 1.15, 0, GOLD);
  H('ONE SHARED ROOM', wRoom - 0.2, T0(14), 0.74, 0.95);
  H('4.9 M', w5 - 0.1, T0(16), 0.74, 1.3, 0, GOLD);
  H('MELNIKOV HOUSE', T0(16) + 0.4, T0(17), 1.12, 1.15);
  H('Moscow · 1929', T0(16) + 0.9, T0(17), 0.74, 0.75);

  // ---------------- timeline ----------------
  let curSi = 0;
  const tGlass = c => lerp(wGlaze - 0.1, wClay + 0.2, c.ord);
  const wipe0 = wClay - 0.4, wipe1 = T0(8) + 1.6;
  const tSwap = i => wMove + 0.05 + i * 0.75;
  const tPush = wShoves + 0.1, tHit = wSofa + 0.45, tRide = wRocks - 0.35;
  on(t => {
    const si = sidx(t); curSi = si;
    const gold = prog(t, T0(16) - 0.3, 1.6); setGolden(gold);
    const ext = si <= 8 || si >= 15, cutV = si >= 9 && si <= 11, roomV = si >= 12 && si <= 14;
    // piles + timber
    pileA.visible = timber.visible = si <= 4 && (si > 0 || t > wBrick0 - 0.6);
    const dropK = si === 0 ? prog(t, wBrick0 - 0.55, 0.45, ease.in) : 1;
    pileA.position.y = (1 - dropK) * 14; timber.position.y = (1 - prog(t, wBrick0 - 0.35, 0.45, ease.in)) * 14 * (si === 0 ? 1 : 0);
    pileA.count = si < 2 ? pileA.userData.N : si === 2 ? Math.round(pileA.userData.N * (1 - prog(t, T0(2) + 0.2, wMountain - T0(2), ease.linear))) : 0;
    pileB.visible = si >= 6 && si <= 8;
    pileB.count = si === 6 ? Math.max(1, Math.round(pileB.userData.N * prog(t, wFewer - 0.6, 1.6, ease.out))) : pileB.userData.N;
    // brick box
    const bk = si === 1 ? popK(t, wBox - 0.45, 0.5) : si === 2 ? 1 : si === 3 ? 1 - prog(t, wRound - 0.2, 1.0) : 0;
    boxG.visible = bk > 0.01 && ext; boxG.scale.set(Math.max(0.01, bk), Math.max(0.01, si === 1 ? bk : 1), Math.max(0.01, bk));
    const topK = si === 1 ? 0 : si === 2 ? prog(t, wScarce - 0.2, wMountain - wScarce) : 1;
    boxTop.scale.y = Math.max(0.01, topK);
    boxWins.forEach((row, r) => row.forEach((g, j) => { const ta = r < 2 ? wSquare - 0.3 + r * 0.25 + j * 0.03 : wScarce + 0.6 + j * 0.05; const k = si === 1 || (si === 2 && r === 2) ? popK(t, ta, 0.3) : si > 1 ? 1 : 0; g.scale.setScalar(Math.max(0.01, k)); g.visible = k > 0.01 && (r < 2 || topK > 0.95); }));
    // house
    house.visible = ext && si >= 3;
    const c1k = si === 3 ? prog(t, wRound - 0.1, 1.2, ease.out) : 1;
    c1G.scale.set(1, Math.max(0.01, c1k), 1);
    floorGlow.visible = si === 3; floorGlow.material.opacity = si === 3 ? 0.55 * prog(t, wRound, 0.6) * (0.7 + 0.3 * Math.sin(t * 8)) : 0;
    c2G.visible = si >= 4;
    const slide = si === 4 ? prog(t, wSecond - 0.2, wLock - wSecond + 0.2, ease.inOut) : 1;
    c2G.position.set(0, 0, (1 - slide) * -16);
    const wipeH = si < 7 ? 0 : si === 7 || si === 8 ? H2 * prog(t, wipe0, wipe1 - wipe0, ease.inOut) : H2;
    [c1Stuc, c2Stuc, facStuc].forEach(m => { m.visible = wipeH > 0.02; m.scale.y = Math.max(0.001, wipeH / (m === c2Stuc ? H2 : H1)); });
    [c1Stuc, facStuc].forEach(m => (m.scale.y = Math.max(0.001, Math.min(1, wipeH / H1))));
    roof1.material.color.set(wipeH >= H1 ? 0xe9e3d7 : 0xa65a43); rail1.material.color.copy(roof1.material.color);
    roof2.material.color.set(wipeH >= H2 - 0.01 ? 0xe9e3d7 : 0xa65a43); rail2.material.color.copy(roof2.material.color);
    // giant window (S15+)
    const bw = si < 15 ? 0 : si === 15 ? prog(t, wGiant - 0.4, 1.0, ease.out) : 1;
    bigWin.visible = bw > 0.01; bigWin.scale.set(1, Math.max(0.01, bw), 1);
    winGlow.material.opacity = 0.75 * gold;
    // cells
    const buildH = si < 5 ? -1 : si === 5 ? lerp(0, H2, prog(t, wTwist - 0.1, wSix - wTwist + 0.4, ease.linear)) : 99;
    cellFrame.visible = cellIn.visible = si >= 5;
    if (si >= 5 && ext) {
      cells.forEach((c, i) => {
        let s = 1, fc = COL.brickF, ic = COL.open;
        if (si === 5) { const a = clamp((buildH - c.y + 0.6) / 0.6); s = ease.back(a); }
        let glazed = c.glazed;
        if (c.swap) { const ts = tSwap(c.swap.i); if (si > 8 || (si === 8 && t > ts)) glazed = c.swap.to; }
        const tg = tGlass(c), filled = si > 7 || (si === 7 && t > tg);
        if (filled) ic = glazed ? _c.copy(glassC).lerp(glassGold, gold) : COL.clay;
        if (c.y < wipeH) { fc = COL.stucF; if (filled && !glazed) ic = COL.plug; }
        if (si === 7 && t > tg && t < tg + 0.35) s = 1 + 0.35 * Math.sin((t - tg) / 0.35 * Math.PI);
        if (c.swap && si === 8) { const ts = tSwap(c.swap.i); if (t > ts && t < ts + 0.4) s = 1 + 0.45 * Math.sin((t - ts) / 0.4 * Math.PI); }
        cellFrame.setMatrixAt(i, placeCell(i, c, s, 0.0)); cellFrame.setColorAt(i, fc);
        cellIn.setMatrixAt(i, placeCell(i, c, s, 0.03)); cellIn.setColorAt(i, ic === COL.open || ic === COL.clay || ic === COL.plug ? ic : _c);
      });
      cellFrame.instanceMatrix.needsUpdate = cellIn.instanceMatrix.needsUpdate = true;
      cellFrame.instanceColor.needsUpdate = cellIn.instanceColor.needsUpdate = true;
    }
    // cutaway (S9-S11)
    cut.visible = cutV;
    if (cutV) {
      const colK = si === 9 ? popK(t, wColumn - 0.45, 0.45) : si === 10 ? 1 : 1 - prog(t, wVanish - 0.3, 0.8, ease.in);
      column.visible = colK > 0.01; column.scale.set(1, Math.max(0.01, colK), 1);
      // beams sag until the column props them
      beams.forEach((b, n) => { b.g.visible = si === 9 || (si === 10 && t < wLay); const sag = si === 9 ? (1 - colK) * (0.12 + 0.03 * Math.sin(t * 6 + n)) : 0; b.parts.forEach(p => (p.p.rotation.z = -p.s * sag)); const bk2 = si === 9 ? popK(t, T0(9) + 0.1 + n * 0.15, 0.35) : 1; b.g.scale.setScalar(Math.max(0.01, bk2)); });
      boards.forEach((b, n) => {
        const ta = (b.ax ? wGrid - 0.3 : wLay - 0.2) + (b.k + 4) * 0.1;
        const k = si === 9 ? 0 : si === 10 ? prog(t, ta, 0.4, ease.in) : 1;
        b.m.visible = k > 0.01;
        const y = FY + 0.03 + (1 - k) * 7;
        if (b.ax) b.m.position.set(b.off, y, 0); else b.m.position.set(0, y, b.off);
      });
      const dk = si === 11 ? prog(t, wSpans - 0.1, 0.9, ease.out) : 0;
      deck.visible = dk > 0.01; deck.scale.setScalar(Math.max(0.01, dk));
      cutPeople.forEach((p, n) => {
        if (si === 9) { const a = t * 0.9 + n * 1.57; p.visible = n < 2; p.position.set(Math.sin(a) * 2.6, 0.1, Math.cos(a) * 2.6); }
        else if (si === 11) { p.visible = t > wVanish - 0.2; const f = ((t - wVanish) * 0.45 + n * 0.25) % 1; const a = n * 1.6; p.position.set(Math.sin(a) * lerp(-3.6, 3.6, f), FY + 0.22 + Math.abs(Math.sin(t * 7 + n)) * 0.05, Math.cos(a) * lerp(-3.6, 3.6, f) + (n - 1.5) * 0.4); }
        else p.visible = false;
      });
    }
    // rooms (S12-S14)
    room.visible = roomV;
    if (roomV) {
      const studio = si === 12;
      studioWall.visible = ceilHi.visible = studio; lowWall.visible = ceilLo.visible = battens.visible = !studio;
      beamG.visible = studio; studioProps.visible = studio; stair.visible = studio;
      spots.forEach(s => (s.visible = studio)); bedR.visible = si === 13; sofaPivot.visible = rug.visible = si === 14;
      roomLight.intensity = studio ? 1.4 : 2.2;
      if (studio) {
        beamG.rotation.y = (t - T0(12)) * 0.12; beamMat.opacity = 0.05 + 0.02 * Math.sin(t * 3) + 0.04 * prog(t, wLight - 0.4, 0.8);
        spots.forEach((m, n) => { const a = n / 9 * Math.PI * 2 + (t - T0(12)) * 0.12 + 0.5; const r = 1.6 + (n % 3) * 0.7; m.position.set(-Math.sin(a) * r, 0.13, -Math.cos(a) * r); m.rotation.z = a; });
        studioWall.material.emissiveIntensity = 0.6 + 0.5 * prog(t, w38 - 0.2, 0.6);
      }
      if (si === 13) {
        beds.forEach((b, n) => { const k = prog(t, wFamily - 0.5 + n * 0.16, 0.6, ease.out); const a = b.a + Math.PI; const r = lerp(0.5, RR - 1.25, k); b.g.position.set(Math.sin(a) * r, 0.02, Math.cos(a) * r); b.g.rotation.y = a + Math.PI; b.g.visible = k > 0.01; });
        parts.forEach((p, n) => { const k = popK(t, wPart - 0.6 + n * 0.12, 0.4); p.g.visible = k > 0.01; p.g.scale.set(1, Math.max(0.01, k), 1); });
      }
      if (si === 14) {
        // sofa slides to the wall (Gus pushing), then rocks about its middle like a seesaw
        const pk = prog(t, tPush, tHit - tPush, ease.in);
        const rockA = t > tHit ? Math.sin((t - tHit) * 5.2) * 0.2 * Math.min(1, 0.5 + (t - tHit) * 0.6) : 0;
        sofaPivot.position.set(0, 0, -RR + (1 - pk) * 1.6); sofaPivot.rotation.y = rockA;
        sofa.rotation.z = rockA * 0.15;
        cushions.forEach((c, k) => (c.position.y = 0.5 + Math.abs(Math.sin(t * 9 + k)) * 0.04 * (t > tHit ? 1 : 0)));
      }
    }

    // Gus: sofa gag (S14), finale (S17)
    gus.visible = si === 14 || si === 17;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    if (si === 14) {
      sofaPivot.updateMatrixWorld(true);
      if (t < tRide) {
        // behind/in front: pushes the sofa's front edge toward the wall (Gus faces -z: rotation.y = PI/2)
        const front = new THREE.Vector3(-0.6, 0, 1.25).applyMatrix4(sofaPivot.matrixWorld);
        const pushing = t < tHit + 0.1;
        gus.position.set(front.x, 0.03, front.z + 0.15);
        gus.rotation.set(0, Math.PI / 2, pushing ? -0.25 : 0);
        gus.position.y += pushing ? Math.abs(Math.sin(t * 12)) * 0.03 : 0;
        if (pushing) gusWings.forEach(w => (w.rotation.x = Math.sin(t * 20) * 0.6 * w.userData.side)); else { gus.rotation.y = Math.PI / 2 + 2.4 * prog(t, tHit + 0.1, 0.4); foldWings(); }
      } else {
        // hops up onto the right-hand end of the seat and rides it as it swings
        const hk = prog(t, tRide, 0.4, ease.out);
        const seat = new THREE.Vector3(1.35, 0.66, 0.6).applyMatrix4(sofaPivot.matrixWorld);
        const from = new THREE.Vector3(-0.6, 0, 1.25).applyMatrix4(sofaPivot.matrixWorld); from.z += 0.15;
        gus.position.lerpVectors(from, seat, hk); gus.position.y += Math.sin(hk * Math.PI) * 0.6;
        gus.rotation.set(0, Math.PI / 2 + 2.4 + sofaPivot.rotation.y + Math.sin(t * 5.2) * 0.1, sofaPivot.rotation.y * -0.6);
        gus.userData.flap(t, hk < 0.98); if (hk >= 0.98) gusWings.forEach(w => (w.rotation.x = (0.5 + 0.4 * Math.sin(t * 10)) * w.userData.side));
      }
    } else if (si === 17) {
      const k = prog(t, T0(17) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.45, 0.6, clamp((t - T0(17)) / (END - T0(17))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.55 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bGus, curSi === 14 && t > wSeesaw + 0.1 ? popK(t, wSeesaw + 0.1, 0.3) : 0);
    if (curSi === 14) bGus.position.copy(gus.position).addScaledVector(_u, 0.75).addScaledVector(_r, -0.35);
    kit.popScale(bNext, curSi === 17 && t > T0(17) + 0.5 ? popK(t, T0(17) + 0.5, 0.3) : 0);
    if (curSi === 17) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.7).addScaledVector(_u, 0.5);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // S0 hook: fast low run down the lane, past cars, trees and facades, swinging onto the plot as the bricks land
  dir.follow(0, (t, u) => {
    const x = lerp(-92, -14, ease.out(u) * 0.75 + u * 0.25), sw = ease.inOut(clamp((u - 0.55) / 0.45));
    const pos = [x, lerp(2.4, 4.4, sw) + Math.sin(t * 5) * 0.15, LZ - 0.2 + Math.sin(t * 2.2) * 0.25];
    const look = seg([x + 25, 2.4, LZ - 2.5], [8.5, 1.2, 11], sw);
    return { pos, look };
  });
  // S1-S2: arc round the brick box, closing in on the draining pile
  dir.follow(T0(1), (t, u) => { const k = clamp((t - T0(1)) / (T0(3) - T0(1))); const e = ease.inOut(k); return { pos: seg([-7, 5.5, 20], [17.5, 4.0, 19.5], e), look: seg([0, 3.5, 0], [8.5, 1.4, 10], e) }; });
  // S3: high three-quarter top view rotating as the box turns round
  dir.follow(T0(3), (t, u) => { const a = lerp(0.1, 1.5, u), r = lerp(13, 8, u); return { pos: [Math.sin(a) * r, lerp(31, 22, u), 3.5 + Math.cos(a) * r], look: [0, 0, 2.5] }; });
  // S4: side view, the taller cylinder slides in from behind
  dir.follow(T0(4), (t, u) => ({ pos: seg([13.5, 4.0, 8], [13, 7.5, -11], u), look: seg([0, 4.5, -3], [0, 5.5, -7], u) }));
  // S5-S6: close on the rear wall, rising with the lattice, then easing out to show the spare bricks
  dir.follow(T0(5), (t, u) => {
    const k1 = clamp((t - T0(5)) / (T0(6) - T0(5))), k2 = clamp((t - T0(6)) / (T0(7) - T0(6)));
    const th = LIT + lerp(0.45, -0.05, k1) - 0.35 * ease.inOut(k2), r = R + lerp(4.2, 4.8, k1) + 6 * ease.inOut(k2);
    const y = lerp(1.6, 8.6, ease.inOut(k1)) - 3.4 * ease.inOut(k2);
    return { pos: [C2.x + Math.sin(th) * r, y, C2.z + Math.cos(th) * r], look: seg([C2.x + Math.sin(th) * R * 0.4, y - 0.6, C2.z + Math.cos(th) * R * 0.4], [7, 3.2, -9], 0.75 * ease.inOut(k2)) };
  });
  // S7: arc across the wall as cells glaze
  dir.follow(T0(7), (t, u) => { const th = LIT - 0.45 + 0.9 * u, r = R + 7.5; return { pos: [C2.x + Math.sin(th) * r, lerp(7.5, 4.5, u), C2.z + Math.cos(th) * r], look: [C2.x, lerp(6, 5, u), C2.z] }; });
  // S8: very close on the swapping cells
  const swC = swaps.length ? swaps.reduce((a, p) => a.add(p[0].p).add(p[1].p), new THREE.Vector3()).multiplyScalar(1 / (2 * swaps.length)) : new THREE.Vector3(0, 5, -3.5 - R);
  const swTh = Math.atan2(swC.x - C2.x, swC.z - C2.z);
  dir.follow(T0(8), (t, u) => { const th = swTh - 0.5 + 1.0 * u, r = R + lerp(7.5, 6, u); return { pos: [C2.x + Math.sin(th) * r, swC.y + lerp(1.6, -1.0, u), C2.z + Math.cos(th) * r], look: [swC.x, swC.y, swC.z] }; });
  // S9: cutaway, high orbit
  dir.follow(T0(9), (t, u) => { const a = lerp(0.5, 1.2, u), r = lerp(11.5, 10, u); return { pos: [C2.x + Math.sin(a) * r, lerp(9, 7.5, u), C2.z + Math.cos(a) * r], look: [C2.x, 2.0, C2.z] }; });
  // S10-S11: orbit as the grid drops in and the deck covers it
  dir.follow(T0(10), (t, u) => { const k = clamp((t - T0(10)) / (T0(12) - T0(10))); const a = lerp(1.5, 2.9, k), r = lerp(10, 8.2, k); return { pos: [C2.x + Math.sin(a) * r, lerp(6.8, 8.6, k), C2.z + Math.cos(a) * r], look: [C2.x, FY + lerp(0.2, 0.5, k), C2.z] }; });
  // S12: inside the studio, rising and turning past the glowing hex windows
  dir.follow(T0(12), (t, u) => { const a = lerp(0.3, 1.5, u); const p = [C2.x + Math.sin(a) * 2.0, lerp(1.4, 4.0, u), C2.z + Math.cos(a) * 2.0]; const la = a + Math.PI + 0.3; return { pos: p, look: [C2.x + Math.sin(la) * RR, lerp(2.6, 5.4, u), C2.z + Math.cos(la) * RR] }; });
  // S13: bedroom, looking across the beds on the north side
  dir.follow(T0(13), (t, u) => { const a = lerp(-0.45, 0.45, u); return { pos: [C2.x + Math.sin(a) * 3.4, lerp(3.0, 2.3, u), C2.z + Math.cos(a) * 3.4], look: [C2.x - Math.sin(a) * 1.5, 0.4, C2.z - 2.0] }; });
  // S14: Gus and the sofa against the north wall
  dir.follow(T0(14), (t, u) => { const a = lerp(-0.7, 0.55, u); const dd = lerp(5.4, 3.9, u); const pos = [C2.x + Math.sin(a) * dd, lerp(2.1, 1.5, u), C2.z - RR + 0.6 + Math.cos(a) * dd]; return { pos, look: [lerp(gus.position.x, C2.x + 0.5, 0.4), 0.75, C2.z - RR + 0.8] }; });
  // S15: front facade, tilting up as the giant window opens
  const FZ = fz + 0.24;
  dir.follow(T0(15), (t, u) => ({ pos: seg([-4.2, 1.2, FZ + 8.8], [3.6, 5.2, FZ + 5.6], u), look: seg([0, 1.8, FZ], [0, 7.8, FZ], ease.inOut(u)) }));
  // S16: golden orbit round the twin cylinders
  dir.follow(T0(16), (t, u) => { const a = lerp(0.55, -0.35, u), r = lerp(30, 26, u); return { pos: [Math.sin(a) * r, lerp(5, 8, u), Math.cos(a) * r], look: [0, lerp(6.5, 6, u), -0.5] }; });
  // S17: Gus on the garden wall, camera gliding alongside (constant distance, no push)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(17), (t, u) => {
    const a = lerp(-0.45, 0.6, u), d = 3.1;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.6) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wHome, wBrick0, wBox, wMountain, wRound, wLeast, wTwo, wLock, wHoney, wSix, wFewer, wRigid, w60, wClay, wMove, wColumn, wGrid, wVanish, w38, wRoom, tHit, wSeesaw, wGiant, w5, T0(16) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wBrick0 - 0.1, type: 'thud' }, { t: wBrick0 + 0.1, type: 'thud' }, { t: wBox - 0.1, type: 'thud' }, { t: wLock, type: 'thud' }, { t: wColumn - 0.05, type: 'thud' });
  for (let k = 0; k < 9; k++) sfx.push({ t: wLay - 0.2 + k * 0.1 + 0.4, type: 'thud' });
  swaps.forEach((p, i) => sfx.push({ t: tSwap(i), type: 'pop' }));
  sfx.push({ t: tHit, type: 'thud' }, { t: tHit + 0.6, type: 'thud' }, { t: tHit + 1.2, type: 'thud' }, { t: wSeesaw + 0.1, type: 'pop' }, { t: w60, type: 'ding' }, { t: w38, type: 'ding' }, { t: w5, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' }, { t: T0(17) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
