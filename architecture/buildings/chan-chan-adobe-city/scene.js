// Chan Chan — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout (metres): x = east, z = south. Pacific beach at x = -300 (ocean to the west). Nine identical walled
// compounds in a 3x3 grid (cols x = -20, 60, 140; rows z = -110, 0, 110; each 60 x 90 m, walls 9 m tall, tapered).
// Compound A (-20, 0): frieze courtyard. Compound B (60, 0): the walk-in well (huachaque). Huts + brickyard west of the city.
import { brickTex, sandTex, mapTex, roofTex, taperGeo, wallBetween, inst, rockGeo, liveLabel, hud, toScreen, withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => (i + 1 < S.length ? S[i + 1].t0 : timing.duration) - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb ?? after + 1;
  const inS = (t, a, b = a + 1) => t >= T0(a) && (b >= S.length ? true : t < T0(b));
  const popK = (t, t0, dur = 0.4) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const R = rng(1986);
  const occluders = [];

  // ---------------- materials ----------------
  const bt = brickTex(7);
  const adobe = new THREE.MeshStandardMaterial({ map: bt, color: 0xffffff, roughness: 0.95 });
  const adobeLow = new THREE.MeshStandardMaterial({ map: bt, color: 0xf0e2cc, roughness: 0.95 });
  const reliefM = M(0xd9b98c), reliefDark = M(0xb38c5e);
  const mudM = M(0x8a6440), wetM = M(0x9b7550), reedM = M(0xc2a160), woodM = M(0x7a5a3a), greenM = M(0x6fae4a), green2 = M(0x8cc25a);

  // ---------------- ground (with a hole for the walk-in well) + ocean ----------------
  const PIT = { x0: 42, x1: 78, z0: -25, z1: 25, d: 15 };
  {
    const sh = new THREE.Shape([V3(-300, -1500, 0), V3(1500, -1500, 0), V3(1500, 1500, 0), V3(-300, 1500, 0)].map(v => new THREE.Vector2(v.x, v.y)));
    sh.holes.push(new THREE.Path([[PIT.x0, -PIT.z1], [PIT.x0, -PIT.z0], [PIT.x1, -PIT.z0], [PIT.x1, -PIT.z1]].map(([a, b]) => new THREE.Vector2(a, b))));
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: sandTex(5), color: 0xffffff, roughness: 1 })); m.receiveShadow = true; scene.add(m);
    const beach = kit.box(scene, [44, 0.4, 3000], 0xd8bf92, [-318, -0.9, 0]); beach.rotation.z = 0.035; beach.castShadow = false;
    kit.water(scene, [2400, 3000], [-1500, -0.55, 0]);
  }
  const foam = []; for (let k = 0; k < 6; k++) { const f = kit.box(scene, [1.2, 0.08, 1400], 0xffffff, [-330, -0.5, 0]); f.castShadow = false; foam.push(f); }
  on(t => foam.forEach((f, k) => { const u = ((t * 0.18 + k / 6) % 1); f.position.x = -380 + u * 50; f.scale.x = 1 + 2 * Math.sin(u * Math.PI); }));
  // far dunes
  for (let k = 0; k < 22; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 9, 6), M(0xdcc196, { roughness: 1 })); const a = R() * Math.PI - Math.PI / 2, r = 520 + R() * 380; m.position.set(Math.cos(a) * r + 200, -4, Math.sin(a) * r * 1.6); m.scale.set(60 + R() * 90, 14 + R() * 24, 50 + R() * 70); m.receiveShadow = true; scene.add(m); }

  // ---------------- modern city to the east, road, cars ----------------
  kit.city(scene, [360, -440, 780, 340], { seed: 5, minH: 5, maxH: 34, cell: 22, fill: 0.72 });
  kit.box(scene, [9, 0.12, 1800], 0x8f877a, [290, 0, 0]).castShadow = false;
  const cars = []; for (let n = 0; n < 10; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7]), z0: n * 150, v: n % 2 ? 13 : -11 });
  on(t => cars.forEach(c => { const z = -700 + ((((c.z0 + c.v * t) % 1400) + 1400) % 1400); c.g.position.set(290 + (c.v > 0 ? 2 : -2), 0.06, z); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));

  // ---------------- brickyard (hook) ----------------
  const BY = { x0: -292, x1: -108, z0: 128, z1: 172 };
  kit.box(scene, [BY.x1 - BY.x0 + 4, 0.04, BY.z1 - BY.z0 + 4], 0, [(BY.x0 + BY.x1) / 2, 0, (BY.z0 + BY.z1) / 2], { material: wetM }).castShadow = false;
  const brickList = [];
  for (let z = BY.z0, row = 0; z < BY.z1; z += 0.46, row++) {
    if (row % 7 === 3) continue;                // walkways + the camera lane
    for (let x = BY.x0; x < BY.x1; x += 0.66) if (R() > 0.06) brickList.push({ p: [x + (R() - 0.5) * 0.06, 0.07, z], s: [0.5, 0.13, 0.3], r: (R() - 0.5) * 0.06, c: [0xc99a68, 0xbf8f5c, 0xd4a774, 0xb8885a][Math.floor(R() * 4)] });
  }
  inst(scene, new THREE.MeshStandardMaterial({ roughness: 0.95 }), brickList, null, false);
  const stackList = [];
  for (let x = BY.x0 + 4; x < BY.x1; x += 5 + R() * 6) for (const side of [-1, 1]) {
    if (R() < 0.25) continue; const z = 150 + side * (2.8 + R() * 1.6), h = 0.8 + R() * 1.0;
    for (let y = 0; y < h; y += 0.16) stackList.push({ p: [x, y + 0.08, z], s: [1.3, 0.14, 0.9], r: (y * 7) % 2 > 1 ? 0.04 : -0.04, c: y % 0.32 < 0.16 ? 0xc49462 : 0xb08050 });
  }
  inst(scene, new THREE.MeshStandardMaterial({ roughness: 0.95 }), stackList);
  const makers = [];
  for (let k = 0; k < 34; k++) {
    const x = BY.x0 + 6 + R() * (BY.x1 - BY.x0 - 12), z = 150 + (R() < 0.5 ? -1 : 1) * (4.5 + R() * 16);
    const p = kit.person(scene, [x, 0, z]); p.rotation.y = R() * 6; makers.push(p);
    kit.box(scene, [0.7, 0.18, 0.45], 0, [x + 0.6, 0, z + 0.3], { material: woodM });
  }
  for (let k = 0; k < 8; k++) kit.box(scene, [3, 0.5, 1], 0, [BY.x0 + 15 + k * 22, 0, 150 + (k % 2 ? 5.5 : -5.5)], { material: woodM });
  for (let x = BY.x0 + 8; x < BY.x1 - 4; x += 9 + R() * 7) {
    const side = R() < 0.5 ? -1 : 1, z = 150 + side * (5 + R() * 3);
    for (const [dx, dz] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.2], [1.6, 1.2]]) kit.box(scene, [0.14, 2.3, 0.14], 0, [x + dx, 0, z + dz], { material: woodM });
    kit.box(scene, [4, 0.16, 3.2], 0, [x, 2.3, z], { material: reedM });
  }
  const BM = V3(-206, 0, 132);                                                  // the close-up brickmaker
  const bm = kit.person(scene, [BM.x, 0, BM.z], 1.05); bm.rotation.y = -0.4;
  const mould = kit.box(scene, [0.8, 0.22, 0.5], 0, [BM.x + 0.8, 0, BM.z + 0.5], { material: woodM });
  const freshBricks = []; for (let k = 0; k < 6; k++) { const b = kit.box(scene, [0.5, 0.13, 0.3], 0xb17a4c, [BM.x + 1.6 + k * 0.66, 0, BM.z + 0.5]); b.visible = false; freshBricks.push(b); }
  on(t => {
    makers.forEach((p, n) => { p.rotation.x = 0.45 + Math.sin(t * 4 + n) * 0.3; });
    const ph = (t * 1.6) % 1; bm.rotation.x = 0.2 + 0.5 * Math.sin(ph * Math.PI);
    mould.position.y = 0.4 * Math.max(0, Math.sin(ph * Math.PI * 2));
    freshBricks.forEach((b, k) => (b.visible = t > T0(2) + 0.3 + k * 0.62 || t < T0(2)));
  });

  // ---------------- naive huts by the beach ----------------
  const huts = [];
  for (let x = -268; x < -122; x += 7) for (let z = -72; z < 72; z += 7) {
    const hx = x + (R() - 0.5) * 2.4, hz = z + (R() - 0.5) * 2.4;
    if (R() < 0.14 || Math.abs(hx + 176) < 5 || Math.abs(hz) < 3) continue;
    huts.push({ position: { x: hx, z: hz }, ry: (R() - 0.5) * 0.5, w: 2.6 + R() * 1.4, d: 2.6 + R() * 1.2, h: 2 + R() * 0.6, t: 0 });
  }
  huts.sort((a, b) => a.position.x - b.position.x).forEach((h, k) => (h.t = T0(1) + 0.2 + (k / huts.length) * 2.6));
  const hutBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), adobeLow, huts.length), hutRoof = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), reedM, huts.length), hutDoor = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M(0x4a3626), huts.length);
  [hutBody, hutRoof, hutDoor].forEach(m => { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m); });
  const _h = new THREE.Object3D(), _q = new THREE.Object3D();
  const setHuts = t => huts.forEach((h, i) => {
    const k = Math.max(0.001, popK(t, h.t, 0.45));
    _q.position.set(h.position.x, 0, h.position.z); _q.rotation.set(0, h.ry, 0); _q.scale.set(1, k, 1); _q.updateMatrix();
    const put = (m, w, hh, d, y, z) => { _h.position.set(0, y, z); _h.rotation.set(0, 0, 0); _h.scale.set(w, hh, d); _h.updateMatrix(); _h.matrix.premultiply(_q.matrix); m.setMatrixAt(i, _h.matrix); };
    put(hutBody, h.w, h.h, h.d, h.h / 2, 0); put(hutRoof, h.w + 0.9, 0.22, h.d + 0.9, h.h + 0.11, 0); put(hutDoor, 0.8, 1.3, 0.1, 0.65, h.d / 2 + 0.03);
  });
  let hutsLast = -1;
  const updHuts = t => { const key = t < T0(1) ? 0 : t > T0(1) + 3.4 ? 2 : t; if (key === hutsLast && key !== t) return; hutsLast = key; setHuts(t); [hutBody, hutRoof, hutDoor].forEach(m => { m.instanceMatrix.needsUpdate = true; }); };
  const villagers = [];
  for (let k = 0; k < 40; k++) villagers.push({ p: kit.person(scene, [0, 0, 0]), x: -265 + R() * 140, z0: -70 + R() * 140, v: (R() < 0.5 ? -1 : 1) * (0.8 + R() * 0.8), ph: R() * 9 });
  // sand streaks (wind)
  const NST = 900, stM = new THREE.MeshBasicMaterial({ color: 0xfff4da, transparent: true, opacity: 0.9, depthWrite: false });
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(4.5, 0.16, 0.16), stM, NST); streaks.frustumCulled = false; scene.add(streaks);
  const stD = []; for (let k = 0; k < NST; k++) stD.push({ ph: R(), u: R(), v: R(), sp: 0.7 + R() * 0.6 });
  const _o = new THREE.Object3D();
  function setStreaks(t, reg) {
    streaks.visible = !!reg; if (!reg) return;
    stD.forEach((d, k) => {
      const L = reg.x1 - reg.x0, x = reg.x0 + (((d.ph * L + t * 34 * d.sp) % L) + L) % L, z = lerp(reg.z0, reg.z1, d.u), y = lerp(reg.y0, reg.y1, d.v);
      _o.position.set(x, y + Math.sin(t * 3 + k) * 0.2, z); _o.rotation.set(0, 0, Math.sin(t * 2 + k) * 0.05); _o.scale.set(1, 1, 1);
      if (reg.cut && reg.cut(x, z)) _o.position.y = -50;
      _o.updateMatrix(); streaks.setMatrixAt(k, _o.matrix);
    });
    streaks.instanceMatrix.needsUpdate = true;
  }

  // ---------------- the nine compounds ----------------
  const CW = 60, CD = 90, WH = 9, WB = 2.6, WT = 0.6;
  const COLS = [-20, 60, 140], ROWS = [-110, 0, 110];
  const comps = [];
  let ci = 0;
  for (const cz of ROWS) for (const cx of COLS) {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const hx = CW / 2, hz = CD / 2, isA = cx === -20 && cz === 0, isB = cx === 60 && cz === 0;
    const wm = [];
    wm.push(wallBetween(g, adobe, -hx, hz, hx, hz, WH, WB, WT));                 // south
    wm.push(wallBetween(g, adobe, -hx, -hz, -hx, hz, WH, WB, WT));               // west
    wm.push(wallBetween(g, adobe, hx, -hz, hx, hz, WH, WB, WT));                 // east
    wm.push(wallBetween(g, adobe, -hx, -hz, -3, -hz, WH, WB, WT));               // north (single gate)
    wm.push(wallBetween(g, adobe, 3, -hz, hx, -hz, WH, WB, WT));
    occluders.push(...wm);
    // inner cross wall + room grid (north part), small courts (south part)
    if (!isA) { wallBetween(g, adobe, -hx + 2, -14, -4, -14, 5.5, 1.8, 0.5); wallBetween(g, adobe, 4, -14, hx - 2, -14, 5.5, 1.8, 0.5); }
    const rooms = [], rr = rng(100 + ci);
    const z0 = -hz + 3, z1 = isA ? -27 : -17;
    for (let x = -hx + 3; x < hx - 3; x += 5.5) for (let z = z0; z < z1; z += 5) {
      if (rr() < 0.75) rooms.push({ p: [x + 2.75, 1.25, z], s: [5.5, 2.5, 0.5] });
      if (rr() < 0.75) rooms.push({ p: [x, 1.25, z + 2.5], s: [0.5, 2.5, 5] });
    }
    if (!isA && !isB) for (let n = 0; n < 4; n++) {
      const bx = -18 + (n % 2) * 26 + rr() * 6, bz = 8 + Math.floor(n / 2) * 18;
      rooms.push({ p: [bx, 1.1, bz - 4], s: [10, 2.2, 0.5] }, { p: [bx - 5, 1.1, bz], s: [0.5, 2.2, 8] }, { p: [bx + 5, 1.1, bz], s: [0.5, 2.2, 8] });
    }
    if (isB) for (let x = -hx + 3; x < hx - 3; x += 5.5) if (rr() < 0.7) rooms.push({ p: [x + 2.75, 1.1, 36], s: [5.5, 2.2, 0.5] });
    inst(g, adobeLow, rooms);
    g.userData = { t: 0, cx, cz }; comps.push(g); ci++;
  }
  // rise order: spiral out from A
  const order = [3, 4, 0, 6, 5, 1, 7, 2, 8];   // index = row * 3 + col (A first)
  const riseT = k => T0(4) + 0.35 + k * 0.32;
  order.forEach((idx, k) => (comps[idx].userData.t = riseT(k)));
  const compA = comps[3];                       // row 1 (z=0), col 0
  const A = { x: -20, z: 0 }, B = { x: 60, z: 0 };

  // dimension line on A's west wall
  const dimM = M(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 });
  const dim = new THREE.Group(); scene.add(dim);
  kit.rod(dim, [-52.2, 0.1, 30], [-52.2, WH, 30], 0.14, 0, { material: dimM });
  for (const y of [0.1, WH]) kit.box(dim, [1.6, 0.2, 0.2], 0, [-52.2, y - 0.1, 30], { material: dimM });
  dim.visible = false;

  // ---------------- the demo wall (topples, then gets a tapered section) ----------------
  const DW = { x: -100, z0: -12, z1: 12 };
  const demo = new THREE.Group(); demo.position.set(DW.x, 0, 0); scene.add(demo);
  const dGeo = taperGeo(DW.z1 - DW.z0, WH, 1, 1, 1); dGeo.rotateY(Math.PI / 2);
  const dBase = dGeo.attributes.position.array.slice();
  const dMesh = new THREE.Mesh(dGeo, adobe); dMesh.castShadow = dMesh.receiveShadow = true; demo.add(dMesh);
  const setDemo = (b0, b1) => { const p = dGeo.attributes.position; for (let i = 0; i < p.count; i++) { const y = dBase[i * 3 + 1]; p.setX(i, dBase[i * 3] * (y > WH / 2 ? b1 : b0)); } p.needsUpdate = true; dGeo.computeVertexNormals(); };
  const demoWorkers = [kit.person(scene, [DW.x + 5, 0, 15]), kit.person(scene, [DW.x - 4, 0, 16]), kit.person(scene, [DW.x + 7, 0, -3])];
  occluders.push(dMesh);

  // ---------------- frieze wall in A's courtyard ----------------
  const FZ = -25, FX0 = -40, FX1 = 0, FH = 4.2, FT = 1.2;
  const fGeo = new THREE.BoxGeometry(FX1 - FX0, FH, FT, 40, 1, 1); fGeo.translate((FX0 + FX1) / 2 - A.x, FH / 2, FZ - A.z);
  const fBase = fGeo.attributes.position.array.slice();
  const fUV = fGeo.attributes.uv; for (let i = 0; i < fUV.count; i++) fUV.setXY(i, fUV.getX(i) * 40 / 3, fUV.getY(i) * FH / 3);
  const fMesh = new THREE.Mesh(fGeo, adobe); fMesh.castShadow = fMesh.receiveShadow = true; compA.add(fMesh);
  const FF = FZ + FT / 2;          // front face z
  const friezeCols = [];
  const fishGeo = new THREE.SphereGeometry(1, 8, 6), tailGeo = new THREE.ConeGeometry(1, 1, 3), waveGeo = new THREE.TorusGeometry(0.32, 0.075, 4, 10, Math.PI * 1.25);
  const barGeo = new THREE.BoxGeometry(1, 1, 1);
  for (const y of [0.25, 1.55, 2.75, 3.95]) { const b = kit.box(scene, [FX1 - FX0, 0.16, 0.12], 0, [(FX0 + FX1) / 2, y - 0.08, FF + 0.06], { material: reliefDark }); b.userData.frieze = y; friezeCols.push({ band: b }); }
  const cols = [];
  for (let x = FX0 + 0.8; x < FX1 - 0.6; x += 1.25) {
    const g = new THREE.Group(); g.position.set(x, 0, FF + 0.05); scene.add(g);
    const add = (geo, m, p, s, rz = 0, ry = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(0, ry, rz); o.castShadow = true; g.add(o); return o; };
    // seabird row (y ~0.9)
    add(barGeo, reliefM, [0, 0.9, 0.05], [0.5, 0.16, 0.1]);
    add(barGeo, reliefM, [-0.12, 1.05, 0.05], [0.42, 0.07, 0.08], 0.55);
    add(barGeo, reliefM, [0.12, 1.05, 0.05], [0.42, 0.07, 0.08], -0.55);
    add(barGeo, reliefM, [0.3, 0.95, 0.05], [0.14, 0.14, 0.1]);
    // diamond lattice + fish (y ~2.15)
    add(barGeo, reliefDark, [0.62, 2.15, 0.04], [1.55, 0.09, 0.08], 0.78);
    add(barGeo, reliefDark, [0.62, 2.15, 0.04], [1.55, 0.09, 0.08], -0.78);
    add(fishGeo, reliefM, [0, 2.15, 0.04], [0.3, 0.13, 0.07]);
    add(tailGeo, reliefM, [-0.36, 2.15, 0.04], [0.13, 0.2, 0.06], Math.PI / 2);
    // wave scroll row (y ~3.35)
    const wv = add(waveGeo, reliefM, [0, 3.3, 0.05], [1, 1, 0.6], 0.3);
    g.userData = { x, wv, t: T0(8) + 0.25 + ((x - FX0) / (FX1 - FX0)) * 2.4 };
    cols.push(g);
  }
  const mudFan = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 24, 1), mudM); mudFan.scale.set(20, 1, 3); mudFan.position.set(-20, 0.04, FF + 0.2); mudFan.visible = false; scene.add(mudFan);
  const meltK = t => (t < T0(13) ? 0 : prog(t, T0(13) + 0.8, 3.6, ease.inOut));
  const meltF = x => 0.9 + 0.55 * Math.sin(x * 0.9) + 0.35 * Math.sin(x * 2.3 + 1);
  let lastMelt = -1;
  const setMelt = k => {
    if (Math.abs(k - lastMelt) < 1e-3) return; lastMelt = k;
    const p = fGeo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = fBase[i * 3] + A.x, y = fBase[i * 3 + 1], z = fBase[i * 3 + 2];
      const top = y > FH / 2; p.setY(i, top ? y - meltF(x) * k : y);
      p.setZ(i, z + (top ? 0 : (z > FZ - A.z ? 0.6 * k : -0.3 * k)));
    }
    p.needsUpdate = true; fGeo.computeVertexNormals();
    mudFan.visible = k > 0.01; mudFan.scale.set(20.5, 1, 0.5 + 2.6 * k);
  };
  // courtyard props + people in A
  const basin = kit.box(scene, [4, 0.6, 4], 0, [-22, 0, 12], { material: adobeLow });
  kit.box(scene, [3.2, 0.1, 3.2], 0xb49067, [-22, 0.55, 12]);
  const jars = []; for (let k = 0; k < 5; k++) jars.push(kit.box(scene, [0.5, 0.7, 0.5], 0xa87449, [-25 + k * 1.4, 0, 16]));
  const thirsty = kit.person(scene, [-19.5, 0, 13]);
  const courtPeople = []; for (let k = 0; k < 10; k++) courtPeople.push({ p: kit.person(scene, [0, 0, 0]), x: -40 + R() * 34, z: -12 + R() * 48, ph: R() * 6 });

  // ---------------- walk-in well (huachaque) in B ----------------
  const pit = new THREE.Group(); scene.add(pit);
  const earthM = new THREE.MeshStandardMaterial({ map: bt, color: 0xd9c4a6, roughness: 1 });
  const pw = (sx, sz, x, z) => { const m = kit.box(pit, [sx, PIT.d, sz], 0, [x, -PIT.d, z], { material: earthM }); occluders.push(m); return m; };
  pw(PIT.x1 - PIT.x0 + 2, 1, (PIT.x0 + PIT.x1) / 2, PIT.z0 - 0.5); pw(PIT.x1 - PIT.x0 + 2, 1, (PIT.x0 + PIT.x1) / 2, PIT.z1 + 0.5);
  pw(1, PIT.z1 - PIT.z0, PIT.x0 - 0.5, 0); pw(1, PIT.z1 - PIT.z0, PIT.x1 + 0.5, 0);
  kit.box(pit, [PIT.x1 - PIT.x0, 0.5, PIT.z1 - PIT.z0], 0x9b7a55, [60, -PIT.d - 0.5, 0]);
  const rampM = M(0xc9ab84);
  const ramp = (x, z0, z1, y0, y1) => {
    const L = Math.hypot(z1 - z0, y1 - y0), m = kit.box(pit, [4, 0.6, L], 0, [x, (y0 + y1) / 2, (z0 + z1) / 2], { material: rampM, center: true });
    const [zs, ys, zl, yl] = z0 < z1 ? [z0, y0, z1, y1] : [z1, y1, z0, y0];
    m.rotation.x = Math.atan2(ys - yl, zl - zs); occluders.push(m);
    const par = kit.box(pit, [0.4, 0.9, L], 0, [x + (x < 60 ? 2 : -2), (y0 + y1) / 2 + 0.5, (z0 + z1) / 2], { material: rampM, center: true }); par.rotation.x = m.rotation.x;
    return m;
  };
  ramp(44, -23, 19, -0.6, -5); kit.box(pit, [36, 0.6, 4], 0, [60, -5.3, 21], { material: rampM });
  ramp(76, 19, -19, -5, -10); kit.box(pit, [36, 0.6, 4], 0, [60, -10.3, -21], { material: rampM });
  ramp(44, -19, 17, -10, -15);
  const pond = kit.water(pit, [14, 22], [61, -PIT.d + 0.15, 0]);
  const plots = [];
  for (let x = 49; x < 74; x += 4.2) for (let z = -16; z < 17; z += 4.2) {
    if (Math.abs(x - 61) < 8 && Math.abs(z) < 12) continue;
    const m = kit.box(pit, [3.6, 0.35, 3.6], 0, [x, -PIT.d, z], { material: (x + z) % 2 ? greenM : green2 }); m.userData.t = 0; plots.push(m);
  }
  const reeds = []; const reedGeo = new THREE.ConeGeometry(0.18, 2.2, 5);
  for (let k = 0; k < 60; k++) { const a = R() * Math.PI * 2, x = 61 + Math.cos(a) * (7.4 + R() * 0.8), z = Math.sin(a) * (11.4 + R() * 0.8); const m = new THREE.Mesh(reedGeo, greenM); m.position.set(x, -PIT.d + 1.1, z); m.castShadow = true; pit.add(m); reeds.push(m); }
  const farmers = []; for (let k = 0; k < 6; k++) farmers.push(kit.person(pit, [50 + (k % 3) * 9, -PIT.d + 0.15, -13 + Math.floor(k / 3) * 26]));
  const lid = kit.box(scene, [PIT.x1 - PIT.x0 + 1, 0.2, PIT.z1 - PIT.z0 + 1], 0xe2c99c, [60, -0.15, 0]); lid.castShadow = false;
  const pitWalkers = [kit.person(pit, [44, 0, 0]), kit.person(pit, [76, 0, 0])];

  // ---------------- roof shelter over the frieze ----------------
  const roof = new THREE.Group(); scene.add(roof);
  const roofM = new THREE.MeshStandardMaterial({ map: roofTex(), color: 0xffffff, roughness: 0.6, metalness: 0.2 });
  const panel = kit.box(roof, [43, 0.14, 8.2], 0, [-20, 5.6, FZ + 3.2], { material: roofM, center: true }); panel.rotation.x = 0.12;
  for (let x = -40; x <= 0; x += 8) { kit.box(roof, [0.3, 5.1, 0.3], 0x6d6f70, [x, 0, FZ + 6.9]); kit.box(roof, [0.3, 6.0, 0.3], 0x6d6f70, [x, 0, FZ - 0.9]); }
  kit.rod(roof, [-41.5, 5.05, FZ + 7.4], [1.5, 5.05, FZ + 7.4], 0.22, 0x8e959c);
  kit.rod(roof, [1.5, 5.05, FZ + 7.4], [1.5, 0.2, FZ + 7.4], 0.16, 0x8e959c);
  const drain = kit.box(scene, [44, 0.12, 0.9], 0x6f9fb8, [-20, 0.01, FZ + 8.2]); drain.castShadow = false;
  const spout = []; for (let k = 0; k < 8; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 4), M(0x9fd0ea)); scene.add(m); spout.push(m); }
  roof.visible = false;

  // rain + storm clouds
  const NR = 1600, rainM = new THREE.MeshBasicMaterial({ color: 0xcfe0f0, transparent: true, opacity: 0.6, depthWrite: false });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.3, 0.035), rainM, NR); rain.frustumCulled = false; scene.add(rain);
  const rD = []; for (let k = 0; k < NR; k++) rD.push({ x: -50 + R() * 60, z: -42 + R() * 60, y: R() * 30, sp: 18 + R() * 8 });
  const clouds = new THREE.Group(); scene.add(clouds);
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), M(0x9aa0a8, { roughness: 1, emissive: 0x4a4f56, emissiveIntensity: 1 })); m.position.set(-90 + R() * 140, 34 + R() * 8, -90 + R() * 130); m.scale.set(14 + R() * 12, 5 + R() * 4, 12 + R() * 10); clouds.add(m); }
  clouds.visible = false;
  const roofOn = t => t >= T0(14) + 0.1;
  const roofX = t => lerp(55, 0, prog(t, T0(14) + 0.1, 1.3, ease.out));

  // ---------------- visitors (finale) ----------------
  const visitors = []; for (let k = 0; k < 16; k++) visitors.push({ p: kit.person(scene, [0, 0, 0]), x0: k * 22, v: k % 2 ? 1.3 : -1.2, z: 53 + (k % 3) * 2.2 });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const GJ = V3(20, 0, 54.6);                                     // corridor junction
  const map = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.3), new THREE.MeshStandardMaterial({ map: mapTex(), roughness: 0.9, side: THREE.DoubleSide }));
  map.rotation.x = -Math.PI / 2; map.position.set(GJ.x, 0.04, GJ.z + 3.3); map.receiveShadow = true; scene.add(map); map.visible = false;
  const mapTurn = t => { let a = 0; for (const [tt, d] of [[T0(12) + 1.0, 1], [T0(12) + 2.2, 1], [T0(12) + 3.4, 1]]) a += d * prog(t, tt, 0.35, ease.back) * Math.PI / 2; return a; };
  const GE = V3(DW.x, WH, 2.5);                                    // finale perch on the demo wall top

  // ---------------- overlays ----------------
  const L = (txt, o) => { const s = kit.label(scene, txt, [0, 0, 0], 1, o); s.visible = false; return s; };
  const lblRain = L('≈ 18 mm RAIN A YEAR'), cnt = liveLabel(scene, 1, { maxChars: 2 }); cnt.visible = false;
  const lbl9 = L('UP TO ≈ 9 m TALL'), lblThin = L('TOO THIN', { color: '#ff8a6e' }), lblTaper = L('WIDE BASE · THIN TOP', { color: '#9cf28a' });
  const lblCalm = L('CALM INSIDE', { color: '#9cf28a' }), lblFrieze = L('FISH · WAVES · SEABIRDS'), lbl15 = L('OVER 15 m DEEP'), lblHua = L('HUACHAQUE');
  const lblNino = L('EL NIÑO RAIN', { color: '#ff8a6e' }), lblRoof = L('ROOFS + DRAINS', { color: '#9cf28a' });
  const lblBig1 = L('LARGEST MUD-BRICK CITY'), lblBig2 = L('IN THE AMERICAS'), lblWH = L('WORLD HERITAGE · 1986');
  const title = L('CHAN CHAN'), sub = L('Trujillo · Peru');
  const bWater = kit.bubble(scene, 'Water?', [0, 0, 0], 1), bLeft = kit.bubble(scene, 'Left?', [0, 0, 0], 1), bRight = kit.bubble(scene, 'Right?', [0, 0, 0], 1), bHmm = kit.bubble(scene, 'Hmm...', [0, 0, 0], 1), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1);
  const overlays = [lblRain, cnt, lbl9, lblThin, lblTaper, lblCalm, lblFrieze, lbl15, lblHua, lblNino, lblRoof, lblBig1, lblBig2, lblWH, title, sub, bWater, bLeft, bRight, bHmm, bNext];
  overlays.forEach(o => (o.visible = false));
  const tNine = at(/metres|meters/i, T0(4) + 2) - 0.5;
  const tTall = at(/heritage/i, T0(15) + 1.5) - 0.2;

  // ---------------- light ----------------
  const lightFocus = V3(0, 0, 0);
  const setLight = (fx, fz, kg) => { lightFocus.set(fx, 0, fz); const d = V3(120 + 120 * kg, 200 - 140 * kg, 140).normalize(); sun.target.position.copy(lightFocus); sun.position.copy(lightFocus).addScaledVector(d, 350); sun.target.updateMatrixWorld(); };
  const FOCUS = [[-200, 150], [-190, 0], [-206, 132], [-180, 0], [0, 0], [-100, 0], [-100, 0], [-50, 10], [-20, -20], [-20, 10], [60, 0], [60, 0], [20, 55], [-20, -20], [-20, -20], [40, 40], [60, 0], [-100, 0]];
  const dir = withFollow(new Director(camera));

  // ---------------- timeline ----------------
  on(t => {
    const kg = prog(t, T0(16) - 0.3, 1.6);
    setGolden(kg);
    const storm = inS(t, 13, 15) ? prog(t, T0(13), 0.6) * (1 - 0.5 * prog(t, T0(14) + 1.5, 1.5)) : 0;
    sun.intensity = 2.6 * (1 - 0.6 * storm); hemi.intensity = (1.5 - 0.5 * kg) * (1 - 0.35 * storm);
    const f = FOCUS[Math.min(FOCUS.length - 1, Math.max(0, S.findIndex((s, i) => t >= s.t0 && (i + 1 >= S.length || t < S[i + 1].t0))))];
    setLight(f[0], f[1], kg);

    // huts + villagers
    updHuts(t);
    const windy = inS(t, 3);
    villagers.forEach(o => { const z = -75 + ((((o.z0 + 75) + o.v * t) % 150) + 150) % 150; o.p.position.set(o.x, Math.abs(Math.sin(t * 7 + o.ph)) * 0.08, z); o.p.rotation.y = windy ? -Math.PI / 2 : (o.v > 0 ? 0 : Math.PI); o.p.rotation.x = windy ? 0.25 + 0.08 * Math.sin(t * 9 + o.ph) : 0; o.p.visible = t >= T0(1); });

    // wind streaks
    if (inS(t, 3)) setStreaks(t, { x0: -300, x1: -110, z0: -60, z1: 60, y0: 0.4, y1: 5 });
    else if (inS(t, 7)) setStreaks(t, { x0: -170, x1: -51.4, z0: -44, z1: 70, y0: 0.4, y1: 8, cut: (x, z) => z > 46 && x > -48 });
    else setStreaks(t, null);

    // compounds rise in S4
    comps.forEach(g => { const k = t < T0(4) ? 0 : prog(t, g.userData.t, 0.6, ease.out); g.visible = k > 0.001; g.scale.set(1, Math.max(0.001, k), 1); g.position.y = k < 1 && k > 0 ? Math.sin(t * 40) * 0.1 * (1 - k) : 0; });
    dim.visible = inS(t, 4) && t >= tNine;

    // demo wall
    demo.visible = t >= T0(5);
    if (demo.visible) {
      const k0 = prog(t, T0(5), 0.5, ease.out), taper = prog(t, at(/thick/i, T0(6)) - 0.2, 1.6, ease.inOut);
      setDemo(lerp(0.7, 3.0, taper), lerp(0.7, 0.7, taper));
      const lean = inS(t, 5) ? (0.1 + 0.08 * Math.sin((t - T0(5)) * 6)) * prog(t, T0(5) + 0.6, 1.4) : (1 - taper) * (0.08 + 0.03 * Math.sin(t * 5));
      demo.rotation.z = -lean; demo.scale.y = Math.max(0.001, k0);
    }
    demoWorkers.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(7); p.position.x = DW.x + [5, -4, 7][n] + (inS(t, 5) ? prog(t, T0(5) + 1.2, 1.2) * 3 : 3); });

    // courtyard life in A
    const courtOn = t >= riseT(0) + 0.6;
    [basin, ...jars, thirsty].forEach(o => (o.visible = courtOn)); friezeCols.forEach(o => (o.band.visible = courtOn));
    courtPeople.forEach(o => { o.p.position.set(o.x + Math.sin(t * 0.6 + o.ph) * 3, Math.abs(Math.sin(t * 6 + o.ph)) * 0.06, o.z + Math.cos(t * 0.5 + o.ph) * 2); o.p.visible = courtOn && !inS(t, 9) && !inS(t, 13, 15); });
    thirsty.rotation.y = Math.sin(t * 1.5) * 0.6; thirsty.rotation.x = inS(t, 9) ? 0.3 : 0;

    // frieze tiles pop along the wall in S8
    cols.forEach(g => { const k = t < T0(8) ? 0 : popK(t, g.userData.t, 0.45); g.visible = k > 0.001; g.scale.setScalar(Math.max(0.001, k)); });
    const mk = meltK(t); setMelt(mk);
    cols.forEach(g => { const drop = meltF(g.userData.x) * mk; g.userData.wv.position.y = 3.3 - Math.max(0, drop - 0.4) * 0.9; g.userData.wv.scale.y = Math.max(0.2, 1 - Math.max(0, drop - 0.5)); g.userData.wv.visible = drop < 1.5; });
    friezeCols.forEach(o => { if (o.band.userData.frieze > 3) o.band.visible = courtOn && mk < 0.2; });

    // well
    lid.visible = t < T0(10);
    plots.forEach((m, n) => { const k = t < T0(11) ? 0 : prog(t, T0(11) + 0.3 + n * 0.06, 0.4, ease.back); m.visible = k > 0.001; m.scale.set(1, Math.max(0.01, k), 1); });
    reeds.forEach((m, n) => { const k = t < T0(11) ? 0.15 : prog(t, T0(11) + 0.2 + n * 0.02, 0.5, ease.out) * 0.85 + 0.15; m.scale.set(1, k, 1); m.position.y = -PIT.d + 1.1 * k; m.rotation.z = Math.sin(t * 2 + n) * 0.08; });
    farmers.forEach((p, n) => { p.visible = t >= T0(11); p.rotation.x = 0.4 + Math.sin(t * 4 + n) * 0.3; });
    pitWalkers.forEach((p, n) => { const k = ((t * 0.08 + n * 0.5) % 1); if (n === 0) p.position.set(44, lerp(0, -5, k) - 0.3, lerp(-23, 19, k)); else p.position.set(76, lerp(-5, -10, k) - 0.3, lerp(19, -19, k)); p.position.y += 0.3; p.visible = t >= T0(10); });

    // storm, rain, roof
    clouds.visible = inS(t, 13, 15);
    const raining = inS(t, 13, 15);
    rain.visible = raining;
    if (raining) {
      const rx = roofX(t), ron = roofOn(t);
      rD.forEach((d, k) => {
        let y = ((d.y - t * d.sp) % 30 + 30) % 30;
        if (Math.hypot(d.x - camera.position.x, d.z - camera.position.z) < 5) y = -50;
        if (ron && d.x > -42 + rx && d.x < 2 + rx && d.z > FZ - 1.5 && d.z < FZ + 7.4 && y < 6) y = -50;
        _o.position.set(d.x, y, d.z); _o.rotation.set(0.12, 0, 0); _o.scale.set(1, 1, 1); _o.updateMatrix(); rain.setMatrixAt(k, _o.matrix);
      });
      rain.instanceMatrix.needsUpdate = true;
    }
    roof.visible = roofOn(t); roof.position.x = roofX(t);
    spout.forEach((m, k) => { const u = (t * 1.6 + k / 8) % 1; m.visible = roofOn(t) && t < T0(15) && t > T0(14) + 1.4; m.position.set(1.5 + u * 1.2, 0.3 + 0.3 * Math.sin(u * Math.PI), FZ + 7.4 + u * 0.6); });

    // visitors
    visitors.forEach(o => { const x = -60 + ((((o.x0 + o.v * t) % 260) + 260) % 260); o.p.position.set(x, Math.abs(Math.sin(t * 7 + o.x0)) * 0.07, o.z); o.p.visible = t >= T0(15); });

    // Gus
    gus.visible = false; map.visible = inS(t, 12);
    if (inS(t, 12)) {
      gus.visible = true; gus.scale.setScalar(2.2);
      const k = prog(t, T0(12) - 0.1, 0.9, ease.out);
      gus.position.copy(GJ).add(V3(-8 * (1 - k), 6 * (1 - k) * (1 - k), -6 * (1 - k)));
      const look = t < T0(12) + 1 ? 0 : Math.sin((t - T0(12)) * 2.6) * 0.55;
      gus.rotation.set(0, -Math.PI / 2 + look, 0); gus.userData.flap(t, k < 0.98);
      map.rotation.z = mapTurn(t);
      if (k >= 0.98) gus.position.y = Math.abs(Math.sin(t * 5)) * 0.05;
    } else if (t >= T0(17) - 0.2) {
      gus.visible = true; gus.scale.setScalar(1.3);
      const k = prog(t, T0(17) - 0.2, 1.0, ease.out);
      gus.position.copy(GE).add(V3(10 * (1 - k), 5 * (1 - k), -6 * (1 - k)));
      gus.rotation.set(0, 0.55 + 0.12 * Math.sin(t * 1.8), 0); gus.userData.flap(t, k < 0.98);
    }
  });

  // ---------------- camera ----------------
  const cr = ease.cruise;
  const LP = (a, b, u) => a.map((v, i) => lerp(v, b[i], u));
  const mv = (p0, p1, l0, l1, e = cr) => (t, u) => ({ pos: LP(p0, p1, e(u)), look: LP(l0, l1, e(u)) });
  const orb = (c, r0, r1, h0, h1, a0, a1, ly) => (t, u) => { const k = cr(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, k), c[2] + Math.cos(a) * r], look: [c[0], c[1] + ly, c[2]] }; };
  // S0 hook: low fast run over the brickyard toward the Pacific
  dir.follow(0, (t, u) => { const x = -90 - 45.7 * t + 14 * Math.max(0, t - 3.4) ** 2, z = 150 + 0.9 * Math.sin(t * 1.3); return { pos: [x, 1.1 + 0.2 * Math.sin(t * 2.1) + 2.4 * u * u, z], look: [x - 12, -3.2 + 6.5 * u * u * u, z + lerp(9, -10, clamp(t / 3.4)) + 2 * Math.sin(t * 1.2)] }; }, 64);
  dir.follow(T0(1), orb([-195, 0, 0], 40, 24, 18, 8, 2.8, 0.9, 0), 52);
  dir.follow(T0(2), mv([-190, 2.0, 125.5], [-214, 1.8, 126.5], [-206, 0.9, 132], [-208, 0.9, 132]), 50);
  dir.follow(T0(3), (t, u) => { const z = lerp(-50, 25, cr(u)); return { pos: [-176, 2.6 + 0.5 * u, z], look: [-169, 0.4, z + 20] }; }, 58);
  dir.follow(T0(4), orb([10, 0, 0], 160, 75, 80, 16, -2.2, -1.35, 0), 52);
  dir.follow(T0(5), orb([-100, 4.5, 6], 15, 11, 1.5, 2.5, 0.9, -0.3, 0), 50);
  dir.follow(T0(6), orb([-100, 3, 12], 12, 9, 0.5, 3, -0.9, 0.4, 0.5), 52);
  dir.follow(T0(7), (t, u) => { const z = lerp(40, -30, cr(u)); return { pos: [-66, lerp(14, 12, u), z], look: [-38, 0, z - 6] }; }, 52);
  dir.follow(T0(8), mv([-42, 2.5, -17.2], [2, 2.9, -17.6], [-38, 2.2, FF], [2, 2.2, FF], ease.linear), 52);
  dir.follow(T0(9), orb([-21, 1.2, 12], 15, 10.5, 4.5, 2.6, -1.1, 1.1, 0.6), 50);
  dir.follow(T0(10), mv([60, 25, 40], [62, -7, 13], [60, -12, 2], [58, -15, -12], ease.inOut), 55);
  dir.follow(T0(11), orb([60, -PIT.d, 0], 11.5, 10, 5.5, 6.5, 0.0, 2.8, 1.5), 55);
  dir.follow(T0(12), (t, u) => { const k = cr(u), a = lerp(0.9, -0.4, k), r = lerp(11, 7.5, k), c = [GJ.x, 0.8, GJ.z + 2.5]; return { pos: [c[0] + Math.sin(a) * r, lerp(8.5, 5.5, k), c[2] + Math.cos(a) * r], look: c }; }, 50);
  dir.follow(T0(13), mv([-38, 6, 0], [-2, 7, -8], [-24, 2.6, FF], [-24, 3.5, FF + 2]), 54);
  dir.follow(T0(15), (t, u) => { const k = cr(u), x = lerp(-120, 175, k); return { pos: [x, lerp(26, 34, k), 55 + 6 * Math.sin(u * 3)], look: [x + 60, 0, 30 - 30 * u] }; }, 58);
  dir.follow(T0(16), orb([60, 0, 0], 200, 150, 75, 45, -2.35, -1.15, 0), 50);
  // S17 finale: Gus on the demo wall top, camera easing in alongside; aim so Gus sits ~64% down the frame
  const FOV_END = 45;
  dir.follow(T0(17), (t, u) => {
    const k = cr(u), a = lerp(1.6, 0.75, k), d = lerp(14, 11.5, k), C = GE.clone().add(V3(0, 1.1, 0));
    const c = V3(C.x + Math.sin(a) * d, C.y + lerp(4.5, 3.5, k), C.z + Math.cos(a) * d);
    const v = C.clone().sub(c), hz = Math.hypot(v.x, v.z);
    const real = 0.28 * (16 / 9) * Math.tan(THREE.MathUtils.degToRad(FOV_END / 2));
    const pv = Math.atan2(v.y, hz) + Math.atan(real);
    return { pos: c.toArray(), look: [c.x + v.x / hz * Math.cos(pv) * 10, c.y + Math.sin(pv) * 10, c.z + v.z / hz * Math.cos(pv) * 10] };
  }, FOV_END);

  // ---------------- HUD (after camera) ----------------
  const hp = (s, t, a, b, nx, ny, h, txt) => { if (t < a || t >= b) { s.visible = false; return; } if (txt !== undefined && s.userData.set) s.userData.set(txt); hud(camera, s, nx, ny, h, popK(t, a)); };
  const hudStep = t => {
    overlays.forEach(o => (o.visible = false));
    hp(lblRain, t, at(/eighteen/i, T0(2)) - 0.2, T0(3), 0, 1.05, 0.085);
    if (inS(t, 4)) {
      const n = order.filter((_, k) => t >= riseT(k)).length;
      if (n && t < tNine) hp(cnt, t, riseT(0), tNine, 0, 1.05, 0.16, String(n));
      hp(lbl9, t, tNine, T0(5), 0, 1.05, 0.085);
    }
    hp(lblThin, t, T0(5) + 0.9, T0(6), 0, 1.05, 0.085);
    hp(lblTaper, t, at(/thick/i, T0(6)), T0(7), 0, 1.05, 0.08);
    hp(lblCalm, t, T0(7) + 1.0, T0(8), 0, 1.05, 0.085);
    hp(lblFrieze, t, at(/fish/i, T0(8)) - 0.1, T0(9), 0, 1.1, 0.075);
    if (inS(t, 9)) { const [x, y] = toScreen(camera, [-19.5, 2.2, 13]); hp(bWater, t, T0(9) + 0.4, T0(10), clamp(x + 0.04, -0.6, 0.35), clamp(y + 0.25, 0.45, 1.0), 0.11); }
    hp(lbl15, t, at(/fifteen/i, T0(10)) - 0.1, T0(11), 0, 1.05, 0.085);
    hp(lblHua, t, at(/huachaques|wah/i, T0(11)) - 0.1, T0(12), 0, 1.05, 0.085);
    if (inS(t, 12)) {
      const [x, y] = toScreen(camera, [gus.position.x, gus.position.y + 3.2, gus.position.z]);
      const nx = clamp(x + 0.08, -0.6, 0.3), ny = clamp(y + 0.15, 0.5, 1.1);
      hp(bLeft, t, T0(12) + 1.1, T0(12) + 2.3, nx, ny, 0.1); hp(bRight, t, T0(12) + 2.3, T0(12) + 3.5, nx, ny, 0.1); hp(bHmm, t, T0(12) + 3.5, T0(13), nx, ny, 0.1);
    }
    hp(lblNino, t, T0(13) + 1.0, T0(14), 0, 1.05, 0.085);
    hp(lblRoof, t, T0(14) + 1.0, T0(15), 0, 1.05, 0.085);
    if (t < tTall) { hp(lblBig1, t, T0(15) + 0.3, tTall, 0, 1.15, 0.07); hp(lblBig2, t, T0(15) + 0.6, tTall, 0, 0.72, 0.07); }
    hp(lblWH, t, tTall, T0(16), 0, 1.05, 0.075);
    hp(title, t, T0(16) + 0.5, T0(17), 0, 1.2, 0.15); hp(sub, t, T0(16) + 1.0, T0(17), 0, 0.62, 0.07);
    if (t >= T0(17) + 0.9) { const [x, y] = toScreen(camera, [gus.position.x, gus.position.y + 2.3, gus.position.z]); hp(bNext, t, T0(17) + 0.9, END + 1, clamp(x + 0.22, -0.6, 0.45), clamp(y - 0.16, -0.9, -0.44), 0.1); }
  };
  const clampCam = () => { if (camera.position.y < 0.9 && !(camera.position.x > PIT.x0 && camera.position.x < PIT.x1 && camera.position.z > PIT.z0 && camera.position.z < PIT.z1)) camera.position.y = 0.9; };

  dir.punch([at(/city/i, 0, 1.4), at(/mud/i, 0, 2.6), T0(2), at(/eighteen/i, T0(2)), T0(3), at(/nine/i, T0(4)), tNine + 0.3, T0(5), T0(6), T0(8), at(/fifteen/i, T0(10)), at(/rectangles/i, T0(12)), T0(13), at(/largest/i, T0(15)), tTall, T0(16) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 8 })));

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- rocks + scrub (kept off walls, the pit and the camera path) ----------------
  const camPts = []; for (let t = 0; t < END; t += 0.1) { dir.apply(t); camPts.push(camera.position.clone()); }
  const nearCam = (x, z, r) => camPts.some(p => Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && p.y < 6);
  const inComp = (x, z) => comps.some(g => Math.abs(x - g.userData.cx) < CW / 2 + 2.5 && Math.abs(z - g.userData.cz) < CD / 2 + 2.5);
  const free = (x, z, s) => !inComp(x, z) && !(x > BY.x0 - 2 && x < BY.x1 + 2 && z > BY.z0 - 2 && z < BY.z1 + 2) && !huts.some(h => Math.abs(h.position.x - x) < 3.5 && Math.abs(h.position.z - z) < 3.5)
    && !(Math.abs(x - DW.x) < 4 && Math.abs(z) < 14) && Math.hypot(x - GJ.x, z - GJ.z) > 9 && Math.abs(x - 290) > 7 && x > -296 && !nearCam(x, z, 1.5 + s);
  const rockList = [], pebList = [];
  const rockCols = [0xb39a78, 0x9e8466, 0xc4ab86, 0x8f7a60];
  const addRocks = (n, x0, z0, x1, z1, smin, smax, list) => { for (let i = 0; i < n; i++) { const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0), s = smin + Math.pow(R(), 2.2) * (smax - smin); if (free(x, z, s)) list.push({ p: [x, -0.1 * s, z], s: [s * (0.8 + R() * 0.6), s, s * (0.8 + R() * 0.6)], r: R() * 6, c: rockCols[Math.floor(R() * 4)] }); } };
  addRocks(1400, -296, -200, 260, 220, 0.25, 1.4, rockList);
  addRocks(4000, -296, -200, 260, 220, 0.1, 0.3, pebList);
  const rg = rockGeo(rng(3));
  inst(scene, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), rockList, rg, true);
  inst(scene, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), pebList, rg, false);
  const scrub = []; for (let i = 0; i < 260; i++) { const x = -296 + R() * 560, z = -220 + R() * 440, s = 0.5 + R() * 0.9; if (free(x, z, s + 1)) scrub.push({ p: [x, 0.2 * s, z], s: [s * 1.3, s * 0.8, s * 1.3], r: R() * 6, c: [0x8a9a4a, 0x7b8a42, 0x9aa858][i % 3] }); }
  inst(scene, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), scrub, new THREE.IcosahedronGeometry(1, 0), true);

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  order.forEach((_, k) => k % 2 === 0 && sfx.push({ t: riseT(k), type: 'thud' }));
  [at(/eighteen/i, T0(2)) - 0.2, tNine, T0(5) + 0.9, at(/thick/i, T0(6)), T0(7) + 1.0, at(/fish/i, T0(8)), T0(9) + 0.4, at(/fifteen/i, T0(10)), at(/huachaques|wah/i, T0(11)), T0(12) + 1.1, T0(12) + 2.3, T0(13) + 1.0, T0(14) + 1.0, T0(15) + 0.3, tTall, T0(16) + 0.5, T0(17) + 0.9]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(14) + 1.3, type: 'thud' }, { t: T0(12) + 3.5, type: 'ding' }, { t: T0(6) + 2.0, type: 'ding' });

  console.error(`chan-chan: ${brickList.length} bricks, ${huts.length} huts, ${rockList.length} rocks, ${cols.length} frieze columns, END ${END}`);
  return { director: dir, update: t => { dir.apply(t); clampCam(); updaters.forEach(f => f(t)); hudStep(t); }, sfx };
}
