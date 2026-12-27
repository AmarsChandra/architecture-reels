// Strépy-Thieu boat lift — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, overlayGuard, aimAt, barge, caisson } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- layout (metres) ----------------
  const H = 73.15;                 // height difference between the two reaches
  const CW = 22;                   // half width of the canal strip (z)
  const TX = 67;                   // tower half length (x)
  const RIDGE = 200;               // x where the high plateau starts
  const ZA = 11, ZB = -11;         // caisson bay centres (z)
  const TOP = 118;                 // pulley axis height
  const GX = [-49, -35, -21, -7, 7, 21, 35, 49];   // 8 cable groups / counterweights per caisson

  // ---------------- terrain ----------------
  kit.water(scene, [3600, 3600], [0, 0, 0]);
  const G0 = 0x9ccf7a, G1 = 0xa9d486;
  kit.box(scene, [3600, 2, 1800 - CW], G0, [0, 0, CW + (1800 - CW) / 2]);
  kit.box(scene, [3600, 2, 1800 - CW], G0, [0, 0, -CW - (1800 - CW) / 2]);
  kit.box(scene, [RIDGE - TX, 2, 2 * CW], G0, [(TX + RIDGE) / 2, 0, 0]);
  // towpaths along the low canal
  kit.box(scene, [1400, 0.3, 5], 0xd8ccb2, [-700, 2, CW + 3]);
  kit.box(scene, [1400, 0.3, 5], 0xd8ccb2, [-700, 2, -CW - 3]);
  kit.box(scene, [1600, 0.3, 8], 0x6b6f75, [-400, 2, CW + 14]);         // bank road
  // high plateau (the upper reach)
  const plat = new THREE.Group(); scene.add(plat);
  kit.box(plat, [1400, 75.5, 1800], G1, [RIDGE + 700, 0, CW + 900]);
  kit.box(plat, [1400, 75.5, 1800], G1, [RIDGE + 700, 0, -CW - 900]);
  kit.box(plat, [1400, 73, 2 * CW], 0x8f8f86, [RIDGE + 700, 0, 0]);
  kit.water(plat, [1400, 2 * CW], [RIDGE + 700, H, 0]);
  kit.box(plat, [3, 1, 2 * CW + 6], 0x6b6f75, [RIDGE + 2, H + 2.4, 0]);
  // ridge face texture: terraces of darker green

  // terraced ridge face beside the canal strip, with trees on each terrace
  for (let k = 0; k < 5; k++) for (const s of [1, -1]) {
    const h = 75.5 - 14 * (k + 1), x0 = RIDGE - 14 * (k + 1);
    kit.box(plat, [14, h, 1800 - CW], k % 2 ? 0x97c776 : 0x8fbf6e, [x0 + 7, 0, s * (CW + (1800 - CW) / 2)]);
    for (let n = 0; n < 26; n++) kit.tree(plat, [x0 + 2 + rng(k * 7 + n)() * 10, h, s * (CW + 12 + n * 9 + rng(n + 3)() * 6)], 1.4 + (n % 3) * 0.4);
  }
  kit.box(plat, [2, 73, 2 * CW], 0xd9d4cb, [RIDGE + 1, 0, 0]);
  // town on the north bank + a few on the plateau
  kit.city(scene, [-760, 70, -300, 420], { seed: 21, minH: 6, maxH: 22, cell: 20, fill: 0.75 });
  kit.city(scene, [-260, 300, 160, 520], { seed: 4, minH: 6, maxH: 16, cell: 22, fill: 0.6 });
  const pc = kit.city(scene, [320, 90, 700, 380], { seed: 9, minH: 6, maxH: 14, cell: 24, fill: 0.6 }); pc.position.y = 75.5;
  // trees: banks of the low canal, south fields, plateau edge
  const rT = rng(7);
  for (let i = 0; i < 150; i++) { const x = -900 + rT() * 960; kit.tree(scene, [x, 2, (rT() < 0.5 ? 1 : -1) * (CW + 8 + rT() * 6)], 1.3 + rT() * 0.9); }
  for (let i = 0; i < 160; i++) kit.tree(scene, [-700 + rT() * 1000, 2, -60 - rT() * 400], 1.4 + rT() * 1.2);
  for (let i = 0; i < 90; i++) kit.tree(scene, [RIDGE + 20 + rT() * 500, 75.5, (rT() < 0.5 ? 1 : -1) * (CW + 10 + rT() * 200)], 1.5 + rT());
  for (let i = 0; i < 60; i++) kit.tree(scene, [-300 + rT() * 260, 2, 60 + rT() * 200], 1.3 + rT());
  for (let i = 0; i < 140; i++) kit.tree(scene, [-60 + rT() * 320, 2, 50 + rT() * 260], 1.4 + rT() * 1.2);
  for (let i = 0; i < 90; i++) kit.tree(scene, [-500 + rT() * 700, 2, -40 - rT() * 120], 1.4 + rT());
  // lamp posts and bollards along both towpaths (close detail for the low tracking shot)
  const posts = [];
  for (let x = -900; x < -70; x += 11) for (const s of [1, -1]) {
    posts.push({ p: [x, 4.8, s * (CW + 0.9)], s: [0.3, 5.6, 0.3], c: 0x2d3a46 });
    posts.push({ p: [x, 7.5, s * (CW + 0.3)], s: [0.4, 0.3, 1.5], c: 0x2d3a46 });
    posts.push({ p: [x + 5.5, 2.4, s * (CW + 0.5)], s: [0.6, 0.8, 0.6], c: 0xf2b632 });
  }
  instBoxes(scene, kit.mat(0xffffff), posts);
  // walkers on the towpaths, cars on the bank road
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 2.3, 0]), z: (n % 2 ? 1 : -1) * (CW + 2 + (n % 3)), x0: -600 + n * 17, v: (n % 3 ? 1.4 : -1.2) });
  on(t => walkers.forEach(w => { w.p.position.set(-700 + ((((w.x0 + 700) + w.v * t) % 760) + 760) % 760, 2.3 + Math.abs(Math.sin(t * 8 + w.x0)) * 0.08, w.z); }));
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 2.3, 0], P.cars[n % P.cars.length], n % 2 ? 0 : Math.PI), z: CW + 14 + (n % 2 ? -2 : 2), x0: n * 70, v: (n % 2 ? 13 : -11) });
  on(t => cars.forEach(c => c.c.position.set(-1000 + ((((c.x0 + c.v * t) % 1150) + 1150) % 1150), 2.3, c.z)));
  // moored and passing small boats on the low canal
  const smallBoats = [];
  for (let n = 0; n < 4; n++) {
    const b = barge(kit, scene, { len: 34, hull: [0x7a3b2e, 0x2e5d4f, 0x3a3f47, 0x5a4a8a][n], seed: n }); b.scale.setScalar(0.9);
    smallBoats.push({ b, x0: -880 + n * 140, z: n % 2 ? -12 : 12, v: n % 2 ? 2.4 : 0 });
  }

  // ---------------- the naive version: a flight of locks up the slope ----------------
  const NL = 4, LX0 = -120, LLEN = (RIDGE - LX0) / NL, LW = 2 * CW;
  const stairs = new THREE.Group(); scene.add(stairs);
  const lvl = k => (k < 0 ? 0 : H * (k + 1) / NL);
  const locks = [];
  const waterMat = kit.mat(0x5fa7c9, { roughness: 0.3, metalness: 0.1 });
  for (let k = 0; k < NL; k++) {
    const xa = LX0 + k * LLEN, xb = xa + LLEN, xc = (xa + xb) / 2, hi = lvl(k), lo = lvl(k - 1);
    const floorY = Math.max(0.1, lo - 4.5);
    kit.box(stairs, [LLEN, floorY, LW - 4], 0xb9b1a2, [xc, 0, 0]);
    for (const s of [1, -1]) {
      kit.box(stairs, [LLEN, hi + 1.8, 3], 0xd9d4cb, [xc, 0, s * (CW - 1.5)]);
      kit.box(stairs, [LLEN, 0.5, 3.4], 0x9a958c, [xc, hi + 1.8, s * (CW - 1.5)]);
      for (let x = xa + 4; x < xb; x += 6) kit.box(stairs, [0.5, hi + 1.8, 0.6], 0xc3bdb2, [x, 0, s * CW]);
    }
    const w = kit.box(stairs, [LLEN - 2, 1, LW - 6], 0, [xc, 0, 0], { material: waterMat });
    const gate = new THREE.Group(); gate.position.set(xa + 1, 0, 0); stairs.add(gate);
    kit.box(gate, [1.0, hi + 1.2 - floorY, LW - 6], 0xa07850, [0, floorY, 0]);
    kit.box(gate, [1.6, 0.6, LW - 6], 0x222222, [0, hi + 1.2, 0]);
    // cascade sheet that pours down the lower gate when the chamber empties
    const fall = kit.box(stairs, [2.5, 1, LW - 10], 0, [xa - 1.6, 0, 0], { material: kit.mat(0xa9dcef, { transparent: true, opacity: 0.85, roughness: 0.2 }) });
    const foam = kit.box(stairs, [8, 0.8, LW - 8], 0xf4fbff, [xa - 4, 0, 0]);
    locks.push({ xa, xb, xc, hi, lo, floorY, w, gate, fall, foam });
  }
  // the climbing barge (lock-sized) and the queue waiting below
  const lockBarge = barge(kit, scene, { len: 64, hull: 0x2f3e52 });
  const queue = [];
  for (let n = 0; n < 5; n++) queue.push(barge(kit, scene, { len: 60, hull: [0x7a3b2e, 0x2e5d4f, 0x3a3f47, 0x5a4a8a, 0x8a6a2e][n] }));
  const dimRod = kit.rod(scene, [RIDGE - 8, 2, CW + 34], [RIDGE - 8, H + 2.4, CW + 34], 0.9, 0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimCapA = kit.box(scene, [10, 1, 1], 0xff6b3d, [RIDGE - 8, 1.6, CW + 34]);
  const dimCapB = kit.box(scene, [10, 1, 1], 0xff6b3d, [RIDGE - 8, H + 2, CW + 34]);

  // ---------------- the lift: tower, two caissons, cables, pulleys, counterweights ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const conc = 0xd9d4cb, concD = 0xc6c0b5;
  const pillarX = [-64, 0, 64], pillarZ = [-22, 0, 22];
  const slits = [];
  for (const x of pillarX) for (const z of pillarZ) {
    kit.box(tower, [6, 132, 6], conc, [x, 0, z]);
    for (let y = 8; y < 128; y += 7) for (const s of [1, -1]) slits.push({ p: [x + s * 1.6, y, z + (z >= 0 ? 3.05 : -3.05)], s: [0.9, 3, 0.15] });
  }
  instBoxes(tower, kit.mat(0x5b6670, { roughness: 0.4 }), slits, false);
  const beams = [];
  for (const y of [46, 90]) for (const z of [-22, 22]) beams.push({ p: [0, y, z], s: [134, 1.8, 1.6] });
  for (let y = 24; y < 118; y += 22) for (const x of [-64, 64]) beams.push({ p: [x, y, 0], s: [1.6, 1.8, 44] });
  instBoxes(tower, kit.mat(concD), beams);
  // machine hall roof on the pillars + walkway deck under the pulleys
  kit.box(tower, [140, 3, 64], 0xe9e5dc, [0, 132, 0]);
  kit.box(tower, [140, 1.2, 64.4], 0x7c95a6, [0, 131.2, 0]);
  for (const s of [1, -1]) kit.box(tower, [136, 1, 5], 0x9aa1a8, [0, TOP - 7, s * 22]);
  // pulleys, shafts, motors (both bays) — pulleys spin with caisson travel
  const pulleys = { A: [], B: [] };
  const wheelGeo = new THREE.CylinderGeometry(4, 4, 1.6, 18); wheelGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(1.8, 7.6, 0.8);
  for (const [bay, zs] of [['A', 1], ['B', -1]]) {
    for (const x of GX) {
      const w = new THREE.Group(); w.position.set(x, TOP, zs * 22); tower.add(w);
      const m = new THREE.Mesh(wheelGeo, kit.mat(0x8e959c, { metalness: 0.3, roughness: 0.5 })); m.castShadow = true; w.add(m);
      for (let k = 0; k < 2; k++) { const sp = new THREE.Mesh(spokeGeo, kit.mat(0xe8402f)); sp.rotation.x = k * Math.PI / 2; w.add(sp); }
      pulleys[bay].push(w);
    }
    kit.rod(tower, [-60, TOP, zs * 22], [60, TOP, zs * 22], 0.6, 0x555b61, { shadow: true });
    for (const x of [-42, -14, 14, 42]) {
      kit.box(tower, [7, 4, 4], 0x3f7cc4, [x, TOP - 6.5, zs * 22]);
      kit.box(tower, [2.4, 2.4, 4.2], 0x2d3a46, [x + 4.6, TOP - 5.8, zs * 22]);
    }
  }
  // caissons
  const cA = caisson(kit, scene), cB = caisson(kit, scene);
  cA.g.position.set(0, 0, ZA); cB.g.position.set(0, 0, ZB);
  // the main barge, carried by caisson A from S7 on
  const mainBarge = barge(kit, scene, { len: 80, hull: 0x2f3e52 });
  // cables + counterweights
  const cableMat = kit.mat(0x2b2f33, { roughness: 0.5, metalness: 0.4 });
  const cwMat = kit.mat(0xb3aa9a, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0 });
  const rig = { A: [], B: [] };
  for (const [bay, zs] of [['A', 1], ['B', -1]]) for (const x of GX) {
    const up = [], dn = [];
    for (const dx of [-1.2, 1.2]) {
      up.push(kit.rod(scene, [x + dx, 0, zs * 18], [x + dx, 1, zs * 18], 0.32, 0, { material: cableMat }));
      dn.push(kit.rod(scene, [x + dx, 0, zs * 26], [x + dx, 1, zs * 26], 0.32, 0, { material: cableMat }));
    }
    const cw = new THREE.Group(); scene.add(cw);
    kit.box(cw, [8, 10, 3], 0, [0, 0, 0], { material: cwMat });
    kit.box(cw, [8.2, 0.6, 3.2], 0x6b6f75, [0, 10, 0]);
    kit.box(cw, [8.2, 0.4, 3.2], 0xf2b632, [0, 4.8, 0]);
    cw.position.set(x, 0, zs * 26);
    rig[bay].push({ x, up, dn, cw });
  }
  // aqueduct to the plateau (upper reach)
  const aq = new THREE.Group(); scene.add(aq);
  const AL = RIDGE - TX, AXc = (TX + RIDGE) / 2;
  kit.box(aq, [AL, 3, 2 * CW], 0xcfc9bd, [AXc, H - 7, 0]);
  for (const s of [1, -1]) {
    kit.box(aq, [AL, 11, 2], conc, [AXc, H - 7, s * (CW - 1)]);
    kit.box(aq, [AL, 1.1, 0.2], 0xe9e5dc, [AXc, H + 4, s * (CW - 0.2)]);
    for (let x = TX + 2; x < RIDGE; x += 3) kit.box(aq, [0.2, 1.1, 0.2], 0xe9e5dc, [x, H + 4, s * (CW - 0.2)]);
  }
  kit.box(aq, [AL, 6.5, 2 * CW - 4], 0, [AXc, H - 6.5, 0], { material: waterMat });
  for (let x = TX + 22; x < RIDGE - 5; x += 32) kit.box(aq, [8, H - 7, 30], concD, [x, 0, 0]);
  // visitors at the tower foot
  const visitors = kit.crowd(scene, 40, [-150, CW + 4, -110, CW + 9], 2.2, 13);

  // ---------------- balance-scale demo (north field) ----------------
  const DX = -230, DZ = 150, DY = 2, PS = 0.13, PX = 15;
  const demo = new THREE.Group(); demo.position.set(DX, DY, DZ); scene.add(demo);
  kit.box(demo, [80, 0.6, 34], 0xe9e2d4, [0, 0, 0]);
  for (let x = -38; x <= 38; x += 4) kit.box(demo, [0.3, 0.05, 34], 0xd2c9b8, [x, 0.6, 0]);
  kit.box(demo, [8, 2.4, 8], 0x6b6f75, [0, 0.6, 0]);
  kit.box(demo, [2, 17, 2], 0x3f4347, [0, 3, 0]);
  const pivot = new THREE.Group(); pivot.position.set(0, 20, 0); demo.add(pivot);
  kit.box(pivot, [36, 1.2, 1.5], 0xe8402f, [0, -0.6, 0]);
  kit.box(pivot, [2.4, 2.4, 2], 0x222222, [0, -1.2, 0]);
  const pointer = kit.box(pivot, [0.5, 4.5, 0.5], 0xffffff, [0, 0.6, 1.1]);
  kit.box(demo, [6, 0.5, 0.5], 0x222222, [0, 25.6, 1.1]);
  const pans = [];
  for (const s of [-1, 1]) {
    const hang = new THREE.Group(); pivot.add(hang); hang.position.set(s * PX, -0.6, 0);
    const pan = new THREE.Group(); hang.add(pan); pan.position.y = -12;
    kit.box(pan, [17, 0.6, 6], 0x9aa1a8, [0, -0.6, 0]);
    for (const [dx, dz] of [[-7.8, -2.6], [7.8, -2.6], [-7.8, 2.6], [7.8, 2.6]]) kit.rod(pan, [dx, 0, dz], [0, 12, 0], 0.1, 0x333333);
    const tub = caisson(kit, pan, { len: 118 }); tub.g.scale.setScalar(PS); tub.g.position.y = PS * 6.8;
    pans.push({ hang, pan, tub });
  }
  const miniBarge = barge(kit, pans[0].pan, { len: 80, hull: 0x2f3e52 }); miniBarge.scale.setScalar(PS);
  // displaced water: a block that lifts out of the loaded tub and parks in a glass tank
  const spill = kit.box(demo, [6.5, 1.0, 1.3], 0, [0, 0, 0], { material: kit.mat(0x6fc3e6, { transparent: true, opacity: 0.85, roughness: 0.2 }) });
  const JX = -34, JZ = 6;
  const jug = new THREE.Group(); demo.add(jug); jug.position.set(JX, 0.6, JZ);
  kit.box(jug, [9, 0.5, 3.4], 0x9aa1a8, [0, 0, 0]);
  for (const s of [1, -1]) { kit.box(jug, [9, 2.4, 0.3], 0xdfe8ee, [0, 0.5, s * 1.7], { transparent: true, opacity: 0.5 }); kit.box(jug, [0.3, 2.4, 3.4], 0xdfe8ee, [s * 4.5, 0.5, 0], { transparent: true, opacity: 0.5 }); }
  const demoCrowd = kit.crowd(demo, 26, [-34, 9, 34, 15], 0.3, 31);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;

  // ---------------- overlays (guarded out of the caption band) ----------------
  const guarded = [];
  const L = (text, pos, h, opts) => { const s = kit.label(scene, text, pos, h, opts); s.userData.anchor = V3(...pos); s.visible = false; guarded.push(s); return s; };
  const B = (text, pos, h) => { const s = kit.bubble(scene, text, pos, h); s.userData.anchor = V3(...pos); s.visible = false; guarded.push(s); return s; };
  const lbl73 = L('73 m', [RIDGE - 8, H * 0.55, CW + 40], 30, { color: '#ffd27a' });
  const lblOld = L('4 LIFTS + 2 LOCKS', [LX0 + 2 * LLEN, H + 30, 0], 22);
  const lbl16 = L('16 m each', [LX0 + 1.5 * LLEN, lvl(1) + 12, CW + 6], 13, { color: '#ffd27a' });
  const lbl8400 = L('8,400 t', [0, 0, ZA + 10], 5.5, { color: '#ffd27a' });
  const lblCW = L('8 × 800 t', [0, 0, ZA + 22], 7, { color: '#ffd27a' });
  const lblQ = B('Heavier?', [DX - PX, DY + 15, DZ + 2], 3.2);
  const lblEq = L('=', [DX, DY + 27, DZ + 2], 7);
  const lblBarge = L('1,350 t barge', [DX - PX, DY + 13, DZ + 2], 2.8, { color: '#ffd27a' });
  const lblWater = L('1,350 t water', [DX + JX, DY + 5, DZ + JZ], 2.8, { color: '#8fe3ff' });
  const lblGus = B('No wobble?!', [0, 0, 0], 2.4);
  const lbl7 = kit.label(scene, '≈ 7 MIN', [0, 0, 0], 2.0, { color: '#ffd27a' }); lbl7.userData.hud = [0, 0.62, 20]; lbl7.visible = false; guarded.unshift(lbl7);
  const lbl2002 = kit.label(scene, 'OPENED 2002', [0, 0, 0], 2.0, { color: '#ffd27a' }); lbl2002.userData.hud = [0, 0.62, 20]; lbl2002.visible = false; guarded.unshift(lbl2002);
  const title = kit.label(scene, 'STRÉPY-THIEU', [0, 0, 0], 2.3); title.userData.hud = [0, 0.72, 20]; title.visible = false; guarded.unshift(title);
  const sub = kit.label(scene, 'Boat lift · Belgium · 2002', [0, 0, 0], 1.15); sub.userData.hud = [0, 0.5, 20]; sub.visible = false; guarded.unshift(sub);
  const next = B('Next?', [0, 0, 0], 1.3);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  const gusAng = t => lerp(0.9, 0.1, clamp((t - T0(19)) / Math.max(0.5, timing.duration - T0(19))));
  // caisson heights (water surface) over time
  const yA = t => {
    if (t < T0(7) + 1.4) return 0;
    if (t < T0(11)) return lerp(0, 52, prog(t, T0(7) + 1.4, T0(11) - T0(7) - 1.4, ease.linear));
    if (t < T0(15)) return 52;
    if (t < T0(16)) return lerp(52, 62, prog(t, T0(15), D(15), ease.linear));
    if (t < T0(17)) return lerp(62, H, prog(t, T0(16), D(16) - 1.0, ease.out));
    if (t < T0(18)) return lerp(H, 22, prog(t, T0(17), D(17), ease.linear));
    return H;
  };
  const yB = t => {
    if (t < T0(17)) return 0;
    if (t < T0(18)) return lerp(0, 50, prog(t, T0(17), D(17), ease.linear));
    return lerp(30, 40, prog(t, T0(18), 6, ease.linear));
  };
  const setRig = (bay, yc) => {
    const ps = pulleys[bay], zs = bay === 'A' ? 1 : -1;
    rig[bay].forEach((r, n) => {
      const a = yc + 5.6, cwY = 80 - yc;
      r.up.forEach(c => { c.position.y = a; c.scale.y = TOP - a; });
      r.dn.forEach(c => { c.position.y = cwY + 10.6; c.scale.y = TOP - cwY - 10.6; });
      r.cw.position.y = cwY;
      ps[n].rotation.x = zs * yc / 4;
    });
  };

  // ---------------- timeline ----------------
  const bargeStart = -300;
  on(t => {
    const gold = prog(t, T0(18) - 0.2, 1.4);
    setGolden(gold);
    const inDemo = t >= T0(11) && t < T0(15);
    focusSun(inDemo ? DX : t < T0(5) ? -60 : 20, inDemo ? DZ : 0);

    smallBoats.forEach(s => s.b.position.set(s.x0 + s.v * t, 0, s.z));

    // --- S0..S4 the flight of locks ---
    const stairsOn = t >= T0(1) && t < T0(5) + 1.8;
    stairs.visible = stairsOn;
    const rise = prog(t, T0(1), 0.9, ease.out), sink = prog(t, T0(5), 1.6, ease.in);
    stairs.scale.y = Math.max(0.01, rise); stairs.position.y = -90 * sink;
    // which chamber is the climbing barge in: k(t) as a float, 0 -> NL
    const climbK = t < T0(1) ? -1 : lerp(-0.6, 2.2, prog(t, T0(1) + 0.5, D(1) - 0.3, ease.linear)) + (t > T0(2) ? lerp(0, 1.0, prog(t, T0(2), T1(4) - T0(2), ease.linear)) : 0);
    const kIn = Math.floor(climbK), frac = climbK - kIn;
    locks.forEach((lk, k) => {
      // water level: filled to hi once the barge has passed, rising while it is in, low before
      let wl;
      if (k < kIn) wl = lk.hi; else if (k === kIn) wl = lerp(lk.lo, lk.hi, clamp(frac * 1.6 - 0.3)); else wl = lk.lo;
      // during S3 the passed chambers drain again (each step dumps a chamber of water)
      const drain = t >= T0(3) && k < kIn ? prog(t, T0(3) + 0.3 * k, 3.0, ease.inOut) * (1 - prog(t, T0(4) + 1.5, 1.5)) : 0;
      wl = lerp(wl, lk.lo, drain);
      const h = Math.max(0.4, wl - lk.floorY); lk.w.scale.y = h; lk.w.position.y = lk.floorY + h / 2;
      lk.gate.position.y = k === kIn && frac < 0.25 ? -lk.hi - 3 : 0;
      const pour = drain > 0.02 && drain < 0.98 ? 1 : 0;
      lk.fall.visible = pour > 0 && stairsOn; lk.foam.visible = lk.fall.visible;
      if (pour) { const fh = Math.max(0.5, wl - lk.lo + 1); lk.fall.scale.y = fh; lk.fall.position.y = lk.lo - 0.5 + fh / 2; lk.foam.position.y = lk.lo - 0.2 + Math.sin(t * 20 + k) * 0.25; lk.foam.scale.x = 1 + 0.15 * Math.sin(t * 13 + k); }
    });
    // the barge: S0 sails the low canal, S1.. climbs the locks
    const ldOn = t < T0(5) + 0.3;
    lockBarge.visible = ldOn;
    if (ldOn) {
      if (climbK < 0) {
        const x = t < T0(1) ? lerp(bargeStart, LX0 - 45, prog(t, 0, T0(1) + 0.4, ease.linear)) : lerp(LX0 - 45, LX0 + LLEN / 2, clamp(climbK + 1));
        lockBarge.position.set(x, 0, t < T0(1) ? 6 : lerp(6, 0, clamp(climbK + 1))); lockBarge.rotation.y = 0;
      } else {
        const lk = locks[Math.min(NL - 1, kIn)];
        let wl = lk.lo + (lk.hi - lk.lo) * clamp(frac * 1.6 - 0.3);
        const x = lerp(lk.xa + LLEN / 2 - 4, lk.xb + 4, clamp((frac - 0.8) / 0.2)) ;
        lockBarge.position.set(x, kIn >= NL ? H : wl, 0);
      }
      lockBarge.position.y += stairs.position.y * (climbK >= 0 ? 1 : 0);
    }
    queue.forEach((q, n) => {
      q.visible = t >= T0(2) - 0.05 && t < T0(5) + 0.3;
      const arrive = prog(t, T0(2) + n * 0.7, 2.2, ease.out);
      q.position.set(LX0 - 40 - n * 68 - (1 - arrive) * 160, 0, n % 2 ? 7 : -7);
    });
    // dimension line: grows in the hook
    const dk = prog(t, 2.2, 1.4, ease.out);
    const dOn = t >= 2.2 && t < T0(1);
    [dimRod, dimCapA, dimCapB].forEach(o => (o.visible = dOn));
    if (dOn) { kit.growRod(dimRod, dk); dimCapB.position.y = 1.6 + (H + 0.8) * dk; }
    show(lbl73, t, 3.0, T0(1));
    show(lblOld, t, T0(4) + 0.6, T0(5));
    show(lbl16, t, T0(4) + 2.6, T0(5));

    // --- S5.. the tower ---
    const towerK = prog(t, T0(5) + 0.4, 1.8, ease.out);
    const towerOn = t >= T0(5) + 0.4 && !inDemo;
    tower.visible = towerOn; tower.scale.y = Math.max(0.01, towerK);
    aq.visible = towerOn; aq.scale.x = Math.max(0.01, prog(t, T0(5) + 1.2, 1.4, ease.out)); aq.position.x = AXc * (1 - aq.scale.x) * 0 + (TX - TX * aq.scale.x);
    const ya = yA(t), yb = yB(t);
    const shake = t >= T0(8) && t < T0(9) ? Math.sin(t * 38) * 0.35 * (1 - prog(t, T0(8) + 2.5, 1.2)) : 0;
    cA.g.position.y = ya + shake; cB.g.position.y = yb;
    [cA.g, cB.g].forEach(g => (g.visible = towerOn && towerK > 0.6));
    setRig('A', ya); setRig('B', yb);
    [...rig.A, ...rig.B].forEach(r => { const v = towerOn && towerK > 0.8; r.cw.visible = v; r.up.forEach(c => (c.visible = v)); r.dn.forEach(c => (c.visible = v)); });
    cwMat.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.35 * (0.5 + 0.5 * Math.sin(t * 6)) : 0;
    // gates: west gate (lower canal side) open while the barge sails in; east gate opens at the top
    cA.gates[1].position.y = t >= T0(6) - 0.2 && t < T0(7) + 1.2 ? -11 * prog(t, T0(6) - 0.2, 0.4) * (1 - prog(t, T0(7) + 0.8, 0.4)) : 0;
    cA.gates[0].position.y = t >= T0(16) + 4.2 && t < T0(17) ? -11 * prog(t, T0(16) + 4.2, 0.6) : 0;
    // main barge
    const mbOn = towerOn && t >= T0(6) - 0.3;
    mainBarge.visible = mbOn;
    if (mbOn) {
      const sail = prog(t, T0(6) - 0.3, 2.4, ease.out);
      const xIn = lerp(-125, 0, sail);
      const xOut = t >= T0(16) + 4.6 && t < T0(17) ? lerp(0, 30, prog(t, T0(16) + 4.6, 2, ease.in)) : 0;
      if (t >= T0(17)) mainBarge.position.set(130 + (t - T0(17)) * 3, H, 0);
      else mainBarge.position.set(xIn + xOut, ya + shake, ZA);
    }
    visitors.forEach((p, n) => { p.position.y = 2.2 + Math.abs(Math.sin(t * 7 + n)) * 0.1; p.rotation.y = Math.sin(t + n) * 0.5; });
    lbl8400.userData.anchor.set(30, ya + 14, ZA + 8); show(lbl8400, t, T0(8) + 1.2, T0(9));
    lblCW.userData.anchor.set(-21, 80 - ya + 18, ZA + 22); show(lblCW, t, T0(10) + 2.6, T0(11));
    show(lbl7, t, T0(16) + 2.6, T0(17));
    show(lbl2002, t, T0(17) + 2.2, T0(18));

    // --- S11..S14 the balance scale ---
    demo.visible = inDemo;
    if (inDemo) {
      const drop = prog(t, T0(12), 2.0, ease.inOut);
      const pan0 = pans[0].pan;
      miniBarge.position.set(0, lerp(6, 0, drop) + PS * 6.8, 0);
      miniBarge.visible = true;
      // beam: tiny wobble while the barge settles, then dead level
      const wob = t < T0(13) + 2.5 ? Math.sin((t - T0(12)) * 9) * 0.02 * Math.max(0, 1 - Math.abs(t - T0(12) - 1.6) / 1.4) : 0;
      pivot.rotation.z = wob;
      pans.forEach(p => (p.hang.rotation.z = -pivot.rotation.z));
      // spilled water rises out of the loaded tub and slides into the jug
      const sp = prog(t, T0(13) + 0.4, 2.4, ease.inOut);
      spill.visible = t >= T0(13) + 0.4;
      const pw = new THREE.Vector3(); pan0.getWorldPosition(pw); demo.worldToLocal(pw);
      const a = pw.clone().add(V3(0, 0.5, 0)), bJ = V3(JX, 1.2, JZ);
      const mid = sp < 0.5 ? a.clone().lerp(a.clone().add(V3(0, 5, 3)), sp * 2) : a.clone().add(V3(0, 5, 3)).lerp(bJ, (sp - 0.5) * 2);
      spill.position.copy(mid);
      demoCrowd.forEach((p, n) => (p.position.y = 0.3 + (t > T0(13) + 2 ? Math.abs(Math.sin(t * 9 + n)) * 0.35 : 0)));
    }
    show(lblQ, t, T0(11) + 0.4, T0(12));
    show(lblEq, t, T0(13) + 2.6, T0(15));
    show(lblBarge, t, T0(14) + 0.5, T0(15));
    show(lblWater, t, T0(14) + 1.6, T0(15));

    // --- Gus ---
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const k = prog(t, T0(15), 1.5, ease.out);
      const p = mainBarge.position, sx = p.x - 40 + 4;
      gus.position.set(sx + lerp(-26, 0, k), p.y + 4.5 + lerp(16, 0, k), p.z + lerp(18, 0, k));
      gus.rotation.y = -0.9 + (k > 0.98 ? Math.sin(t * 3) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
      // puff up and bounce as if trying to make it heavier
      const bounce = k > 0.98 ? Math.abs(Math.sin((t - T0(15)) * 7)) * 0.35 : 0; gus.position.y += bounce;
      lblGus.userData.anchor.set(sx - 1.5, p.y + 7.6, p.z - 0.5);
    } else if (t >= T0(18) + 0.6) {
      gOn = true; const k = prog(t, T0(18) + 0.6, 1.6, ease.out);
      const gp = V3(96, H + 5.1, CW - 0.2);
      gus.position.set(gp.x + lerp(-30, 0, k), gp.y + lerp(14, 0, k), gp.z + lerp(-16, 0, k));
      gus.rotation.y = Math.PI / 2 - gusAng(t) + 0.35 + (k > 0.98 ? Math.sin(t * 2.2) * 0.12 : 0); gus.userData.flap(t, k < 0.98);
      next.userData.anchor.set(gp.x - 2.0, gp.y + 1.5, gp.z);
    }
    gus.visible = gOn;
    show(lblGus, t, T0(15) + 1.8, T0(16));
    show(title, t, T0(18) + 0.5, T0(19));
    show(sub, t, T0(18) + 1.0, T0(19));
    show(next, t, T0(19) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast low track past the barge, then rise to see the ridge and the 73 m line
  dir.follow(0, (t, u) => {
    const bx = lerp(bargeStart, LX0 - 45, prog(t, 0, T0(1) + 0.4, ease.linear));
    const k = prog(t, 2.3, 2.9, ease.inOut);
    const pos = [lerp(bx + lerp(-75, 55, u), -130, k), lerp(17, 48, k), lerp(36, 120, k)];
    const look = [lerp(bx + lerp(-40, 75, u), 175, k), lerp(0, 42, k), lerp(0, 10, k)];
    return { pos, look };
  });
  // S1: flight of locks rises; follow the climbing barge from above the south bank
  dir.follow(T0(1), (t, u) => {
    const b = lockBarge.position;
    return { pos: [b.x - 50 + 40 * u, b.y + 95 - 10 * u, 62 - 10 * u], look: [b.x + 18, b.y, 0] };
  });
  // S2-S3: the gates and the queue, then up along the cascades
  dir.add({ t0: T0(2), from: { pos: [LX0 - 110, 42, 76], look: [LX0 - 20, 4, 0] }, to: { pos: [LX0 + 20, lvl(1) + 48, 96], look: [LX0 + LLEN, lvl(0), 0] }, push: 0.05, drift: 0.15 });
  // S4: the old canal, wide over the flight
  dir.add({ t0: T0(4), from: { pos: [LX0 - 90, 110, 235], look: [LX0 + 2 * LLEN, 30, 0] }, to: { pos: [LX0 + 150, 100, 215], look: [LX0 + 2 * LLEN, 30, 0] }, push: 0.06, drift: 0.1 });
  // S5: stairs sink, tower rises
  dir.add({ t0: T0(5), from: { pos: [-200, 70, 175], look: [0, 18, 0] }, to: { pos: [-160, 95, 155], look: [20, 70, 0] }, push: 0.05, drift: 0.15 });
  // S6: close on the open gate at the bottom, barge nosing in
  dir.add({ t0: T0(6), from: { pos: [-100, 14, 46], look: [-62, 2, ZA] }, to: { pos: [-86, 11, 40], look: [-50, 2, ZA] }, push: 0.02, drift: 0.2 });
  // S7: rising with the tub
  dir.follow(T0(7), (t, u) => { const y = yA(t); return { pos: [-62 + 30 * u, y + 34 + 4 * u, 74 - 10 * u], look: [-8, y, ZA] }; });
  // S8: side view of the heavy tub
  dir.follow(T0(8), (t, u) => { const y = yA(t); return { pos: [50 - 14 * u, y + 9 + 4 * u, 60 - 4 * u], look: [30 - 8 * u, y + 3, ZA] }; });
  // S9: the pulleys at the top
  dir.add({ t0: T0(9), from: { pos: [-62, TOP + 8, 56], look: [-30, TOP, 22] }, to: { pos: [-46, TOP + 3, 50], look: [-16, TOP - 2, 22] }, push: 0, drift: 0.1 });
  // S10: down the cables to the counterweights
  dir.follow(T0(10), (t, u) => { const y = yA(t); const cwY = 80 - y; const ly = lerp(TOP - 6, cwY + 6, ease.inOut(u)); return { pos: [-72 + 28 * u, ly + 12, 76 - 8 * u], look: [-22, ly, 22] }; });
  // S11: the balance scale + question
  dir.add({ t0: T0(11), from: { pos: [DX + 10, DY + 34, DZ + 50], look: [DX, DY + 9, DZ] }, to: { pos: [DX - 8, DY + 32, DZ + 47], look: [DX, DY + 9, DZ] }, push: 0.04, drift: 0.1 });
  // S12-S13: close on the loaded tub from above, then across to the level beam
  dir.add({ t0: T0(12), from: { pos: [DX - PX - 14, DY + 19, DZ + 16], look: [DX - PX, DY + 8, DZ] }, to: { pos: [DX + 2, DY + 36, DZ + 46], look: [DX, DY + 9, DZ] }, push: 0.04, drift: 0.1 });
  // S14: the two 1,350 t labels
  dir.add({ t0: T0(14), from: { pos: [DX - 6, DY + 18, DZ + 24], look: [DX - 24, DY + 7, DZ + 2] }, to: { pos: [DX - 40, DY + 16, DZ + 24], look: [DX - 24, DY + 7, DZ + 2] }, push: 0.05, drift: 0.1 });
  // S15: Gus lands on the barge
  dir.follow(T0(15), (t, u) => { const p = mainBarge.position, sx = p.x - 36; return { pos: [-63 + 13 * u, p.y + 12 - 5 * u, p.z + 5 - 8 * u], look: [sx, p.y + 4.6, p.z] }; });
  // S16: across the winch deck
  dir.add({ t0: T0(16), from: { pos: [-82, TOP + 6, 50], look: [-30, TOP - 2, 20] }, to: { pos: [26, TOP, 48], look: [58, TOP - 6, 16] }, push: 0, drift: 0.05 });
  // S17: both tubs passing
  dir.add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 125, radius2: 100, height: 70, height2: 44, a0: -0.95, a1: 0.2, lookY: 42 }, push: 0 });
  // S18: golden reveal
  dir.add({ t0: T0(18), from: { pos: [-270, 45, 240], look: [20, 60, 0] }, to: { pos: [-160, 75, 160], look: [40, 66, 0] }, ease: ease.inOut, push: 0.06, drift: 0.1 });
  // S19: push in toward Gus on the aqueduct parapet, Gus low in frame
  dir.follow(T0(19), (t, u) => {
    const g = gus.position, d = lerp(12, 6.5, ease.inOut(u));
    const ang = gusAng(t);
    const pos = [g.x + Math.sin(ang) * d, g.y + lerp(8.5, 5.5, u), g.z - Math.cos(ang) * d];
    return { pos, look: aimAt(pos, [g.x, g.y + 0.9, g.z], -0.22, -0.42) };
  });

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(9), T0(12), at(/^73/), at(/^16/), at(/^8,?400|^8$/), at(/^800/), at(/^1,?350|^1$/), at(/^2002/), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  const guard = overlayGuard(camera, guarded);
  dir.after.push(guard);

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [3.0, T0(4) + 0.6, T0(8) + 1.2, T0(10) + 2.6, T0(13) + 2.6, T0(14) + 0.5, T0(14) + 1.6, T0(16) + 2.6, T0(17) + 2.2, T0(18) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 2.2, type: 'thud' }, { t: T0(7) + 1.4, type: 'thud' }, { t: T0(13) + 2.6, type: 'ding' }, { t: T0(15) + 1.5, type: 'pop' }, { t: T0(16) + 4.2, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
