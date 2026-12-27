// Hawa Mahal (Jaipur) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, inst, jaliTexture, house, autoRickshaw, motorbike, local, elephant, arrow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const TURBANS = [0xe8762e, 0xd8362f, 0xf2c14e, 0xe85a9c, 0x3f7fd6, 0xffffff];
  const FZ = -9;                                     // world z of the facade front (street runs along x)
  const ST = 3.0;                                    // storey height
  const BEIGE = new THREE.Color(0xe2c19c), PINKC = new THREE.Color(0xe79079);

  // ---------------- ground, street, pit ----------------
  const sand = 0xe6d3b3;
  kit.plane(scene, [1200, 600], sand, [0, 0, FZ - 300]);                 // behind the facade line
  kit.plane(scene, [1200, 600], sand, [0, 0, -6 + 300]);                 // street side
  kit.plane(scene, [576, 3], sand, [-24 - 288, 0, -7.5]);               // sidewalk strip west of the pit
  kit.plane(scene, [576, 3], sand, [24 + 288, 0, -7.5]);                // east of the pit
  kit.box(scene, [600, 0.04, 12], 0x6b6560, [0, 0, 0]);                  // asphalt
  for (let x = -290; x < 290; x += 8) kit.box(scene, [3.5, 0.05, 0.25], 0xf3efe6, [x, 0, 0]);
  kit.box(scene, [600, 0.15, 3], 0xd8c6a6, [0, 0, 7.5]);                // south sidewalk
  kit.box(scene, [552, 0.15, 3], 0xd8c6a6, [-24 - 276, 0, -7.5]);
  kit.box(scene, [552, 0.15, 3], 0xd8c6a6, [24 + 276, 0, -7.5]);
  // pit under the sidewalk in front of the facade (revealed in S13)
  const soil = 0x9a6a45, soilDark = 0x7d5434;
  kit.box(scene, [48, 5, 11], soil, [0, -5, FZ - 5.5]);                 // soil section under the facade (face at z = FZ)
  kit.box(scene, [48, 0.3, 3.2], soilDark, [0, -5.2, -7.5]);           // pit floor
  kit.box(scene, [48, 5, 2], soil, [0, -5, -5]);                        // street-side pit wall
  kit.box(scene, [2, 5, 7], soil, [-25, -5, -7.5]); kit.box(scene, [2, 5, 7], soil, [25, -5, -7.5]);
  for (let i = 0; i < 9; i++) kit.box(scene, [48, 0.08, 0.05], 0x6e4a2e, [0, -4.6 + i * 0.5, FZ + 0.03]);   // strata lines
  const lid = kit.box(scene, [48, 0.15, 3], 0xd8c6a6, [0, 0, -7.5]);

  // ---------------- Jaipur street: houses (materials shift beige -> pink in S16) ----------------
  const houseBeige = [0xe8d6bc, 0xdcc6a6, 0xeadfcb, 0xd9c2a0].map(c => new THREE.Color(c));
  const housePink = [0xe3a07f, 0xd98c6c, 0xe8b08f, 0xdc9575].map(c => new THREE.Color(c));
  const houseMats = houseBeige.map(c => kit.mat(c.getHex(), { unique: true }));
  const trimMatCity = kit.mat(0xf6ecdc, { unique: true });
  const rH = rng(21);
  const housesN = [], housesS = [];
  for (const side of [-1, 1]) {
    for (let x = side > 0 ? 27 : -27; Math.abs(x) < 260;) {
      const w = 6 + rH() * 5, h = 7 + rH() * 7, cx = x + side * w / 2;
      housesN.push(house(kit, scene, [cx, FZ - 5], w - 0.3, 10, h, houseMats[Math.floor(rH() * 4)], trimMatCity, 0));
      x += side * w;
    }
  }
  for (let x = -260; x < 260;) {
    const w = 6 + rH() * 5, h = 7 + rH() * 8;
    if (x > 52 || x + w < -52) housesS.push(house(kit, scene, [x + w / 2, 14], w - 0.3, 10, h, houseMats[Math.floor(rH() * 4)], trimMatCity, Math.PI));
    x += w;
  }
  // open square opposite the facade: market stalls, trees, a back row of houses
  for (let x = -50; x < 50;) { const w = 7 + rH() * 4, h = 8 + rH() * 6; housesS.push(house(kit, scene, [x + w / 2, 58], w - 0.3, 10, h, houseMats[Math.floor(rH() * 4)], trimMatCity, Math.PI)); x += w; }
  const stallSpots = [];
  for (const sx of [-1, 1]) for (let i = 0; i < 6; i++) stallSpots.push([sx * (29 + (i % 3) * 6), 15 + Math.floor(i / 3) * 7]);
  for (let i = 0; i < 6; i++) stallSpots.push([-15 + i * 6, 37 + (i % 2) * 5]);
  stallSpots.forEach(([x, z], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [3.6, 1.0, 2.2], 0x9a6a45, [0, 0, 0]);
    for (const [dx, dz] of [[1.7, 1], [-1.7, 1], [1.7, -1], [-1.7, -1]]) kit.box(g, [0.12, 2.8, 0.12], 0x5a3a2c, [dx, 0, dz]);
    kit.box(g, [4.2, 0.15, 2.8], TURBANS[i % 6], [0, 2.8, 0]);
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), kit.mat([0xff9f1c, 0xe8402f, 0x7cc95a, 0xf2c14e][(k + i) % 4])); m.position.set(-1.2 + k * 0.8, 1.2, 0.5); g.add(m); }
    kit.person(g, [0, 0, -1.6]);
  });
  for (let i = 0; i < 14; i++) kit.tree(scene, [-45 + i * 7, 0, 47 + (i % 3) * 2], 1.6 + (i % 2) * 0.4);
  const shoppers = kit.crowd(scene, 40, [-48, 24, 48, 44], 0, 12);
  on(t => shoppers.forEach((p, n) => { p.position.x += Math.sin(t * 0.8 + n) * 0.03; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08; }));
  kit.city(scene, [-260, -120, 260, -40], { seed: 4, minH: 6, maxH: 16, cell: 16, fill: 0.7 });
  kit.city(scene, [-260, 70, 260, 160], { seed: 9, minH: 6, maxH: 16, cell: 16, fill: 0.7 });
  // distant ridge with a fort line (Aravalli hills)
  for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(60 + (i % 3) * 20, 40 + (i % 4) * 12, 5), kit.mat(0xc9b08a)); m.position.set(-420 + i * 65, 10, -420); scene.add(m); }

  // bunting across the street (not in front of the facade)
  const flags = [];
  const flagGeo = new THREE.ConeGeometry(0.35, 0.8, 3); flagGeo.rotateX(Math.PI);
  for (let x = -170; x <= 170; x += 17) {
    if (Math.abs(x) < 34) continue;
    const a = V3(x, 7.5, -8.6), b = V3(x + 3, 7.5, 8.6);
    const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; const p = a.clone().lerp(b, u); p.y -= Math.sin(u * Math.PI) * 1.4; pts.push(p); }
    for (let k = 0; k < 16; k++) kit.rod(scene, pts[k].toArray(), pts[k + 1].toArray(), 0.03, 0x333333);
    for (let k = 1; k < 16; k++) { const f = new THREE.Mesh(flagGeo, kit.mat(TURBANS[(k + x) % 6 < 0 ? 0 : (k + Math.abs(x)) % 6])); f.position.copy(pts[k]).add(V3(0, -0.4, 0)); f.userData.ph = k + x; scene.add(f); flags.push(f); }
  }
  on(t => flags.forEach(f => { f.rotation.x = Math.sin(t * 6 + f.userData.ph) * 0.35; }));

  // kites
  const kites = [];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(); scene.add(g);
    const d = kit.box(g, [1.6, 1.6, 0.05], TURBANS[i % 6], [0, 0, 0], { center: true }); d.rotation.z = Math.PI / 4; d.castShadow = false;
    kit.rod(g, [0, -1.1, 0], [0.3, -4, 0], 0.03, 0xffffff);
    kites.push({ g, x0: -150 + i * 26, y0: 24 + (i * 7) % 18, z0: -30 + (i * 13) % 50, ph: i * 1.7 });
  }
  on(t => kites.forEach(k => { k.g.position.set(k.x0 + Math.sin(t * 0.4 + k.ph) * 6, k.y0 + Math.sin(t * 0.9 + k.ph) * 2, k.z0); k.g.rotation.z = Math.sin(t * 1.3 + k.ph) * 0.3; }));

  // traffic
  const veh = [];
  const lanes = [[-4.4, -1], [-2.1, -1], [2.1, 1], [4.4, 1]];
  for (let n = 0; n < 30; n++) {
    const [z, dir] = lanes[n % 4], type = n % 3;
    let g;
    if (type === 0) g = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    else if (type === 1) g = autoRickshaw(kit, scene);
    else g = motorbike(kit, scene, [0xd23c3c, 0x2b2b2b, 0x3f7fd6][n % 3]);
    veh.push({ g, z, dir, x0: (n * 61) % 440, v: 7 + (n % 5) * 1.6 });
  }
  // sidewalk walkers
  const walkers = [];
  const rW = rng(8);
  for (let n = 0; n < 150; n++) {
    const side = n % 2 ? 1 : -1;
    const p = local(kit, scene, [0, 0.15, 0], TURBANS[n % 6]);
    walkers.push({ p, z: side * (6.6 + rW() * 2.0), x0: rW() * 400 - 200, v: (rW() < 0.5 ? -1 : 1) * (1.0 + rW() * 0.8) });
  }

  // thermometer (hook)
  const thermo = new THREE.Group(); thermo.position.set(-62, 0.15, -7.4); scene.add(thermo);
  kit.box(thermo, [0.4, 1.2, 0.4], 0x444444, [0, 0, 0]);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 7, 14), kit.mat(0xffffff, { transparent: true, opacity: 0.6 })); tube.position.y = 5.2; thermo.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 })); bulb.position.y = 1.7; thermo.add(bulb);
  const fillGeo = new THREE.CylinderGeometry(0.35, 0.35, 1, 10); fillGeo.translate(0, 0.5, 0);
  const fill = new THREE.Mesh(fillGeo, bulb.material); fill.position.y = 1.9; thermo.add(fill);
  for (let k = 0; k < 6; k++) kit.box(thermo, [0.9, 0.06, 0.1], 0x333333, [0, 2.6 + k * 1.0, 0.5]);
  const lbl40 = kit.label(scene, '40°C', [-62, 10.4, -7.4], 2.2, { color: '#ffdd55' }); lbl40.visible = false;

  // ---------------- S1: empty plot, no machines ----------------
  const plot = kit.box(scene, [48, 0.06, 10], 0xdcc39c, [0, 0, FZ - 6]);
  const acUnit = new THREE.Group(); acUnit.position.set(0, 0.1, FZ - 4); acUnit.scale.setScalar(1.6); acUnit.userData.baseScale = acUnit.scale.clone(); scene.add(acUnit);
  kit.box(acUnit, [4, 2.6, 2], 0xf2f2f2, [0, 0, 0]);
  for (let k = 0; k < 6; k++) kit.box(acUnit, [3.4, 0.12, 0.1], 0x9aa1a8, [0, 0.4 + k * 0.35, 1.02]);
  const fanR = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 16), kit.mat(0x555b61)); fanR.rotation.x = Math.PI / 2; fanR.position.set(0.9, 1.3, 1.05); acUnit.add(fanR);
  const xMat = kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.5 });
  const xA = kit.rod(scene, [-4.5, 0.4, FZ - 1.6], [4.5, 6.6, FZ - 1.6], 0.35, 0, { material: xMat });
  const xB = kit.rod(scene, [4.5, 0.4, FZ - 1.6], [-4.5, 6.6, FZ - 1.6], 0.35, 0, { material: xMat });
  const lblNoMach = kit.label(scene, 'NO MACHINES', [0, 12, FZ - 3], 4.5);
  const rays = []; const rayMat = kit.mat(0xffd34d, { emissive: 0xffc22e, emissiveIntensity: 0.9, transparent: true, opacity: 0.55 });
  for (let k = 0; k < 9; k++) rays.push(kit.rod(scene, [-40 + k * 3, 60, -40], [-18 + k * 4.5, 0.2, FZ - 6 + (k % 3) * 2], 0.18, 0, { material: rayMat }));
  [acUnit, xA, xB, lblNoMach, ...rays].forEach(o => (o.visible = false));

  // ---------------- S2-S6: the plain block ----------------
  const BW = 30, BH = 15, BD = 12;
  const blk = new THREE.Group(); blk.position.set(0, 0, FZ); scene.add(blk);
  const frontMat = kit.mat(0xe3cdb0, { unique: true, transparent: true });
  const blkMat = kit.mat(0xd8bf9e, { unique: true });
  const innerMat = kit.mat(0x8f7663, { unique: true });
  const bx = (sz, pos, m) => kit.box(blk, sz, 0, pos, { material: m });
  const winX = [-10.5, -3.5, 3.5, 10.5];
  bx([BW, ST, 0.4], [0, 0, -0.2], frontMat);
  kit.box(blk, [3, 2.4, 0.5], 0x4a3328, [0, 0, -0.1]);
  for (let L = 1; L < 5; L++) {
    bx([BW, 0.6, 0.4], [0, L * ST, -0.2], frontMat);
    bx([BW, 0.4, 0.4], [0, L * ST + 2.6, -0.2], frontMat);
    for (const [a, b] of [[-15, -12.7], [-8.3, -5.7], [-1.3, 1.3], [5.7, 8.3], [12.7, 15]]) bx([b - a, 2.0, 0.4], [(a + b) / 2, L * ST + 0.6, -0.2], frontMat);
    bx([BW - 0.8, 0.3, BD - 0.8], [0, L * ST - 0.3, -BD / 2], innerMat);
  }
  for (let L = 1; L <= 5; L++) kit.box(blk, [BW + 0.3, 0.3, 0.3], 0, [0, L * ST - 0.3, 0.1], { material: trimMatCity });
  bx([0.4, BH, BD], [-BW / 2 + 0.2, 0, -BD / 2], frontMat);
  bx([0.4, BH, BD], [BW / 2 - 0.2, 0, -BD / 2], blkMat);
  bx([BW, BH, 0.4], [0, 0, -BD + 0.2], innerMat);
  bx([BW, 0.5, BD], [0, BH, -BD / 2], blkMat);
  const blkPeople = [], seals = [], glowsB = [];
  winX.forEach((x, i) => { for (let L = 1; L < 5; L++) {
    blkPeople.push(local(kit, blk, [x + ((i + L) % 2 ? 0.8 : -0.8), L * ST, -1.0], TURBANS[(i + L) % 6]));
    const s = bx([4.4, 2.0, 0.4], [x, L * ST + 0.6, -0.2], frontMat); s.visible = false; seals.push(s);
  } });
  const scrTex = jaliTexture(false); scrTex.wrapS = scrTex.wrapT = THREE.RepeatWrapping; scrTex.repeat.set(24, 10);
  const scrMat = new THREE.MeshStandardMaterial({ color: 0xe2c19c, map: scrTex, transparent: true, opacity: 0, roughness: 0.85 });
  const scrFace = new THREE.Mesh(new THREE.PlaneGeometry(BW, BH), scrMat); scrFace.position.set(0, BH / 2, 0.06); blk.add(scrFace); scrFace.visible = false;
  const glowMatB = kit.mat(0xff4a2e, { unique: true, emissive: 0xff3a1e, emissiveIntensity: 0 });
  for (let L = 0; L < 5; L++) glowsB.push(kit.box(blk, [BW - 1.2, 0.12, BD - 1.2], 0, [0, L * ST + 0.02, -BD / 2], { material: glowMatB }));
  const bubHot = kit.bubble(scene, 'Too hot!', [-3.5 + 1.0, 3 * ST + 2.4, FZ - 1], 2.6); bubHot.visible = false;
  // heat arrows + gawkers
  const heatArrows = [];
  for (let i = 0; i < 8; i++) { const a = new THREE.Group(); scene.add(a); const inner = arrow(kit, a, 3.2, 0xff7a1a, 0.22); inner.rotation.y = -Math.PI / 2; a.visible = false; heatArrows.push(a); }
  const gawkers = []; const rG = rng(33);
  for (let n = 0; n < 22; n++) gawkers.push({ p: local(kit, scene, [0, 0.15, 0], TURBANS[n % 6]), x0: -40 + rG() * 80, z0: -8.6 + rG() * 2.2, xt: -12 + rG() * 24 });
  const lblHeat = kit.label(scene, 'HEAT', [0, 19, FZ], 3), lblGlare = kit.label(scene, 'GLARE', [0, 19, FZ], 3), lblStares = kit.label(scene, 'STARES', [0, 19, FZ], 3);
  const lblSolid = kit.label(scene, 'SOLID WALL', [0, 19.5, FZ], 3.4);
  [lblHeat, lblGlare, lblStares, lblSolid].forEach(o => (o.visible = false));

  // ---------------- Hawa Mahal facade (group hm: front plane z = 0, rooms toward -z) ----------------
  const hm = new THREE.Group(); hm.position.set(0, 0, FZ); scene.add(hm);
  const stoneMat = kit.mat(BEIGE.getHex(), { unique: true, transparent: true });
  const trimMat = kit.mat(0xf7ecdc, { unique: true, transparent: true });
  const archMat = kit.mat(0x5a3a2c, { unique: true, transparent: true });
  const jTex = jaliTexture(false), jTexA = jaliTexture(true);
  const jaliMat = new THREE.MeshStandardMaterial({ color: BEIGE.clone(), map: jTex, roughness: 0.85, transparent: true });
  const heroJaliMat = new THREE.MeshStandardMaterial({ color: BEIGE.clone(), map: jTexA, roughness: 0.85, alphaTest: 0.5, side: THREE.DoubleSide });
  const tiers = [{ w: 48, d: 10 }, { w: 48, d: 10 }, { w: 38, d: 3.2 }, { w: 28, d: 3.2 }, { w: 16, d: 3.2 }];
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const segs = []; tiers.forEach((tr, L) => { const n = Math.round(tr.w / 2); for (let i = 0; i < n; i++) segs.push({ L, x: -tr.w / 2 + 1 + i * 2, d: tr.d }); });
  const wallI = inst(hm, unit, stoneMat, segs.length), cornI = inst(hm, unit, trimMat, segs.length);
  const arches = []; for (let x = -22.5; x <= 22.5; x += 3) arches.push(x);
  const archI = inst(hm, unit, archMat, arches.length, false);
  const bays = [];
  for (let L = 1; L < 5; L++) for (let r = 0; r < 2; r++) {
    const w = tiers[L].w, n = Math.floor((w - 1.2) / 1.62);
    for (let i = 0; i < n; i++) bays.push({ L, r, x: (i - (n - 1) / 2) * 1.62 + (r ? 0.0 : 0), y: L * ST + r * 1.5 });
  }
  const NB = bays.length;
  const heroK = bays.map((b, k) => k).filter(k => bays[k].L === 2 && bays[k].r === 0).sort((a, b) => Math.abs(bays[a].x - 2.4) - Math.abs(bays[b].x - 2.4))[0];
  const domeGeo = new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const sillI = inst(hm, unit, trimMat, NB), frontI = inst(hm, unit, jaliMat, NB), sideI = inst(hm, unit, jaliMat, NB * 2), capI = inst(hm, unit, trimMat, NB), domeI = inst(hm, domeGeo, stoneMat, NB);
  const PM = (c, ry, s) => new THREE.Matrix4().compose(V3(...c), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), ry), V3(...s));
  const SIDE_A = 1.268, SIDE_L = 0.806;
  const bayParts = {
    sill: PM([0, 0.07, 0.45], 0, [1.55, 0.14, 0.95]), front: PM([0, 0.72, 0.85], 0, [1.0, 1.15, 0.08]),
    sideL: PM([-0.62, 0.72, 0.465], -SIDE_A, [SIDE_L, 1.15, 0.08]), sideR: PM([0.62, 0.72, 0.465], SIDE_A, [SIDE_L, 1.15, 0.08]),
    cap: PM([0, 1.33, 0.45], 0, [1.55, 0.12, 0.95]), dome: PM([0, 1.39, 0.45], 0, [1.3, 0.3, 0.85]),
  };
  // crown on top of the 5th storey
  const crown = new THREE.Group(); hm.add(crown);
  kit.box(crown, [8, 1.6, 1.6], 0, [0, 15, -0.8], { material: stoneMat });
  kit.box(crown, [4.4, 1.3, 1.4], 0, [0, 16.6, -0.7], { material: stoneMat });
  for (const x of [-3.4, 0, 3.4]) { const d = new THREE.Mesh(domeGeo, stoneMat); d.scale.set(1.6, 1.2, 1.6); d.position.set(x, x === 0 ? 17.9 : 16.6, -0.7); d.castShadow = true; crown.add(d); }
  for (const x of [-7.2, 7.2, -13, 13]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.6, 6), trimMat); c.position.set(x, Math.abs(x) > 10 ? 13 : 15.8, 0.2); crown.add(c); }
  // rooms behind the screen (x-ray), people inside
  const glowMatF = kit.mat(0xff4a2e, { unique: true, emissive: 0xff3a1e, emissiveIntensity: 0 });
  const roomGlow = new THREE.Group(); hm.add(roomGlow);
  tiers.forEach((tr, L) => kit.box(roomGlow, [tr.w - 1, 0.12, tr.d - 0.6], 0, [0, L * ST + 0.05, -tr.d / 2], { material: glowMatF }));
  for (let i = 0; i < 9; i++) local(kit, roomGlow, [-10 + i * 2.6, (2 + (i % 3)) * ST + 0.15, -1.6], TURBANS[i % 6], 0.9);
  roomGlow.visible = false;
  // hero bay frame (Gus + shutter + watcher live here)
  const heroFrame = new THREE.Group(); hm.add(heroFrame);
  const shutPiv = new THREE.Group(); shutPiv.position.set(-0.5, 0.72, 0.85); heroFrame.add(shutPiv);
  const shut = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.15, 0.05), heroJaliMat); shut.position.x = 0.5; shutPiv.add(shut);
  const watcher = local(kit, heroFrame, [0, 0.14, 0.3], 0xe85a9c, 0.6);
  const gus = kit.pigeon(heroFrame, 0.45); gus.visible = false;
  const ledge = kit.box(heroFrame, [1.7, 0.12, 0.7], 0, [0, -0.02, 1.15], { material: trimMat }); ledge.visible = false;
  // ambient pigeons on the domes (they love this facade)
  const ambK = [5, 17, 30, 44, 61, 77, 95, 112, 128, 140].filter(k => k < NB && k !== heroK);
  const ambient = ambK.map((k, i) => { const p = kit.pigeon(hm, 0.32); p.userData.k = k; p.userData.ph = i * 1.3; p.visible = false; return p; });

  // layout of the facade for curve K, tier rise and bay pop scales
  const _m = new THREE.Matrix4(), _b = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Matrix4(), _o = new THREE.Vector3(1, 1, 1);
  const baseM = (x, y, K) => { const th = Math.atan(2 * K * x); _q.setFromAxisAngle(V3(0, 1, 0), th); return _b.compose(V3(x, y, -K * x * x), _q, _o); };
  const tierRise = [1, 1, 1, 1, 1], bayS = new Float32Array(NB);
  let lastKey = '';
  function layout(K, heroShut) {
    const key = K.toFixed(5) + tierRise.map(v => v.toFixed(3)).join() + Array.from(bayS).map(v => v.toFixed(3)).join();
    if (key !== lastKey) {
      lastKey = key;
      segs.forEach((sg, i) => {
        const r = tierRise[sg.L], h = (sg.L === 0 ? ST + 0.6 : ST) * Math.max(0.001, r), y0 = sg.L === 0 ? -0.6 : sg.L * ST;
        const B = baseM(sg.x, y0, K).clone();
        wallI.setMatrixAt(i, _m.copy(B).multiply(PM([0, h / 2, -sg.d / 2], 0, [2.05, h, sg.d])));
        const top = sg.L * ST + ST * r;
        cornI.setMatrixAt(i, _m.copy(baseM(sg.x, top, K)).multiply(PM([0, -0.11, 0.1], 0, [r > 0.01 ? 2.06 : 0.001, 0.22, 0.45])));
      });
      arches.forEach((x, i) => archI.setMatrixAt(i, _m.copy(baseM(x, 0, K)).multiply(PM([0, 1.1, 0.03], 0, [Math.abs(x) < 2 ? 2.2 : 1.4, 2.2 * Math.max(0.001, tierRise[0]), 0.1]))));
      bays.forEach((b, k) => {
        const s = Math.max(0.0001, bayS[k]);
        const B = baseM(b.x, b.y, K).clone().multiply(_s.makeScale(s, s, s));
        sillI.setMatrixAt(k, _m.copy(B).multiply(bayParts.sill));
        frontI.setMatrixAt(k, _m.copy(B).multiply(k === heroK ? PM([0, 0, 0], 0, [0.0001, 0.0001, 0.0001]) : bayParts.front));
        sideI.setMatrixAt(2 * k, _m.copy(B).multiply(bayParts.sideL)); sideI.setMatrixAt(2 * k + 1, _m.copy(B).multiply(bayParts.sideR));
        capI.setMatrixAt(k, _m.copy(B).multiply(bayParts.cap)); domeI.setMatrixAt(k, _m.copy(B).multiply(bayParts.dome));
      });
      [wallI, cornI, archI, sillI, frontI, sideI, capI, domeI].forEach(m => (m.instanceMatrix.needsUpdate = true));
      crown.scale.y = Math.max(0.001, tierRise[4]); crown.position.y = 0;
      const hb = bays[heroK], th = Math.atan(2 * K * hb.x);
      heroFrame.position.set(hb.x, hb.y, -K * hb.x * hb.x); heroFrame.rotation.y = th; heroFrame.scale.setScalar(Math.max(0.0001, bayS[heroK]));
      ambient.forEach(p => { const b = bays[p.userData.k]; p.position.set(b.x + 0.1, b.y + 1.5, -K * b.x * b.x + 0.45); });
    }
    shutPiv.rotation.y = -heroShut;
  }

  // wind streaks (S11-S12)
  const streakMat = kit.mat(0x9fe3ff, { unique: true, emissive: 0x6fd0ff, emissiveIntensity: 0.9 });
  const NSTR = 200, streakI = inst(scene, unit, streakMat, NSTR, false);
  const rS = rng(77), streaks = [];
  for (let i = 0; i < NSTR; i++) {
    const b = bays[Math.floor(rS() * NB)];
    streaks.push({ bx: b.x, by: b.y + 0.72, ox: (rS() - 0.5) * 3.5, oy: (rS() - 0.5) * 2.5, ph: rS(), rate: 0.35 + rS() * 0.15 });
  }
  streakI.visible = false;

  // parade (S9-S10)
  const parade = new THREE.Group(); scene.add(parade);
  const ele = elephant(kit, parade); ele.position.set(0, 0, 0.6);
  const drummers = [];
  for (let n = 0; n < 10; n++) { const p = local(kit, parade, [-4 - (n % 5) * 1.3, 0, -1.2 + Math.floor(n / 5) * 2.6], TURBANS[n % 6]); drummers.push(p); }
  const umb = [];
  for (let n = 0; n < 4; n++) { const g = new THREE.Group(); parade.add(g); g.position.set(-9 - n * 2.2, 0, (n % 2 ? 1.6 : -1.0));
    kit.rod(g, [0, 0, 0], [0, 3.4, 0], 0.05, 0x5a3a2c);
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.0, 0.6, 10), kit.mat([0xf2b632, 0xd23c6e, 0xe8762e, 0x3f7fd6][n])); c.position.y = 3.5; g.add(c); kit.person(g, [0.3, 0, 0]); umb.push(g); }
  const float = new THREE.Group(); parade.add(float); float.position.set(-17, 0, 0.4);
  kit.box(float, [5, 1.2, 2.6], 0xf2b632, [0, 0.3, 0]); kit.box(float, [3, 2.2, 2], 0xd23c6e, [0, 1.5, 0]);
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), kit.mat(0xff9f1c)); m.position.set(-1.8 + k * 1.2, 1.6, 1.35); float.add(m); }
  parade.visible = false;
  const bubAny = kit.bubble(scene, 'Anyone up there?', [0, 0, 0], 1.0); bubAny.visible = false;

  // overlays
  const lbl5 = kit.label(scene, '5 STOREYS · ≈15 m', [0, 23, FZ], 4.2), lblDeep = kit.label(scene, 'ONE ROOM DEEP', [2, 23, FZ], 4.2);
  const depthBar = kit.rod(scene, [8.5, 15.3, FZ + 0.2], [8.5, 15.3, FZ - 3.4], 0.18, 0, { material: xMat });
  const counts = [0, 80, 160, 240, 320, 400, 480, 560, 640, 720, 800, 880, 953].map(v => kit.label(scene, String(v), [0, 22.5, FZ], 4.2, { color: v === 953 ? '#ffdd55' : '#ffffff' }));
  const lblFaster = kit.label(scene, 'SQUEEZE = FASTER AIR', [-2, 20.5, FZ], 2.6);
  const lblVent = kit.label(scene, 'VENTURI COOLING', [0, 21, FZ - 1], 2.0);
  const lblNoF = kit.label(scene, 'NO FOUNDATION?', [-1, 1.1, FZ + 0.3], 0.75, { color: '#ffd0c4' });
  const warn = kit.label(scene, '!', [-2.4, 2.6, FZ + 0.6], 1.2, { color: '#ff4a2e', stroke: '#ffffff' });
  const plumb = kit.rod(scene, [25, 0.2, FZ + 0.4], [25, 17, FZ + 0.4], 0.12, 0, { material: xMat });
  const lbl87 = kit.label(scene, '87°', [24, 19.2, FZ], 3, { color: '#ffdd55' });
  const bubFans = kit.bubble(scene, 'Hello? Fans?', [0, 0, 0], 0.55);
  const lblPink = kit.label(scene, 'PINK SANDSTONE', [0, 24, FZ], 3.2);
  const title = kit.label(scene, 'HAWA MAHAL', [0, 25.5, FZ], 5.2);
  const sub = kit.label(scene, 'Palace of Winds · Jaipur', [0, 21.6, FZ], 2.2);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.4);
  [lbl5, lblDeep, depthBar, ...counts, lblFaster, lblVent, lblNoF, warn, plumb, lbl87, bubFans, lblPink, title, sub, next].forEach(o => (o.visible = false));

  // ---------------- timeline ----------------
  const LEAN = THREE.MathUtils.degToRad(3), KF = 2.2 / (24 * 24);
  const order = bays.map((b, k) => k).sort((a, b) => (bays[a].y - bays[b].y) * 3 + Math.abs(bays[a].x) / 10 - Math.abs(bays[b].x) / 10);
  const rank = new Float32Array(NB); order.forEach((k, n) => (rank[k] = n / NB));
  const facadeOn = t => t >= T0(7);
  let curK = 0;

  on(t => {
    setGolden(prog(t, T0(17) - 0.3, 1.6));

    // traffic + walkers (north-lane traffic hidden in the low pit shot)
    veh.forEach(v => { const x = -220 + (((v.x0 + v.v * v.dir * t) % 440) + 440) % 440; v.g.position.set(x, 0, v.z); v.g.rotation.y = v.dir > 0 ? 0 : Math.PI;
      v.g.visible = !(t >= T0(13) && t < T0(14) && v.z < 0 && Math.abs(x) < 40) && !(t >= T0(9) && t < T0(11) && Math.abs(x - bays[heroK].x) < 45); });
    walkers.forEach((w, n) => { const x = -200 + (((w.x0 + 200 + w.v * t) % 400) + 400) % 400; w.p.position.set(x, 0.15 + Math.abs(Math.sin(t * 8 + n)) * 0.06, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
      w.p.visible = !(w.z < 0 && Math.abs(x) < 25 && t >= T0(13) && t < T0(14)); });

    // S0 thermometer
    const th = prog(t, 1.8, 2.8, ease.out); fill.scale.y = 0.3 + 6.2 * th;
    vis(lbl40, t, 3.0, T0(1)); if (lbl40.visible) pop(lbl40, t, 3.0);
    thermo.visible = t < T0(2);

    // S1 empty plot, no machines
    plot.visible = t < T0(7);
    acUnit.visible = t >= T0(1) + 0.3 && t < T0(2); if (acUnit.visible) kit.popScale(acUnit, prog(t, T0(1) + 0.3, 0.4, ease.back));
    fanR.rotation.y = t * 9;
    [xA, xB].forEach(o => { o.visible = t >= T0(1) + 1.2 && t < T0(2); if (o.visible) o.scale.set(1, o.userData.len * prog(t, T0(1) + 1.2, 0.3, ease.out) + 1e-3, 1); });
    vis(lblNoMach, t, T0(1) + 1.2, T0(2)); if (lblNoMach.visible) pop(lblNoMach, t, T0(1) + 1.2);
    rays.forEach((r, k) => { r.visible = t >= T0(1) && t < T0(2) + 1.5; });
    rayMat.opacity = 0.35 + 0.25 * Math.sin(t * 8);

    // S2-S6 block
    const rise = prog(t, T0(2) + 0.2, 1.4, ease.out);
    blk.visible = t >= T0(2) && t < T0(7);
    const squash = prog(t, T0(6) + 0.2, 1.6, ease.inOut);
    blk.scale.set(1 + 0.6 * squash, Math.max(0.01, rise), 1 - 0.85 * squash);
    scrFace.visible = t >= T0(6); scrMat.opacity = prog(t, T0(6) + 0.6, 1.0);
    blkPeople.forEach((p, n) => { p.visible = t < T0(6) + 0.2; p.rotation.y = Math.sin(t * 2 + n) * 0.5; });
    seals.forEach((s, n) => { const k = prog(t, T0(4) + 0.3 + (n % 8) * 0.12, 0.4, ease.back); s.visible = k > 0.01; s.scale.y = Math.max(0.01, k); });
    const xr = t >= T0(5) && t < T0(6) ? prog(t, T0(5), 0.5) : 0;
    frontMat.opacity = 1 - 0.78 * xr; frontMat.depthWrite = xr < 0.5;
    glowMatB.emissiveIntensity = xr * (0.8 + 0.4 * Math.sin(t * 6)); glowsB.forEach(g => (g.visible = xr > 0.05));
    vis(bubHot, t, T0(5) + 1.0, T0(6)); if (bubHot.visible) pop(bubHot, t, T0(5) + 1.0);
    // heat arrows (S3)
    heatArrows.forEach((a, i) => {
      a.visible = t >= T0(3) && t < T0(4) + 0.2;
      if (!a.visible) return;
      const wx = winX[i % 4], wy = (1 + (i % 4 + Math.floor(i / 4)) % 4) * ST + 1.6;
      const u = ((t - T0(3)) * 0.8 + i * 0.13) % 1;
      const from = V3(wx + 16, wy + 14, FZ + 18), to = V3(wx, wy, FZ + 0.4);
      a.position.copy(from.clone().lerp(to, u)); a.lookAt(to);
    });
    gawkers.forEach((g, n) => {
      const toward = prog(t, T0(3) + 0.8, 1.6) * (1 - prog(t, T0(4) + 0.8, 1.6));
      g.p.visible = t >= T0(2) && t < T0(6);
      g.p.position.set(lerp(g.x0, g.xt, toward) + Math.sin(t * 2 + n) * 0.2, 0.15, g.z0);
      g.p.rotation.y = Math.PI * 0.5 + Math.sin(t * 3 + n) * 0.3;
    });
    const s3 = T0(3), d3 = D(3);
    vis(lblHeat, t, s3 + 0.3, s3 + d3 * 0.36); if (lblHeat.visible) pop(lblHeat, t, s3 + 0.3);
    vis(lblGlare, t, s3 + d3 * 0.36, s3 + d3 * 0.62); if (lblGlare.visible) pop(lblGlare, t, s3 + d3 * 0.36);
    vis(lblStares, t, s3 + d3 * 0.62, T0(4)); if (lblStares.visible) pop(lblStares, t, s3 + d3 * 0.62);
    vis(lblSolid, t, T0(4) + 0.9, T0(5)); if (lblSolid.visible) pop(lblSolid, t, T0(4) + 0.9);

    // S7+ facade
    hm.visible = facadeOn(t);
    for (let L = 0; L < 5; L++) tierRise[L] = prog(t, T0(7) + 0.1 + L * 0.42, 0.55, ease.out);
    for (let k = 0; k < NB; k++) bayS[k] = t < T0(8) ? 0 : prog(t, T0(8) + 0.3 + rank[k] * 3.0, 0.35, ease.back);
    curK = KF * prog(t, T0(14) + 0.2, D(14) * 0.45, ease.inOut);
    const heroShut = t >= T0(15) && t < T0(15) + 2.0 ? 1.7 * (1 - prog(t, T0(15) + 1.5, 0.45, ease.inOut)) : 0;
    layout(curK, heroShut);
    hm.rotation.x = -LEAN * prog(t, T0(14) + 0.3 + D(14) * 0.4, D(14) * 0.4, ease.inOut);
    hm.rotation.z = t >= T0(13) + 0.8 && t < T0(14) ? Math.sin((t - T0(13)) * 9) * 0.006 : 0;
    watcher.visible = t >= T0(9) && t < T0(11);
    vis(lbl5, t, T0(7) + 0.5, T0(7) + D(7) * 0.55); if (lbl5.visible) pop(lbl5, t, T0(7) + 0.5);
    vis(lblDeep, t, T0(7) + D(7) * 0.55, T0(8)); if (lblDeep.visible) pop(lblDeep, t, T0(7) + D(7) * 0.55);
    depthBar.visible = t >= T0(7) + D(7) * 0.55 && t < T0(8);
    // counter
    const cv = 953 * clamp((t - T0(8) - 0.3) / 3.0);
    let ci = -1; counts.forEach((c, i) => { if ([0, 80, 160, 240, 320, 400, 480, 560, 640, 720, 800, 880, 953][i] <= cv) ci = i; });
    counts.forEach((c, i) => { c.visible = t >= T0(8) + 0.3 && t < T0(9) && i === ci; });
    if (t >= T0(8) + 3.3 && t < T0(9)) pop(counts[12], t, T0(8) + 3.3);
    ambient.forEach(p => { p.visible = t >= T0(8) + 3.5 && !(t >= T0(15) && t < T0(16)) && !(t >= T0(18)); p.rotation.y = Math.PI / 2 + Math.sin(t * 1.5 + p.userData.ph) * 0.6; p.userData.flap(t, Math.sin(t * 2 + p.userData.ph) > 0.85); });

    // S9-S10 parade + bubble
    parade.visible = t >= T0(9) && t < T0(11);
    const hbx = bays[heroK].x;
    parade.position.set(hbx - 20 + (t - T0(9)) * 3.4, 0, -2.6);
    ele.position.y = Math.abs(Math.sin(t * 3)) * 0.08;
    drummers.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.25));
    umb.forEach((g, n) => (g.rotation.y = t * 2 + n));
    bubAny.position.set(hbx + 3.5, 2.3, -7.4); vis(bubAny, t, T0(9) + 2.2, T0(10)); if (bubAny.visible) pop(bubAny, t, T0(9) + 2.2);

    // S11-S12 wind
    streakI.visible = t >= T0(11) && t < T0(13);
    if (streakI.visible) {
      const xray = t >= T0(12);
      streaks.forEach((s, i) => {
        const p = ((t - T0(11)) * s.rate + s.ph) % 1;
        let z, x, y, len, thk;
        if (p < 0.82) { const u = p / 0.82; z = FZ + 16 - 15 * u; const sq = Math.pow(1 - u, 0.6); x = s.bx + s.ox * sq; y = s.by + s.oy * sq; len = 0.9; thk = 0.09; }
        else { const u = (p - 0.82) / 0.18; z = FZ + 1 - (xray ? 3.0 : 2.6) * u; x = s.bx + (xray ? Math.sin(u * 6 + i) * 0.6 : 0); y = s.by + (xray ? Math.cos(u * 5 + i) * 0.3 : 0); len = 2.2; thk = 0.05; }
        streakI.setMatrixAt(i, _m.compose(V3(x, y, z), _q.identity(), V3(thk, thk, len)));
      });
      streakI.instanceMatrix.needsUpdate = true;
    }
    vis(lblFaster, t, T0(11) + 1.6, T0(12)); if (lblFaster.visible) pop(lblFaster, t, T0(11) + 1.6);
    const fx = t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.5) * (1 - prog(t, T0(13) - 0.3, 0.3)) : 0;
    [stoneMat, trimMat, archMat, jaliMat].forEach(m => { m.opacity = 1 - 0.75 * fx; m.depthWrite = fx < 0.5; });
    roomGlow.visible = fx > 0.05;
    const cool = prog(t, T0(12) + 0.8, 2.0);
    glowMatF.color.setRGB(lerp(1, 0.35, cool), lerp(0.29, 0.75, cool), lerp(0.18, 1, cool));
    glowMatF.emissive.setRGB(lerp(1, 0.2, cool), lerp(0.23, 0.6, cool), lerp(0.12, 1, cool)); glowMatF.emissiveIntensity = 0.8;
    vis(lblVent, t, T0(12) + 0.6, T0(13)); if (lblVent.visible) pop(lblVent, t, T0(12) + 0.6);

    // S13 no foundation: lid lifts off
    const lk = t >= T0(13) && t < T0(14) ? prog(t, T0(13), 0.7, ease.inOut) : 0;
    lid.position.set(70 * lk, 10 * lk, -7.5); lid.visible = lk < 0.98;
    vis(lblNoF, t, T0(13) + 1.2, T0(14)); if (lblNoF.visible) pop(lblNoF, t, T0(13) + 1.2);

    // S14 curve + lean
    plumb.visible = t >= T0(14) + 0.3 && t < T0(15);
    vis(lbl87, t, T0(14) + 0.4 + D(14) * 0.4, T0(15)); if (lbl87.visible) pop(lbl87, t, T0(14) + 0.4 + D(14) * 0.4);

    // S15 Gus gag in the hero bay; S18 Gus on its cap
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(0.42);
      const k1 = prog(t, T0(15), 1.1, ease.out), k2 = prog(t, T0(15) + 1.1, 0.4, ease.inOut);
      gus.position.set(lerp(2.5, 0.1, k1), lerp(2.2, 0.15, k1), lerp(2.6, 0.95, k1) - 0.55 * k2);
      gus.rotation.y = lerp(-2.2, -Math.PI / 2, k1) + (t > T0(15) + 2.4 ? Math.sin(t * 3) * 0.25 : 0);
      const puff = 1 + 0.12 * prog(t, T0(15) + 2.0, 0.3, ease.back) * (1 - prog(t, T0(16) - 0.8, 0.4));
      gus.scale.set(0.42 * puff, 0.42 * puff, 0.42 * puff);
      gus.userData.flap(t, k1 < 0.98);
    } else if (t >= T0(18) - 0.01) {
      gOn = true; gus.scale.setScalar(0.62);
      const k = prog(t, T0(18), 0.45, ease.out);
      gus.position.set(lerp(1.4, 0.0, k), 0.1 + lerp(0.9, 0, k), 1.2);
      gus.rotation.y = -Math.PI / 2 + 0.55 + Math.sin(t * 2.2) * 0.12;
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn; ledge.visible = t >= T0(17);

    // S16 pink wave
    const pk = prog(t, T0(16) + 0.3, 2.4, ease.inOut);
    stoneMat.color.copy(BEIGE).lerp(PINKC, pk); jaliMat.color.copy(BEIGE).lerp(PINKC, pk); heroJaliMat.color.copy(jaliMat.color);
    houseMats.forEach((m, i) => m.color.copy(houseBeige[i]).lerp(housePink[i], prog(t, T0(16) + 0.9 + i * 0.25, 1.6)));
    vis(lblPink, t, T0(16) + 0.8, T0(17)); if (lblPink.visible) pop(lblPink, t, T0(16) + 0.8);
    vis(title, t, T0(17) + 0.4, T0(18)); if (title.visible) pop(title, t, T0(17) + 0.4);
    vis(sub, t, T0(17) + 0.9, T0(18)); if (sub.visible) pop(sub, t, T0(17) + 0.9);
  });

  // ---------------- camera ----------------
  scene.updateMatrixWorld(true);
  const occ = []; [hm].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  // hero bay world position at the final layout (K, lean applied) and at the straight layout
  const hb = bays[heroK];
  const HB = V3(hb.x, hb.y, FZ);                                   // straight (S9-S13)
  const hbCurZ = FZ - KF * hb.x * hb.x;                            // curved (S15+), lean shifts top back slightly
  const HBc = V3(hb.x, hb.y * Math.cos(LEAN), hbCurZ - hb.y * Math.sin(LEAN));
  // pick a clear close camera for the Gus shot
  bayS.fill(1); tierRise.fill(1); layout(0, 0); scene.updateMatrixWorld(true);
  const gusCams = [[3.5, 0.8, 5.5], [2.5, 0.9, 5.8], [1.0, 1.0, 6.0], [-2.0, 0.9, 5.5]];
  const gc = gusCams.find(o => kit.isClear(occ.filter(m => m !== shut), [HB.x + o[0], HB.y + o[1], HB.z + o[2]], [HB.x, HB.y + 0.6, HB.z + 0.5], 0.8)) || gusCams[0];
  bayS.fill(0); lastKey = '';

  const post = (t, cam) => {
    if (lbl87.visible) screenPlace(lbl87, cam, 0.45, 0.7, 20);
    // speech bubbles near Gus, placed in camera space so they stay off the caption band
    if (t >= T0(15) && t < T0(16)) {
      const w = new THREE.Vector3(); heroFrame.localToWorld(w.set(0.1, 1.75, 0.7));
      bubFans.position.copy(w); vis(bubFans, t, T0(15) + 2.3, T0(16)); if (bubFans.visible) pop(bubFans, t, T0(15) + 2.3);
    } else bubFans.visible = false;
    if (t >= T0(18)) {
      const head = new THREE.Vector3(); gus.updateMatrixWorld(); gus.localToWorld(head.set(0.7, 1.25, 0));
      const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      next.position.copy(head).addScaledVector(r, 0.3).addScaledVector(u, -0.16);
      vis(next, t, T0(18) + 0.4, 1e9); if (next.visible) pop(next, t, T0(18) + 0.4);
    } else next.visible = false;
  };
  const dir = withFollow(new Director(camera, { push: 0.12, drift: 0.15 }), post);
  dir.add({ t0: 0, from: { pos: [-150, 2.6, 1.2], look: [-128, 3.2, -1.5] }, to: { pos: [-76, 3.0, 0.6], look: [-60, 5.6, -6.5] }, ease: ease.linear, push: 0, drift: 0.05 })
    .add({ t0: T0(1), from: { pos: [-44, 17, 40], look: [0, 4, -14] }, to: { pos: [-6, 9, 22], look: [3, 6, -14] }, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [24, 3.5, 15], look: [0, 8.5, -9] }, to: { pos: [9, 2.8, 11], look: [-1, 9, -9] }, drift: 0.12 })
    .add({ t0: T0(4), from: { pos: [-28, 4.5, 6], look: [-2, 7, -10] }, to: { pos: [-22, 3.2, 3], look: [2, 7.5, -10] }, drift: 0.1 })
    .add({ t0: T0(5), from: { pos: [-26, 11, 24], look: [-2, 7, -14] }, to: { pos: [-11, 9.5, 15], look: [0, 7, -14] }, push: 0.06 })
    .add({ t0: T0(6), orbit: { center: [0, 0, -12], radius: 44, radius2: 38, height: 14, height2: 17, a0: 0.2, a1: 1.42, lookY: 7 }, push: 0, drift: 0 })
    .add({ t0: T0(7), from: { pos: [46, 13, 18], look: [6, 9, -12] }, to: { pos: [40, 11, 9], look: [3, 9, -12] } })
    .add({ t0: T0(8), from: { pos: [-15, 7, 24], look: [0, 9, -9] }, to: { pos: [7, 9, 19], look: [0, 9.5, -9] }, push: 0.05 })
    .add({ t0: T0(9), from: { pos: [HB.x + 1.6, HB.y + 0.9, HB.z + 4.2], look: [HB.x, HB.y + 0.7, HB.z + 0.5] }, to: { pos: [HB.x + 12, 2.4, 4.5], look: [HB.x + 2, 5.5, -9] }, push: 0, drift: 0.05 })
    .add({ t0: T0(11), from: { pos: [18, 6, 14], look: [0, 8, -9] }, to: { pos: [8, 8, 8], look: [-2, 8.5, -9] }, drift: 0.1 })
    .add({ t0: T0(12), from: { pos: [-17, 13, 16], look: [0, 9, -11] }, to: { pos: [-7, 11, 9], look: [2, 9, -11] }, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [13, -1.2, -6.9], look: [4, -0.6, -9] }, to: { pos: [6, -1.8, -7.0], look: [-1, -0.2, -9] }, push: 0, drift: 0.1 })
    .add({ t0: T0(14), from: { pos: [46, 15, 15], look: [10, 8, -11] }, to: { pos: [34, 11, 7], look: [8, 8.5, -11] }, drift: 0.14 })
    .add({ t0: T0(15), from: { pos: [HBc.x + gc[0], HBc.y + gc[1], HBc.z + gc[2]], look: [HBc.x, HBc.y + 0.8, HBc.z + 0.5] }, to: { pos: [HBc.x + gc[0] * 0.45, HBc.y + gc[1] * 0.8, HBc.z + gc[2] * 0.55], look: [HBc.x, HBc.y + 0.8, HBc.z + 0.5] }, push: 0, drift: 0.12 })
    .add({ t0: T0(16), from: { pos: [-50, 16, 28], look: [0, 8, -9] }, to: { pos: [-24, 9, 18], look: [4, 8, -9] }, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [-20, 3, 31], look: [0, 12, -9] }, to: { pos: [-6, 5, 23], look: [0, 12.5, -9] }, push: 0.04, drift: 0.1 });
  // final: push toward Gus on the hero bay's cap, Gus low in frame (below the caption band)
  dir.follow(T0(18), (t, u) => {
    const g = new THREE.Vector3(); gus.updateMatrixWorld(); gus.getWorldPosition(g); g.y += 0.4;
    const d = lerp(6.0, 4.2, ease.cruise(u));
    const v = V3(0.42, 0.10, 1).normalize();
    const pos = g.clone().addScaledVector(v, d);
    const look = g.clone().add(V3(0.25, 0.25 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^40/), T0(3), T0(5), T0(6), at(/^15/), at(/^953/), T0(11), T0(13), at(/^87/), T0(15) + 2.3, T0(17) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [3.0, T0(1) + 1.2, T0(3) + 0.3, T0(4) + 0.9, T0(5) + 1.0, T0(7) + 0.5, T0(8) + 3.3, T0(9) + 2.2, T0(11) + 1.6, T0(12) + 0.6, T0(13) + 1.2, T0(15) + 2.3, T0(16) + 0.8, T0(17) + 0.4, T0(18) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.5, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(8) + 3.3, type: 'ding' }, { t: T0(14) + 0.4 + D(14) * 0.4, type: 'ding' }, { t: T0(15) + 1.95, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`hawa-mahal: ${NB} bays, ${segs.length} wall segments, hero bay ${heroK} at x=${hb.x.toFixed(2)}, gus cam ${gc}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
