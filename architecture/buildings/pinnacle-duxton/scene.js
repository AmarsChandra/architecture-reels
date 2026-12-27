// Pinnacle@Duxton — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, mergeBoxes, instBoxes, trees, arrow, rayCam, FH, NF, TW, TD, R, DA, ZC, towerPose } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, DUR = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w && w.s < after + 8 ? w.s : fb; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const faceYaw = (dx, dz) => Math.atan2(-dz, dx);

  // ---------------- world: downtown Singapore ----------------
  kit.plane(scene, [3000, 3000], 0xd8d1c2, [0, -0.05, 0]);
  const plot = kit.plane(scene, [200, 124], P.grass, [0, 0.02, 0]);
  const road = 0x5d6166;
  kit.plane(scene, [1600, 14], road, [0, 0.04, 78]); kit.plane(scene, [1600, 14], road, [0, 0.04, -78]);
  kit.plane(scene, [14, 1600], road, [-112, 0.05, 0]); kit.plane(scene, [14, 1600], road, [112, 0.05, 0]);
  kit.plane(scene, [1600, 4], 0xeae4d6, [0, 0.06, 87]); kit.plane(scene, [1600, 4], 0xeae4d6, [0, 0.06, -87]);
  const dash = [];
  for (let x = -700; x < 700; x += 12) for (const z of [78, -78]) dash.push({ p: [x, 0.08, z], s: [5, 0.04, 0.4], c: 0xf4f2ec });
  for (let z = -700; z < 700; z += 12) for (const x of [112, -112]) if (Math.abs(z - 78) > 8 && Math.abs(z + 78) > 8) dash.push({ p: [x, 0.09, z], s: [0.4, 0.04, 5], c: 0xf4f2ec });
  instBoxes(scene, kit, dash, { cast: false });

  // shophouse rows (colourful 3-storey terraces with tiled roofs and green shutters)
  const pastel = [0xf4c7a1, 0xa8d5c9, 0xf2e2a4, 0xe9a9a0, 0xc9d8ef, 0xf6efe3, 0xb9dca0, 0xf0b8c8];
  const rs = rng(19), shBody = [], shRoof = [], shWin = [];
  const shop = (x, z, along) => {    // along: 'x' row facing +-z, 'z' row facing +-x; front sign = towards the plot
    const h = 9 + rs() * 3, c = pastel[(rs() * pastel.length) | 0];
    if (along === 'x') {
      const fz = z > 0 ? z - 7 : z + 7, sg = z > 0 ? -1 : 1;
      shBody.push({ p: [x, h / 2, z], s: [5.4, h, 14], c }); shRoof.push({ p: [x, h + 0.45, z], s: [5.8, 0.9, 14.8], c: 0xc8553d });
      for (const dx of [-1.3, 1.3]) for (const y of [h - 2.6, h - 5.6]) shWin.push({ p: [x + dx, y, fz + sg * 0.12], s: [1.1, 1.8, 0.24], c: 0x3f7a5f });
      shWin.push({ p: [x, 1.6, fz + sg * 0.1], s: [5.0, 3.0, 0.2], c: 0x6b5d52 });
    } else {
      const fx = x > 0 ? x - 7 : x + 7, sg = x > 0 ? -1 : 1;
      shBody.push({ p: [x, h / 2, z], s: [14, h, 5.4], c }); shRoof.push({ p: [x, h + 0.45, z], s: [14.8, 0.9, 5.8], c: 0xc8553d });
      for (const dz of [-1.3, 1.3]) for (const y of [h - 2.6, h - 5.6]) shWin.push({ p: [fx + sg * 0.12, y, z + dz], s: [0.24, 1.8, 1.1], c: 0x3f7a5f });
      shWin.push({ p: [fx + sg * 0.1, 1.6, z], s: [0.2, 3.0, 5.0], c: 0x6b5d52 });
    }
  };
  for (let x = -330; x <= 330; x += 5.6) { shop(x, 96, 'x'); if (Math.abs(x) > 8) shop(x, -96, 'x'); }
  for (let z = -66; z <= 66; z += 5.6) { shop(-126, z, 'z'); shop(126, z, 'z'); }
  instBoxes(scene, kit, shBody); instBoxes(scene, kit, shRoof); instBoxes(scene, kit, shWin, { cast: false });

  // the wider city: towers outside the shophouse ring, a taller business district to the north-east
  const rc = rng(808), cityL = [];
  for (let x = -720; x <= 720; x += 32) for (let z = -720; z <= 720; z += 32) {
    if (Math.abs(x) < 190 && Math.abs(z) < 135) continue;
    { const a = Math.atan2(x, z - ZC); if (Math.hypot(x, z - ZC) < 430 && a > -1.1 && a < 0.0) continue; }   // keep the reveal orbit clear
    if (Math.abs(Math.abs(z) - 78) < 18 || Math.abs(Math.abs(x) - 112) < 18 || rc() > 0.72) continue;
    const cbd = x > 140 && z < -140;
    const w = 32 * (0.45 + rc() * 0.3), d = 32 * (0.45 + rc() * 0.3), h = cbd ? 60 + Math.pow(rc(), 1.2) * 190 : 14 + Math.pow(rc(), 1.7) * 100;
    cityL.push({ p: [x, h / 2, z], s: [w, h, d], c: [0xc3c9d0, 0xdcd3c2, 0xb4bcc6, 0xe8e2d6, 0xa9b8c4][(rc() * 5) | 0] });
  }
  instBoxes(scene, kit, cityL);
  // street trees, a park strip on the west side of the plot
  const rt = rng(5), treeL = [];
  for (let x = -320; x <= 320; x += 11) { treeL.push([x + rt() * 3, 0, 86.8, 1.1 + rt() * 0.4]); treeL.push([x + rt() * 3, 0, -86.8, 1.1 + rt() * 0.4]); }
  for (let z = -60; z <= 60; z += 9) treeL.push([-104, 0, z + rt() * 3, 1.4 + rt() * 0.5], [104, 0, z + rt() * 3, 1.4 + rt() * 0.5]);
  for (let x = -96; x <= 96; x += 12) treeL.push([x, 0, 58, 1.3 + rt() * 0.5]);
  trees(scene, kit, treeL);

  // traffic
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), ax: 'x', lane: [74.5, 81.5, -81.5, -74.5][n % 4], v: [13, -12, 11, -14][n % 4], x0: n * 67 });
  // oncoming traffic timed to sweep past the S0 camera (camera x = -270 + 52 t on the kerb at z 84.2)
  for (let n = 0; n < 8; n++) { const tm = 0.25 + n * 0.4, v = -14; cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 1) % P.cars.length]), ax: 'x', lane: 81.5, v, x0: (-270 + 52 * tm) + 500 - v * tm }); }
  for (let n = 0; n < 12; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length]), ax: 'z', lane: [-115.5, -108.5, 108.5, 115.5][n % 4], v: [12, -11, 13, -12][n % 4], x0: n * 97 });
  on(t => cars.forEach(o => {
    const s = -500 + (((o.x0 + o.v * t) % 1000) + 1000) % 1000;
    if (o.ax === 'z') { o.c.position.set(o.lane, 0, s); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { o.c.position.set(s, 0, o.lane); o.c.rotation.y = o.v > 0 ? 0 : Math.PI; }
  }));
  // pedestrians on both pavements
  const peds = [];
  for (let n = 0; n < 44; n++) peds.push({ p: kit.person(scene, [0, 0, 0], 1.15), x0: n * 23, v: (n % 2 ? 1 : -1) * (1.3 + (n % 3) * 0.35), z: (n % 4 < 2 ? 86 : -86) + (n % 2 ? 0.9 : -0.9) });
  on(t => peds.forEach((w, n) => w.p.position.set(-260 + (((w.x0 + w.v * t) % 520) + 520) % 520, Math.abs(Math.sin(t * 8 + n)) * 0.1, w.z)));

  // site tape around the empty plot (hook)
  const tape = new THREE.Group(); scene.add(tape);
  for (const [w, d, x, z] of [[200, 0.25, 0, 62], [200, 0.25, 0, -62], [0.25, 124, 100, 0], [0.25, 124, -100, 0]]) kit.box(tape, [w, 0.3, d], 0xff6b3d, [x, 1.0, z]);
  for (let x = -100; x <= 100; x += 10) for (const z of [62, -62]) kit.box(tape, [0.3, 1.4, 0.3], 0xf4f1ea, [x, 0, z]);
  const surveyors = kit.crowd(scene, 8, [-60, -30, 60, 40], 0, 31);

  // ---------------- naive version 1: the slab ----------------
  const SL = 190, SD = 18;
  const slab = new THREE.Group(); slab.position.set(0, 0, ZC); scene.add(slab);
  kit.box(slab, [SL, NF * FH, SD], 0xe3dbcc, [0, 0, 0]);
  const slabWin = new THREE.Mesh(mergeBoxes(Array.from({ length: NF }, (_, f) => ({ s: [SL + 0.3, 1.2, SD + 0.3], p: [0, f * FH + 1.7, 0] }))), kit.mat(0x7f9db2, { roughness: 0.35 }));
  slabWin.castShadow = true; slab.add(slabWin);
  slab.visible = false;

  // ---------------- naive version 2: many short blocks ----------------
  const LB = [];
  for (const z of [-44, -14, 16, 44]) for (const x of [-78, -47, -16, 16, 47, 78]) LB.push({ x, z });
  LB.sort((a, b) => (Math.abs(a.x) + Math.abs(a.z) * 1.3) - (Math.abs(b.x) + Math.abs(b.z) * 1.3));
  const lbWallGeo = new THREE.BoxGeometry(26, 12, 12); lbWallGeo.translate(0, 6, 0);
  const lbWinGeo = mergeBoxes([0, 1, 2, 3].map(f => ({ s: [26.3, 1.2, 12.3], p: [0, f * 3 + 1.7, 0] })));
  const lbWall = new THREE.InstancedMesh(lbWallGeo, kit.mat(0xe9e1d2), LB.length), lbWin = new THREE.InstancedMesh(lbWinGeo, kit.mat(0x7f9db2, { roughness: 0.35 }), LB.length);
  for (const m of [lbWall, lbWin]) { m.castShadow = m.receiveShadow = true; scene.add(m); m.visible = false; }
  const blockPeople = kit.crowd(scene, 30, [-90, -55, 90, 55], 0, 77); blockPeople.forEach(p => (p.visible = false));

  // ---------------- the seven towers ----------------
  const wallGeo = new THREE.BoxGeometry(TW - 0.6, FH - 0.1, TD - 0.6); wallGeo.translate(0, FH / 2, 0);
  const glassGeo = new THREE.BoxGeometry(TW - 0.3, 1.3, TD - 0.3); glassGeo.translate(0, 1.7, 0);
  const trimL = [{ s: [TW, 0.3, TD], p: [0, 0.15, 0] }];
  for (const x of [-5, 0, 5]) for (const s of [1, -1]) trimL.push({ s: [0.45, FH, 0.5], p: [x, FH / 2, s * (TD / 2 - 0.05)] });
  for (const z of [-4, 4]) for (const s of [1, -1]) trimL.push({ s: [0.5, FH, 0.45], p: [s * (TW / 2 - 0.05), FH / 2, z] });
  const trimGeo = mergeBoxes(trimL);
  const wallMat = kit.mat(0xeee6d8), glassMat = kit.mat(0x86a8bd, { roughness: 0.3 }), trimMat = kit.mat(0xfbf8f2);
  // facade add-ons: bay windows + planter boxes, chosen unit by unit (seeded) so every tower differs
  const bayGeo = new THREE.BoxGeometry(3.2, 1.9, 1.0), bayGlassGeo = new THREE.BoxGeometry(2.7, 1.45, 0.12);
  const plGeo = new THREE.BoxGeometry(3.6, 0.8, 1.0), plGreenGeo = new THREE.BoxGeometry(3.3, 0.45, 0.8);
  const bayMat = kit.mat(0xfaf6ee), bayGlassMat = kit.mat(0x5f86a0, { roughness: 0.25 }), plMat = kit.mat(0xcfc6b6), plGreenMat = kit.mat(0x67ab4e);
  const COLS = [-7.5, -2.5, 2.5, 7.5];
  const towers = [];
  const rf = rng(35);
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group(); scene.add(g);
    const mkIM = (geo, m, n) => { const q = new THREE.InstancedMesh(geo, m, n); q.castShadow = q.receiveShadow = true; g.add(q); return q; };
    const wall = mkIM(wallGeo, wallMat, NF), glass = mkIM(glassGeo, glassMat, NF), trim = mkIM(trimGeo, trimMat, NF);
    const o = new THREE.Object3D();
    for (let f = 0; f < NF; f++) { o.position.set(0, f * FH, 0); o.updateMatrix(); for (const q of [wall, glass, trim]) q.setMatrixAt(f, o.matrix); }
    const roof = kit.box(g, [TW + 0.4, 0.8, TD + 0.4], 0xd9d2c4, [0, 0, 0]);
    // add-on modules
    const mods = { bay: [], bayG: [], pl: [], plG: [] };
    const base = {};
    for (const s of [1, -1]) for (const c of COLS) base[s + ',' + c] = (rf() * 3) | 0;
    for (let f = 1; f < NF; f++) for (const s of [1, -1]) for (const c of COLS) {
      let ty = base[s + ',' + c]; if (rf() < 0.38) ty = (rf() * 4) | 0;     // 0 bay, 1 planter, 2 both, 3 plain
      const z = s * (TD / 2 + 0.5), y = f * FH;
      if (ty === 0 || ty === 2) { mods.bay.push({ f, s, p: [c, y + 1.65, z] }); mods.bayG.push({ f, s, p: [c, y + 1.65, s * (TD / 2 + 1.02)] }); }
      if (ty === 1 || ty === 2) { mods.pl.push({ f, s, p: [c, y + 0.4, z] }); mods.plG.push({ f, s, p: [c, y + 0.85, z] }); }
    }
    const modIM = {
      bay: mkIM(bayGeo, bayMat, mods.bay.length), bayG: mkIM(bayGlassGeo, bayGlassMat, mods.bayG.length),
      pl: mkIM(plGeo, plMat, mods.pl.length), plG: mkIM(plGreenGeo, plGreenMat, mods.plG.length),
    };
    // flying precast floor (S9) + concrete pour (S8)
    const fly = new THREE.Group(); g.add(fly);
    kit.box(fly, [TW - 0.6, FH - 0.1, TD - 0.6], 0xeee6d8, [0, 0, 0]); kit.box(fly, [TW - 0.3, 1.3, TD - 0.3], 0x86a8bd, [0, 1.05, 0]);
    const pour = kit.box(g, [TW - 0.6, FH - 0.1, TD - 0.6], 0x9a9a96, [0, 0, 0]);
    const scaff = new THREE.Group(); g.add(scaff);
    for (const x of [-TW / 2 - 1.2, -TW / 4, 0, TW / 4, TW / 2 + 1.2]) for (const z of [-TD / 2 - 1.2, TD / 2 + 1.2]) kit.box(scaff, [0.2, 1, 0.2], 0x9aa3ab, [x, 0, z]);
    for (const x of [-TW / 2 - 1.2, TW / 2 + 1.2]) for (const z of [-TD / 4, TD / 4]) kit.box(scaff, [0.2, 1, 0.2], 0x9aa3ab, [x, 0, z]);
    const rails = [];
    for (let k = 0; k < 4; k++) { const rg = new THREE.Group(); scaff.add(rg); kit.box(rg, [TW + 2.6, 0.15, 0.15], 0xe0a12b, [0, 0, -TD / 2 - 1.2]); kit.box(rg, [TW + 2.6, 0.15, 0.15], 0xe0a12b, [0, 0, TD / 2 + 1.2]); kit.box(rg, [0.15, 0.15, TD + 2.6], 0xe0a12b, [-TW / 2 - 1.2, 0, 0]); kit.box(rg, [0.15, 0.15, TD + 2.6], 0xe0a12b, [TW / 2 + 1.2, 0, 0]); rails.push(rg); }
    const crew = []; for (let k = 0; k < 3; k++) crew.push(kit.person(g, [0, 0, 0], 1.0));
    towers.push({ i, g, wall, glass, trim, roof, mods, modIM, fly, pour, scaff, rails, crew, modMode: '' });
  }
  const setFloors = (T, n, pourK = 0) => {
    const c = clamp(Math.floor(n), 0, NF);
    for (const q of [T.wall, T.glass, T.trim]) q.count = c;
    T.roof.visible = c > 0; T.roof.position.y = c * FH + 0.4 - 0.4;
    T.g.visible = c > 0 || pourK > 0;
    T.nf = c;
  };
  const o3 = new THREE.Object3D();
  const setMods = (T, fn) => {        // fn(inst) -> k (0 hidden .. 1 attached)
    for (const key of ['bay', 'bayG', 'pl', 'plG']) {
      const q = T.modIM[key], list = T.mods[key];
      let n = 0;
      list.forEach(m => {
        const k = fn(m); if (k <= 0.001) return;
        o3.position.set(m.p[0], m.p[1], m.p[2] + m.s * (1 - k) * 5); o3.scale.setScalar(Math.max(0.01, Math.min(1, k * 1.2))); o3.updateMatrix();
        q.setMatrixAt(n++, o3.matrix);
      });
      q.count = n; q.instanceMatrix.needsUpdate = true;
    }
  };
  const poseTowers = k => towers.forEach(T => { const p = towerPose(T.i, k); T.g.position.set(p.x, 0, p.z); T.g.rotation.y = p.yaw; });
  const FIN = towers.map(T => towerPose(T.i, 1));
  const tan = i => { const th = (i - 3) * DA; return V3(Math.cos(th), 0, Math.sin(th)); };
  const nrm = i => { const th = (i - 3) * DA; return V3(-Math.sin(th), 0, Math.cos(th)); };     // outward, towards +z (south)

  // ---------------- sky bridges / gardens ----------------
  const pathPts = [V3(FIN[0].x, 0, FIN[0].z).addScaledVector(tan(0), -14)];
  FIN.forEach(p => pathPts.push(V3(p.x, 0, p.z)));
  pathPts.push(V3(FIN[6].x, 0, FIN[6].z).addScaledVector(tan(6), 14));
  const segLen = [], cum = [0];
  for (let k = 0; k < pathPts.length - 1; k++) { segLen.push(pathPts[k].distanceTo(pathPts[k + 1])); cum.push(cum[k] + segLen[k]); }
  const PATHL = cum[cum.length - 1];
  const pathAt = s => {          // position + unit tangent along the deck centre line
    s = clamp(s, 0, PATHL - 1e-3); let k = 0; while (cum[k + 1] < s) k++;
    const u = (s - cum[k]) / segLen[k], a = pathPts[k], b = pathPts[k + 1];
    return { p: a.clone().lerp(b, u), t: b.clone().sub(a).normalize() };
  };
  const DW = 22;
  const PERCHCLEAR = V3(0, 0, ZC + 10.9);
  const GUSCLEAR = (() => { const th = (2 - 3) * DA; return V3(R * Math.sin(th) - Math.sin(th) * 5.2, 0, ZC + R * (1 - Math.cos(th)) + Math.cos(th) * 5.2); })();
  const deckMat = kit.mat(0xe7e1d4), railMat = kit.mat(0xb9d7e6, { roughness: 0.2 }), trackMat = kit.mat(0xc0634a);
  function makeDeck(y, roofLevel) {
    const segs = [];
    for (let k = 0; k < pathPts.length - 1; k++) {
      const a = pathPts[k], b = pathPts[k + 1], L = segLen[k];
      const g = new THREE.Group(); g.position.set(a.x, y, a.z); g.rotation.y = faceYaw(b.x - a.x, b.z - a.z); scene.add(g);
      const body = new THREE.Group(); g.add(body);
      kit.box(body, [L + 0.6, 1.2, DW], 0, [L / 2, -1.2, 0], { material: deckMat });
      kit.box(body, [L + 0.6, 1.1, 0.25], 0, [L / 2, 0, DW / 2 - 0.15], { material: railMat });
      kit.box(body, [L + 0.6, 1.1, 0.25], 0, [L / 2, 0, -DW / 2 + 0.15], { material: railMat });
      kit.box(body, [L + 0.6, 0.06, 3.4], 0, [L / 2, 0, roofLevel ? 0 : 0], { material: trackMat });
      if (k === 0) kit.box(body, [0.25, 1.1, DW], 0, [0, 0, 0], { material: railMat });
      if (k === pathPts.length - 2) kit.box(body, [0.25, 1.1, DW], 0, [L, 0, 0], { material: railMat });
      const green = new THREE.Group(); g.add(green);
      const tl = [];
      for (let x = 2.5; x < L - 1; x += roofLevel ? 4.6 : 5.5) for (const z of roofLevel ? [-6.8, 6.8] : [-9.3, 9.3]) tl.push([x, 0, z + (x % 2), 0.75 + ((x * 7) % 3) * 0.12]);
      trees(green, kit, roofLevel ? tl.filter(([x, , z]) => { const w = V3(a.x, 0, a.z).add(V3(x, 0, z).applyAxisAngle(V3(0, 1, 0), faceYaw(b.x - a.x, b.z - a.z))); return w.distanceTo(GUSCLEAR) > 9 && w.distanceTo(PERCHCLEAR) > 8; }) : tl);
      for (let x = 3; x < L - 2; x += 4.6) for (const z of roofLevel ? [-4.4, 4.4] : [-7.2, 7.2]) kit.box(green, [3.2, 0.35, 1.6], 0x7cbf5f, [x, 0, z]);
      if (roofLevel) for (let x = 5; x < L - 3; x += 9.2) { kit.box(green, [2.2, 0.45, 0.6], 0x9a7354, [x, 0.0, -3.0]); kit.box(green, [2.2, 0.45, 0.6], 0x9a7354, [x + 4.6, 0.0, 3.0]); }
      segs.push({ g, body, green, k });
    }
    return segs;
  }
  const deck26 = makeDeck(25 * FH + 1.2, false);
  const ROOFY = NF * FH + 1.2;
  const deck50 = makeDeck(ROOFY, true);
  const growDeck = (segs, t, t0, dur) => segs.forEach(s => {
    const st = t0 + (s.k / segs.length) * dur * 0.85, k = prog(t, st, dur / segs.length * 1.4, ease.out);
    s.g.visible = k > 0.001; s.body.scale.x = Math.max(0.001, k);
    s.green.visible = k >= 0.999; if (s.green.visible) s.green.scale.setScalar(Math.max(0.01, prog(t, st + dur / segs.length * 1.4, 0.35, ease.back)));
  });
  // lift kiosks on the roof deck
  for (const i of [1, 3, 5]) { const p = FIN[i]; const k = kit.box(scene, [4, 3.2, 4], 0xd7cfc0, [p.x - tan(i).x * 6, ROOFY, p.z - tan(i).z * 6]); k.rotation.y = -((i - 3) * DA); }
  // joggers + visitors on the roof deck, residents on the floor-26 deck
  const joggers = [];
  for (let n = 0; n < 18; n++) joggers.push({ p: kit.person(scene, [0, 0, 0], 1.0), s0: n * 11.3, v: (n % 2 ? 1 : -1) * (3.2 + (n % 3) * 0.5), lane: (n % 2 ? 0.9 : -0.9) });
  const strollers = [];
  for (let n = 0; n < 16; n++) strollers.push({ p: kit.person(scene, [0, 0, 0], 1.0), s0: n * 12.1, v: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.2), lane: [-2.6, 2.6, -8.6, 8.6][n % 4], y: 25 * FH + 1.2 });
  const visitors = [];
  const v0 = FIN[4];
  for (let n = 0; n < 56; n++) visitors.push({ p: kit.person(scene, [0, 0, 0], 1.0), dir: n % 2 ? 1 : -1, sp: 1.2 + (n % 5) * 0.18, lane: ((n * 7) % 9 - 4) * 0.9, d0: (n * 0.37) % 1, delay: (n % 14) * 0.22 });
  const s4 = cum[5];   // path length at tower 4

  // ---------------- props for single beats ----------------
  // wind arrows: S2 (blocked by the slab), S7 (through the gaps)
  const windA = []; for (let n = 0; n < 30; n++) windA.push(arrow(kit, scene, 0x3fbfff, 2.4));
  const gapA = []; for (let n = 0; n < 36; n++) gapA.push(arrow(kit, scene, 0x3fbfff, 2.0));
  [...windA, ...gapA].forEach(a => (a.visible = false));
  // mixer trucks for the slow cast-in-place beat
  const trucks = [];
  for (let n = 0; n < 4; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 1.0, 2.4], 0x3a3f47, [0, 0.4, 0]); kit.box(g, [2.0, 2.2, 2.4], 0xf2b632, [2.6, 0.9, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 3.8, 10), kit.mat(0xe8e4dc)); drum.rotation.z = Math.PI / 2 - 0.25; drum.position.set(-1.0, 2.6, 0); drum.castShadow = true; g.add(drum);
    for (let s = -1; s <= 1; s += 2) kit.box(drum, [0.15, 3.9, 0.3], 0xe8402f, [0, 0, s * 1.15]);
    g.visible = false; trucks.push({ g, drum, x0: n * 26 });
  }
  // cranes for the precast beat
  const cranes = [1, 3, 5].map(i => { const p = FIN[i], n = nrm(i), tg = tan(i); return { i, c: kit.crane(scene, [p.x - n.x * 28 + tg.x * 6, p.z - n.z * 28 + tg.z * 6], 172, 40) }; });
  cranes.forEach(c => (c.c.group.visible = false));

  // Gus + the rent gag on the roof deck near tower 2
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const tg2 = tan(2), ns2 = nrm(2), c2 = V3(FIN[2].x, ROOFY, FIN[2].z);
  const benchP = c2.clone().addScaledVector(ns2, 5.2);
  const bench = new THREE.Group(); bench.position.copy(benchP); bench.rotation.y = faceYaw(tg2.x, tg2.z); scene.add(bench);
  kit.box(bench, [3.2, 0.18, 1.0], 0x9a7354, [0, 0.75, 0]); kit.box(bench, [3.2, 0.7, 0.14], 0x9a7354, [0, 0.95, -0.48]);
  for (const x of [-1.4, 1.4]) kit.box(bench, [0.14, 0.75, 0.9], 0x555b61, [x, 0, 0]);
  const signC = document.createElement('canvas'); signC.width = 512; signC.height = 300;
  { const g = signC.getContext('2d'); g.fillStyle = '#fff7e0'; g.fillRect(0, 0, 512, 300); g.strokeStyle = '#3a2a1a'; g.lineWidth = 16; g.strokeRect(8, 8, 496, 284);
    g.fillStyle = '#c0392b'; g.font = '800 104px "Poppins"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RENT', 256, 100); g.fillStyle = '#222'; g.font = '800 66px "Poppins"'; g.fillText('1 CRUMB', 256, 210); }
  const signTex = new THREE.CanvasTexture(signC); signTex.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Group(); scene.add(sign);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.0), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })); board.position.y = 1.9; sign.add(board);
  kit.box(sign, [0.1, 1.5, 0.1], 0x6b5d52, [0, 0, -0.03]);
  sign.position.copy(benchP).addScaledVector(tg2, 2.3).addScaledVector(ns2, 0.6); sign.rotation.y = Math.atan2(ns2.x, ns2.z) + 0.35;
  const queue = []; for (let n = 0; n < 4; n++) queue.push(kit.pigeon(scene, 1.05));
  queue.forEach(q => (q.visible = false));
  const crumbs = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 4), kit.mat(0xe8b65a)); scene.add(m); m.visible = false; crumbs.push(m); }
  const gusSeat = benchP.clone().add(V3(0, 0.84, 0));
  // final perch: south parapet of the roof deck at tower 3
  const perch = V3(FIN[3].x, ROOFY + 1.1, FIN[3].z).addScaledVector(nrm(3), DW / 2 - 0.15);

  // ---------------- labels: camera-locked HUD (always in frame, out of the caption band) ----------------
  const hudL = (text, h = 3.0, color = '#ffffff') => { const s = kit.label(scene, text, [0, 0, 0], h, { color, depthTest: false }); s.visible = false; return s; };
  const hudSpec = new Map();
  const hud = (s, t0, t1, dx, dy) => hudSpec.set(s, [dx, dy, t0, t1]);
  const Lb = {
    ha: hudL('2.5 HECTARES', 3.2), flats: hudL('1,800 FLATS', 3.2, '#ffe08a'),
    slab: hudL('ONE BIG SLAB', 3.2), sun: hudL('NO SUN', 3.2, '#ffd0c4'), breeze: hudL('NO BREEZE', 3.2, '#ffd0c4'),
    low: hudL('LOTS OF LOW BLOCKS', 2.8), short: hudL('NOT ENOUGH HOMES', 3.0, '#ffd0c4'),
    seven: hudL('7 TOWERS', 3.4), fifty: hudL('50 STOREYS', 3.2),
    curve: hudL('GENTLE CURVE', 3.2), gaps: hudL('OPEN GAPS', 3.2, '#c8f4ff'),
    slow: hudL('BY HAND = SLOW', 3.0, '#ffd0c4'), f6: hudL('FLOOR 6', 2.6), f7: hudL('FLOOR 7', 2.6),
    pre: hudL('90% PRECAST', 3.4, '#ffe08a'), stack: hudL('STACKED LIKE BLOCKS', 2.6),
    bay: hudL('BAY WINDOWS', 3.0), planter: hudL('PLANTER BOXES', 3.0, '#c9f7a6'),
    types: hudL('35 UNIT TYPES', 3.4, '#ffe08a'),
    f26: hudL('FLOOR 26', 3.4), f50: hudL('FLOOR 50', 3.4),
    m500: hudL('≈ 500 m EACH', 3.4, '#c9f7a6'),
    pub: hudL('OPEN TO THE PUBLIC', 2.8, '#ffe08a'),
    title: hudL('PINNACLE@DUXTON', 3.8), sub: hudL('Singapore', 2.6),
  };
  const bubRent = kit.bubble(scene, "Rent's due!", [0, 0, 0], 1); bubRent.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bubNext.visible = false;
  [bubRent, bubNext].forEach(b => { b.userData.aspect = b.scale.x / b.scale.y; });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const tp3 = FIN[3];
  const rayShot = (t0, t1, target, yaw0, yaw1, pitch, nx, ny, d0, d1) => dir.follow(t0, (t, u) => {
    const k = clamp((t - t0) / (t1 - t0)), e = ease.cruise(k);
    return rayCam(target.toArray(), lerp(yaw0, yaw1, e), pitch, nx, ny, lerp(d0, d1, e));
  });
  const HX = t => -270 + 52 * t;     // S0 street rush: 52 m/s, 2.6 m up, hugging the kerb next to the shophouses
  dir.follow(0, (t, u) => {         // S0: low street rush past shophouses + oncoming traffic, then a yaw and rise towards the plot
    const TA = 3.2;
    if (t < TA) {
      const x = HX(t), sw = Math.sin(t * 2.2);
      return { pos: [x, 2.6 + 0.25 * sw, 84.2], look: [x + 24, 3.4, 84.2 + lerp(10, 4, t / TA) + 2 * sw] };
    }
    const k = clamp((t - TA) / (T0(1) - TA)), e = ease.inOut(k), x0 = HX(TA);
    const pos = [lerp(x0, x0 + 40, ease.out(k)), lerp(2.6, 30, ease.in(k)), lerp(84.2, 78, e)];
    const lk = [lerp(x0 + 24, 0, e), lerp(3.4, 0, e), lerp(88.2, 0, e)];
    return { pos, look: lk };
  })
    .add({ t0: T0(1), from: { pos: [-175, 16, 122], look: [0, 40, ZC] }, to: { pos: [-95, 70, 125], look: [0, 75, ZC] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(2), from: { pos: [-188, 92, -130], look: [-15, 66, -10] }, to: { pos: [-150, 112, -132], look: [10, 72, -10] }, push: 0, drift: 0.1, fov: 64 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 150, radius2: 118, height: 40, height2: 72, a0: 0.95, a1: -0.35, lookY: 4 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [-48, 3, 62], look: [0, 45, ZC] }, to: { pos: [-14, 7, 40], look: [12, 115, ZC] }, push: 0, drift: 0.25 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 5], radius: 235, radius2: 190, height: 265, height2: 205, a0: -0.55, a1: 0.35, lookY: 40 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-70, 30, 150], look: [0, 55, 0] }, to: { pos: [45, 62, 128], look: [0, 60, 0] }, push: 0, drift: 0.1 })
    .add({ t0: T0(8), from: { pos: [-30, 27, 30], look: [0, 17, ZC] }, to: { pos: [10, 31, 33], look: [2, 19, ZC] }, push: 0, drift: 0.15 })
    .follow(T0(9), (t, u) => {
      const top = (towers[3].nf || 8) * FH, e = ease.cruise(u);
      return { pos: [lerp(34, -14, e), top + 13, lerp(34, 30, e) + ZC], look: [0, top - 1, ZC] };
    })
    .add({ t0: T0(10), from: { pos: [-30, 60, 23], look: [-22, 64, -2] }, to: { pos: [12, 69, 21], look: [20, 67, -2] }, ease: ease.cruise, push: 0, drift: 0 })
    .add({ t0: T0(11), from: { pos: [-56, 28, 42], look: [-22, 40, -6] }, to: { pos: [-34, 138, 40], look: [0, 150, -6] }, push: 0, drift: 0.12 })
    .follow(T0(12), (t, u) => {
      const k = clamp((t - T0(12)) / (T0(14) - T0(12))), k1 = clamp((t - T0(12)) / D(12)), k2 = clamp((t - T0(13)) / (T0(14) - T0(13)));
      if (t < T0(13)) { const e = ease.cruise(k1); return { pos: [lerp(-150, -60, e), lerp(66, 92, e), lerp(105, 92, e)], look: [lerp(-60, 30, e), 76, lerp(10, 0, e)] }; }
      const e = ease.cruise(k2); return { pos: [lerp(-60, -40, e), lerp(92, 182, e), lerp(92, 100, e)], look: [lerp(30, 10, e), lerp(76, 150, e), 0] };
    })
    .follow(T0(14), (t, u) => {
      const s = lerp(18, 150, ease.cruise(u)), a = pathAt(s), n = V3(-a.t.z, 0, a.t.x);   // n: towards +z side
      const q = pathAt(s + 30);
      return { pos: a.p.clone().addScaledVector(n, 17).setY(ROOFY + 7).toArray(), look: q.p.clone().addScaledVector(n, 2).setY(ROOFY + 1).toArray() };
    });
  rayShot(T0(15), T0(16), gusSeat.clone().add(V3(0, 1.0, 0)), ((2 - 3) * DA) + 0.38, ((2 - 3) * DA) + 0.12, -0.16, 0.15, -0.5, 12.5, 8.5);
  dir.follow(T0(16), (t, u) => {
    const e = ease.cruise(u), s = s4 + lerp(-24, -6, e), a = pathAt(s), n = V3(-a.t.z, 0, a.t.x);
    return { pos: a.p.clone().addScaledVector(n, lerp(-4, 3, e)).setY(ROOFY + lerp(8.5, 5.5, e)).toArray(), look: pathAt(s + 26).p.setY(ROOFY + 1).toArray() };
  })
    .add({ t0: T0(17), orbit: { center: [0, 0, ZC], radius: 330, radius2: 245, height: 60, height2: 125, a0: -0.75, a1: -0.25, lookY: 92 }, push: 0 });
  rayShot(T0(18), DUR, perch.clone().add(V3(0, 1.0, 0)), 0.5, 0.12, -0.14, -0.12, -0.62, 13, 9.5);

  // punch-zooms on punchlines + numbers
  const P18 = at(/^1$|^1,?8|^eighteen/i, 2, 3.5);
  dir.punch([T0(2), T0(4), T0(5), T0(9), T0(12), P18, at(/^seven/i, T0(5)), at(/^50|^fifty/i, T0(5)), at(/^90|^ninety/i, T0(9)), at(/^35|^thirty/i, T0(11)),
    at(/^26|^twenty/i, T0(12)), at(/^50|^fifty/i, T0(13)), at(/^500|^five/i, T0(14)), at(/^rent/i, T0(15)), T0(17) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // HUD placements [dx, dy] as fractions of the half-frame; caption band is |dy| < 0.16, keep label edges clear of it
  hud(Lb.ha, at(/^half/i, 0, 1.2), T0(1), 0, 0.78);
  hud(Lb.flats, P18, T0(1), 0, 0.42);
  hud(Lb.slab, T0(1) + 0.5, T0(2), 0, 0.72);
  hud(Lb.sun, at(/^sun/i, T0(2), T0(2) + 1.6), T0(3), 0, 0.78);
  hud(Lb.breeze, at(/^breeze/i, T0(2), T0(2) + 2.2), T0(3), 0, 0.42);
  hud(Lb.low, T0(3) + 0.6, T0(4), 0, 0.72);
  hud(Lb.short, at(/^room/i, T0(4), T0(4) + 1.4), T0(5), 0, 0.72);
  hud(Lb.seven, at(/^seven/i, T0(5), T0(5) + 2), T0(6), 0, 0.78);
  hud(Lb.fifty, at(/^50|^fifty/i, T0(5), T0(5) + 3), T0(6), 0, 0.42);
  hud(Lb.curve, at(/^curve/i, T0(6), T0(6) + 1.8), T0(7), 0, 0.72);
  hud(Lb.gaps, at(/^gaps/i, T0(7), T0(7) + 0.8), T0(8), 0, 0.72);
  hud(Lb.slow, at(/^hand/i, T0(8), T0(8) + 1.5), T0(9), 0, 0.78);
  hud(Lb.f6, T0(8) + 0.3, T0(8) + D(8) * 0.55, 0, -0.62);
  hud(Lb.f7, T0(8) + D(8) * 0.55, T0(9), 0, -0.62);
  hud(Lb.pre, at(/^90|^ninety/i, T0(9), T0(9) + 1.2), T0(10), 0, 0.78);
  hud(Lb.stack, at(/^stacked/i, T0(9), T0(9) + 3), T0(10), 0, 0.42);
  hud(Lb.bay, at(/^bay/i, T0(10), T0(10) + 0.6), T0(11), 0, 0.8);
  hud(Lb.planter, at(/^planter/i, T0(10), T0(10) + 1.4), T0(11), 0, 0.45);
  hud(Lb.types, at(/^35|^thirty/i, T0(11), T0(11) + 1.5), T0(12), 0, 0.72);
  hud(Lb.f26, at(/^26|^twenty/i, T0(12), T0(12) + 1.6), T0(13), 0, 0.72);
  hud(Lb.f50, at(/^50|^fifty/i, T0(13), T0(13) + 1.5), T0(14), 0, 0.72);
  hud(Lb.m500, at(/^500|^five/i, T0(14), T0(14) + 1.8), T0(15), 0, 0.72);
  hud(Lb.pub, at(/^public/i, T0(16), T0(16) + 2.5), T0(17), 0, 0.72);
  hud(Lb.title, T0(17) + 0.6, T0(18), 0, 0.78);
  hud(Lb.sub, T0(17) + 1.1, T0(18), 0, 0.42);

  const _f = V3(0, 0, 0), _r = V3(0, 0, 0), _u = V3(0, 0, 0);
  const HD = 40;
  const camBasis = () => { _f.set(0, 0, -1).applyQuaternion(camera.quaternion); _r.set(1, 0, 0).applyQuaternion(camera.quaternion); _u.set(0, 1, 0).applyQuaternion(camera.quaternion); };
  function placeHud(t) {
    camBasis();
    const half = HD * Math.tan(25 * Math.PI / 180);
    for (const [s, [dx, dy, t0, t1]] of hudSpec) {
      s.visible = t >= t0 && t < t1; if (!s.visible) continue;
      s.position.copy(camera.position).addScaledVector(_f, HD).addScaledVector(_r, dx * half).addScaledVector(_u, dy * half);
      pop(s, t, t0);
    }
  }
  // bubble pinned to a screen spot (NDC) at a given depth, height = frac of the frame
  function pinBubble(b, t, t0, nx, ny, depth, frac) {
    camBasis();
    const k = Math.tan(camera.fov * Math.PI / 360), h = frac * 2 * depth * k;
    b.position.copy(camera.position).addScaledVector(_f, depth).addScaledVector(_r, nx * depth * k).addScaledVector(_u, ny * depth * k);
    b.userData.baseScale = new THREE.Vector3(h * b.userData.aspect, h, 1);
    pop(b, t, t0);
  }

  const rentT = at(/^charging/i, T0(15), T0(15) + 2.5);
  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(17) - 0.3, 1.6);
    setGolden(gk);
    if (gk <= 0) {
      const tx = t < T0(1) ? -150 : 0, tz = t < T0(1) ? 50 : 0;
      sun.target.position.set(tx, 0, tz); sun.position.set(tx + 120, 200, tz + 140);
    }

    // S0 hook props
    tape.visible = t < T0(1) + 0.4;
    surveyors.forEach((p, n) => { p.visible = t < T0(1) + 0.4; const a = t * 0.4 + n; p.position.x = -60 + n * 15 + Math.sin(a) * 3; });

    // S1-S2 slab, S3 sinks
    const slabUp = prog(t, T0(1) + 0.15, 1.5, ease.out) * (1 - prog(t, T0(3), 0.8, ease.in));
    slab.visible = t >= T0(1) && t < T0(3) + 0.8; slab.scale.y = Math.max(0.001, slabUp);
    // S2 wind: hits the slab's south face and is thrown up and over the roof, skipping the street behind
    windA.forEach((a, n) => {
      a.visible = t >= T0(2) && t < T0(3); if (!a.visible) return;
      const x = -85 + ((n * 37) % 30) * 5.9, y0 = 20 + ((n * 13) % 7) * 18, top = NF * FH + 10 + (n % 4) * 7;
      const pz = s => { const z = 70 - s, r = ease.smooth(clamp((14 - z) / 20)); return V3(x, lerp(y0, top, r), z); };
      const s = ((t - T0(2)) * 42 + n * 23) % 230, p = pz(s), q = pz(s + 1);
      a.position.copy(p); a.quaternion.setFromUnitVectors(V3(1, 0, 0), q.sub(p).normalize());
      a.userData.mat.opacity = clamp(s / 10) * clamp((230 - s) / 20);
    });
    // S3-S4 low blocks
    const lbOn = t >= T0(3) && t < T0(5);
    lbWall.visible = lbWin.visible = lbOn;
    if (lbOn) {
      LB.forEach((b, n) => {
        const ta = n < 12 ? T0(3) + 0.5 + n * 0.2 : T0(4) + 0.2 + (n - 12) * 0.2;
        const k = prog(t, ta, 0.5, ease.back) * (1 - prog(t, T0(5) + 0.1, 0.8, ease.in));
        o3.position.set(b.x, 0, b.z); o3.rotation.set(0, 0, 0); o3.scale.set(1, Math.max(0.001, k), 1); o3.updateMatrix();
        lbWall.setMatrixAt(n, o3.matrix); lbWin.setMatrixAt(n, o3.matrix);
      });
      lbWall.instanceMatrix.needsUpdate = lbWin.instanceMatrix.needsUpdate = true;
    }
    blockPeople.forEach((p, n) => { p.visible = t >= T0(3) + 1 && t < T0(5); const a = t * 0.3 + n * 1.7; p.position.set(-92 + ((n * 31 + t * (1.5 + n % 3)) % 184), 0, [-29, 1, 31][n % 3] + Math.sin(a)); });

    // towers: rise (S5), bend (S6), rewind + cast slowly (S8), precast race (S9)
    const bend = t < T0(6) ? 0 : prog(t, T0(6) + 0.2, D(6) * 0.75, ease.inOut);
    poseTowers(bend);
    towers.forEach((T, i) => {
      let n = 0, pourK = 0;
      if (t >= T0(5) && t < T0(8)) n = NF * (0.12 + 0.88 * prog(t, T0(5) + Math.abs(i - 3) * 0.14, 1.8, ease.out));
      else if (t >= T0(8) && t < T0(9)) { const c = 6 + prog(t, T0(8), D(8), ease.linear) * 1.6; n = c; pourK = c - Math.floor(c); }
      else if (t >= T0(9) && t < T0(10)) n = 7.6 + (NF - 7.6) * prog(t, T0(9) + 0.25 + (i % 3) * 0.08, D(9) - 0.6, ease.inOut);
      else if (t >= T0(10)) n = NF;
      setFloors(T, n, pourK);
      // concrete pour + scaffolding + crew (S8)
      const s8 = t >= T0(8) && t < T0(9);
      T.pour.visible = s8; if (s8) { T.pour.position.y = T.nf * FH; T.pour.scale.y = Math.max(0.02, pourK); }
      T.scaff.visible = s8;
      if (s8) { T.scaff.children.forEach(m => { if (m.isMesh) { m.scale.y = (T.nf + 1.5) * FH; m.position.y = (T.nf + 1.5) * FH / 2; } }); T.rails.forEach((r, k) => (r.position.y = (T.nf - 2 + k) * FH + 1)); }
      T.crew.forEach((p, k) => { p.visible = s8; if (s8) p.position.set(-6 + k * 5 + Math.sin(t * 1.3 + k) * 1.5, T.nf * FH, Math.cos(t * 0.9 + k) * 4); });
      // flying precast floor (S9)
      const frac = n - Math.floor(n), s9 = t >= T0(9) && t < T0(10) && n < NF - 0.01;
      T.fly.visible = s9; if (s9) T.fly.position.y = (Math.floor(n) + (1 - ease.out(frac)) * 3.5) * FH;
      // facade add-ons clip on (S10), rippling out from mid-height
      const mode = t < T0(10) ? 'off' : (t > T0(10) + 3.8 ? 'on' : 'anim');
      if (mode === 'anim' || mode !== T.modMode) {
        if (mode === 'off') setMods(T, () => 0);
        else if (mode === 'on') setMods(T, () => 1);
        else setMods(T, m => prog(t, T0(10) + 0.25 + Math.abs(m.f - 22) / 28 * 2.6 + ((m.p[0] + 10) * 0.013) + (i % 2) * 0.1, 0.5, ease.out));
        T.modMode = mode;
      }
    });
    trucks.forEach((tr, n) => {
      tr.g.visible = t >= T0(8) && t < T0(9); if (!tr.g.visible) return;
      const x = -70 + ((tr.x0 + (t - T0(8)) * 2.2) % 140);
      tr.g.position.set(x, 0, 14 + (n % 2) * 8); tr.g.rotation.y = 0; tr.drum.rotation.x = t * 3;
    });
    cranes.forEach(({ i, c }) => {
      c.group.visible = t >= T0(9) && t < T0(10); if (!c.group.visible) return;
      const T = towers[i]; T.g.updateMatrixWorld();
      const p = T.fly.visible ? T.fly.getWorldPosition(V3(0, 0, 0)) : V3(T.g.position.x, T.nf * FH, T.g.position.z);
      c.aim(p.x, p.y + FH + 0.4, p.z);
    });

    // S7 wind through the gaps
    gapA.forEach((a, n) => {
      a.visible = t >= T0(7) && t < T0(8); if (!a.visible) return;
      const g = n % 6, lev = Math.floor(n / 6);
      const m = V3((FIN[g].x + FIN[g + 1].x) / 2, 0, (FIN[g].z + FIN[g + 1].z) / 2), th = (g + 0.5 - 3) * DA, nn = V3(-Math.sin(th), 0, Math.cos(th));
      const s = 85 - (((t - T0(7)) * 34 + lev * 23 + g * 11) % 145);
      a.position.copy(m).addScaledVector(nn, s).setY(14 + lev * 22 + Math.sin(t * 2 + n) * 1.5);
      a.rotation.y = faceYaw(-nn.x, -nn.z);
      a.userData.mat.opacity = clamp((85 - s) / 12) * clamp((s + 60) / 12);
    });

    // sky decks
    if (t < T0(12)) { deck26.forEach(s => (s.g.visible = false)); }
    else growDeck(deck26, t, T0(12) + 0.4, D(12) * 0.8);
    if (t < T0(13)) { deck50.forEach(s => (s.g.visible = false)); }
    else growDeck(deck50, t, T0(13) + 0.2, D(13) * 0.85);
    joggers.forEach((j, n) => {
      j.p.visible = t >= T0(13) + 1.5; if (!j.p.visible) return;
      const s = ((j.s0 + j.v * t) % PATHL + PATHL) % PATHL, a = pathAt(s), nn = V3(-a.t.z, 0, a.t.x);
      j.p.position.copy(a.p).addScaledVector(nn, j.lane).setY(ROOFY + Math.abs(Math.sin(t * 11 + n)) * 0.25); j.p.rotation.z = 0;
    });
    strollers.forEach((j, n) => {
      j.p.visible = t >= T0(12) + 2.5; if (!j.p.visible) return;
      const s = ((j.s0 + j.v * t) % PATHL + PATHL) % PATHL, a = pathAt(s), nn = V3(-a.t.z, 0, a.t.x);
      j.p.position.copy(a.p).addScaledVector(nn, j.lane).setY(j.y + Math.abs(Math.sin(t * 6 + n)) * 0.08);
    });
    visitors.forEach((v, n) => {
      const ta = T0(16) + v.delay; v.p.visible = t >= ta; if (!v.p.visible) return;
      const d = (t - ta) * v.sp + v.d0 * 4, s = s4 + v.dir * (3 + d), a = pathAt(s), nn = V3(-a.t.z, 0, a.t.x);
      v.p.position.copy(a.p).addScaledVector(nn, v.lane + (v.dir > 0 ? 0 : 0.4)).setY(ROOFY + Math.abs(Math.sin(t * 7 + n)) * 0.09);
    });

    // ---------------- Gus ----------------
    let gOn = false;
    const toQ = -1;   // the queue lines up along -tangent from the bench
    if (t >= T0(15) - 0.05 && t < T0(16)) {
      gOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(15), 0.9, ease.out);
      gus.position.copy(gusSeat).add(V3(tg2.x * 9 * (1 - k), 7 * (1 - k), tg2.z * 9 * (1 - k)));
      gus.rotation.set(0, faceYaw(-tg2.x, -tg2.z) + (k >= 1 ? Math.sin(t * 5) * 0.2 : 0), 0); gus.userData.flap(t, k < 0.98);
      queue.forEach((q, n) => {
        const ta = T0(15) + 0.9 + n * 0.55; q.visible = t >= ta; if (!q.visible) return;
        const kk = prog(t, ta, 0.7, ease.out);
        const spot = benchP.clone().addScaledVector(tg2, toQ * (2.6 + n * 1.5)).addScaledVector(ns2, -1.6 - (n % 2) * 0.5).setY(ROOFY);
        q.position.copy(spot).add(V3(-ns2.x * 6 * (1 - kk), 5 * (1 - kk), -ns2.z * 6 * (1 - kk)));
        q.rotation.set(0, faceYaw(tg2.x, tg2.z) + Math.sin(t * 4 + n) * 0.15, 0); q.userData.flap(t, kk < 0.98);
      });
      crumbs.forEach((c, n) => {
        const ta = at(/^rent/i, T0(15), T0(15) + 4) - 0.6 + n * 0.12; c.visible = t >= ta; if (!c.visible) return;
        const kk = prog(t, ta, 0.3, ease.in);
        c.position.copy(benchP).addScaledVector(tg2, toQ * (1.3 + (n % 3) * 0.2)).addScaledVector(ns2, 0.5 + (n % 4) * 0.15).setY(ROOFY + 0.12 + 1.6 * (1 - kk) + Math.floor(n / 4) * 0.12);
      });
    } else if (t >= T0(18) - 0.05) {
      gOn = true; gus.scale.setScalar(1.6);
      const k = prog(t, T0(18), 0.6, ease.out);
      gus.position.copy(perch).add(V3(-5 * (1 - k), 0.6 * (1 - k), 2 * (1 - k)));
      gus.rotation.set(0, faceYaw(0.5, 1) + (k >= 1 ? Math.sin(t * 3) * 0.18 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    if (t < T0(15) || t >= T0(16)) { queue.forEach(q => (q.visible = false)); crumbs.forEach(c => (c.visible = false)); }
    bench.visible = sign.visible = t >= T0(13);

    // camera-locked overlays last (camera must be at this frame's pose)
    dir.apply(t); camera.updateMatrixWorld();
    placeHud(t);
    bubRent.visible = t >= rentT && t < T0(16); if (bubRent.visible) pinBubble(bubRent, t, rentT, 0.3, -0.42, 9, 0.1);
    bubNext.visible = t >= T0(18) + 0.5; if (bubNext.visible) pinBubble(bubNext, t, T0(18) + 0.5, 0.08, -0.52, 10, 0.085);
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- framing checks (raycast against the finished towers + decks) ----------------
  poseTowers(1); towers.forEach(T => { setFloors(T, NF); setMods(T, () => 1); });
  [...deck26, ...deck50].forEach(s => { s.g.visible = true; s.body.scale.x = 1; s.green.visible = true; });
  scene.updateMatrixWorld(true);
  const occ = []; towers.forEach(T => T.g.traverse(o => o.isMesh && occ.push(o))); [...deck26, ...deck50].forEach(s => s.g.traverse(o => o.isMesh && occ.push(o)));
  const ck = (n, a, b) => { if (!kit.isClear(occ, a, b, 2)) console.error('BLOCKED', n); };
  const g15 = gusSeat.clone().add(V3(0, 1, 0)).toArray(), p18 = perch.clone().add(V3(0, 1, 0)).toArray();
  for (const [d, y] of [[12.5, ((2 - 3) * DA) + 0.38], [8.5, ((2 - 3) * DA) + 0.12]]) ck('S15 gus ' + d, rayCam(g15, y, -0.16, 0.15, -0.5, d).pos, g15);
  for (const [d, y] of [[13, 0.5], [9.5, 0.12]]) ck('S18 gus ' + d, rayCam(p18, y, -0.14, -0.12, -0.62, d).pos, p18);
  ck('S10 facade', [-30, 60, 23], [-22, 64, -1]);
  ck('S10 facade end', [12, 69, 21], [20, 67, -1]);
  towers.forEach(T => { setMods(T, () => 0); });
  [...deck26, ...deck50].forEach(s => (s.g.visible = false));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const [s, [, , t0]] of hudSpec) sfx.push({ t: t0, type: 'pop' });
  sfx.push({ t: T0(1) + 1.4, type: 'thud' }, { t: T0(5) + 1.8, type: 'thud' }, { t: T0(9) + D(9) - 0.3, type: 'ding' }, { t: T0(13) + D(13) * 0.85, type: 'ding' },
    { t: rentT, type: 'pop' }, { t: T0(18) + 0.5, type: 'pop' });

  console.error(`pinnacle: path ${PATHL.toFixed(0)} m, towers at ${FIN.map(p => p.x.toFixed(0) + '/' + p.z.toFixed(0)).join(' ')}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
