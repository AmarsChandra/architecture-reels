// Bixby Creek Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Bridge along X (deck top y = 0), canyon along Z, Pacific towards +Z, creek 84 m below.
import { XS, YS, YCR, XE, FLOOR, SEA, DECK_W, PADY, sm, archY, ribD, archSlope, coast, xr, height, roadY, dirtY, terrain, conifers, beams, withFollow, truck, seaLion } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, fb) => { const w = W.find(x => x.s >= T0(i) - 0.05 && x.s < T1(i) && re.test(x.w)); return w ? w.s : fb; };
  scene.fog.near = 420; scene.fog.far = 1900;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: coast, canyon, ocean, hills ----------------
  terrain(scene);
  const ocean = new THREE.Mesh(new THREE.PlaneGeometry(5000, 3000), kit.mat(0x3f8fb8, { roughness: 0.35, metalness: 0.1 }));
  ocean.rotation.x = -Math.PI / 2; ocean.position.set(0, SEA, 1400); scene.add(ocean);
  // creek ribbon on the canyon floor
  const creek = []; for (let z = -300; z < 34; z += 6) { const m = kit.box(scene, [3.2, 0.2, 6.4], 0x5aa7c9, [Math.sin(z / 9) * 1.2, height(0, z) + 0.15, z], { roughness: 0.3 }); m.castShadow = false; creek.push(m); }
  // surf lines rolling onto the beach and cliff bases
  const surf = [];
  for (let n = 0; n < 26; n++) {
    const m = kit.box(scene, [24 + (n % 4) * 9, 0.35, 2.2], 0xf4fbff, [0, SEA + 0.1, 0]); m.castShadow = false;
    surf.push({ m, x: -150 + ((n * 61) % 300), ph: (n * 0.37) % 1 });
  }
  on(t => surf.forEach(s => { const u = (t * 0.16 + s.ph) % 1, c = coast(s.x); s.m.position.set(s.x, SEA + 0.1, c + 18 + 110 * (1 - u)); s.m.scale.set(0.6 + 0.6 * u, 1, 0.6 + u); }));
  // sea stacks
  const rs = rng(31);
  for (let n = 0; n < 14; n++) { const r = 4 + rs() * 9, m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat(0x8e8172, { roughness: 0.95 })); m.position.set(-260 + rs() * 520, SEA + r * 0.3, 70 + rs() * 160); m.scale.y = 1.2 + rs(); m.castShadow = true; scene.add(m); }
  // trees: redwoods in the canyon, cypress on the hills, a dense row along the old road
  const trees = [], rt = rng(7);
  for (let x = -700; x < 700; x += 7) for (let z = -700; z < 60; z += 7) {
    const jx = x + rt() * 6, jz = z + rt() * 6, y = height(jx, jz);
    if (y < SEA + 6 || jz > coast(jx) - 6) continue;
    if (Math.abs(jz) < 14 && Math.abs(jx) < 300) continue;                    // bridge, falsework, highway
    if (jx > -190 && jx < -90 && jz > -4 && jz < 60) continue;               // viewpoint turnout
    const sl = Math.abs(height(jx + 2, jz) - height(jx - 2, jz)) + Math.abs(height(jx, jz + 2) - height(jx, jz - 2));
    if (sl > 5) continue;
    const dRoad = jz < -4 && jz > -360 ? Math.abs(jx - xr(jz)) : 99;
    if (dRoad < 4.5) continue;
    const inCanyon = Math.abs(jx) < 60 && y < -30;
    const p = dRoad < 16 ? 0.9 : inCanyon ? 0.6 : 0.12;
    if (rt() > p) continue;
    trees.push([jx, y, jz, (inCanyon ? 2.2 : dRoad < 16 ? 1.7 : 1.2) + rt() * 0.9]);
  }
  conifers(scene, trees);
  // highway approaches + road ends before the bridge exists
  const roadMat = kit.mat(0x55585c);
  for (const s of [-1, 1]) for (let a = XE - 2; a < 700; a += 6) { const x = s * (a + 3); kit.box(scene, [6.2, 0.4, 7], 0, [x, roadY(x) - 0.38, 0], { material: roadMat }); }
  for (const s of [-1, 1]) for (let a = XE; a < 700; a += 9) kit.box(scene, [4, 0.08, 0.25], 0xf2f0e6, [s * (a + 4), roadY(s * a) + 0.04, 0]);
  const barriers = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * (XE + 3), roadY(XE) , 0); scene.add(g); for (const dz of [-2.4, 0, 2.4]) { kit.box(g, [0.3, 1.1, 0.3], 0x333333, [0, 0, dz]); } for (let k = 0; k < 4; k++) kit.box(g, [0.25, 0.45, 1.5], k % 2 ? 0xffffff : 0xe8402f, [0, 0.8, -2.25 + k * 1.5]); barriers.push(g); }
  const waitCars = [kit.car(scene, [-(XE + 9), roadY(XE + 9), -1.7], P.cars[2], 0), kit.car(scene, [XE + 10, roadY(XE + 10), 1.7], P.cars[1], Math.PI)];
  // ranch houses on the hills
  for (const [x, z] of [[-260, -90], [230, -140], [320, -60], [-330, -170]]) { const y = height(x, z); kit.box(scene, [10, 4, 7], 0xf1ece2, [x, y - 0.5, z]); const r = kit.box(scene, [11, 1.4, 8], 0x8a4b3a, [x, y + 3.4, z]); r.rotation.z = 0.05; }

  // ---------------- S0 hook: old dirt road inland, rain, car stuck in mud ----------------
  const ZC = -150, carX = xr(ZC), carY = dirtY(ZC);
  const mudCar = kit.car(scene, [carX, carY - 0.25, ZC], 0x6c7a89, Math.PI / 2 + 0.25);
  kit.box(scene, [6, 0.1, 7], 0x4f3a28, [carX, carY + 0.02, ZC]);
  const spray = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [0.35, 0.35, 0.35], 0x5b4330, [0, 0, 0], { center: true }); m.castShadow = false; spray.push({ m, ph: n / 40, dx: (n * 0.37 % 1 - 0.5) * 3, side: n % 2 ? 1 : -1 }); }
  const sign = new THREE.Group(); scene.add(sign); sign.position.set(xr(ZC + 10) + 3, dirtY(ZC + 10), ZC + 10);
  kit.box(sign, [0.2, 2.2, 0.2], 0x5a4632, [0, 0, 0]); kit.box(sign, [0.2, 0.8, 2.4], 0xf2c14e, [0, 1.9, 0]); kit.box(sign, [0.22, 0.16, 2.0], 0x222222, [0, 2.05, 0]);
  const rain = new THREE.Group(); scene.add(rain);
  const rainMat = kit.mat(0xe9f2fa, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.25 });
  const drops = []; const rr = rng(77);
  for (let n = 0; n < 240; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.3, 0.035), rainMat); rain.add(m); drops.push({ m, x: (rr() - 0.5) * 22, z: -2 - rr() * 22, ph: rr() }); }

  // ---------------- S1: height rod ----------------
  const rodMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.4 });
  const hRod = kit.rod(scene, [0, FLOOR, 12], [0, 0.5, 12], 0.7, 0, { material: rodMat });
  const hCaps = [kit.box(scene, [8, 0.6, 0.6], 0, [0, FLOOR, 12], { material: rodMat }), kit.box(scene, [8, 0.6, 0.6], 0, [0, 0.2, 12], { material: rodMat })];

  // ---------------- S2-S3: earth fill + dam lake ----------------
  const fill = new THREE.Group(); scene.add(fill);
  const fillLayers = [];
  for (let y = FLOOR; y < 0; y += 4) {
    let a = 0; while (a < 140 && height(a, 0) < y + 2) a += 1;
    let b = 0; while (b < 140 && height(-b, 0) < y + 2) b += 1;
    const depth = 30 + (0 - y) * 0.5;
    const m = kit.box(fill, [a + b + 4, 4.05, depth], [0x9a7a55, 0x8c6d4a][(y / 4) & 1], [(a - b) / 2, y, -12]);
    fillLayers.push({ m, y });
  }
  const lakeMat = kit.mat(0x4d97bf, { unique: true, roughness: 0.3, metalness: 0.1 });
  const lake = new THREE.Mesh(new THREE.PlaneGeometry(320, 420), lakeMat); lake.rotation.x = -Math.PI / 2; lake.position.set(0, FLOOR, -235); scene.add(lake);
  const dumpers = [-1, 1].map(s => { const tr = truck(kit, scene, s < 0 ? 0xe86a5c : 0xf2c14e); tr.g.position.set(s * (XE + 6), roadY(XE + 6), 0); tr.g.rotation.y = s < 0 ? Math.PI : 0; return tr; });
  const clods = [];
  for (let n = 0; n < 50; n++) { const m = kit.box(scene, [1.6, 1.2, 1.4], 0x7a5a3a, [0, 0, 0], { center: true }); clods.push({ m, s: n % 2 ? 1 : -1, ph: (n * 0.13) % 1, dz: ((n * 7) % 9 - 4) }); }

  // ---------------- S4-S5: the steel option ----------------
  const steel = new THREE.Group(); scene.add(steel);
  const st = [];
  for (const z of [-4, 4]) {
    st.push([[-XE, 0, z], [XE, 0, z], 0.7], [[-XE, -9, z], [XE, -9, z], 0.7]);
    for (let x = -XE; x <= XE; x += 8) { st.push([[x, -9, z], [x, 0, z], 0.45]); if (x < XE) st.push([[x, (x / 8) & 1 ? 0 : -9, z], [x + 8, (x / 8) & 1 ? -9 : 0, z], 0.4]); }
  }
  for (let x = -XE; x <= XE; x += 8) st.push([[x, 0, -4], [x, 0, 4], 0.35], [[x, -9, -4], [x, -9, 4], 0.35]);
  for (const tx of [-38, 38]) {
    const g = height(tx, 0);
    for (const dz of [-5, 5]) for (const dx of [-3, 3]) st.push([[tx + dx * 1.6, g, dz * 1.4], [tx + dx, -9, dz], 0.8]);
    for (let y = g; y < -12; y += 10) for (const dz of [-5, 5]) st.push([[tx - 4, y, dz], [tx + 4, y + 10, dz], 0.35], [[tx + 4, y, dz], [tx - 4, y + 10, dz], 0.35]);
  }
  beams(steel, st, 0x7d868f);
  const rust = []; const rru = rng(9);
  for (let n = 0; n < 60; n++) { const m = kit.box(steel, [1.6 + rru() * 2, 1.2 + rru(), 1.1], [0xb5562a, 0xc66a33, 0x9a4a25][n % 3], [-XE + rru() * 2 * XE, rru() < 0.5 ? -0.6 : -9.6, rru() < 0.5 ? -4 : 4], { center: true }); m.castShadow = false; rust.push({ m, d: rru() }); }
  // concrete sample block on the canyon wall, among rock outcrops
  const SAMP = V(-62, height(-62, 4) , 4);
  const sample = kit.box(scene, [6, 6, 6], 0xcbbfa6, [SAMP.x, SAMP.y - 0.5, SAMP.z]);
  const rocks = [];
  for (let n = 0; n < 9; n++) { const r = 2 + (n % 3), x = SAMP.x - 14 + n * 3.4, z = SAMP.z + ((n * 5) % 7) - 6; const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), kit.mat([0xa8987f, 0xb5a68c, 0x968872][n % 3])); m.position.set(x, height(x, z) + r * 0.4, z); m.castShadow = true; if (Math.abs(x - SAMP.x) > 4) { scene.add(m); rocks.push(m); } }

  // ---------------- S6-S8: chain -> arch -> columns + deck ----------------
  const PY = (YS + YCR) / 2;          // flip pivot height
  const chainPivot = new THREE.Group(); chainPivot.position.set(0, PY, 0); scene.add(chainPivot);
  const beadGeo = new THREE.SphereGeometry(1.15, 12, 8), beadMat = kit.mat(0x3b4048, { metalness: 0.4, roughness: 0.5, unique: true });
  const beads = [];
  for (let n = 0; n <= 40; n++) { const x = -XS + n * (2 * XS / 40), yHang = 2 * PY - archY(x); const m = new THREE.Mesh(beadGeo, beadMat); m.position.set(x, yHang - PY, 0); m.castShadow = true; chainPivot.add(m); beads.push({ m, x }); }
  const hookCable = kit.rod(scene, [-130, 10, 0], [130, 10, 0], 0.18, 0x333333);
  const ropes = [-1, 1].map(s => kit.rod(scene, [s * XS, 10, 0], [s * XS, YCR, 0], 0.15, 0x333333));
  const hooks = [-1, 1].map(s => kit.box(scene, [1.4, 1.4, 1.4], 0xe8402f, [s * XS, YCR - 0.7, 0], { center: true }));
  const cMat = kit.mat(0xd8cfbd, { unique: true, transparent: true });
  const ribs = [];
  const NR = 44;
  for (const z of [-3.4, 3.4]) for (let n = 0; n < NR; n++) {
    const x0 = -XS + n * (2 * XS / NR), x1 = x0 + 2 * XS / NR, xm = (x0 + x1) / 2;
    const L = Math.hypot(x1 - x0, archY(x1) - archY(x0)) + 0.25;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, ribD(xm), 2.4), cMat); m.position.set(xm, archY(xm), z); m.rotation.z = Math.atan(archSlope(xm)); m.castShadow = m.receiveShadow = true;
    scene.add(m); ribs.push({ m, xm });
  }
  for (let x = -40; x <= 40; x += 10) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 6.8), cMat); m.position.set(x, archY(x), 0); scene.add(m); ribs.push({ m, xm: x }); }
  const deckGrp = new THREE.Group(); scene.add(deckGrp);
  const cols = [];
  const colAt = (x, yb, w, d, z) => { const h = -1.4 - yb; const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cMat); m.geometry.translate(0, h / 2, 0); m.position.set(x, yb, z); m.castShadow = m.receiveShadow = true; deckGrp.add(m); return m; };
  for (const x of [-42, -34, -26, -18, -10, 10, 18, 26, 34, 42]) for (const z of [-3.4, 3.4]) cols.push({ m: colAt(x, archY(x) + ribD(x) / 2 - 0.3, 1.5, 1.5, z), x });
  for (const s of [-1, 1]) cols.push({ m: colAt(s * XS, YS - 2, 4.6, 9.6, 0), x: s * XS, pier: true });
  for (const s of [-1, 1]) for (const a of [61, 72, 83, 94, 104]) for (const z of [-3.4, 3.4]) cols.push({ m: colAt(s * a, height(s * a, z) - 1, 1.6, 1.6, z), x: s * a });
  const deck = new THREE.Group(); deckGrp.add(deck);
  kit.box(deck, [2 * XE, 1.4, DECK_W], 0, [0, -1.4, 0], { material: cMat });
  kit.box(deck, [2 * XE, 0.06, 6.2], 0x55585c, [0, 0, 0]);
  for (let x = -XE + 4; x < XE; x += 9) kit.box(deck, [4, 0.07, 0.22], 0xf2f0e6, [x, 0.02, 0]);
  const railList = [];
  for (const z of [-3.75, 3.75]) { railList.push([[-XE, 1.0, z], [XE, 1.0, z], 0.4]); for (let x = -XE; x <= XE; x += 2) railList.push([[x, 0, z], [x, 1.0, z], 0.22]); }
  beams(deck, railList, 0xe4dccb);
  // squeeze arrows along the arch (compression), dimension rod for the span
  const arrowMat = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const arrows = [];
  for (const x of [-38, -24, -10, 10, 24, 38]) {
    const g = new THREE.Group(); scene.add(g);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 8), arrowMat); c.rotation.z = x < 0 ? Math.PI / 2 : -Math.PI / 2; g.add(c);
    const sh = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.7, 0.7), arrowMat); sh.position.x = x < 0 ? 2.8 : -2.8; g.add(sh);
    arrows.push({ g, x });
  }
  const spanRod = kit.rod(scene, [-XS, YS - 5, 9], [XS, YS - 5, 9], 0.6, 0, { material: rodMat });
  const spanCaps = [-1, 1].map(s => kit.box(scene, [0.6, 6, 0.6], 0, [s * XS, YS - 8, 9], { material: rodMat }));

  // ---------------- S10-S12: timber falsework, aerial cable, buckets ----------------
  const intr = x => archY(x) - ribD(x) / 2 - 0.4;
  const BAND = 6, bands = [];
  const postX = []; for (let x = -46; x <= 46; x += 4) postX.push(x);
  const rowsZ = [-5, -1.7, 1.7, 5];
  for (let y0 = FLOOR - 2; y0 < -4; y0 += BAND) {
    const y1 = y0 + BAND, list = [];
    for (const z of rowsZ) {
      const ok = [];
      for (const x of postX) {
        const g = height(x, z) - 0.5, top = intr(x);
        if (g >= top || g > y1 || top < y0) continue;
        const a = Math.max(g, y0), b = Math.min(top, y1); if (b - a < 0.3) continue;
        list.push([[x, a, z], [x, b, z], 0.55]);
        if (g <= y0 && top >= y1) ok.push(x);
      }
      if (ok.length > 1) {
        list.push([[ok[0], y1, z], [ok[ok.length - 1], y1, z], 0.35]);
        for (let k = 0; k < ok.length - 1; k++) if (ok[k + 1] - ok[k] < 4.5) list.push(k % 2 ? [[ok[k], y0, z], [ok[k + 1], y1, z], 0.25] : [[ok[k + 1], y0, z], [ok[k], y1, z], 0.25]);
      }
    }
    for (const x of postX) { const top = intr(x); if (height(x, 0) < y1 && top > y1) list.push([[x, y1, rowsZ[0]], [x, y1, rowsZ[3]], 0.3]); }
    if (!list.length) continue;
    const grp = new THREE.Group(); scene.add(grp);
    beams(grp, list, 0xb38b5a);
    const xsOK = postX.filter(x => height(x, 0) < y1 && intr(x) > y1);
    const crew = [];
    if (xsOK.length > 3) for (let k = 0; k < 2; k++) { const x = xsOK[Math.floor((k + 0.5) * xsOK.length / 2)] + 2, p = kit.person(grp, [x, y1 + 0.2, rowsZ[k % 2 ? 1 : 2]], 1); crew.push(p); }
    bands.push({ grp, y0, crew });
  }
  const NB = bands.length;
  const cableY = x => 14 - 5 * (1 - Math.pow(x / 130, 2));
  const towers = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * 130, roadY(130), 0); scene.add(g); beams(g, [[[0, 0, -4], [0, 15, 0], 0.7], [[0, 0, 4], [0, 15, 0], 0.7], [[0, 6, -2.4], [0, 6, 2.4], 0.4]], 0x9a7a50); return g; });
  const aerial = []; for (let n = 0; n < 26; n++) { const x0 = -130 + n * 10, x1 = x0 + 10; aerial.push(kit.rod(scene, [x0, cableY(x0), 0], [x1, cableY(x1), 0], 0.16, 0x2b2b2b)); }
  const mkBucket = () => { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.8, 0.5, 0.8], 0x333333, [0, -0.25, 0], { center: true }); kit.rod(g, [0, -0.3, 0], [0, -5, 0], 0.07, 0x333333); const b = new THREE.Group(); b.position.y = -5; g.add(b); kit.box(b, [2.2, 1.8, 2.2], 0x6d6f72, [0, -1.8, 0]); kit.box(b, [2.0, 0.25, 2.0], 0xa9a49a, [0, -0.15, 0]); g.userData.b = b; return g; };
  const buckets = []; const targets = [-44, 44, -34, 34, -24, 24, -14, 14, -6, 6];
  for (let n = 0; n < 10; n++) buckets.push({ g: mkBucket(), st: T0(11) - 1.6 + n * 0.55, xt: targets[n] });
  const hero = mkBucket();
  const blobs = []; for (let n = 0; n < 60; n++) { const m = kit.box(scene, [0.9, 0.9, 0.9], 0x9d9890, [0, 0, 0], { center: true }); m.castShadow = false; blobs.push(m); }
  const convoy = []; for (let n = 0; n < 6; n++) { const tr = truck(kit, scene, [0x4f8fd6, 0x6cc3a0, 0xe86a5c][n % 3]); convoy.push(tr); }
  const ghostRod = kit.rod(scene, [-20, FLOOR, -9], [-20, cableY(-20), -9], 0.5, 0, { material: rodMat });

  // ---------------- S13 Gus surfs, sea lions ----------------
  const gus = kit.pigeon(scene, 1.5);
  const plank = kit.box(scene, [3.2, 0.22, 0.9], 0x9b7448, [0, 0, 0], { center: true });
  const waveMat = kit.mat(0x5fb0d4, { roughness: 0.3, unique: true });
  const wave = new THREE.Group(); scene.add(wave);
  const wv = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 70, 14, 1, false, 0, Math.PI), waveMat); wv.rotation.z = Math.PI / 2; wv.rotation.y = 0; wave.add(wv);
  const foam = []; for (let n = 0; n < 40; n++) { const m = kit.box(wave, [1.4, 0.5, 1.0], 0xffffff, [-34 + n * 1.75, 3.1, 0.6], { center: true }); m.castShadow = false; foam.push(m); }
  const lions = [];
  for (let n = 0; n < 5; n++) {
    const x = [-13, -8, 6, 11, 16][n], z = 30 + (n % 2) * 3, ry = SEA + 0.4 + (n % 2) * 0.8;
    const rk = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 0), kit.mat(0x7d7366)); rk.position.set(x, ry - 1.4, z); rk.scale.set(1.3, 0.7, 1); scene.add(rk);
    const L = seaLion(kit, scene, 1.25); L.g.position.set(x, ry, z); L.g.rotation.y = 2.4 + n * 0.15; lions.push(L);
  }
  const arf = kit.bubble(scene, 'ARF! ARF!', [0, 0, 0], 3.4);

  // ---------------- S14-S15 opening day, viewpoint ----------------
  const ribbon = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(0, 1.0, s * 3.6); scene.add(g); kit.box(g, [0.25, 0.3, 3.6], 0xe8402f, [0, 0, -s * 1.8], { center: true }); return g; });
  const party = kit.crowd(scene, 16, [2, -3.4, 14, 3.4], 0, 12);
  const openCars = []; for (let n = 0; n < 6; n++) openCars.push(kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0));
  const VP = V(-140, 0, 30);
  const padY = PADY;
  const wallTop = padY + 1.1;
  kit.box(scene, [24, 1.1, 1.0], 0xa39684, [-123, padY, 45.5]);
  const parked = []; for (let n = 0; n < 5; n++) parked.push(kit.car(scene, [-146 + n * 5.5, padY, 23], P.cars[(n + 3) % P.cars.length], Math.PI / 2));
  const viewers = []; for (let n = 0; n < 12; n++) { const p = kit.person(scene, n < 6 ? [-114.5, padY, 26 + n * 3.3] : [-124 + (n - 6) * 2.4, padY, 32 + (n % 2) * 1.5], 1); kit.box(p, [0.35, 0.25, 0.2], 0x222222, [0.3, 1.25, 0], { center: true }); p.rotation.y = n < 6 ? 0.3 : -0.6; viewers.push(p); }
  const gulls = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [1.3, 0.35, 0.4], 0xf6f6f2, [0, 0, 0], { center: true }); kit.box(g, [0.3, 0.12, 0.25], 0xf2b632, [0.75, 0, 0], { center: true });
    const wl = []; for (const sd of [1, -1]) { const pv = new THREE.Group(); pv.position.set(0, 0.1, 0.2 * sd); g.add(pv); const w = kit.box(pv, [0.6, 0.06, 1.5], 0xe9e9e4, [0, 0, 0.75 * sd], { center: true }); w.castShadow = false; pv.userData.sd = sd; wl.push(pv); }
    g.scale.setScalar(1.3); gulls.push({ g, wl, ph: n * 0.91, y: 22 + (n % 3) * 5, z: 80 + (n * 7) % 30, v: 7 + (n % 3) * 2 });
  }
  const confetti = []; const rc = rng(55);
  for (let n = 0; n < 160; n++) { const m = kit.box(scene, [0.35, 0.05, 0.25], [0xe8402f, 0xf2c14e, 0x4f8fd6, 0x6cc3a0, 0xffffff, 0x9b7fd1][n % 6], [0, 0, 0], { center: true }); m.castShadow = false; confetti.push({ m, x: -6 + rc() * 22, z: -3.5 + rc() * 7, ph: rc(), sp: 2 + rc() * 3 }); }
  { // gravel, pebbles and grass tufts on the turnout (ground detail for the final shot)
    const rp = rng(83), N = 1400, peb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), N);
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), Sv = new THREE.Vector3(), Pv = new THREE.Vector3(), cc = new THREE.Color();
    for (let n = 0; n < N; n++) {
      const tuft = n % 4 === 0, x = -152 + rp() * 44, z = 17 + rp() * 32, sz = tuft ? 0.25 + rp() * 0.3 : 0.15 + rp() * 0.25;
      E.set(rp() * 0.6, rp() * 3, rp() * 0.6); Q.setFromEuler(E); Sv.set(sz * (tuft ? 0.7 : 1.3), sz * (tuft ? 1.6 : 0.5), sz); Pv.set(x, PADY + Sv.y * 0.35, z);
      M.compose(Pv, Q, Sv); peb.setMatrixAt(n, M); peb.setColorAt(n, cc.setHex(tuft ? [0x8fa052, 0xa7a65a, 0x6b8a4a][n % 3] : [0x9c9078, 0xb8ab90, 0x7f7462, 0xd8ccb2][n % 4]));
    }
    peb.receiveShadow = true; peb.castShadow = true; scene.add(peb);
  }
  const gusEnd = kit.pigeon(scene, 1.9);
  const GT = V(-127, wallTop, 45.5);

  // ---------------- labels (HUD-placed in the upper frame) ----------------
  const L = (txt, h = 3.6, color) => { const s = kit.label(scene, txt, [0, 0, 0], h, color ? { color } : {}); s.visible = false; return s; };
  const huds = [], hud = (o, a, b, y = 0.58, x = 0) => huds.push({ o, a, b, y, x });
  const lblCut = L('WINTER: CUT OFF', 3.4, '#ffd27a'), lbl85 = L('85 m', 5.2), lblDam = L('DAM?', 5.4, '#ffd27a');
  const lblCost = L('$$$ UPKEEP', 4.2, '#ffd27a'), lblClash = L('CLASHES', 3.6);
  const lblConc = L('CONCRETE', 4.4), lblRock = L('≈ CLIFF COLOUR', 3.4, '#ffd27a');
  const lblFlip = L('FLIP IT!', 4.6, '#ffd27a'), lblSq = L('SQUEEZE ONLY', 3.8), lbl100 = L('≈ 100 m', 4.8, '#ffd27a');
  const lblFlat = L('FLAT DECK', 4.2), lblMould = L('NO MOULD?', 4.4, '#ffd27a');
  const lblBF = L('300,000 BOARD FEET', 2.9), lbl90 = L('≈ 90 m UP', 4.6, '#ffd27a');
  const cnt = [100, 250, 400, 550, 700, 825].map(v => L(`${v} TRUCKLOADS`, 3.1));
  const lbl1932 = L('1932', 5.4), lblCash = L('< $200,000', 4.4, '#ffd27a'), lblQuake = L('QUAKE-STRENGTHENED', 2.9);
  const title = L('BIXBY CREEK BRIDGE', 3.1), sub = L('Big Sur · 1932', 2.5);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8);

  // ---------------- word times ----------------
  const wWinter = tw(/winter/i, 0, T0(0) + 3.6);
  const w85 = tw(/85|eighty/i, 1, T0(1) + 2.8);
  const wDirt = tw(/dirt/i, 2, T0(2) + 2.6), wDam = tw(/dam/i, 3, T0(3) + 3.8);
  const wCost = tw(/costs/i, 4, T0(4) + 1.6), wClash = tw(/clash/i, 4, T0(4) + 3.6);
  const wConc = tw(/concrete/i, 5, T0(5) + 0.9), wColour = tw(/colou?r/i, 5, T0(5) + 3.2);
  const wChain = tw(/chain/i, 6, T0(6) + 1.6), wFlip = tw(/flip/i, 6, T0(6) + 2.6), wArch = tw(/arch/i, 6, T0(6) + 4.2);
  const wSq = tw(/squeezed/i, 7, T0(7) + 0.9), wHund = tw(/hundred/i, 7, T0(7) + 3.6);
  const wCols = tw(/columns/i, 8, T0(8) + 0.5), wFlat = tw(/flat/i, 8, T0(8) + 2.8);
  const wMould = tw(/mou?ld/i, 9, T0(9) + 1.3), wAir = tw(/air/i, 9, T0(9) + 2.7);
  const wScaf = tw(/scaffold/i, 10, T0(10) + 1.5), wBF = tw(/300|three/i, 10, T0(10) + 2.4);
  const wBuck = tw(/buckets/i, 11, T0(11) + 2.2), w90 = tw(/90|ninety/i, 11, T0(11) + 3.6);
  const w825 = tw(/825|eight/i, 12, T0(12) + 0.1), wDown = tw(/down/i, 12, T0(12) + 2.9);
  const wSurf = tw(/surfs/i, 13, T0(13) + 1.4), wApp = tw(/applaud/i, 13, T0(13) + 3.9);
  const w1932 = tw(/1932|nineteen/i, 14, T0(14) + 1.7), w200 = tw(/200|two/i, 14, T0(14) + 3.3);
  const wQuake = tw(/earthquake/i, 15, T0(15) + 1.4), wStare = tw(/stare/i, 15, T0(15) + 3.8);
  hud(lblCut, wWinter - 0.1, T0(1), 0.6);
  hud(lbl85, w85 - 0.1, T0(2), 0.6);
  hud(lblDam, wDam - 0.1, T0(4), 0.6);
  hud(lblCost, wCost - 0.1, T0(5), 0.64); hud(lblClash, wClash - 0.1, T0(5), 0.4);
  hud(lblConc, wConc - 0.1, T0(6), 0.64); hud(lblRock, wColour - 0.2, T0(6), 0.4);
  hud(lblFlip, wFlip - 0.1, T0(7), 0.62);
  hud(lblSq, wSq - 0.1, T0(8), 0.64); hud(lbl100, wHund - 0.1, T0(8), 0.4);
  hud(lblFlat, wFlat - 0.1, T0(9), 0.6);
  hud(lblMould, wMould - 0.1, T0(10), 0.6);
  hud(lblBF, wBF - 0.1, T0(11), 0.6);
  hud(lbl90, w90 - 0.1, T0(12), 0.6);
  cnt.forEach((o, n) => hud(o, w825 - 0.1 + n * 0.28, n < cnt.length - 1 ? w825 - 0.1 + (n + 1) * 0.28 : T0(13), 0.6));
  hud(lbl1932, w1932 - 0.1, T0(15), 0.64); hud(lblCash, w200 - 0.1, T0(15), 0.4);
  hud(lblQuake, wQuake - 0.1, T0(16), 0.6);
  hud(title, T0(16) + 0.3, T0(17), 0.64); hud(sub, T0(16) + 0.8, T0(17), 0.42);

  // ---------------- timeline ----------------
  const tFill0 = T0(2) + 0.3, tFill1 = wDirt + 0.9;
  const tSteel = T0(4), tFall = T0(5);
  const tPour0 = T0(11) + 0.2, tPour1 = T1(12) - 1.0;
  const tDrop = wDown - 0.6;
  const tBuilt = tDrop + 1.6;
  const tWave0 = T0(13), tWaveD = D(13) + 0.1;
  const zWave = t => lerp(98, 40, clamp((t - tWave0) / tWaveD));
  const gx = t => 1 + 4 * Math.sin((t - tWave0) * 1.4);
  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    const golden = t >= T0(16);
    sun.target.position.set(golden ? -40 : 0, -40, golden ? 20 : 0);

    // S0 hook: rain + stuck car
    rain.visible = t < T0(1);
    mudCar.rotation.z = Math.sin(t * 23) * 0.025; mudCar.position.y = carY - 0.25 + Math.abs(Math.sin(t * 17)) * 0.08;
    spray.forEach(s => { const u = (t * 1.6 + s.ph) % 1; s.m.visible = t < T0(1) + 0.2; const back = new THREE.Vector3(-Math.sin(0.25) * 0 - 2.3, 0, 0); s.m.position.set(carX + s.side * 1.2 + s.dx * u * 0.4, carY + 0.4 + 3.2 * u - 5 * u * u, ZC + 2.4 + 5 * u); s.m.rotation.set(u * 6, u * 4, 0); void back; });

    // S1 height rod
    const hk = t >= T0(1) && t < T0(2) ? prog(t, T0(1) + 0.4, 1.4, ease.out) : 0;
    kit.growRod(hRod, hk); hCaps[0].visible = hk > 0; hCaps[1].visible = hk > 0.98;
    const noBridge = t < tBuilt && !(t >= T0(7) && t < T0(10));
    barriers.forEach(b => (b.visible = t < T0(6)));
    waitCars.forEach((c, n) => { c.visible = t < T0(14) && t < T0(6); });

    // S2-S3 fill + lake
    const fk = t >= T0(2) && t < T0(4) + 0.6 ? prog(t, tFill0, tFill1 - tFill0, ease.linear) : 0;
    const sink = prog(t, T0(4), 0.7, ease.in);
    fill.visible = fk > 0;
    fillLayers.forEach((L, n) => { const kk = clamp(fk * fillLayers.length - n); L.m.visible = kk > 0; L.m.scale.y = Math.max(0.01, kk); });
    fill.position.y = -90 * sink;
    const lk = t >= T0(3) && t < T0(4) + 0.6 ? prog(t, T0(3) + 0.3, D(3) - 0.2, ease.out) * (1 - sink) : 0;
    lake.visible = lk > 0.001; lake.position.y = FLOOR + 1 + 62 * lk;
    dumpers.forEach((d, n) => { d.g.visible = t >= T0(2) && t < T0(4); d.bed.rotation.z = -0.75 * Math.abs(Math.sin((t - T0(2)) * 1.6 + n)); });
    clods.forEach(c => { const u = ((t - T0(2)) * 0.9 + c.ph) % 1; c.m.visible = t >= T0(2) && t < T0(4); c.m.position.set(c.s * (XE - 4 - 40 * u), roadY(XE) - 1 - 70 * u * u, c.dz); c.m.rotation.set(u * 5, u * 3, 0); });

    // S4-S5 steel
    steel.visible = t >= tSteel && t < tFall + 1.4;
    const slideIn = prog(t, tSteel, 0.9, ease.out), fall = clamp((t - tFall - 0.2) / 1.2);
    steel.position.set(lerp(-240, 0, slideIn), -95 * fall * fall, 0); steel.rotation.z = -0.25 * fall;
    rust.forEach(r => { const a = wCost - 0.3 + r.d * 2.6; kit.popScale(r.m, t < a ? 0 : prog(t, a, 0.4, ease.back)); });
    sample.visible = t >= T0(5) && t < T0(6); if (sample.visible) { const k = prog(t, wConc - 0.1, 0.6, ease.back); sample.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); }

    // S6 chain: hangs, flips, becomes the arch
    const cOn = t >= T0(6) && t < T0(7) + 1.6;
    chainPivot.visible = cOn; hookCable.visible = t >= T0(6) && t < T0(7);
    const flip = prog(t, wFlip - 0.1, 1.5, ease.inOut);
    chainPivot.rotation.x = Math.PI * flip + (flip < 0.02 ? Math.sin((t - T0(6)) * 2.4) * 0.22 : 0);
    ropes.forEach(r => (r.visible = t >= T0(6) && flip < 0.02)); hooks.forEach(h => (h.visible = t >= T0(6) && flip < 0.02));
    const squash = prog(t, T0(7), 1.0);
    beads.forEach((b, n) => { const s = 1 + 0.35 * squash; b.m.scale.set(s, 1 - 0.3 * squash, s); b.m.position.y = (2 * PY - archY(b.x) - PY) + Math.sin(t * 9 + n) * 0.25 * (1 - flip); });
    beadMat.color.setHex(squash > 0.5 ? 0x6e6a63 : 0x3b4048);

    // arch ribs: concept (S7-S9), then poured for real (S11-S12)
    const ghost = t >= T0(9) && t < T0(10);
    cMat.opacity = ghost ? 1 - 0.75 * prog(t, T0(9), 0.6) : 1; cMat.depthWrite = !ghost;
    let ak = 0;
    if (t >= T0(7) && t < T0(10)) ak = prog(t, T0(7) + 0.7, 1.4, ease.inOut);
    else if (t >= T0(11)) ak = prog(t, tPour0, tPour1 - tPour0, ease.linear);
    ribs.forEach(r => (r.m.visible = ak > 0 && Math.abs(r.xm) >= XS * (1 - ak) - 0.5));
    arrows.forEach((a, n) => { a.g.visible = t >= wSq - 0.2 && t < T0(8); const u = ((t * 1.3 + n * 0.17) % 1), s = Math.sign(a.x), xx = a.x + s * 5 * u; a.g.position.set(xx, archY(xx) + ribD(xx) / 2 + 3, 6); a.g.rotation.z = Math.atan(archSlope(xx)); });
    const sk = t >= wHund - 0.4 && t < T0(8) ? prog(t, wHund - 0.4, 0.6, ease.out) : 0;
    kit.growRod(spanRod, sk); spanRod.position.x = -XS; spanCaps.forEach(c => (c.visible = sk > 0.02));

    // columns + deck: concept (S8-S9), real (after the falsework drops)
    let ck = 0;
    if (t >= T0(8) && t < T0(10)) ck = prog(t, wCols - 0.2, 1.6, ease.linear);
    else if (t >= tBuilt - 1.2) ck = prog(t, tBuilt - 1.2, 1.3, ease.linear);
    deckGrp.visible = ck > 0;
    cols.forEach(c => { const d = c.pier ? 0 : Math.abs(c.x) / XE * 0.5, k = clamp((ck - d) / 0.4); c.m.visible = k > 0.001; c.m.scale.y = Math.max(0.001, ease.out(k)); });
    const dk = clamp((ck - 0.55) / 0.45); deck.visible = dk > 0; deck.scale.x = Math.max(0.001, dk); deck.position.x = -XE * (1 - dk);
    const shake = t >= T0(15) && t < wQuake + 1.6 ? Math.sin(t * 41) * 0.18 * (1 - prog(t, wQuake + 0.6, 1.0)) : 0;
    deckGrp.position.x = shake;

    // S10 falsework bands grow bottom-up, then come down in S12
    bands.forEach((b, n) => {
      const ta = T0(10) + 0.15 + n * (D(10) - 0.9) / NB, td = tDrop + (NB - 1 - n) * 0.06;
      b.grp.visible = t >= ta && t < td + 1.3;
      const inK = prog(t, ta, 0.35, ease.out), dropK = clamp((t - td) / 1.3);
      b.grp.position.y = 4 * (1 - inK) - 70 * dropK * dropK;
    });
    // S11 aerial cable + buckets
    const cabOn = t >= T0(10) && t < tBuilt;
    aerial.forEach(a => (a.visible = cabOn)); towers.forEach(g => (g.visible = cabOn || (t >= T0(6) && t < T0(7))));
    buckets.forEach((b, n) => {
      const u = (t - b.st) / 2.2, tip = clamp((t - b.st - 2.2) / 0.35);
      b.g.visible = t >= T0(11) && u > 0 && t < b.st + 3.0;
      const x = lerp(-130, b.xt, ease.inOut(clamp(u))); b.g.position.set(x, cableY(x) - 0.2, 0); b.g.userData.b.rotation.x = 1.9 * tip; b.g.userData.b.rotation.z = Math.sin(t * 3 + n) * 0.06;
    });
    const hx = lerp(-130, -14, ease.out(clamp((t - T0(11)) / (D(11) + 0.2))));
    hero.visible = t >= T0(11) && t < T0(12); hero.position.set(hx, cableY(hx) - 0.2, 0); hero.userData.b.rotation.z = Math.sin(t * 2.2) * 0.12;
    blobs.forEach((m, n) => { const b = buckets[n % 10], u = ((t - b.st - 2.3) * 1.8 + (n / 60) * 0.9) % 1, act = t > b.st + 2.3 && t < b.st + 3.0; m.visible = act; if (act) { const yb = cableY(b.xt) - 9; const yt = archY(b.xt) + ribD(b.xt) / 2; m.position.set(b.xt + (n % 3 - 1) * 0.6, lerp(yb, yt, u * u), (n % 2 ? 1 : -1) * 3.4); } });
    ghostRod.visible = t >= w90 - 0.2 && t < T0(12); if (ghostRod.visible) kit.growRod(ghostRod, prog(t, w90 - 0.2, 0.6, ease.out));
    // S12 convoy along the highway approach
    convoy.forEach((c, n) => { c.g.visible = t >= T0(12) && t < T0(13); const x = 200 - (t - T0(12)) * 20 + n * 13; c.g.position.set(x, roadY(x), 1.8); c.g.rotation.y = Math.PI; c.bed.rotation.z = 0; });

    // S13 Gus surfs
    const surfOn = t >= T0(13) && t < T0(14);
    wave.visible = surfOn; gus.visible = surfOn; plank.visible = surfOn;
    if (surfOn) {
      const zw = zWave(t), x = gx(t), k = clamp((t - tWave0) / tWaveD);
      wave.position.set(0, SEA - 1.6 + 0.8 * Math.sin(k * Math.PI), zw);
      foam.forEach((f, n) => { f.position.y = 3.0 + Math.sin(t * 8 + n) * 0.35; f.rotation.y = t * 2 + n; });
      plank.position.set(x, SEA + 2.0 + Math.sin(t * 5) * 0.15, zw - 1.8); plank.rotation.set(0.2 * Math.sin(t * 3), Math.PI / 2 + 0.3 * Math.cos((t - tWave0) * 1.4), -0.18);
      gus.position.set(x, SEA + 2.15 + Math.sin(t * 5) * 0.15, zw - 1.8); gus.rotation.set(0, Math.PI / 2 + 0.35 * Math.cos((t - tWave0) * 1.4) + 0.6, Math.sin(t * 4) * 0.1);
      gus.userData.flap(t, false); gus.children.forEach(c => { if (c.userData.side) c.rotation.x = c.userData.side * (0.9 + 0.3 * Math.sin(t * 6)); });
    }
    lions.forEach((Lr, n) => { const clap = t >= wApp - 0.6 && t < T0(14) ? Math.abs(Math.sin(t * 12 + n)) : 0.1; Lr.flips.forEach(f => (f.rotation.x = f.userData.sd * (-0.2 + 1.2 * clap))); Lr.neck.rotation.z = 0.15 * Math.sin(t * 3 + n) + (clap > 0.2 ? 0.25 : 0); });
    showAt(arf, t, wApp - 0.3, T0(14));
    if (arf.visible) arf.position.set(-11, SEA + 6.5, 31);

    // S14 opening day
    const cut = prog(t, T0(14) + 0.9, 0.5, ease.out);
    ribbon.forEach((r, n) => { r.visible = t >= T0(14) && t < T0(15); r.rotation.x = (n ? -1 : 1) * 1.4 * cut; });
    party.forEach((p, n) => { p.visible = t >= T0(14) && t < T0(15); const side = n % 2 ? 1 : -1, x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x), z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z); p.position.set(x0, Math.abs(Math.sin(t * 8 + n)) * 0.25, lerp(z0, side * 3.3, cut)); });
    openCars.forEach((c, n) => {
      c.visible = t >= T0(14);
      const go = Math.max(0, t - T0(14) - 1.1), dist = go < 2 ? go * go * 3 + go * 6 : 24 + (go - 2) * 18;
      const s = n % 2 ? 1 : -1, x0 = -40 - n * 11, x = -170 + (((x0 + 170) + dist) % 340 + 340) % 340;
      c.position.set(s * x, Math.abs(x) < XE ? 0.05 : roadY(Math.abs(x)) + 0.02, s * -1.6); c.rotation.y = s > 0 ? 0 : Math.PI;
    });
    viewers.forEach((p, n) => { p.position.y = padY + Math.abs(Math.sin(t * 3 + n)) * 0.06; if (n >= 6) { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + (t >= T0(16) ? Math.sin(t * 0.9 + n) * 2.2 : 0); } });
    gulls.forEach(g => { g.g.visible = t >= T0(15); const x = -175 + (((t * g.v + g.ph * 40) % 110) + 110) % 110; g.g.position.set(x, padY + g.y + Math.sin(t * 1.7 + g.ph) * 1.5, g.z); g.wl.forEach(w => (w.rotation.x = w.userData.sd * Math.sin(t * 9 + g.ph * 5) * 0.7)); });
    confetti.forEach(c => { const on = t >= T0(14) + 0.9 && t < T0(15); c.m.visible = on; if (on) { const u = ((t - T0(14) - 0.9) * 0.22 * c.sp / 2 + c.ph) % 1; c.m.position.set(c.x + Math.sin(t * 3 + c.ph * 9) * 0.6, 7 - 7 * u, c.z); c.m.rotation.set(t * c.sp, t * 2 + c.ph * 6, 0); } });

    // S16-S17 final Gus on the viewpoint wall
    gusEnd.visible = t >= T0(16) + 1.0;
    if (gusEnd.visible) {
      const k = prog(t, T0(16) + 1.0, 1.6, ease.out);
      gusEnd.position.set(GT.x + lerp(30, 0, k), GT.y + lerp(16, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 6)) * 0.12 : 0), GT.z + lerp(-10, 0, k));
      gusEnd.rotation.y = lerp(0.6, 2.6, k) + (k > 0.98 ? Math.sin(t * 2.2) * 0.15 : 0);
      gusEnd.userData.flap(t, k < 0.98 || (t > T0(17) + 0.1 && t < T0(17) + 0.8) || (t > T0(17) + 2.2 && t < T0(17) + 2.7));
      if (k > 0.98) gusEnd.position.y += Math.max(0, Math.sin((t - T0(17)) * 2.6)) * 0.5;
    }
    showAt(nextB, t, T0(17) + 0.4, 1e9);
    huds.forEach(h => showAt(h.o, t, h.a, h.b));
    void noBridge;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const blend = (p0, p1, k) => p0.map((v, i) => lerp(v, p1[i], k));
  const roadPt = (z, up) => [xr(z), dirtY(z) + up, z];
  dir.follow(0, (t, u) => {                                                                                       // S0 racing up the muddy inland road in the rain
      const z = lerp(-20, ZC + 13, ease.out(u) * 0.75 + u * 0.25), p = roadPt(z, 2.4), l = roadPt(z - 16, 1.2);
      const k = sm(0.55, 1, u); return { pos: blend(p, [carX + 7, carY + 3.2, ZC + 11], k), look: blend(l, [carX, carY + 0.8, ZC], k) };
    }, 58)
    .follow(T0(1), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(28, 18, k), lerp(SEA + 4, 6, k), lerp(78, 56, k)], look: [0, lerp(SEA + 10, -30, k), 0] }; })              // S1 rise from the surf
    .add({ t0: T0(2), orbit: { center: [0, -40, -10], radius: 150, radius2: 135, height: 66, height2: 74, a0: 0.9, a1: 2.65, lookY: -14 }, push: 0 })                                    // S2-S3 fill, dam lake
    .follow(T0(4), (t, u) => { const x = lerp(-70, 10, u); return { pos: [x, lerp(-2, -7, u), 20], look: [x + 26, -5, 0] }; })                                                   // S4 along the steel truss
    .follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-24, -52, k), lerp(-24, -37, k), lerp(46, 22, k)], look: [lerp(-40, SAMP.x, k), lerp(-26, SAMP.y + 2, k), SAMP.z] }; })   // S5 steel falls, concrete sample
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(64, -46, k), lerp(-50, -14, k), lerp(118, 100, k)], look: [lerp(10, -6, k), -26, 0] }; }, 54)                                                         // S6 chain flips
    .follow(T0(7), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-72, 56, k), lerp(-55, -52, k), lerp(38, 26, k)], look: [lerp(-24, 20, k), lerp(-28, -20, k), 0] }; })     // S7 fly under the arch
    .follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 16, k), lerp(-62, -2, k), lerp(56, 34, k)], look: [lerp(10, -8, k), lerp(-30, -6, k), 0] }; })                    // S8 columns + deck
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-34, -12, k), lerp(10, -66, k), lerp(34, 30, k)], look: [lerp(-6, 4, k), lerp(-30, -80, k), 0] }; })       // S9 dive through the ghost
    .follow(T0(10), (t, u) => { const k = ease.inOut(u), y = lerp(-78, -16, k); return { pos: [lerp(36, 20, k), y + 4, lerp(24, 22, k)], look: [lerp(8, 0, k), y + 1, 0] }; })        // S10 falsework rises
    .follow(T0(11), (t, u) => { const hxx = lerp(-130, -14, ease.out(clamp((t - T0(11)) / (D(11) + 0.2)))), y = cableY(hxx); return { pos: [hxx - 12, y + 3, 17], look: [hxx + 8, y - 22, 0] }; })   // S11 ride along with a bucket
    .follow(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(160, 122, k), lerp(14, 24, k), lerp(-22, -36, k)], look: [lerp(70, 0, k), lerp(-8, -34, k), 0] }; })    // S12 convoy, falsework drops
    .follow(T0(13), (t, u) => { const zw = zWave(t), x = gx(t); return { pos: [x + lerp(6, 4, u), SEA + 3.6, zw + lerp(12, 11, u)], look: [x - 3, SEA + 12, zw - 24] }; })            // S13 Gus surfs
    .follow(T0(14), (t, u) => { const x = lerp(-34, -4, u); return { pos: [x, lerp(2.0, 3.2, u), -2.8], look: [x + 20, 2.2, 0.6] }; })                                                        // S14 opening day on the deck
    .follow(T0(15), (t, u) => {                                                                                                                                                   // S15 quake, viewpoint
      const q = t < wQuake + 1.6 ? 0.5 * (1 - prog(t, wQuake + 0.6, 1.0)) : 0, sx = Math.sin(t * 37) * q, sy = Math.cos(t * 43) * q;
      const k = ease.inOut(u); return { pos: [lerp(-127, -120, k) + sx, padY + 2.4 + sy, lerp(29, 36, k)], look: [lerp(-40, -10, k), lerp(-22, -28, k), 0] };
    })
    .follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 30, k), lerp(-56, -18, k), lerp(170, 120, k)], look: [0, lerp(-34, -20, k), 0] }; })            // S16 golden reveal
    .follow(T0(17), (t, u) => {                                                                                                                                                   // S17 Gus CTA
      const d = lerp(18, 15, u), a = lerp(-2.25, -0.95, ease.inOut(u)), c = new THREE.Vector3(GT.x, GT.y + 1.15, GT.z);
      return { pos: [c.x + Math.sin(a) * d, c.y + 0.6, c.z + Math.cos(a) * d], look: [c.x, c.y + 0.31 * d, c.z] };
    });
  dir.punch([wWinter, w85, wDam, wCost, wConc, wFlip, wSq, wHund, wFlat, wMould, wBF, w90, w825, wApp, w1932, w200, wQuake, T0(16) + 0.3].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wWinter, w85, wDam, wCost, wClash, wConc, wColour, wFlip, wSq, wHund, wFlat, wMould, wBF, w90, w825, wApp, w1932, w200, wQuake, T0(16) + 0.3, T0(17) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tFill1, type: 'thud' }, { t: tFall + 1.2, type: 'thud' }, { t: wFlip + 1.4, type: 'ding' }, { t: T0(7) + 2.1, type: 'ding' }, { t: tDrop + 1.0, type: 'thud' }, { t: T0(14) + 0.9, type: 'ding' }, { t: wQuake, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // HUD placement: labels ride in front of the camera in the upper frame; rain follows the camera; Next? beside final Gus.
  const fwd = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  const place = t => {
    dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
    up.setFromMatrixColumn(camera.matrixWorld, 1); right.setFromMatrixColumn(camera.matrixWorld, 0);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanV = tanH * 16 / 9, Dd = 40;
    huds.forEach(h => { if (!h.o.visible) return; h.o.position.copy(camera.position).addScaledVector(fwd, Dd).addScaledVector(up, h.y * Dd * tanV).addScaledVector(right, h.x * Dd * tanH); });
    if (nextB.visible) nextB.position.copy(gusEnd.position).add(new THREE.Vector3(0, 2.6, 0)).addScaledVector(right, 1.6);
    if (rain.visible) {
      rain.position.copy(camera.position); rain.quaternion.copy(camera.quaternion);
      drops.forEach(d => { const u = (t * 2.2 + d.ph) % 1; d.m.position.set(d.x * (0.4 + 0.6 * (-d.z / 24)), 9 - 18 * u, d.z); d.m.rotation.z = 0.25; });
    }
  };
  console.error(`bixby: ${trees.length} trees, ${NB} falsework bands`);
  return { director: dir, update: t => { updaters.forEach(f => f(t)); place(t); }, sfx };
}
