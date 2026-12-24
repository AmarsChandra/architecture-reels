// Mirador Building (Madrid) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { mergeBoxes, mesh, faceGrid } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const wrap = (x, a, b) => a + ((((x - a) % (b - a)) + (b - a)) % (b - a));

  // ---------------- world: Sanchinarro, a grid of identical six-storey courtyard blocks ----------------
  const CELL = 120, ZC = 30;                        // cell centres at (120 i, 30 + 120 k); our plot is cell (0, 0)
  kit.plane(scene, [4000, 4000], 0xe3d8c2, [0, -0.05, 0]);
  const roadMat = kit.mat(0x5d6166), lineMat = kit.mat(0xf4f2ec), walkMat = kit.mat(0xd6d0c4);
  const roads = [], lines = [], walks = [];
  for (let i = -5; i <= 5; i++) {
    const x = 60 + CELL * i, z = 90 + CELL * i - 120;
    roads.push({ s: [14, 0.06, 1500], p: [x, 0.03, 0] }, { s: [1500, 0.06, 14], p: [0, 0.035, z + 120 - 120 + 0] });
    walks.push({ s: [3, 0.2, 1500], p: [x - 8.5, 0.1, 0] }, { s: [3, 0.2, 1500], p: [x + 8.5, 0.1, 0] });
    walks.push({ s: [1500, 0.2, 3], p: [0, 0.1, z - 8.5] }, { s: [1500, 0.2, 3], p: [0, 0.1, z + 8.5] });
    for (let s = -740; s < 740; s += 12) lines.push({ s: [0.4, 0.07, 5], p: [x, 0.05, s] }, { s: [5, 0.07, 0.4], p: [s, 0.05, z] });
  }
  mesh(scene, mergeBoxes(roads), roadMat, false); mesh(scene, mergeBoxes(lines), lineMat, false); mesh(scene, mergeBoxes(walks), walkMat, false);

  // neighbour block: 84 x 84 ring, 14 m deep wings, 6 floors (18 m)
  const NB = 84, NT = 14, NH = 18;
  const nbBody = mergeBoxes([
    { s: [NB, NH, NT], p: [0, NH / 2, NB / 2 - NT / 2] }, { s: [NB, NH, NT], p: [0, NH / 2, -NB / 2 + NT / 2] },
    { s: [NT, NH, NB - 2 * NT], p: [NB / 2 - NT / 2, NH / 2, 0] }, { s: [NT, NH, NB - 2 * NT], p: [-NB / 2 + NT / 2, NH / 2, 0] },
    { s: [NB + 0.6, 0.6, NB + 0.6], p: [0, NH + 0.3, 0] },
  ].slice(0, 4).concat([0, 1, 2, 3].map(k => ({ s: k < 2 ? [NB + 0.4, 0.7, 0.6] : [0.6, 0.7, NB + 0.4], p: k < 2 ? [0, NH + 0.35, (k ? -1 : 1) * NB / 2] : [(k === 3 ? -1 : 1) * NB / 2, NH + 0.35, 0] }))));
  const nbWin = [], nbBal = [];
  for (const s of [1, -1]) {
    faceGrid(nbWin, 'z', s * (NB / 2 + 0.02), [-NB / 2, NB / 2], [3, NH], 3, 3, [1.5, 1.6]);
    faceGrid(nbWin, 'x', s * (NB / 2 + 0.02), [-NB / 2, NB / 2], [3, NH], 3, 3, [1.5, 1.6]);
    faceGrid(nbWin, 'z', s * (NB / 2 - NT - 0.02), [-NB / 2 + NT, NB / 2 - NT], [0, NH], 3, 3, [1.5, 1.6]);
    faceGrid(nbWin, 'x', s * (NB / 2 - NT - 0.02), [-NB / 2 + NT, NB / 2 - NT], [0, NH], 3, 3, [1.5, 1.6]);
    nbWin.push({ s: [NB + 0.1, 2.4, 0.2], p: [0, 1.3, s * NB / 2] }, { s: [0.2, 2.4, NB + 0.1], p: [s * NB / 2, 1.3, 0] });   // shopfronts
    for (let f = 1; f < 6; f++) for (let x = -36; x <= 36; x += 12) nbBal.push({ s: [4, 0.25, 1.2], p: [x, f * 3, s * (NB / 2 + 0.6)] });
  }
  const nbBodyGeo = nbBody, nbWinGeo = mergeBoxes(nbWin), nbBalGeo = mergeBoxes(nbBal);
  const cells = [];
  for (let i = -4; i <= 4; i++) for (let k = -4; k <= 2; k++) if (i || k) cells.push([CELL * i, ZC + CELL * k]);
  const inst = (geo, material) => {
    const m = new THREE.InstancedMesh(geo, material, cells.length), o = new THREE.Object3D();
    cells.forEach(([x, z], n) => { o.position.set(x, 0, z); o.rotation.y = (n % 2) * Math.PI / 2; o.updateMatrix(); m.setMatrixAt(n, o.matrix); });
    m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  };
  inst(nbBodyGeo, kit.mat(0xd8b596)); inst(nbWinGeo, kit.mat(0x4e5f6e, { roughness: 0.4 })); inst(nbBalGeo, kit.mat(0xf1ece2));
  // trees in nearby courtyards and along the streets
  const rT = rng(9);
  cells.filter(([x, z]) => Math.abs(x) <= 240 && z > -220).forEach(([x, z]) => { for (let n = 0; n < 5; n++) kit.tree(scene, [x - 18 + rT() * 36, 0, z - 18 + rT() * 36], 1.6 + rT()); });
  for (let x = -260; x <= 260; x += 11) for (const z of [79, 101, -41, -19]) if (Math.abs(x - 60) > 9 && Math.abs(x + 60) > 9) kit.tree(scene, [x + rT() * 2, 0, z], 1.2 + rT() * 0.5);
  // our empty plot
  kit.box(scene, [104, 0.12, 104], 0xd9c49a, [0, 0, ZC]);
  // mountains (Sierra de Guadarrama) on the northern horizon (-z)
  const mtnMat = new THREE.MeshStandardMaterial({ color: 0x8796ad, roughness: 1, flatShading: true, fog: false });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 1, flatShading: true, fog: false });
  const rM = rng(28);
  for (let n = 0; n < 16; n++) {
    const r = 130 + rM() * 110, h = 110 + rM() * 120, x = -1500 + n * 200 + rM() * 60, z = -760 - rM() * 120;
    const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6 + (n % 3)), mtnMat); c.position.set(x, h / 2 - 2, z); c.rotation.y = rM() * 3; scene.add(c);
    const sc = new THREE.Mesh(new THREE.ConeGeometry(r * 0.3, h * 0.3, 6 + (n % 3)), snowMat); sc.position.set(x, h - h * 0.15 - 1, z); sc.rotation.y = c.rotation.y; scene.add(sc);
  }

  // traffic + pedestrians
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), dir: 'x', lane: [87, 93, -33, -27][n % 4], v: [13, -12, 12, -14][n % 4], s0: n * 71 });
  for (let n = 0; n < 12; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 2) % P.cars.length]), dir: 'z', lane: [57, 63, -63, -57][n % 4], v: [12, -13, -11, 12][n % 4], s0: n * 89 });
  on(t => cars.forEach(o => {
    const s = wrap(o.s0 + o.v * t, -400, 400);
    if (o.dir === 'x') { o.c.position.set(s, 0, o.lane); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }
    else { o.c.position.set(o.lane, 0, s); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const peds = [];
  for (let n = 0; n < 60; n++) peds.push({ p: kit.person(scene, [0, 0, 0]), z: [81.5, 98.5, 80.7, 99.3][n % 4], v: (n % 2 ? 1 : -1) * (1.3 + (n % 5) * 0.2), s0: n * 13.7 });
  on(t => peds.forEach((o, n) => o.p.position.set(wrap(o.s0 + o.v * t, -260, 260), Math.abs(Math.sin(t * 8 + n)) * 0.1, o.z)));

  // ---------------- the building ----------------
  const BW = 36, BD = 18, FH = 3, NF = 21, BH = NF * FH;
  const HX = 9, HY0 = 39, HY1 = 51;                                   // the sky plaza hole: x[-9,9], y[39,51]
  const inHole = (x, y) => Math.abs(x) < HX && y > HY0 && y < HY1;

  // (a) plain version on a pivot: lies flat as a courtyard block, then stands up. Pivot = front-bottom edge (z = 9).
  const pivot = new THREE.Group(); pivot.position.set(0, 0, BD / 2); scene.add(pivot);
  const inner = new THREE.Group(); inner.position.z = -BD / 2; pivot.add(inner);
  const plainMat = kit.mat(0xf1ede5, { unique: true }), pwinMat = kit.mat(0x5a6d7d, { roughness: 0.35, unique: true });
  mesh(inner, mergeBoxes([
    { s: [BW, HY0, BD], p: [0, HY0 / 2, 0] }, { s: [BW, BH - HY1, BD], p: [0, (BH + HY1) / 2, 0] },
    { s: [BW / 2 - HX, HY1 - HY0, BD], p: [-(BW / 2 + HX) / 2, (HY0 + HY1) / 2, 0] }, { s: [BW / 2 - HX, HY1 - HY0, BD], p: [(BW / 2 + HX) / 2, (HY0 + HY1) / 2, 0] },
  ]), plainMat);
  const wAlways = [], wFlat = [], wStand = [];
  for (const s of [1, -1]) {
    faceGrid(wAlways, 'x', s * (BW / 2 + 0.03), [-BD / 2, BD / 2], [0, BH], 3, 3, [1.6, 1.6]);
    faceGrid(wAlways, 'x', s * (HX - 0.03), [-BD / 2, BD / 2], [HY0, HY1], 3, 3, [1.6, 1.6]);
    faceGrid(wStand, 'z', s * (BD / 2 + 0.03), [-BW / 2, BW / 2], [0, BH], 3, 3, [1.6, 1.6], 0.16, inHole);
  }
  faceGrid(wFlat, 'y', -0.03, [-BW / 2, BW / 2], [-BD / 2, BD / 2], 3, 3, [1.6, 1.6]);
  faceGrid(wFlat, 'y', BH + 0.03, [-BW / 2, BW / 2], [-BD / 2, BD / 2], 3, 3, [1.6, 1.6]);
  faceGrid(wFlat, 'y', HY0 + 0.03, [-HX, HX], [-BD / 2, BD / 2], 3, 3, [1.6, 1.6]);
  faceGrid(wFlat, 'y', HY1 - 0.03, [-HX, HX], [-BD / 2, BD / 2], 3, 3, [1.6, 1.6]);
  mesh(inner, mergeBoxes(wAlways), pwinMat, false);
  const winFlat = mesh(inner, mergeBoxes(wFlat), pwinMat, false), winStand = mesh(inner, mergeBoxes(wStand), pwinMat, false);
  pivot.visible = false;

  // (b) the nine neighbourhoods
  const SKIN = {
    concrete: { col: 0xa9a7a2, win: 'ribbon' }, stone: { col: 0xd8c29a, win: 'punched' }, tile: { col: 0x6f8597, win: 'slot' },
  };
  const skinMat = {}; for (const k in SKIN) skinMat[k] = kit.mat(0xf1ede5, { unique: true });
  const winMat9 = kit.mat(0x34414d, { roughness: 0.3, unique: true }), frameMat = kit.mat(0xf6f3ec, { unique: true });
  const BL = [
    { x: [-18, -0.8], f: [0, 6], k: 'concrete', dz: 0 }, { x: [0.8, 18], f: [0, 4], k: 'stone', dz: 0.3 },
    { x: [0.8, 18], f: [4, 9], k: 'tile', dz: -0.6 }, { x: [-18, -0.8], f: [6, 10], k: 'stone', dz: 0.3 },
    { x: [0.8, 18], f: [9, 13], k: 'concrete', dz: 0.3 }, { x: [-18, -0.8], f: [10, 13], k: 'tile', dz: -0.6 },
    { x: [-18, -9], f: [13, 21], k: 'concrete', dz: 0 }, { x: [9, 18], f: [13, 17], k: 'stone', dz: 0 },
    { x: [-9, 18], f: [17, 21], k: 'tile', dz: 0.3 },
  ];
  const nine = new THREE.Group(); scene.add(nine); nine.visible = false;
  BL.forEach((b, n) => {
    const g = new THREE.Group(); nine.add(g);
    const x0 = b.x[0] + 0.25, x1 = b.x[1] - 0.25, y0 = b.f[0] * FH + (b.f[0] ? 0.3 : 0), y1 = b.f[1] * FH - 0.3, w = x1 - x0, h = y1 - y0;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    g.position.set(cx, 0, b.dz); b.c = new THREE.Vector3(cx, cy, 0);
    b.body = mesh(g, new THREE.BoxGeometry(w, h, BD).translate(0, cy, 0), skinMat[b.k]);
    const wl = [], fl = [];
    for (const [zc, s] of [[BD / 2, 1], [-BD / 2, -1]]) {
      const c = s * (BD / 2 + 0.04);
      if (SKIN[b.k].win === 'ribbon') for (let f = b.f[0]; f < b.f[1]; f++) { wl.push({ s: [w - 1.4, 1.2, 0.16], p: [0, f * FH + 1.6, c] }); fl.push({ s: [w - 0.6, 0.35, 0.5], p: [0, f * FH + 0.6, s * (BD / 2 + 0.2)] }); }
      else if (SKIN[b.k].win === 'punched') faceGrid(wl, 'z', c, [-w / 2, w / 2], [y0, y1], 3, FH, [1.4, 1.9]);
      else faceGrid(wl, 'z', c, [-w / 2, w / 2], [y0, y1], 1.8, FH, [0.7, 2.2]);
    }
    for (const s of [1, -1]) if (Math.abs((s > 0 ? x1 : x0)) > 17) faceGrid(wl, 'x', s * (w / 2 + 0.04), [-BD / 2, BD / 2], [y0, y1], 3, FH, [1.3, 1.6]);
    b.win = mesh(g, mergeBoxes(wl), winMat9, false);
    if (fl.length) b.frame = mesh(g, mergeBoxes(fl), frameMat, false);
    b.g = g; b.home = g.position.clone();
  });

  // red circulation: vertical street, bands between neighbourhoods, front galleries, zig-zag stairs
  const RED = 0xd8392b;
  const redMat = kit.mat(RED, { unique: true, emissive: RED, emissiveIntensity: 0.15 });
  const red = new THREE.Group(); scene.add(red); red.visible = false;
  const strip = mesh(red, new THREE.BoxGeometry(1.5, HY0, BD + 0.4).translate(0, HY0 / 2, 0), redMat);
  const bands = [[-0.8, -18, 18], [-0.8, -18, 30], [-9, -18, HY0], [0.8, 18, 12], [0.8, 18, 27], [0.8, 18, HY0], [-9, 18, HY1]].map(([xa, xb, y]) => {
    const len = Math.abs(xb - xa), m = mesh(red, new THREE.BoxGeometry(len, 0.6, BD + 0.5).translate(Math.sign(xb - xa) * len / 2, 0, 0), redMat);
    m.position.set(xa, y, 0); return m;
  });
  const gals = [[-0.8, -18, 18], [0.8, 18, 12], [0.8, 18, 27], [-0.8, -18, 30], [-9, 18, HY1]].map(([xa, xb, y]) => {
    const g = new THREE.Group(); g.position.set((xa + xb) / 2, y, BD / 2 + 1.4); red.add(g);
    const len = Math.abs(xb - xa);
    kit.box(g, [len, 0.3, 1.6], 0, [0, -0.3, 0], { material: redMat });
    kit.box(g, [len, 1.0, 0.1], 0, [0, 0, 0.8], { material: redMat });
    g.userData.len = len; return g;
  });
  const zig = [];
  const stairMat = kit.mat(0xa82418, { unique: true });
  for (let k = 0; k < 13; k++) zig.push(kit.rod(red, [k % 2 ? 0.6 : -0.6, k * FH, BD / 2 + 0.4], [k % 2 ? -0.6 : 0.6, (k + 1) * FH, BD / 2 + 0.4], 0.16, 0, { material: stairMat }));
  const galWalkers = [];
  gals.forEach((g, n) => { for (let j = 0; j < 2; j++) galWalkers.push({ p: kit.person(red, [0, 0, 0]), g, v: (j ? -1 : 1) * (1.1 + n * 0.15), s0: n * 5 + j * 7 }); });

  // sky plaza garden (lives in world space, appears once the block stands)
  const plaza = new THREE.Group(); scene.add(plaza); plaza.visible = false;
  kit.box(plaza, [2 * HX - 0.4, 0.4, BD - 0.4], P.garden, [0, HY0, 0]);
  kit.box(plaza, [5, 0.42, BD - 0.4], 0xe8dcc0, [0, HY0, 0]);                           // path
  const glassMat = kit.mat(0xbfe3f2, { transparent: true, opacity: 0.3, roughness: 0.1, unique: true });
  const railF = kit.box(plaza, [2 * HX - 0.4, 1.1, 0.1], 0, [0, HY0 + 0.4, BD / 2 - 0.2], { material: glassMat });
  const railB = kit.box(plaza, [2 * HX - 0.4, 1.1, 0.1], 0, [0, HY0 + 0.4, -BD / 2 + 0.2], { material: glassMat });
  railF.castShadow = railB.castShadow = false;
  for (const [x, z] of [[-6.5, -6], [6.5, -6], [-6.5, 6], [6.5, 5.5]]) kit.tree(plaza, [x, HY0 + 0.4, z], 1.15);
  for (const x of [-5, 5]) kit.box(plaza, [2.4, 0.5, 0.7], 0x9a7b58, [x, HY0 + 0.4, -1.5]);
  { const rt = rng(39), tA = [], tB = [];
    for (let n = 0; n < 420; n++) { const x = (rt() - 0.5) * 17, z = (rt() - 0.5) * 17; if (Math.abs(x) < 2.6) continue; (n % 2 ? tA : tB).push({ s: [0.25 + rt() * 0.3, 0.2 + rt() * 0.35, 0.25 + rt() * 0.3], p: [x, HY0 + 0.45, z] }); }
    mesh(plaza, mergeBoxes(tA), kit.mat(0x5f9e47), false); mesh(plaza, mergeBoxes(tB), kit.mat(0xa6d67c), false);
    const fl = []; for (let z = -8; z <= 8; z += 1.2) for (const x of [-1.6, 0, 1.6]) fl.push({ s: [1.0, 0.06, 0.5], p: [x + (z % 2.4 ? 0.3 : -0.3), HY0 + 0.43, z] });
    mesh(plaza, mergeBoxes(fl), kit.mat(0xcdbd98), false); }
  const strollers = [];
  for (let n = 0; n < 5; n++) strollers.push({ p: kit.person(plaza, [0, 0, 0]), r: 3 + (n % 3) * 1.6, a0: n * 1.3, v: (n % 2 ? 1 : -1) * 0.35 });
  on(t => strollers.forEach((o, n) => { const a = o.a0 + o.v * t; o.p.position.set(Math.cos(a) * o.r * 1.4, HY0 + 0.4 + Math.abs(Math.sin(t * 7 + n)) * 0.08, Math.sin(a) * o.r); }));

  // x-ray homes: single-floor flats low, two/three-storey maisonettes high
  const homes = new THREE.Group(); scene.add(homes); homes.visible = false;
  const flatCols = [0x8fc6e8, 0xa7dcc4, 0x9fb4f0], maisCols = [0xffb347, 0xffd166, 0xff8c61];
  const homeList = [];
  const MAIS = { 4: [2, 2], 5: [3], 6: [3, 3, 2], 7: [2, 2], 8: [2, 2] };
  BL.forEach((b, n) => {
    const w = b.x[1] - b.x[0] - 0.6, nu = Math.max(1, Math.round(w / 6)), uw = w / nu, x0 = b.x[0] + 0.3;
    const groups = MAIS[n] || Array(b.f[1] - b.f[0]).fill(1);
    let f = b.f[0];
    groups.forEach((gN, gi) => {
      for (let u = 0; u < nu; u++) {
        const hgt = gN * FH - 0.5, m = kit.box(homes, [uw - 0.5, hgt, BD - 1.2], (gN > 1 ? maisCols : flatCols)[(u + gi + n) % 3], [x0 + uw * (u + 0.5), f * FH + 0.3, b.dz], { unique: true });
        if (gN > 1) for (let q = 1; q < gN; q++) kit.box(m, [uw - 0.3, 0.2, BD - 1.0], 0x7a5a3a, [0, -hgt / 2 + q * FH, 0]);   // inner floor of the maisonette
        homeList.push({ m, f, mais: gN > 1 });
      }
      f += gN;
    });
  });

  // stair-shaft cutaway: two interleaved stairs that swap sides every floor
  const SX = 36, SZ = 44, SF = 8;
  const shaft = new THREE.Group(); shaft.position.set(SX, 0, SZ); scene.add(shaft); shaft.visible = false;
  for (const [x, z] of [[-4.6, -2.8], [4.6, -2.8], [-4.6, 2.8], [4.6, 2.8]]) kit.box(shaft, [0.4, SF * FH + 1, 0.4], 0xd0cbc2, [x, 0, z]);
  kit.box(shaft, [9.6, 0.4, 6], 0xd0cbc2, [0, SF * FH + 0.6, 0]);
  const shaftGlass = kit.box(shaft, [9.2, SF * FH, 0.08], 0, [0, 0, -2.8], { material: glassMat }); shaftGlass.castShadow = false;
  const greyMat = kit.mat(0x9aa1a8), redStep = kit.mat(RED);
  const flightBoxes = { red: [], grey: [] };
  for (let k = 0; k < SF; k++) {
    for (const st of ['red', 'grey']) {
      const side = (st === 'red' ? 1 : -1) * (k % 2 ? -1 : 1), dir = st === 'red' ? (k % 2 ? -1 : 1) : (k % 2 ? 1 : -1);
      for (let i = 0; i < 10; i++) flightBoxes[st].push({ s: [0.6, 0.3, 2.1], p: [dir * (-3 + 0.3 + 0.6 * i), k * FH + 0.3 * (i + 1) - 0.15, side * 1.2] });
    }
    for (const x of [-3.9, 3.9]) flightBoxes.grey.push({ s: [1.6, 0.3, 5.0], p: [x, k * FH - 0.15, 0] });
  }
  mesh(shaft, mergeBoxes(flightBoxes.red), redStep); mesh(shaft, mergeBoxes(flightBoxes.grey), greyMat);
  const climbers = [];
  for (let n = 0; n < 4; n++) climbers.push({ p: kit.person(shaft, [0, 0, 0]), st: n % 2 ? 'grey' : 'red', s0: n * 1.7 });
  const climbPos = (st, s) => {
    const k = Math.floor(s), u = s - k;
    const side = (st === 'red' ? 1 : -1) * (k % 2 ? -1 : 1), dir = st === 'red' ? (k % 2 ? -1 : 1) : (k % 2 ? 1 : -1);
    return [dir * (-3 + 6 * u), k * FH + FH * u, side * 1.2];
  };
  const lblStairs = kit.label(scene, '2 STAIRS · 1 SHAFT', [SX, SF * FH + 4.5, SZ], 3.2); lblStairs.visible = false;

  // ---------------- beat props ----------------
  // S3: residents in the shady courtyard of the flat block (world z 48..60)
  const yardPeople = [[-3, 52], [2.5, 55], [-1, 57.5]].map(([x, z]) => kit.person(scene, [x, 0.1, z], 1.1));
  yardPeople.forEach(p => (p.visible = false));
  const sadBub = kit.bubble(scene, 'Sun?', [-3, 2.4, 52], 2.2); sadBub.visible = false;
  // S8: three households in front of the plain slab
  const households = [
    { x: -6.5, ppl: [[-0.6, 0, 1], [0.6, 0, 1], [-0.2, 0.7, 0.62], [0.9, -0.6, 0.55]], txt: 'Four rooms!' },
    { x: 0, ppl: [[-0.4, 0, 1], [0.4, 0, 1]], txt: 'Just us two' },
    { x: 6.5, ppl: [[0, 0, 1]], txt: 'Tiny is fine' },
  ];
  households.forEach(h => {
    h.g = new THREE.Group(); h.g.position.set(h.x, 0.1, 24); scene.add(h.g); h.g.visible = false;
    h.ppl.forEach(([x, z, s]) => kit.person(h.g, [x, 0, z], s));
    h.b = kit.bubble(scene, h.txt, [h.x - 0.4, 2.3, 24], 1.5); h.b.visible = false;
  });
  // S12: lost resident
  const lost = kit.person(scene, [6, 0.1, 17], 1); lost.visible = false;
  const lostBub = kit.bubble(scene, 'Which door?!', [6, 2.2, 17], 1.4); lostBub.visible = false;
  // S16: kids' football match in the sky plaza
  const kids = [[-4.5, -1.5], [4.5, 1.5], [0.5, -5.5]].map(([x, z]) => { const p = kit.person(scene, [x, HY0 + 0.4, z], 0.7); p.visible = false; return p; });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), kit.mat(0xffffff)); ball.castShadow = true; scene.add(ball); ball.visible = false;
  const goal = kit.bubble(scene, 'GOAL!', [-4.5, HY0 + 1.6, -1.5], 1.2); goal.visible = false;
  const gus = kit.pigeon(scene, 0.8); gus.visible = false;
  // S17: confetti
  const NCF = 420, cf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.9, 0.55), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6 }), NCF);
  const rC = rng(2005), cfd = [];
  const cfCols = [0xff6b3d, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xffffff, RED].map(c => new THREE.Color(c));
  for (let n = 0; n < NCF; n++) { cfd.push({ x: -40 + rC() * 80, z: -20 + rC() * 50, y0: 75 + rC() * 40, v: 9 + rC() * 7, s: rC() * 6, w: 2 + rC() * 4 }); cf.setColorAt(n, cfCols[n % cfCols.length]); }
  cf.visible = false; scene.add(cf);
  const cfo = new THREE.Object3D();

  // labels
  const lbl156 = kit.label(scene, '156 HOMES', [0, 18, ZC], 11);
  const lbl21 = kit.label(scene, '21 FLOORS', [0, BH + 8, 0], 6);
  const dim40 = kit.rod(scene, [-23, 0, 11], [-23, HY0, 11], 0.3, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const dimTick = kit.rod(scene, [-23, HY0, 11], [-HX, HY0, 11], 0.18, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 });
  const lbl40 = kit.label(scene, '40 m', [-30, HY0 / 2, 11], 5);
  const lblMtn = kit.label(scene, 'GUADARRAMA', [0, 215, -760], 52);
  const lbl9 = kit.label(scene, '9 NEIGHBOURHOODS', [0, BH + 8, 0], 5.5);
  const lblFlats = kit.label(scene, 'SINGLE-FLOOR FLATS', [0, 12, 14], 3.2);
  const lblMais = kit.label(scene, 'MAISONETTES', [0, 58, 14], 3.6);
  const lblAward = kit.label(scene, 'BEST NEW HOUSING', [0, 84, 0], 7);
  const lbl2005 = kit.label(scene, '2005', [0, 70, 0], 6);
  const title = kit.label(scene, 'MIRADOR', [0, 95, 0], 15);
  const sub = kit.label(scene, 'Madrid · 2005', [0, 74, 0], 7);
  const next = kit.bubble(scene, 'Next?', [8.6, BH + 2.4, BD / 2 - 0.4], 1.8);
  [lbl156, lbl21, lbl40, lblMtn, lbl9, lblFlats, lblMais, lblAward, lbl2005, title, sub, next, dim40, dimTick].forEach(o => (o.visible = false));

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const white = new THREE.Color(0xf1ede5);
  const xrayMats = [...Object.values(skinMat), winMat9, frameMat];

  // ---------------- timeline ----------------
  on(t => {
    focusSun(0, 20);
    setGolden(prog(t, T0(18) - 0.3, 1.6));

    // S0 label over the empty plot
    vis(lbl156, t, at(/156|hundred/, 0, 1.0), T0(1) + 0.6); if (lbl156.visible) pop(lbl156, t, at(/156|hundred/, 0, 1.0));

    // S1-S8: plain block rises flat, shudders, stands up
    pivot.visible = t >= T0(1) && t < T0(9);
    const rise = prog(t, T0(1) + 0.3, 1.8, ease.out);
    const stand = prog(t, T0(5) + 0.25, 2.0, ease.in);
    const shud = t >= T0(4) && t < T0(5) + 0.25 ? Math.sin(t * 40) * 0.03 : 0;
    pivot.rotation.x = Math.PI / 2 * (1 - stand) + shud;
    pivot.position.y = lerp(-BD - 1, 0, rise);
    const upright = stand >= 0.999;
    winStand.visible = upright; winFlat.visible = !upright;
    yardPeople.forEach(p => (p.visible = t >= T0(3) && t < T0(4)));
    vis(sadBub, t, T0(3) + 1.0, T0(4)); if (sadBub.visible) pop(sadBub, t, T0(3) + 1.0);

    // S5 21 floors, S6 40 m, S7 mountains
    const t21 = at(/^21|twenty/, T0(5), T0(5) + 2.4);
    vis(lbl21, t, t21, T0(6)); if (lbl21.visible) pop(lbl21, t, t21);
    plaza.visible = t >= T0(6) + 0.2;
    const d40 = t >= T0(6) && t < T0(7);
    kit.growRod(dim40, d40 ? prog(t, T0(6) + 0.5, 1.2, ease.out) : 0); kit.growRod(dimTick, d40 ? prog(t, T0(6) + 1.6, 0.4) : 0);
    const t40 = at(/^40|forty/, T0(6), T0(6) + 3.4);
    vis(lbl40, t, t40, T0(7)); if (lbl40.visible) pop(lbl40, t, t40);
    vis(lblMtn, t, T0(7) + 1.2, T0(8)); if (lblMtn.visible) pop(lblMtn, t, T0(7) + 1.2);

    // S8 households
    households.forEach((h, n) => {
      h.g.visible = t >= T0(8) && t < T0(9);
      const ta = [at(/famil/, T0(8), T0(8) + 2.8), at(/couple/, T0(8), T0(8) + 4), at(/single/, T0(8), T0(8) + 4.8)];
      const tb = [ta[1], ta[2], T0(9)];
      h.b.position.x = h.g.position.x - 0.4;
      vis(h.b, t, ta[n], tb[n]); if (h.b.visible) pop(h.b, t, ta[n]);
    });

    // S9-S10 nine neighbourhoods: appear plain, slide apart, take their skins, slide back
    nine.visible = t >= T0(9);
    const apart = prog(t, T0(10) + 0.2, 1.3) * (1 - prog(t, T0(10) + 3.6, 1.3));
    const skin = prog(t, T0(10) + 0.8, 1.6);
    for (const k in skinMat) skinMat[k].color.copy(white).lerp(new THREE.Color(SKIN[k].col), skin);
    BL.forEach((b, n) => {
      const dx = b.c.x * 0.28, dy = (b.c.y - 31) * 0.22, dz = [5, -3, 3, -5, 4, -2, 2, -4, 6][n];
      b.g.position.set(b.home.x + dx * apart, dy * apart, b.home.z + dz * apart);
      b.g.rotation.y = Math.sin(n * 1.7) * 0.12 * apart;
      if (t >= T0(9) && t < T0(10) + 0.2) b.g.position.y += Math.abs(Math.sin(t * 14 + n)) * 0.9;
    });
    const t9 = at(/^nine/, T0(10), T0(10) + 1.2);
    vis(lbl9, t, t9, T0(11)); if (lbl9.visible) pop(lbl9, t, t9);

    // S11 x-ray homes
    const xr = t >= T0(11) && t < T0(12) + 0.3 ? prog(t, T0(11), 0.4) * (1 - prog(t, T0(12) - 0.1, 0.4)) : 0;
    xrayMats.forEach(m => { if (m.transparent !== xr > 0) m.needsUpdate = true; m.transparent = xr > 0; m.opacity = 1 - 0.82 * xr; m.depthWrite = xr < 0.5; });
    homes.visible = xr > 0.05;
    const tm = at(/maison|meson|storey|story/, T0(11) + 1.5, T0(11) + 2.4);
    homeList.forEach(h => { const ta = h.mais ? tm + (h.f - 9) * 0.06 : T0(11) + 0.3 + h.f * 0.07; kit.popScale(h.m, t < ta ? 0 : prog(t, ta, 0.35, ease.back)); });
    vis(lblFlats, t, T0(11) + 0.4, T0(12)); if (lblFlats.visible) pop(lblFlats, t, T0(11) + 0.4);
    vis(lblMais, t, tm, T0(12)); if (lblMais.visible) pop(lblMais, t, tm);

    // S12 lost resident
    lost.visible = t >= T0(12) && t < T0(13); lost.rotation.y = Math.sin((t - T0(12)) * 2.5) * 1.2;
    vis(lostBub, t, T0(12) + 0.5, T0(13)); if (lostBub.visible) pop(lostBub, t, T0(12) + 0.5);

    // S13+ red streets
    red.visible = t >= T0(13);
    const gS = prog(t, T0(13) + 0.2, 1.4, ease.out);
    strip.scale.y = Math.max(0.001, gS);
    bands.forEach((b, n) => { b.scale.x = Math.max(0.001, prog(t, T0(13) + 0.9 + n * 0.18, 0.7, ease.out)); });
    gals.forEach((g, n) => kit.popScale(g, t < T0(13) + 1.8 + n * 0.25 ? 0 : prog(t, T0(13) + 1.8 + n * 0.25, 0.4, ease.back)));
    zig.forEach((z, n) => kit.growRod(z, clamp(gS * 13 - n)));
    galWalkers.forEach(w => { const L = w.g.userData.len - 2; w.p.position.set(w.g.position.x + wrap(w.s0 + w.v * t, -L / 2, L / 2), w.g.position.y - 0.15, w.g.position.z - 0.2); w.p.visible = w.g.visible && t >= T0(13) + 2.2; });

    // S15 stair shaft
    shaft.visible = t >= T0(15) && t < T0(16);
    shaft.scale.y = Math.max(0.01, prog(t, T0(15), 0.8, ease.out));
    climbers.forEach(c => { const s = wrap(c.s0 + (t - T0(15)) * 1.1, 0, SF - 0.01); c.p.position.set(...climbPos(c.st, s)); c.p.rotation.y = 0; });
    vis(lblStairs, t, T0(15) + 0.8, T0(16)); if (lblStairs.visible) pop(lblStairs, t, T0(15) + 0.8);

    // S16 Gus gag: lands in the middle of a kids' football match and gets scored on
    const g0 = T0(16), gOn = t >= g0 && t < T0(17);
    kids.forEach(k => (k.visible = gOn)); ball.visible = gOn;
    strollers.forEach(o => (o.p.visible = !gOn));
    const tLand = g0 + 1.7, tKick = g0 + 2.7, tHit = g0 + 3.05;
    if (gOn) {
      const K1 = new THREE.Vector3(-4.0, HY0 + 0.68, -1.5), K2 = new THREE.Vector3(4.0, HY0 + 0.68, 1.5), G = new THREE.Vector3(0.3, HY0 + 0.95, 0.1);
      let bp;
      if (t < tKick) { const ph = ((t - g0) / 0.9) % 2, a = ph < 1 ? K1 : K2, b = ph < 1 ? K2 : K1, u = ph % 1; bp = a.clone().lerp(b, u); bp.y += Math.sin(u * Math.PI) * 1.2; }
      else if (t < tHit) { const u = (t - tKick) / (tHit - tKick); bp = K1.clone().lerp(G, u); bp.y += Math.sin(u * Math.PI) * 0.5; }
      else { const u = Math.min(1, (t - tHit) / 1.2); bp = G.clone().lerp(new THREE.Vector3(-3, HY0 + 0.68, 6), u); bp.y += Math.abs(Math.sin(u * Math.PI * 2)) * 0.9; }
      ball.position.copy(bp); ball.rotation.x = t * 9;
      kids[0].position.x = -4.5 + Math.sin(t * 3) * 0.2; kids[1].position.x = 4.5 + Math.sin(t * 3 + 1) * 0.2;
      kids[2].position.x = 0.5 + Math.sin(t * 4) * 2.2; kids[2].position.z = -5.5 + Math.cos(t * 3) * 1.2;
    }
    // Gus: gag (S16) and the final perch (S19)
    let gusOn = false;
    if (gOn) {
      gusOn = true;
      if (t < tHit) {
        const k = prog(t, g0, tLand - g0, ease.out);
        gus.position.set(lerp(-2, 0.3, k), HY0 + 0.4 + lerp(9, 0, k), lerp(-22, 0.1, k)); gus.rotation.set(0, -Math.PI / 2 + 0.6 + (k > 0.99 ? Math.sin(t * 5) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
      } else {
        const k = prog(t, tHit, 0.7, ease.out);
        gus.position.set(lerp(0.3, 2.6, k), HY0 + 0.4 + Math.sin(k * Math.PI) * 1.4, lerp(0.1, 0.9, k));
        gus.rotation.set(0, -Math.PI / 2 + 0.6 + k * 4, -k * Math.PI / 2 * 0.9); gus.userData.flap(t, k < 0.6);
      }
    } else if (t >= T0(19) - 0.2) {
      gusOn = true; const k = prog(t, T0(19) - 0.2, 1.3, ease.out);
      gus.scale.setScalar(1.9);
      gus.position.set(lerp(-14, 8, k), BH - 0.3 + lerp(16, 0, k), lerp(28, BD / 2 - 0.6, k)); gus.rotation.set(0, -0.9 + (k > 0.98 ? Math.sin(t * 2.4) * 0.25 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    if (gOn) gus.scale.setScalar(0.8);
    gus.visible = gusOn;
    vis(goal, t, tHit + 0.15, T0(17)); if (goal.visible) pop(goal, t, tHit + 0.15);

    // S17 award + confetti
    vis(lblAward, t, T0(17) + 0.5, T0(18)); if (lblAward.visible) pop(lblAward, t, T0(17) + 0.5);
    const t05 = at(/2005|thousand/, T0(17), T0(17) + 3.2);
    vis(lbl2005, t, t05, T0(18)); if (lbl2005.visible) pop(lbl2005, t, t05);
    cf.visible = t >= T0(17) + 0.4 && t < T0(18);
    if (cf.visible) {
      const dt = t - (T0(17) + 0.4);
      cfd.forEach((c, n) => {
        const y = c.y0 - c.v * dt; cfo.position.set(c.x + Math.sin(dt * 2 + c.s) * 2, y < 0 ? 0.05 : y, c.z + Math.cos(dt * 1.6 + c.s) * 2);
        cfo.rotation.set(dt * c.w + c.s, dt * c.w * 0.7, c.s); cfo.updateMatrix(); cf.setMatrixAt(n, cfo.matrix);
      });
      cf.instanceMatrix.needsUpdate = true;
    }

    // S18-S19 titles
    vis(title, t, T0(18) + 0.6, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.6);
    vis(sub, t, T0(18) + 1.2, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.2);
    vis(next, t, T0(19) + 1.0, 1e9); if (next.visible) pop(next, t, T0(19) + 1.0);
  });

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [-190, 4.5, 85.5], look: [-150, 5, 70] }, to: { pos: [-58, 6, 86], look: [-5, 10, 40] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 40], radius: 125, radius2: 72, height: 62, height2: 34, a0: 0.95, a1: 0.25, lookY: 6 }, push: 0 })
    .add({ t0: T0(3), from: { pos: [5, 52, 66], look: [0, 0, 54] }, to: { pos: [3.5, 9, 59.2], look: [-2, 1.6, 52.5] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [34, 10, 98], look: [0, 8, 48] }, to: { pos: [74, 50, 64], look: [0, 32, 4] }, ease: ease.linear, push: 0.04, drift: 0.3 })
    .add({ t0: T0(6), from: { pos: [-66, 18, 80], look: [-6, 28, 0] }, to: { pos: [-30, 40, 44], look: [0, 42, 0] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(7), from: { pos: [1, 44.5, 34], look: [0, 43, -60] }, to: { pos: [0, 42.6, -11], look: [0, 75, -600] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(8), from: { pos: [-34, 34, 70], look: [0, 28, 9] }, to: { pos: [2, 2.7, 39], look: [0, 3.2, 24] }, ease: ease.out, push: 0, drift: 0.12 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 64, radius2: 94, height: 14, height2: 46, a0: -1.1, a1: 0.45, lookY: 30 }, ease: ease.linear, push: 0 })
    .add({ t0: T0(11), from: { pos: [34, 10, 62], look: [0, 18, 0] }, to: { pos: [-26, 52, 58], look: [0, 46, 0] }, push: 0, drift: 0.12 })
    .add({ t0: T0(12), from: { pos: [18, 1.6, 32], look: [6, 3, 16] }, to: { pos: [14, 1.9, 28], look: [4, 8, 11] }, push: 0, drift: 0.25 })
    .add({ t0: T0(13), from: { pos: [34, 6, 46], look: [0, 14, 9] }, to: { pos: [20, 38, 36], look: [0, 40, 9] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(14), from: { pos: [1.5, 4, 22], look: [0, 12, 9] }, to: { pos: [2, 30, 19], look: [0, 42, 9] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(15), from: { pos: [SX + 17, 5, SZ + 15], look: [SX, 9, SZ] }, to: { pos: [SX - 9, 24, SZ + 15], look: [SX, 17, SZ] }, push: 0, drift: 0.3 })
    .add({ t0: T0(16), from: { pos: [12, 47, 22], look: [0, HY0 + 1.2, 0] }, to: { pos: [2.6, 41.5, 7.6], look: [0.4, HY0 + 0.9, 0] }, ease: ease.linear, push: 0, drift: 0.55 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 150, radius2: 112, height: 36, height2: 62, a0: 0.75, a1: -0.25, lookY: 46 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [-150, 26, 175], look: [0, 40, 0] }, to: { pos: [-62, 44, 98], look: [0, 50, 0] }, ease: ease.inOut, push: 0, drift: 0.25 })
    .add({ t0: T0(19), from: { pos: [24, 72, 36], look: [8, 64, 8] }, to: { pos: [14, 67, 18], look: [8, 64, 8] }, push: 0, drift: 0.35 });

  const puncher = [T0(2), T0(4), T0(5) + 2.25, at(/156|hundred/, 0, 1.0), at(/^21|twenty/, T0(5)), at(/^40|forty/, T0(6)), at(/^nine/, T0(10)), T0(9), T0(14), T0(16) + 3.05, at(/2005|thousand/, T0(17)), T0(18) + 0.6];
  dir.punch(puncher.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/156|hundred/, 0, 1.0), at(/^21|twenty/, T0(5), T0(5) + 2.4), at(/^40|forty/, T0(6), T0(6) + 3.4), T0(7) + 1.2, at(/^nine/, T0(10), T0(10) + 1.2), T0(11) + 0.4, T0(12) + 0.5, T0(15) + 0.8, T0(16) + 3.2, T0(18) + 0.6, T0(19) + 1.0]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 2.2, type: 'thud' }, { t: T0(16) + 3.05, type: 'thud' }, { t: T0(17) + 0.5, type: 'ding' }, { t: T0(13) + 1.6, type: 'ding' });

  // framing check for close shots (logged, see render output)
  const occ = []; [nine, red, pivot].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const checks = [[T0(3) + 0.1, [0, 1, 54]], [T1(3) - 0.1, [-2, 1.6, 52.5]], [T0(7) + 0.2, [0, 43, 0]], [T0(14) + 0.1, [0, 10, 9.6]], [T1(14) - 0.1, [0, 32, 9.6]],
    [T0(16) + 0.1, [0, HY0 + 1, 0]], [T1(16) - 0.1, [0.8, HY0 + 0.9, 0]], [T0(19) + 0.1, [8, 64, 8.4]], [T1(19), [8, 64, 8.4]]];
  for (const [t, tgt] of checks) {
    updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true);
    const vm = occ.filter(m => { let o = m; while (o) { if (!o.visible) return false; o = o.parent; } return true; });
    if (!kit.isClear(vm, camera.position.toArray(), tgt, 0.6)) console.error(`mirador: view blocked at t=${t.toFixed(2)}`);
  }
  console.error(`mirador: ${homeList.length} homes, ${cells.length} neighbour blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
