// Zeitz MOCAA — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { COLS, ROWS, PITCH, R, RH, NR, H, tubes, KER, inKernel, kernelGeo, instBoxes, pillowGeo, liveLabel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const dummy = new THREE.Object3D();

  // ---------------- world: V&A Waterfront quay, harbour, city, Table Mountain ----------------
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  kit.box(scene, [700, 1, 480], P.ground, [0, -1, -185]);                 // quay (top at y = 0, edge at z = 55)
  kit.box(scene, [700, 1.2, 1.2], 0x8a8f96, [0, -0.6, 55]);               // quay edge
  kit.box(scene, [700, 0.06, 10], 0x5f646b, [0, 0, 34]);                  // quay road
  for (let x = -340; x < 340; x += 8) kit.box(scene, [3.5, 0.08, 0.3], 0xf4f1ea, [x, 0.02, 34]);
  kit.plane(scene, [80, 30], 0xcfc7b8, [0, 0.03, 26]);                    // plaza in front of the silo
  kit.city(scene, [-430, -420, -80, -70], { seed: 21, minH: 8, maxH: 55, cell: 26, fill: 0.75 });
  kit.city(scene, [90, -420, 430, -90], { seed: 22, minH: 8, maxH: 45, cell: 26, fill: 0.7 });
  // Table Mountain: flat-topped silhouette far behind
  const tmGeo = new THREE.CylinderGeometry(330, 420, 150, 9); tmGeo.translate(0, 75, 0);
  const tm = new THREE.Mesh(tmGeo, kit.mat(0x8c9a86, { unique: true })); tm.scale.z = 0.25; tm.position.set(-60, 0, -760); scene.add(tm);
  const rT = rng(4);
  for (let n = 0; n < 40; n++) kit.tree(scene, [-70 + rT() * 140, 0, -50 - rT() * 30], 1.1 + rT() * 0.8);
  for (let n = 0; n < 14; n++) kit.tree(scene, [-38 + n * 5.8, 0, 40.5], 1.0);
  // container stacks + harbour cranes to the east
  const boxes = [], rc = rng(9);
  for (let x = 70; x < 200; x += 6.5) for (let z = -40; z < 10; z += 2.9) { const h = 1 + Math.floor(rc() * 4); for (let y = 0; y < h; y++) boxes.push({ p: [x, y * 2.6 + 1.3, z], s: [6.1, 2.5, 2.5], c: P.cars[Math.floor(rc() * 6)] }); }
  const contM = instBoxes(scene, kit.mat(0xffffff, { unique: true }), boxes);
  boxes.forEach((b, i) => contM.setColorAt(i, new THREE.Color(b.c))); contM.instanceColor.needsUpdate = true;
  const cranes = [70, 110, 150].map((x, n) => kit.crane(scene, [x, 50], 34, 30));

  // ships in the harbour
  const ships = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    const big = n % 3 === 0;
    kit.box(g, [big ? 26 : 11, 2.4, big ? 7 : 3.6], [0xe86a5c, 0xffffff, 0x4f8fd6][n % 3], [0, -0.9, 0]);
    kit.box(g, [big ? 8 : 4, 2.6, big ? 5.5 : 3], 0xf4f1ea, [big ? -6 : -1.5, 1.4, 0]);
    if (big) kit.box(g, [1.6, 4, 1.6], 0x3a3f47, [-5, 4, 0]);
    const wake = kit.box(g, [big ? 30 : 16, 0.05, big ? 5 : 2.6], 0xe8f4fa, [big ? -26 : -13, -0.72, 0]); wake.castShadow = false;
    ships.push({ g, z: [72, 88, 105, 125, 66, 145][n], v: [7, -9, 6, -5, 11, 4][n], x0: n * 120 });
  }
  on(t => ships.forEach(b => { const x = -380 + (((b.x0 + b.v * t) % 760) + 760) % 760; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; }));
  // old steamship for the 1924 beat
  const steam = new THREE.Group(); scene.add(steam);
  kit.box(steam, [30, 3.2, 6], 0x2f3338, [0, -0.9, 0]); kit.box(steam, [14, 2.6, 5], 0xf1e7d2, [0, 2.3, 0]);
  for (const x of [-3, 3]) { kit.box(steam, [1.8, 6, 1.8], 0xc8553d, [x, 4.9, 0]); kit.box(steam, [1.9, 1, 1.9], 0x222222, [x, 10.4, 0]); }
  const puffs = []; for (let n = 0; n < 8; n++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x9a9a9a, { unique: true, transparent: true, opacity: 0.7 })); steam.add(p); puffs.push(p); }
  steam.visible = false;

  // cars + crowds on the quay
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), lane: n % 2 ? 32 : 36, v: n % 2 ? 11 : -10, x0: n * 31 });
  on(t => cars.forEach(c => { const x = -340 + (((c.x0 + c.v * t) % 680) + 680) % 680; c.g.position.set(x, 0, c.lane); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const walkers = kit.crowd(scene, 160, [-40, 39, 170, 53], 0, 3).map((p, n) => ({ p, x0: p.position.x, v: (n % 2 ? 1 : -1) * (1.1 + (n % 5) * 0.25) }));
  on(t => walkers.forEach((w, n) => { w.p.position.x = -40 + (((w.x0 + 40 + w.v * t) % 210) + 210) % 210; w.p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; }));
  const gawkers = kit.crowd(scene, 45, [-22, 21, 22, 30], 0, 12);

  // ---------------- the silo ----------------
  const silo = new THREE.Group(); scene.add(silo);
  const N = tubes.length;   // 42
  // carve map
  const removed = tubes.map(tb => Array.from({ length: NR }, (_, k) => inKernel(tb.x, k * RH + RH / 2, tb.z)));
  const yMin = 0, yMax = H + 1.5;
  const cutT = y => T0(10) + 1.3 + (1 - (y - yMin) / (yMax - yMin)) * (D(10) - 1.9);   // saw goes top-down

  // rings (outer tube walls) and sleeves (new inner concrete), instanced
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, side: THREE.DoubleSide });
  const ringM = new THREE.InstancedMesh(new THREE.CylinderGeometry(R, R, RH, 16, 1, true), ringMat, N * NR);
  ringM.castShadow = ringM.receiveShadow = true; silo.add(ringM);
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.85, side: THREE.DoubleSide });
  const sleeveM = new THREE.InstancedMesh(new THREE.CylinderGeometry(R - 0.42, R - 0.42, RH, 16, 1, true), sleeveMat, N * NR);
  sleeveM.receiveShadow = true; silo.add(sleeveM);
  const cBaseA = new THREE.Color(0xe2dbcf), cBaseB = new THREE.Color(0xb9b0a1), cMark = new THREE.Color(0xf07a5a);
  const cBaseOf = k => (k % 2 ? cBaseB : cBaseA);
  for (let n = 0; n < N * NR; n++) ringM.setColorAt(n, cBaseOf(n % NR));
  // polished rims at the cut edges
  const rims = [];
  tubes.forEach((tb, i) => { for (let k = 0; k < NR; k++) {
    if (!removed[i][k]) continue;
    if (k > 0 && !removed[i][k - 1]) rims.push({ x: tb.x, y: k * RH, z: tb.z, i });
    if (k < NR - 1 && !removed[i][k + 1]) rims.push({ x: tb.x, y: (k + 1) * RH, z: tb.z, i });
  } });
  const rimGeo = new THREE.TorusGeometry(R - 0.2, 0.24, 5, 20); rimGeo.rotateX(Math.PI / 2);
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, metalness: 0.6, roughness: 0.15, emissive: 0xffffff, emissiveIntensity: 0 });
  const rimM = new THREE.InstancedMesh(rimGeo, rimMat, Math.max(1, rims.length)); silo.add(rimM);
  rims.forEach((r, n) => { dummy.position.set(r.x, r.y, r.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); rimM.setMatrixAt(n, dummy.matrix); });

  // floor slabs (levels 1..8) + ground floor, tiles per tube cell
  const LV = 9, LH = H / LV;
  const tiles = [];
  for (let L = 0; L < LV; L++) tubes.forEach((tb, i) => tiles.push({ L, i, x: tb.x, z: tb.z, y: L * LH, cut: L > 0 && inKernel(tb.x, L * LH, tb.z) }));
  const tileM = new THREE.InstancedMesh(new THREE.BoxGeometry(PITCH + 0.02, 0.4, PITCH + 0.02), kit.mat(0xf6f3ee, { unique: true }), tiles.length);
  tileM.receiveShadow = true; tileM.castShadow = true; silo.add(tileM);
  // roof plates (sculpture garden) on uncut tops + glass caps on carved tubes
  const topCut = tubes.map((tb, i) => removed[i][NR - 1]);
  const roofM = instBoxes(silo, kit.mat(0xe2dccf, { unique: true }), tubes.filter((tb, i) => !topCut[i]).map(tb => ({ p: [tb.x, H + 0.2, tb.z], s: [PITCH + 0.02, 0.4, PITCH + 0.02] })));
  const capMat = new THREE.MeshStandardMaterial({ color: 0xcdeefa, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.3, emissive: 0xbfe9ff, emissiveIntensity: 0.25, depthWrite: false });
  const caps = tubes.map((tb, i) => topCut[i] ? (() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.15, R + 0.15, 0.25, 18), capMat); m.position.set(tb.x, H + 0.2, tb.z); silo.add(m); return m; })() : null).filter(Boolean);
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0xfff1c4, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide });
  const shafts = caps.map((c, n) => { const g = new THREE.CylinderGeometry(R * 0.85, R * 1.3, H - 1, 14, 1, true); g.translate(0, -(H - 1) / 2, 0);
    const m = new THREE.Mesh(g, shaftMat); m.position.set(c.position.x, H, c.position.z); m.rotation.z = 0.12; silo.add(m); return m; });
  // sculpture garden props on the roof
  const roofTrees = tubes.filter((tb, i) => !topCut[i] && (tb.i + tb.j) % 3 === 0).map(tb => kit.tree(silo, [tb.x, H + 0.4, tb.z], 0.9));

  // the kernel (atrium shape)
  const kerMat = new THREE.MeshStandardMaterial({ color: 0xf5c542, emissive: 0xc98a12, emissiveIntensity: 0.35, roughness: 0.5, transparent: true, opacity: 1, depthTest: true });
  const kernel = new THREE.Mesh(kernelGeo(), kerMat); kernel.renderOrder = 5; scene.add(kernel); kernel.visible = false;
  const sawMat = new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false });
  const saw = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), sawMat); saw.rotation.x = -Math.PI / 2; saw.renderOrder = 6; scene.add(saw); saw.visible = false;

  // exterior shell of the bins (old silo walls) + paintings hung outside
  const shellMat = kit.mat(0xd3c9b8, { unique: true, transparent: true });
  const shell = new THREE.Group(); silo.add(shell);
  const SW = COLS * PITCH + 1.4, SD = ROWS * PITCH + 1.4, SH = H + 1;
  kit.box(shell, [SW, SH, 0.6], 0, [0, 0, SD / 2], { material: shellMat });
  kit.box(shell, [SW, SH, 0.6], 0, [0, 0, -SD / 2], { material: shellMat });
  kit.box(shell, [0.6, SH, SD], 0, [SW / 2, 0, 0], { material: shellMat });
  kit.box(shell, [0.6, SH, SD], 0, [-SW / 2, 0, 0], { material: shellMat });
  for (let n = 0; n < COLS; n++) { const x = (n - (COLS - 1) / 2) * PITCH; kit.box(shell, [1.4, SH, 0.9], 0, [x, 0, SD / 2 + 0.3], { material: shellMat }); }
  for (let n = 0; n < ROWS; n++) { const z = (n - (ROWS - 1) / 2) * PITCH; kit.box(shell, [0.9, SH, 1.4], 0, [SW / 2 + 0.3, 0, z], { material: shellMat }); kit.box(shell, [0.9, SH, 1.4], 0, [-SW / 2 - 0.3, 0, z], { material: shellMat }); }
  // slit windows and horizontal bands on the shell (detail)
  const slits = [];
  for (let y = 3; y < SH - 3; y += 4.2) {
    for (let n = 0; n < COLS - 1; n++) { const x = (n - (COLS - 2) / 2) * PITCH; slits.push({ p: [x, y, SD / 2 + 0.35], s: [1.6, 2.4, 0.2] }); }
    for (let n = 0; n < ROWS - 1; n++) { const z = (n - (ROWS - 2) / 2) * PITCH; slits.push({ p: [SW / 2 + 0.35, y, z], s: [0.2, 2.4, 1.6] }); slits.push({ p: [-SW / 2 - 0.35, y, z], s: [0.2, 2.4, 1.6] }); }
  }
  const slitMat = kit.mat(0x3f4851, { unique: true, transparent: true });
  const slitM = instBoxes(shell, slitMat, slits, false);
  for (const y of [8.5, 17, 25.5]) { kit.box(shell, [SW + 0.8, 0.5, 0.4], 0, [0, y, SD / 2 + 0.4], { material: shellMat }); }
  // cornice band round the top (a frame, not a lid)
  for (const [w, d, x, z] of [[SW + 1.2, 1.2, 0, SD / 2], [SW + 1.2, 1.2, 0, -SD / 2], [1.2, SD, SW / 2, 0], [1.2, SD, -SW / 2, 0]]) kit.box(shell, [w, 1.4, d], 0, [x, SH - 0.7, z], { material: shellMat });
  const paintings = [], FR = [[-12.5, 9, 7, 5.5], [-1.5, 19.5, 8, 6], [10, 8.5, 6.5, 5], [13.5, 22, 5.5, 4.5], [1.5, 6.5, 5, 3.8]];
  const art = [[0xe8402f, 0xf2c14e], [0x2f6fd6, 0xf4f1ea], [0x6cc3a0, 0x9b7fd1], [0xf28c38, 0x3a3f47], [0xf2c14e, 0xe86a5c]];
  FR.forEach(([x, y, w, h], n) => {
    const g = new THREE.Group(); g.position.set(x, y + h / 2, SD / 2 + 0.9); silo.add(g);
    const piv = new THREE.Group(); piv.position.y = h / 2; g.add(piv);     // hangs from its top edge
    kit.box(piv, [w + 0.7, h + 0.7, 0.35], 0xc9a24a, [0, -h - 0.35, 0]);
    kit.box(piv, [w, h, 0.4], art[n][0], [0, -h, 0.05]);
    kit.box(piv, [w * 0.45, h * 0.55, 0.42], art[n][1], [w * 0.15, -h * 0.7, 0.06]);
    paintings.push({ g, piv, w, h, x, y });
  });

  // grading tower (later the hotel) behind the bins
  const TW = { x0: -11, x1: 11, z0: -33, z1: -20, h: 57 };
  const tower = new THREE.Group(); scene.add(tower);
  kit.box(tower, [TW.x1 - TW.x0, TW.h, TW.z1 - TW.z0], 0xd3c9b8, [0, 0, (TW.z0 + TW.z1) / 2]);
  kit.box(tower, [TW.x1 - TW.x0 + 1, 1.2, TW.z1 - TW.z0 + 1], 0xc4baa8, [0, TW.h, (TW.z0 + TW.z1) / 2]);
  for (let y = 4; y < 31; y += 4.5) for (const x of [-7, 0, 7]) kit.box(tower, [1.4, 2.2, 0.3], 0x4b5560, [x, y, TW.z1 + 0.05]);
  // pillow windows: south face 4 x 5, east + west faces 2 x 5
  const winRows = [34, 38.6, 43.2, 47.8, 52.4];
  const pillows = [];
  const pilMat = new THREE.MeshStandardMaterial({ color: 0x8fc3dc, roughness: 0.08, metalness: 0.45, flatShading: true, emissive: 0xffb45c, emissiveIntensity: 0 });
  const frameMat = kit.mat(0x3d434a, { unique: true });
  const addWin = (pos, nrm, w, h) => {
    const m = new THREE.Mesh(pillowGeo(), pilMat); m.position.copy(pos); m.lookAt(pos.clone().add(nrm)); m.userData = { w, h, nrm };
    m.castShadow = true; tower.add(m); pillows.push(m);
    const f = new THREE.Group(); f.position.copy(pos); f.lookAt(pos.clone().add(nrm)); tower.add(f);
    kit.box(f, [w + 0.5, 0.35, 0.5], 0, [0, h / 2, 0], { material: frameMat, center: true });
    kit.box(f, [w + 0.5, 0.35, 0.5], 0, [0, -h / 2, 0], { material: frameMat, center: true });
    kit.box(f, [0.35, h + 0.5, 0.5], 0, [w / 2, 0, 0], { material: frameMat, center: true });
    kit.box(f, [0.35, h + 0.5, 0.5], 0, [-w / 2, 0, 0], { material: frameMat, center: true });
  };
  for (const y of winRows) {
    for (const x of [-7.5, -2.5, 2.5, 7.5]) addWin(new THREE.Vector3(x, y, TW.z1 + 0.05), new THREE.Vector3(0, 0, 1), 4.2, 3.9);
    for (const z of [-29.8, -23.2]) { addWin(new THREE.Vector3(TW.x1 + 0.05, y, z), new THREE.Vector3(1, 0, 0), 5, 3.9); addWin(new THREE.Vector3(TW.x0 - 0.05, y, z), new THREE.Vector3(-1, 0, 0), 5, 3.9); }
  }
  // inflate order: south face first, bottom-up-ish shuffle
  const rp = rng(31); const pilOrder = pillows.map((p, n) => ({ n, k: (p.userData.nrm.z > 0.5 ? 0 : 1) + rp() * 0.8 })).sort((a, b) => a.k - b.k).map(o => o.n);
  pillows.forEach((p, n) => (p.userData.at = pilOrder.indexOf(n)));
  const setPillow = (p, d) => p.scale.set(p.userData.w, p.userData.h, Math.max(0.06, d));
  const GW = pillows.find(p => p.userData.nrm.z > 0.5 && Math.abs(p.position.x - 2.5) < 0.1 && Math.abs(p.position.y - 43.2) < 0.1);   // Gus's target

  // ---------------- people ----------------
  // lost visitors in the round rooms (cutaway, S5)
  const lostL = 2, lostY = lostL * LH + 0.2;
  const lost = [];
  tubes.forEach((tb, i) => { if ((tb.i + tb.j) % 2 === 0) lost.push({ p: kit.person(silo, [tb.x, lostY, tb.z], 1.25), tb, ph: i * 1.7, r: 1.0 + (i % 3) * 0.3 }); });
  lost.forEach(l => (l.p.visible = false));
  const lostB = [kit.bubble(silo, 'Exit?', [-8.4, lostY + 3.5, 2.8], 3.6), kit.bubble(silo, 'Where\u2019s the art?', [2.8, lostY + 11, -8.4], 3.6)];
  lostB.forEach(b => (b.visible = false));
  // atrium visitors on the ground floor + gallery-goers on the rims
  const atr = [];
  const ra = rng(77);
  for (let n = 0; n < 14; n++) { const x = (ra() - 0.5) * 7, z = (ra() - 0.5) * 9; atr.push(kit.person(silo, [x, 0.4, z], 1.0)); }
  tubes.forEach((tb, i) => { for (let L = 2; L < LV; L += 2) {
    const kk = Math.floor((L * LH) / RH); if (kk >= NR || removed[i][kk]) continue;
    const nb = tubes.some((o, q) => Math.hypot(o.x - tb.x, o.z - tb.z) < PITCH + 0.1 && removed[q][kk]); if (!nb || ra() > 0.5) continue;
    atr.push(kit.person(silo, [tb.x + (ra() - 0.5) * 2, L * LH + 0.2, tb.z + (ra() - 0.5) * 2], 1.0));
  } });
  atr.forEach(p => { p.visible = false; p.userData.base = p.position.clone(); });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const bonk = kit.bubble(scene, 'BONK!', [0, 0, 0], 2.2); bonk.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); nextB.visible = false;

  // ---------------- labels ----------------
  const lbl42 = liveLabel(scene, [0, H + 9, 0], 9, { maxChars: 3 }); lbl42.visible = false;
  const lbl80 = kit.label(scene, '80 GALLERIES', [0, H + 15, 0], 4.5); lbl80.visible = false;
  const lbl9 = kit.label(scene, '9 FLOORS', [0, H + 5.5, 0], 4.5); lbl9.visible = false;
  const lbl17 = kit.label(scene, '17 cm walls!', [0, 0, 0], 1.3, { color: '#ffe1d6', stroke: 'rgba(160,20,0,0.8)' }); lbl17.visible = false;
  const lblKm = kit.label(scene, '\u2248 1 km of cuts', [0, H + 10, 0], 4.2); lblKm.visible = false;
  const lblHotel = kit.label(scene, '6-FLOOR HOTEL', [0, TW.h + 7, -26], 7); lblHotel.visible = false;
  const lbl1924 = kit.label(scene, '1924', [0, TW.h + 20, -26], 14); lbl1924.visible = false;
  const lblTall = kit.label(scene, "SOUTH AFRICA'S TALLEST", [0, TW.h + 1.5, -26], 7.5); lblTall.visible = false;
  const title = kit.label(scene, 'ZEITZ MOCAA', [0, TW.h + 19, -20], 13); title.visible = false;
  const sub = kit.label(scene, 'Cape Town \u00b7 2017', [0, TW.h + 2, -20], 7); sub.visible = false;

  // ---------------- timeline ----------------
  const tGus2 = T0(2) - 0.25, F2 = paintings[1];
  const Wd = words || [], wAt = (re, a, d) => (Wd.find(w => w.s >= a && re.test(w.w)) || { s: d }).s;
  const tw80 = wAt(/^80/, T0(4), T0(4) + 3.4) - 0.1, tw9 = Math.max(tw80 + 0.5, wAt(/^9/, T0(4), T0(4) + 4.1) - 0.1);
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    cranes.forEach((c, n) => c.aim(c.group.position.x + 18 * Math.cos(t * 0.25 + n * 2), 6 + 4 * Math.sin(t * 0.6 + n), 50 + 18 * Math.sin(t * 0.25 + n * 2)));

    // shell: solid until S3, fades away, returns for the finale
    const shellA = t < T0(16) ? 1 - prog(t, T0(3) + 0.1, 0.8) : prog(t, T0(16), 0.8);
    shell.visible = shellA > 0.01; shellMat.opacity = shellA; slitMat.opacity = shellA; slitMat.transparent = shellA < 0.999; shellMat.transparent = shellA < 0.999; shellMat.depthWrite = shellA > 0.5;
    // paintings S1-S2
    paintings.forEach((p, n) => {
      const on = t >= T0(1) + 0.3 + n * 0.45 && t < T0(3) + 0.4;
      if (!on) { p.g.visible = false; return; }
      pop(p.g, t, T0(1) + 0.3 + n * 0.45, 0.5);
      p.piv.rotation.z = n === 1 && t > T0(2) ? Math.sin((t - T0(2)) * 6) * 0.35 * Math.exp(-(t - T0(2)) * 0.6) - 0.12 : Math.sin(t * 1.3 + n) * 0.02;
      if (t > T0(3)) p.g.scale.multiplyScalar(1 - prog(t, T0(3), 0.4));
    });
    gawkers.forEach((p, n) => { p.visible = t < T0(3); p.rotation.y = Math.sin(t * 2 + n) * 0.3; p.position.y = Math.max(0, Math.sin(t * 6 + n * 1.3)) * 0.15; });

    // tubes: rise (S3), cutaway (S5), marked (S7), sleeves (S10), sawn top-down (S10)
    const tubesOn = t >= T0(3);
    ringM.visible = tubesOn; tileM.visible = t >= T0(4);
    const cutaway = t >= T0(5) && t < T0(6) + 0.6 ? prog(t, T0(5) + 0.1, 0.5) * (1 - prog(t, T0(6), 0.6, ease.out)) : 0;
    const mark = prog(t, T0(7) + 3.2, 0.8);
    let shown = 0;
    tubes.forEach((tb, i) => {
      const a = T0(3) + 0.25 + i * 0.065;
      const grow = (t - a) * 45;
      if (t >= a + 0.05) shown++;
      for (let k = 0; k < NR; k++) {
        const idx = i * NR + k, y = k * RH + RH / 2;
        let s = clamp(grow - k), dy = 0;
        if (cutaway > 0 && y > 8.5) s *= 1 - clamp(cutaway * 1.6 - (NR - k) * 0.03);
        let sl = t >= T0(10) ? clamp((t - T0(10) - 0.1) * 30 - k) : 0;
        if (removed[i][k]) {
          const ct = cutT(y);
          if (t >= ct) { const q = prog(t, ct, 0.35, ease.in); s *= 1 - q; sl *= 1 - q; dy = -q * 1.5; }
          const c = t < ct ? cBaseOf(k).clone().lerp(cMark, mark * (0.75 + 0.25 * Math.sin(t * 8 + k * 0.4))) : cBaseOf(k);
          ringM.setColorAt(idx, c);
        }
        dummy.position.set(tb.x, y + dy, tb.z); dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, Math.max(1e-3, s), 1); if (s < 0.01) dummy.scale.set(0, 0, 0);
        dummy.updateMatrix(); ringM.setMatrixAt(idx, dummy.matrix);
        dummy.scale.set(1, Math.max(1e-3, sl), 1); if (sl < 0.01) dummy.scale.set(0, 0, 0);
        dummy.updateMatrix(); sleeveM.setMatrixAt(idx, dummy.matrix);
      }
    });
    ringM.instanceMatrix.needsUpdate = true; ringM.instanceColor.needsUpdate = true; sleeveM.instanceMatrix.needsUpdate = true;
    sleeveM.visible = t >= T0(10);
    lbl42.userData.set(String(Math.min(42, shown)));
    vis(lbl42, t, T0(3) + 0.4, T0(4)); if (lbl42.visible) pop(lbl42, t, T0(3) + 0.4);

    // slabs slide in level by level (S4); hidden above level 2 in the cutaway; cut with the atrium
    tiles.forEach((tl, n) => {
      const p = prog(t, T0(4) + 0.15 + tl.L * 0.28, 0.7, ease.out);
      let s = p > 0 ? 1 : 0, dy = 0;
      if (cutaway > 0 && tl.L > lostL) s = cutaway > 0.5 ? 0 : 1;
      if (tl.cut) { const ct = cutT(tl.y); if (t >= ct) { const q = prog(t, ct, 0.35, ease.in); s *= 1 - q; dy = -q * 1.5; } }
      dummy.position.set(tl.x + (1 - p) * 70, tl.y + 0.2 + dy, tl.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s < 0.01 ? 0 : s); dummy.updateMatrix(); tileM.setMatrixAt(n, dummy.matrix);
    });
    tileM.instanceMatrix.needsUpdate = true;
    vis(lbl80, t, tw80, T0(5)); if (lbl80.visible) pop(lbl80, t, tw80);
    vis(lbl9, t, tw9, T0(5)); if (lbl9.visible) pop(lbl9, t, tw9);

    // S5 lost visitors pacing in round rooms
    lost.forEach((l, n) => { l.p.visible = cutaway > 0.6; const a = t * (1.6 + (n % 3) * 0.4) + l.ph; l.p.position.set(l.tb.x + Math.cos(a) * l.r, lostY, l.tb.z + Math.sin(a) * l.r); l.p.rotation.y = -a; });
    lostB.forEach((b, n) => { vis(b, t, T0(5) + 0.9 + n * 1.3, T0(6)); if (b.visible) pop(b, t, T0(5) + 0.9 + n * 1.3); });

    // S6-S7 the corn kernel: spins small above the roof, grows and sinks into the bins, then ghosts
    const kOn = t >= T0(6) && t < T0(10) + 1.4 && !(t >= T0(8) && t < T0(9));
    kernel.visible = kOn;
    if (kOn) {
      const g = prog(t, T0(7) + 1.0, 2.0, ease.inOut);
      const sc = lerp(0.16, 1, g);
      kernel.scale.set(KER.rx * sc, KER.ry * sc, KER.rz * sc);
      kernel.position.set(0, lerp(H + 14, KER.cy, g), 0);
      kernel.rotation.set(0.35 * (1 - g), t * 2.2 * (1 - g) + g * Math.PI * 2, 0.25 * (1 - g));
      const ghost = prog(t, T0(7) + 2.6, 0.7);
      kerMat.opacity = lerp(1, 0.38, ghost) * (1 - prog(t, T0(10) + 0.8, 0.5)); kerMat.depthTest = ghost < 0.5; kerMat.depthWrite = ghost < 0.5;
      kit.popScale(kernel, 1); kernel.scale.set(KER.rx * sc * Math.min(1, (t - T0(6)) / 0.35 + 0.01), KER.ry * sc * Math.min(1, (t - T0(6)) / 0.35 + 0.01), KER.rz * sc * Math.min(1, (t - T0(6)) / 0.35 + 0.01));
      kernel.visible = true;
    }

    // S8 wobble: the whole stack shakes while the warning shows
    const wob = t >= T0(8) && t < T0(9) + 0.3 ? Math.sin((t - T0(8)) * 9) * 0.02 * prog(t, T0(8) + 0.4, 0.5) * (1 - prog(t, T0(9), 0.3)) : 0;
    silo.rotation.z = wob; silo.rotation.x = wob * 0.6;

    // S10 saw ring sweeping down through the kernel
    const sy0 = cutT(yMax), sy1 = cutT(yMin);
    saw.visible = t >= sy0 - 0.1 && t < sy1 + 0.1;
    if (saw.visible) {
      const y = lerp(yMax, yMin + 0.5, clamp((t - sy0) / (sy1 - sy0)));
      const v = (y - KER.cy) / KER.ry, w = Math.max(0.05, Math.sqrt(Math.max(0, 1 - v * v)) * (0.9 + 0.15 * v));
      saw.position.set(0, y, 0); saw.scale.set(KER.rx * w + 0.4, KER.rz * w + 0.4, 1);
    }
    vis(lblKm, t, T0(10) + 2.2, T0(11)); if (lblKm.visible) pop(lblKm, t, T0(10) + 2.2);

    // rims: appear after their cut, flash in S11
    rimM.visible = t >= cutT(yMax);
    if (rimM.visible) {
      rims.forEach((r, n) => { const on = t >= cutT(r.y) + 0.3; dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(on ? 1 : 0); dummy.updateMatrix(); rimM.setMatrixAt(n, dummy.matrix); });
      rimM.instanceMatrix.needsUpdate = true;
    }
    rimMat.emissiveIntensity = t >= T0(11) && t < T0(12) + 0.4 ? 0.2 + 1.6 * Math.max(0, Math.sin((t - T0(11)) * 3.2)) : 0.08;

    // S13 caps, roof garden, light shafts, visitors
    caps.forEach((c, n) => { c.visible = t >= T0(13) + 0.3 + n * 0.12; if (c.visible) kit.popScale(c, prog(t, T0(13) + 0.3 + n * 0.12, 0.4, ease.back)); });
    roofM.visible = t >= T0(13); roofTrees.forEach(o => (o.visible = t >= T0(13)));
    shaftMat.opacity = t >= T0(13) && t < T0(14) ? 0.07 * prog(t, T0(13) + 0.8, 1.0) : 0;
    shafts.forEach((s, n) => (s.visible = shaftMat.opacity > 0.001));
    atr.forEach((p, n) => { p.visible = t >= T0(11) && t < T0(16); const b = p.userData.base; p.position.set(b.x + Math.sin(t * 0.7 + n) * 0.8, b.y, b.z + Math.cos(t * 0.6 + n * 1.3) * 0.8); p.rotation.y = t + n; });

    // S14 pillows inflate; S16 hotel glows like a lantern
    pillows.forEach(p => { const a = T0(14) + 0.3 + p.userData.at * 0.09; setPillow(p, t < a ? 0.06 : lerp(0.06, 1.7, prog(t, a, 0.5, ease.back))); });
    pilMat.emissiveIntensity = t >= T0(16) ? 0.9 * prog(t, T0(16) + 0.3, 1.5) : 0;
    vis(lblHotel, t, T0(16) + 0.8, T0(17)); if (lblHotel.visible) pop(lblHotel, t, T0(16) + 0.8);

    // S17 1924 + steamship
    steam.visible = t >= T0(17) - 0.05 && t < T0(18);
    if (steam.visible) { steam.position.set(-12 + (t - T0(17)) * 7, 0, 62); puffs.forEach((p, n) => { const u = ((t - T0(17)) * 0.8 + n / 8) % 1; p.position.set(-3 - u * 10 + (n % 2) * 6, 11 + u * 9, 0); p.scale.setScalar(0.6 + u * 1.6); p.material.opacity = 0.55 * (1 - u); }); }
    vis(lbl1924, t, T0(17) + 0.3, T0(18)); if (lbl1924.visible) pop(lbl1924, t, T0(17) + 0.3);
    vis(lblTall, t, T0(17) + 1.2, T0(18)); if (lblTall.visible) pop(lblTall, t, T0(17) + 1.2);

    // titles
    vis(title, t, T0(18) + 0.5, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.5);
    vis(sub, t, T0(18) + 1.0, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.0);

    // Gus: lands on painting (S2), bonks a pillow (S15), perches on the roof (S19)
    let gOn = false;
    if (t >= tGus2 && t < T0(3)) {
      gOn = true; const k = prog(t, tGus2, 0.9, ease.out);
      const top = new THREE.Vector3(F2.x, F2.y + F2.h + 0.55, SD / 2 + 1.0);
      gus.position.set(lerp(top.x + 22, top.x, k), lerp(top.y + 12, top.y, k), lerp(top.z + 16, top.z, k));
      gus.rotation.y = Math.PI * 0.8; gus.userData.flap(t, k < 0.98);
      if (k >= 1) { gus.rotation.z = F2.piv.rotation.z; gus.position.x += Math.sin(F2.piv.rotation.z) * -1; }
    } else if (t >= T0(15) && t < T0(16)) {
      gOn = true; const P0 = GW.position, tb = T0(15) + 1.7;
      if (t < tb) { const k = prog(t, T0(15), tb - T0(15), ease.in); gus.position.set(P0.x + lerp(-14, -0.2, k), P0.y + lerp(5, 0, k), P0.z + lerp(16, 1.75, k)); gus.rotation.set(0, 0.9 + Math.PI, 0); gus.userData.flap(t, true); }
      else { const k = clamp((t - tb) / 1.2); gus.position.set(P0.x - 0.2 - k * 3, P0.y - k * k * 7 + Math.sin(k * Math.PI) * 1.5, P0.z + 1.75 + k * 4); gus.rotation.set(k * 5, 0.9 + Math.PI, 0); gus.userData.flap(t, k > 0.4); }
    } else if (t >= T0(19) - 0.2) {
      gOn = true; const k = prog(t, T0(19) - 0.2, 1.2, ease.out);
      gus.position.set(lerp(-14, 3, k), TW.h + 0.6 + lerp(10, 0, k), lerp(-5, -21.2, k)); gus.rotation.set(0, Math.PI / 2 + Math.sin(t * 2) * 0.25 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    if (GW) {
      const tb = T0(15) + 1.7; bonk.position.set(GW.position.x - 3.2, GW.position.y + 1.2, GW.position.z + 2.6);
      vis(bonk, t, tb, T0(16)); if (bonk.visible) pop(bonk, t, tb, 0.3);
      GW.scale.z *= t >= tb && t < tb + 0.6 ? 1 - 0.25 * Math.sin((t - tb) / 0.6 * Math.PI) : 1;
    }
    nextB.position.set(3.4, TW.h + 3.2, -21.2); vis(nextB, t, T0(19) + 0.9, 1e9); if (nextB.visible) pop(nextB, t, T0(19) + 0.9);
  });

  // S8 label sits over a cut-candidate tube on the front-right
  const tW = tubes.find(tb => tb.i === 4 && tb.j === ROWS - 1) || tubes[0];
  lbl17.position.set(tW.x, H + 1.6, tW.z);
  on(t => { vis(lbl17, t, T0(8) + 0.9, T0(9)); if (lbl17.visible) pop(lbl17, t, T0(8) + 0.9); });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const gp = GW.position;
  dir.add({ t0: 0, from: { pos: [150, 3.2, 47], look: [118, 3.5, 40] }, to: { pos: [42, 9, 48], look: [0, 16, 10] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [-38, 6, 66], look: [0, 15, 18] }, to: { pos: [14, 5, 52], look: [0, 16, 18] }, drift: 0.2 })
    .add({ t0: tGus2, from: { pos: [12, 25, 40], look: [F2.x, F2.y + F2.h - 1, SD / 2] }, to: { pos: [2, 22, 31], look: [F2.x, F2.y + F2.h - 1, SD / 2] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 62, radius2: 40, height: 44, height2: 26, a0: 1.0, a1: -0.6, lookY: 14 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [72, 28, 58], look: [0, 20, 0] }, to: { pos: [36, 20, 34], look: [0, 25, 0] }, drift: 0.6 })
    .add({ t0: T0(5), from: { pos: [30, 36, 34], look: [0, 6, 0] }, to: { pos: [9, 17, 13], look: [-2, 7, -1] }, push: 0.04, drift: 0.6 })
    .add({ t0: T0(6), from: { pos: [8, H + 22, 22], look: [0, H + 13, 0] }, to: { pos: [52, 40, 56], look: [0, 16, 0] }, push: 0.04, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [tW.x + 15, H + 11, tW.z + 17], look: [tW.x, H, tW.z] }, to: { pos: [tW.x + 3.4, H + 2.6, tW.z + 4.4], look: [tW.x, H - 0.5, tW.z] }, push: 0, drift: 0.7 })
    .add({ t0: T0(9), from: { pos: [42, H + 26, 38], look: [0, H - 6, 0] }, to: { pos: [17, H + 8, 25], look: [0, 12, 0] }, push: 0.05, drift: 0.6 })
    .add({ t0: T0(11), from: { pos: [-12, H + 26, 15], look: [0, 14, 0] }, to: { pos: [-5, H + 14, 8], look: [0, 8, -1] }, push: 0, drift: 0.45 })
    .add({ t0: T0(12), from: { pos: [5, H + 32, 16], look: [0, H - 4, 0] }, to: { pos: [2.5, 9, 3.5], look: [-2, H, -3] }, ease: ease.inOut, push: 0, drift: 0.4 })
    .add({ t0: T0(14), from: { pos: [30, 41, 6], look: [0, 44, -20] }, to: { pos: [12, 46, -5], look: [0, 45, -20] }, drift: 0.25 })
    .add({ t0: T0(15), from: { pos: [gp.x + 10, gp.y + 3, gp.z + 17], look: [gp.x - 1, gp.y, gp.z] }, to: { pos: [gp.x + 5, gp.y + 1.5, gp.z + 9.5], look: [gp.x - 1.5, gp.y - 0.5, gp.z] }, push: 0, drift: 0.2 })
    .add({ t0: T0(16), orbit: { center: [0, 0, -12], radius: 62, radius2: 46, height: 18, height2: 46, a0: 1.35, a1: -0.25, lookY: 40 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [-72, 5, 112], look: [0, 42, -15] }, to: { pos: [-22, 14, 80], look: [0, 46, -15] }, drift: 0.45 })
    .add({ t0: T0(18), from: { pos: [-105, 14, 110], look: [0, 50, -15] }, to: { pos: [-48, 38, 58], look: [0, 54, -15] }, drift: 0.55 })
    .add({ t0: T0(19), orbit: { center: [3, TW.h, -21.2], radius: 14, radius2: 7, height: 7, height2: 2.5, a0: 0.0, a1: 2.0, lookY: 1.4 }, push: 0 });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), at(/^42/), at(/^80/), at(/^17/), at(/kilomet/i), T0(15) + 1.7, at(/^1924/), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0, 1, 2, 3, 4].forEach(n => sfx.push({ t: T0(1) + 0.3 + n * 0.45, type: 'pop' }));
  [T0(3) + 0.4, T0(4) + 2.4, T0(4) + 3.6, T0(5) + 0.9, T0(10) + 2.2, T0(16) + 0.8, T0(17) + 0.3, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }, { t: T0(8) + 0.9, type: 'ding' }, { t: T0(11) + 0.4, type: 'ding' }, { t: T0(15) + 1.7, type: 'thud' }, { t: T0(19) + 0.9, type: 'pop' });

  // close-shot clearance checks (logged)
  {
    scene.updateMatrixWorld(true);
    const occ = []; [ringM, tower, tileM].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
    const chk = (name, from, to) => { if (!kit.isClear(occ, from, to, 0.5)) console.error(`zeitz: shot ${name} may be blocked`); };
    chk('S15 start', [gp.x + 10, gp.y + 3, gp.z + 17], [gp.x, gp.y, gp.z + 1]);
    chk('S15 end', [gp.x + 5, gp.y + 1.5, gp.z + 9.5], [gp.x, gp.y, gp.z + 1]);
    chk('S8', [tW.x + 9, H + 7, tW.z + 11], [tW.x, H, tW.z]);
  }
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.log(`zeitz: ${tubes.length} tubes, ${removed.flat().filter(Boolean).length} rings carved, ${rims.length} rims, ${caps.length} caps, ${pillows.length} pillows`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
