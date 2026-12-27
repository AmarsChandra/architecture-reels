// Pont du Gard — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { TIERS, TOP, CH, H, terrain, masonryTexture, tierGeo, voussoirGeo, dynLabel, oxCart, boat, elephant, treadCrane, house, temple, forest } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const STONE = 0xd6be8c;

  // ======================= VALLEY (bridge site at origin) =======================
  scene.fog.near = 320; scene.fog.far = 1100;
  const ground = terrain(scene, [1400, 1000], [140, 100], H, (c, y, slope, x, z) => {
    if (y < -0.3) c.set(0xb9ad92);
    else if (y < 0.6 && Math.abs(x) < 58) c.set(((x * 7 + z * 3) | 0) % 2 ? 0xd9cdb0 : 0xcfc2a3);
    else if (slope > 1.1) c.set(0xc9b48c);
    else c.set(y > 40 ? ((x + z) | 0) % 3 ? 0x9fb06a : 0x93a660 : ((x - z) | 0) % 3 ? 0x9bb36c : 0xa7b878);
  });
  kit.water(scene, [1400, 1000], [0, -0.6, 0]);
  const terrainMeshes = [ground];

  // garrigue trees on the slopes and plateaus
  const rT = rng(9);
  const vTrees = [];
  for (let n = 0; n < 6000 && vTrees.length < 2600; n++) {
    const x = -600 + rT() * 1200, z = -460 + rT() * 920, y = H(x, z);
    if (y < 0.5) continue;
    if (Math.abs(z) < 14 && x > -200 && x < 275) continue;
    if (x > 6 && x < 62 && z > 8 && z < 90) continue;
    if (x > -200 && x < -118 && z > -8 && z < 40) continue;
    if (x > -40 && x < 60 && z > 60 && z < 120 && y < 30) continue;
    vTrees.push({ x, y: y - 0.2, z, s: 0.9 + rT() * 1.4, tall: rT() < 0.3 });
  }
  forest(scene, vTrees, 5);

  // ---------- the bridge: three extruded tiers ----------
  const masonry = masonryTexture(3);
  const stoneMat = new THREE.MeshStandardMaterial({ map: masonry, color: 0xffffff, roughness: 0.92 });
  const tiers = TIERS.map(T => {
    const m = new THREE.Mesh(tierGeo(T), stoneMat); m.castShadow = m.receiveShadow = true;
    const g = new THREE.Group(); g.add(m); scene.add(g); g.userData.T = T; return g;
  });
  // cornices between tiers (detail lines)
  const cornices = [];
  [[TIERS[0], 22], [TIERS[1], 42]].forEach(([T, y], i) => cornices.push(kit.box(scene, [T.x1 - T.x0 + 0.6, 0.45, T.th + 0.5], 0xc8ae7c, [(T.x0 + T.x1) / 2, y - 0.45, 0])));

  // water channel on top: walls, cover slabs, water (cutaway at x in [-7,7])
  const CX0 = -7, CX1 = 7, X0 = TIERS[2].x0, X1 = TIERS[2].x1, zw = CH.w / 2 + CH.wall / 2;
  const chan = new THREE.Group(); scene.add(chan);
  const wallMat = new THREE.MeshStandardMaterial({ map: masonryTexture(7), roughness: 0.92 });
  const segBox = (x0, x1, h, d, y, z, col, mat) => kit.box(chan, [x1 - x0, h, d], col, [(x0 + x1) / 2, y, z], mat ? { material: mat } : {});
  segBox(X0, X1, TOP - CH.floor, CH.wall, CH.floor, -zw, 0, wallMat);                       // far wall (upstream)
  segBox(X0, CX0, TOP - CH.floor, CH.wall, CH.floor, zw, 0, wallMat);                       // near wall (left part)
  segBox(CX1, X1, TOP - CH.floor, CH.wall, CH.floor, zw, 0, wallMat);                       // near wall (right part)
  const nearCut = segBox(CX0, CX1, TOP - CH.floor, CH.wall, CH.floor, zw, 0, wallMat);      // removable piece
  const covers = [], coverCut = [];
  for (let x = X0; x < X1 - 0.1; x += 1.6) {
    const c = kit.box(chan, [1.5, 0.35, CH.w + 2 * CH.wall + 0.3], 0xc9b183, [x + 0.8, TOP, 0]);
    covers.push(c); if (x + 0.8 > CX0 - 0.8 && x + 0.8 < CX1 + 0.8) coverCut.push(c);
  }
  const waterMat = kit.mat(0x4fa3cc, { roughness: 0.2, metalness: 0.1, unique: true, emissive: 0x1f5f7f, emissiveIntensity: 0.25 });
  const chWater = kit.box(chan, [X1 - X0, 0.55, CH.w], 0, [(X0 + X1) / 2, CH.floor + 0.02, 0], { material: waterMat });
  const cutWater = kit.box(chan, [CX1 - CX0, 0.55, CH.w - 0.02], 0, [0, CH.floor + 0.03, 0], { material: waterMat }); cutWater.visible = false;
  // sealing layers (floor + far wall, in the cutaway)
  const layerDefs = [{ col: 0xb8865e, k: 0 }, { col: 0xe0b83a, k: 1 }, { col: 0xf4efe6, k: 2 }];
  const layers = layerDefs.map((L, i) => {
    const g = new THREE.Group(); chan.add(g);
    const th = 0.04 + i * 0.012;
    kit.box(g, [CX1 - CX0, th, CH.w], L.col, [0, CH.floor + 0.002 + i * 0.045, 0], { unique: true, roughness: i === 1 ? 0.25 : 0.8 });
    kit.box(g, [CX1 - CX0, TOP - CH.floor - 0.05, th], L.col, [0, CH.floor, -CH.w / 2 + th / 2 + i * 0.045], { unique: true, roughness: i === 1 ? 0.25 : 0.8 });
    g.visible = false; return g;
  });
  // limescale crust: bands growing on floor, far wall (whole cut) and near wall (beyond the cut)
  const crust = [];
  for (let b = 0; b < 4; b++) {
    const col = b % 2 ? 0xd9c49a : 0xf3efe3;
    const g = new THREE.Group(); chan.add(g);
    const fl = kit.box(g, [30, 1, CH.w], col, [CX0 + 15, 0, 0], { unique: true });
    const fw = kit.box(g, [30, 1, 1], col, [CX0 + 15, 0, 0], { unique: true });
    const nw = kit.box(g, [30 - (CX1 - CX0), 1, 1], col, [CX1 + (30 - (CX1 - CX0)) / 2, 0, 0], { unique: true });
    g.userData = { fl, fw, nw }; g.visible = false; crust.push(g);
  }

  // protruding stones on the downstream faces of the lower/middle piers
  const pierX1 = [-49.75, -26.25, 2.75, 26.25, 47.75];
  const knobMat = kit.mat(0xcdb27e, { unique: true, emissive: 0xffa630, emissiveIntensity: 0 });
  const knobs = [];
  for (const px of pierX1) for (const y of [6.5, 11.5, 16.5]) for (const dx of [-1.3, 1.3]) knobs.push(kit.box(scene, [0.75, 0.6, 1.1], 0, [px + dx, y, 3.4], { material: knobMat }));
  for (const px of [-91, -71, ...pierX1, 69, 90, 110.5]) for (const y of [28, 34]) knobs.push(kit.box(scene, [0.75, 0.6, 1.0], 0, [px, y, 2.35], { material: knobMat }));
  // scaffolding resting on them (pier at x=-26.25 and 2.75)
  const scaff = new THREE.Group(); scene.add(scaff); scaff.visible = false;
  const scaffParts = [];
  for (const px of [-26.25, 2.75]) {
    for (const y of [6.5, 11.5, 16.5]) {
      for (const dx of [-1.3, 1.3]) scaffParts.push({ m: kit.rod(scaff, [px + dx, y + 0.65, 3.4], [px + dx, y + 0.65, 7.6], 0.16, 0x7a5a3a, { shadow: true }), y });
      scaffParts.push({ m: kit.box(scaff, [4.2, 0.18, 4.0], 0x9a7650, [px, y + 0.8, 5.6]), y, plank: true });
    }
    for (const dx of [-2.2, 2.2]) scaffParts.push({ m: kit.rod(scaff, [px + dx, 0, 7.4], [px + dx, 19.5, 7.4], 0.16, 0x7a5a3a, { shadow: true }), y: 0, pole: true });
  }
  const scaffWorkers = [kit.person(scaff, [-26.25, 12.4, 5.6]), kit.person(scaff, [2.75 + 1, 7.4, 5.6]), kit.person(scaff, [2.75 - 1, 17.4, 5.8])];

  // boats on the river (stone barges)
  const boats = [boat(kit, scene), boat(kit, scene, 0x7d5634)];
  on(t => boats.forEach((b, n) => {
    const z = n === 0 ? 120 - ((t * 6) % 300) : -150 + ((t * 5 + 120) % 300);
    b.position.set(n === 0 ? -14 : -6, -0.4, z); b.rotation.y = n === 0 ? -Math.PI / 2 : Math.PI / 2;
    b.userData.pole.rotation.z = 0.4 + Math.sin(t * 2 + n) * 0.25;
  }));

  // ---------- S5: channel arriving at the cliff edge ----------
  const trough = new THREE.Group(); scene.add(trough);
  const TX0 = -270, TX1 = -128;
  const trY = x => 44.8 + (TX1 - x) * 0.004;
  for (let x = TX0; x < TX1; x += 4) {
    const y = Math.max(trY(x), trY(TX1)) ;
    kit.box(trough, [4.05, 1.4, 0.6], STONE, [x + 2, y - 0.2, -1.0]);
    kit.box(trough, [4.05, 1.4, 0.6], STONE, [x + 2, y - 0.2, 1.0]);
    kit.box(trough, [4.05, 0.4, 2.6], 0xc2a978, [x + 2, y - 0.4, 0]);
    kit.box(trough, [4.05, 0.3, 1.4], 0x4fa3cc, [x + 2, y + 0.1, 0], { roughness: 0.2 });
  }
  const yEdge = Math.max(trY(TX1 - 2), trY(TX1));
  const drops = [];
  for (let n = 0; n < 26; n++) drops.push(kit.box(trough, [0.5, 0.5, 0.9], 0x6fc0e6, [0, 0, 0], { unique: true, emissive: 0x2f80aa, emissiveIntensity: 0.3 }));
  const ripples = [];
  for (let n = 0; n < 24; n++) ripples.push(kit.box(trough, [0.9, 0.12, 0.5], 0xd8f0fa, [0, 0, 0]));
  const dimRod = kit.rod(scene, [-50, 0, -4], [-50, TOP, -4], 0.35, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const dimTicks = [kit.box(scene, [6, 0.4, 0.4], 0xffffff, [-50, 0, -4]), kit.box(scene, [6, 0.4, 0.4], 0xffffff, [-50, TOP - 0.4, -4])];
  const lbl49 = kit.label(scene, '≈ 49 m', [-50, 26, -2], 7);

  // ---------- S6: one skinny, too-tall arcade ----------
  const skinnyT = { x0: -120, x1: 140, y0: -4, top: TOP, th: 2.2, crown: 44, open: [] };
  { const pcs = []; for (let i = 0; i <= 9; i++) pcs.push(-120 + i * 260 / 9); for (let i = 0; i < 9; i++) skinnyT.open.push([pcs[i] + 1.4, pcs[i + 1] - 1.4]); }
  const skinnyMat = new THREE.MeshStandardMaterial({ map: masonryTexture(5), color: 0xffffff, roughness: 0.92 });
  const skinny = new THREE.Mesh(tierGeo(skinnyT), skinnyMat); skinny.castShadow = true; scene.add(skinny);
  const warn = kit.label(scene, '!', [-15, TOP + 8, 0], 16, { color: '#ff4a2e', stroke: '#ffffff' });

  // tier counters
  const lblT = [kit.label(scene, '6', [-12, 9, 9], 15), kit.label(scene, '11', [20, 32, 7], 15), kit.label(scene, '47', [50, 60, 6], 15)];
  // span dimension
  const spanRod = kit.rod(scene, [-24, 7.2, 3.6], [0.5, 7.2, 3.6], 0.22, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const spanTicks = [kit.box(scene, [0.3, 2.2, 0.3], 0xffffff, [-24, 6.1, 3.6]), kit.box(scene, [0.3, 2.2, 0.3], 0xffffff, [0.5, 6.1, 3.6])];
  const lbl25 = kit.label(scene, '≈ 25 m', [-11.75, 11.5, 4], 3.4);

  const flecks = []; for (let n = 0; n < 36; n++) flecks.push(kit.box(chan, [0.25, 0.03, 0.06], 0xeaf8ff, [0, 0, 0]));
  const rRip = rng(77), rip = [];
  for (let n = 0; n < 140; n++) { const m = kit.box(scene, [0.4, 0.06, 3 + rRip() * 4], 0xd8f0fa, [0, 0, 0]); m.castShadow = false; m.userData = { x: -26 + rRip() * 30, z0: -200 + rRip() * 400, v: 1.5 + rRip() * 1.5 }; rip.push(m); }
  on(t => rip.forEach(m => { const u = m.userData; const z = -200 + (((u.z0 + 200) + u.v * t) % 400); m.position.set(u.x + Math.sin(z * 0.02) * 2, -0.55, z); }));

  // ======================= CONSTRUCTION YARD (right bank, downstream) =======================
  const yard = new THREE.Group(); scene.add(yard);
  const AX = 31, AZ = 40, AY = 8, R0 = 7.5, R1 = 9.0, NV = 13;
  // pier stubs built from 1 m courses of two blocks
  const pierBlocks = { L: [], R: [] };
  for (const [side, px] of [['L', AX - 9], ['R', AX + 9]]) for (let c = 0; c < 8; c++) for (const dz of [-0.75, 0.75]) {
    const b = kit.box(yard, [3, 0.96, 1.46], 0, [px, c, AZ + dz], { material: stoneMat });
    b.userData = { c, y0: c, px, z0: AZ + dz }; pierBlocks[side].push(b);
  }
  // voussoirs
  const vous = [];
  for (let k = 0; k < NV; k++) {
    const a1 = Math.PI - k * Math.PI / NV, a0 = Math.PI - (k + 1) * Math.PI / NV;
    const m = new THREE.Mesh(voussoirGeo(R0, R1, a0 + 0.004, a1 - 0.004, 3), kit.mat(k === 6 ? 0xe9cf98 : STONE));
    m.castShadow = m.receiveShadow = true; const piv = new THREE.Group(); piv.position.set(AX, AY, AZ); piv.add(m); yard.add(piv);
    vous.push({ piv, m, mid: (a0 + a1) / 2 });
  }
  const placeOrder = [0, 12, 1, 11, 2, 10, 3, 9, 4, 8, 5, 7, 6];
  // timber centring frame
  const frame = new THREE.Group(); yard.add(frame); frame.position.set(AX, 0, AZ);
  const TW = 0x8a6a4a;
  for (const fz of [-1.2, 1.2]) {
    for (let k = 0; k < 12; k++) {
      const a0 = Math.PI - k * Math.PI / 12, a1 = Math.PI - (k + 1) * Math.PI / 12;
      kit.rod(frame, [Math.cos(a0) * (R0 - 0.2), AY + Math.sin(a0) * (R0 - 0.2), fz], [Math.cos(a1) * (R0 - 0.2), AY + Math.sin(a1) * (R0 - 0.2), fz], 0.2, TW, { shadow: true });
    }
    for (const fx of [-6, -3, 0, 3, 6]) kit.rod(frame, [fx, 0, fz], [fx, AY + Math.sqrt(Math.max(0, (R0 - 0.2) ** 2 - fx * fx)), fz], 0.18, TW, { shadow: true });
    kit.rod(frame, [-7.3, AY, fz], [7.3, AY, fz], 0.18, TW);
    kit.rod(frame, [-6, 1, fz], [0, AY + 7.2, fz], 0.12, TW); kit.rod(frame, [6, 1, fz], [0, AY + 7.2, fz], 0.12, TW);
  }
  for (const fx of [-6, 0, 6]) kit.rod(frame, [fx, AY + Math.sqrt((R0 - 0.2) ** 2 - fx * fx), -1.4], [fx, AY + Math.sqrt((R0 - 0.2) ** 2 - fx * fx), 1.4], 0.15, TW);
  const lblKey = kit.label(scene, 'KEYSTONE', [AX, AY + R1 + 1.7, AZ + 1.5], 1.6);

  // treadwheel crane lifting a block onto the right pier
  const crane = treadCrane(kit, yard, [AX + 13, AZ + 13], [-4, 16, -10.5]);
  const tipW = crane.userData.tipWorld();
  const liftBlock = kit.box(yard, [3, 0.96, 2.9], 0, [0, 0, 0], { material: stoneMat });
  const rope = kit.rod(yard, [0, 0, 0], [0, 1, 0], 0.06, 0x333333);
  const setRod = (m, A, B) => { const d = B.clone().sub(A); m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); m.scale.set(1, Math.max(0.01, d.length()), 1); };
  const lblMortar = kit.label(scene, 'NO MORTAR', [AX - 9, 12.5, AZ + 1], 2.2);

  // ox cart with a six-tonne block + an elephant for scale
  const cart = oxCart(kit, yard, 0xd2b886, [2.6, 1.3, 1.3]);
  const ele = elephant(kit, yard); ele.position.set(21, 0, 70); ele.rotation.y = 0.25;
  const lbl6t = kit.label(scene, '6 t', [0, 0, 0], 2.2);
  const lblEle = kit.label(scene, '≈ 1 ELEPHANT', [22, 8.4, 70], 1.9);
  // workers
  const yWorkers = kit.crowd(yard, 12, [12, 48, 56, 57], 0, 21);
  // block piles
  const rP = rng(4);
  for (let n = 0; n < 18; n++) kit.box(yard, [2.4, 1, 1.3], 0, [14 + (n % 6) * 2.6, Math.floor(n / 6), 22 + (n % 2) * 1.4], { material: stoneMat });

  // ======================= ROMAN CITY (hook) =======================
  const CITY = V3(2600, 0, 0);
  const city = new THREE.Group(); city.position.copy(CITY); scene.add(city);
  kit.plane(city, [900, 900], 0xd8c9a6, [0, 0, 0]);
  kit.box(city, [300, 0.12, 12], 0xc8b48c, [0, 0, 0]);   // main street
  const rC = rng(31);
  for (let x = -150; x < 150; x += 13) for (let z = -140; z < 140; z += 13) {
    if (Math.abs(z) < 13 && Math.abs(x) < 200) continue;
    if (Math.abs(x) < 32 && Math.abs(z) < 30) continue;
    if (x > 34 && x < 78 && Math.abs(z) < 26) continue;
    if (rC() < 0.12) continue;
    house(kit, city, [x + rC() * 2, z + rC() * 2], 9 + rC() * 3, 8 + rC() * 3, 4 + rC() * 4, (rC() < 0.5 ? 0 : Math.PI / 2), rC() < 0.5 ? 0xeee2c8 : 0xe6d3b0);
  }
  temple(kit, city, [56, 0]).rotation.y = -Math.PI / 2;
  // dry fountain
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(6, 6.4, 1.2, 24, 1, true), kit.mat(0xe8dcc0)); ring.position.set(0, 0.6, 0); ring.castShadow = true; city.add(ring);
  kit.box(city, [1.2, 3.2, 1.2], 0xe8dcc0, [0, 0, 0]);
  const cityCrowd = [];
  for (let n = 0; n < 46; n++) {
    const a = n / 46 * Math.PI * 2 + rC() * 0.1, r = 7.4 + rC() * 9;
    const p = kit.person(city, [Math.cos(a) * r, 0, Math.sin(a) * r]);
    const jug = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.6, 8), kit.mat(0xc0603e)); jug.position.set(0.3, 1.0, 0); p.add(jug);
    p.userData = { a, r, sp: 0.06 + rC() * 0.1 }; cityCrowd.push(p);
  }
  const walkersC = [];
  for (let n = 0; n < 24; n++) { const p = kit.person(city, [0, 0, 0]); p.userData = { x0: -150 + n * 13, z: (n % 2 ? 2.6 : -2.6) + (rC() - 0.5), v: (n % 2 ? 1 : -1) * (1.4 + rC()) }; walkersC.push(p); }
  const cartsC = [oxCart(kit, city, 0xb07a4a), oxCart(kit, city, 0x9a7a5a)];
  const awn = [0xd94f3a, 0x3f7fc4, 0xe8b13a, 0x4fa06a, 0x9b5fb0];
  for (let x = -140; x < -28; x += 8.5) for (const sz of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(x + (sz > 0 ? 3 : 0), 0, sz * 8.2); city.add(g);
    for (const [px, pz] of [[-2, -1.3], [2, -1.3], [-2, 1.3], [2, 1.3]]) kit.box(g, [0.18, 2.6, 0.18], 0x6a4a30, [px, 0, pz]);
    kit.box(g, [4.6, 0.2, 3.2], awn[(((x + 140) / 8.5) | 0) % 5 + (sz > 0 ? 0 : 0)], [0, 2.6, 0]).rotation.x = sz * 0.12;
    kit.box(g, [1.5, 0.21, 3.22], 0xf4efe6, [0, 2.6, 0]).rotation.x = sz * 0.12;
    kit.box(g, [3.6, 0.9, 1.6], 0x8a6a4a, [0, 0, 0]);
    for (let k = 0; k < 5; k++) kit.box(g, [0.5, 0.45, 0.5], [0xe86a5c, 0xf2c14e, 0x6cc3a0, 0xc0603e, 0x9b7fd1][(k + (x | 0)) % 5], [-1.4 + k * 0.7, 0.9, 0]);
    kit.person(g, [0, 0, -sz * 1.4]);
  }
  for (let n = 0; n < 40; n++) { const p = kit.person(city, [0, 0, 0]); p.userData = { x0: -150 + n * 7.5, z: (n % 2 ? 4.5 : -4.5) + (rC() - 0.5) * 2, v: (n % 2 ? 1 : -1) * (1.2 + rC()) }; walkersC.push(p); }
  const lbl50 = kit.label(city, '50 km AWAY', [0, 9.5, 0], 3.2);

  // ======================= ROUTE MODEL (S1-S4) =======================
  const DIO = V3(2600, 0, 1500);
  const hills = [[-150, 0, 62, 30], [-20, 12, 60, 34], [120, -8, 64, 28], [-90, -150, 80, 30], [60, 160, 90, 34], [220, -150, 70, 24], [-230, 150, 70, 26], [230, 140, 60, 20]];
  const Hd = (x, z) => { let h = 0; for (const [hx, hz, r, hh] of hills) h += hh * Math.exp(-((x - hx) ** 2 + (z - hz) ** 2) / (r * r)); return h + Math.sin(x * 0.05) * Math.sin(z * 0.06) * 1.2; };
  const dio = new THREE.Group(); dio.position.copy(DIO); scene.add(dio);
  terrain(dio, [900, 700], [90, 70], Hd, (c, y, slope) => c.set(y > 18 ? 0x93a660 : y > 6 ? 0x9fb06a : 0xb2bf80));
  const rD = rng(12);
  const dTrees = []; for (let n = 0; n < 4000 && dTrees.length < 2200; n++) { const x = -440 + rD() * 880, z = -340 + rD() * 680; if (Math.abs(z) < 12 && Math.abs(x) < 290) continue; if (Math.hypot(x + 275, z) < 16) continue; dTrees.push({ x, y: Hd(x, z) - 0.2, z, s: 1.6 + rD() * 1.6, tall: rD() < 0.3 }); } forest(dio, dTrees, 8);
  const spring = V3(-275, 0, 0), town = V3(275, 0, 0);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 0.6, 20), kit.mat(0x4fa3cc, { roughness: 0.2 })); pool.position.set(spring.x, Hd(spring.x, 0) + 0.5, 0); dio.add(pool);
  for (let n = 0; n < 12; n++) { const a = n / 12 * Math.PI * 2; kit.box(dio, [3, 1.2, 2], 0xd6c8a8, [spring.x + Math.cos(a) * 11, Hd(spring.x, 0), Math.sin(a) * 11]); }
  for (let n = 0; n < 26; n++) house(kit, dio, [town.x + 5 + (n % 5) * 12 - 10, ((n / 5) | 0) * 12 - 28], 8, 7, 4 + (n % 3), 0);
  temple(kit, dio, [town.x - 18, -30]);
  const lblSpring = kit.label(dio, 'SPRING', [spring.x + 14, 24, 0], 10), lblTown = kit.label(dio, 'NÎMES', [town.x + 10, 44, 0], 12);
  const ySpring = Hd(spring.x, 0) + 1.5, yTown = 4.5;
  // straight channel
  const straightPts = []; for (let i = 0; i <= 80; i++) { const k = i / 80; const x = lerp(spring.x + 10, town.x - 22, k); straightPts.push(V3(x, Math.max(Hd(x, 0), 0) + 2.2, 0)); }
  const straightCurve = new THREE.CatmullRomCurve3(straightPts);
  const chanMat = kit.mat(0x58b8e8, { unique: true, emissive: 0x2a8fcf, emissiveIntensity: 0.45, roughness: 0.3 });
  const tubeS = new THREE.Mesh(new THREE.TubeGeometry(straightCurve, 160, 2.6, 8, false), chanMat); dio.add(tubeS); tubeS.castShadow = true;
  // winding route around the hills, hugging the ground
  const wp = [[-265, 0], [-215, 8], [-185, 70], [-135, 92], [-75, 70], [-60, -20], [-20, -82], [40, -68], [62, 20], [100, 82], [160, 78], [200, 30], [253, 0]];
  const wCurve0 = new THREE.CatmullRomCurve3(wp.map(([x, z]) => V3(x, 0, z)));
  const windPts = wCurve0.getSpacedPoints(240).map(p => V3(p.x, Hd(p.x, p.z) + 0.6, p.z));
  const windCurve = new THREE.CatmullRomCurve3(windPts);
  const tubeW = new THREE.Mesh(new THREE.TubeGeometry(windCurve, 480, 2.4, 8, false), chanMat); dio.add(tubeW); tubeW.castShadow = true;
  const idxS = tubeS.geometry.index.count, idxW = tubeW.geometry.index.count;
  const pulses = []; for (let n = 0; n < 28; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3.0, 10, 8), kit.mat(0xdff6ff, { emissive: 0x9fe0ff, emissiveIntensity: 0.6 })); dio.add(m); pulses.push(m); }
  const lblGrad = kit.label(dio, '25 cm PER km', [-188, 30, 0], 6);
  // surveyors with poles near the winding route
  const surveyors = [];
  for (const [x, z] of [[-112, 104], [-100, 98], [-124, 96]]) {
    const y = Hd(x, z); const p = kit.person(dio, [x, y, z], 1.6);
    const pole = kit.rod(dio, [x + 0.9, y, z], [x + 0.9, y + 4.2, z], 0.07, 0xe86a5c); const cross = kit.box(dio, [2.2, 0.1, 0.1], 0x5a3d26, [x + 0.9, y + 4.1, z]);
    surveyors.push({ p, pole, cross, x, z, y });
  }
  const groma = []; for (let n = 0; n < 6; n++) { const x = -175 + n * 14, z = 92 - Math.abs(n - 3) * 6; const y = Hd(x, z); groma.push(kit.rod(dio, [x, y, z], [x, y + 5, z], 0.12, n % 2 ? 0xe86a5c : 0xffffff)); }

  // ======================= Gus + family =======================
  const gus = kit.pigeon(scene, 1.25); gus.visible = false;
  const fam = []; for (let n = 0; n < 5; n++) { const p = kit.pigeon(scene, 0.85 + (n % 2) * 0.1); p.visible = false; fam.push(p); }
  const famStones = [[2.75 - 1.3, 11.5], [2.75 + 1.3, 6.5], [2.75 - 1.3, 6.5], [2.75 + 1.3, 16.5], [2.75 - 1.3, 16.5]];
  const gusStone = [2.75 + 1.3, 11.5];
  const bubHome = kit.bubble(scene, 'Home sweet home!', [0, 0, 0], 1.3); bubHome.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.9); bubNext.visible = false;

  // titles + sealing labels
  const title = kit.label(scene, 'PONT DU GARD', [20, 92, 0], 22);
  const sub = kit.label(scene, 'Nîmes aqueduct · 1st century AD', [20, 66, 0], 10);
  const lblOil = kit.label(scene, 'OLIVE OIL', [-1.5, 51.0, -0.2], 1.0);
  const lblPaste = kit.label(scene, 'LIME + PORK FAT + FIG JUICE', [0, 51.0, -0.2], 0.8);
  const lblCrust = kit.label(scene, 'UP TO 28 cm', [6.5, 49.75, 0], 0.5);
  const allLabels = [lbl49, warn, ...lblT, lbl25, lblKey, lblMortar, lbl6t, lblEle, lbl50, lblSpring, lblTown, lblGrad, title, sub, lblOil, lblPaste, lblCrust];
  allLabels.forEach(l => (l.visible = false));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showLbl = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + (sun.position.x - sun.target.position.x - 120) * 0, sun.position.y, z + 140); };

  // word cues
  const tW50 = at(/^50/, 0, 1.6);
  const tSmall = T0(2), tW25 = at(/^25/, T0(3), T0(3) + 2.8);
  const tW49 = at(/^50/, T0(5), T0(5) + 2.4);
  const tSix = at(/^six/i, T0(8), T0(8) + 1.4), tEleven = at(/^11/, T0(8), T0(8) + 2.6), tFT = at(/^47/, T0(8), T0(8) + 3.5);
  const tSpan = at(/^25/, T0(9), T0(9) + 1.4);
  const tSixT = at(/^six/i, T0(10), T0(10) + 1.6), tEle = at(/^elephant/i, T0(10), T0(10) + 3.2);
  const tOil = at(/^olive/i, T0(17), T0(17) + 2.4), tLime = at(/^lime/i, T0(17), T0(17) + 3.3), tFig = at(/^fig/i, T0(17), T0(17) + 4.3);
  const t28 = at(/^28/, T0(18), T0(18) + 3.6);
  const tKey = at(/^keystone/i, T0(14), T0(14) + 3.0);

  // ---------------- timeline ----------------
  on(t => {
    const inCity = t < T0(1), inDio = t >= T0(1) && t < T0(5);
    focusSun(inCity ? CITY.x : inDio ? DIO.x : 0, inCity ? CITY.z : inDio ? DIO.z : 20);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // --- city (S0)
    cityCrowd.forEach((p, n) => { const u = p.userData, a = u.a + t * u.sp; p.position.set(Math.cos(a) * u.r, Math.abs(Math.sin(t * 7 + n)) * 0.1, Math.sin(a) * u.r); p.rotation.y = -a; });
    walkersC.forEach(p => { const u = p.userData; p.position.set(-150 + (((u.x0 + 150) + u.v * t) % 300 + 300) % 300, Math.abs(Math.sin(t * 8 + u.x0)) * 0.1, u.z); });
    cartsC.forEach((c, n) => { c.position.set(n ? 40 - t * 3.5 : -70 + t * 4, 0, n ? -6 : 6); c.rotation.y = n ? Math.PI : 0; c.userData.roll(t); });
    showLbl(lbl50, t, tW50 - 0.1, T0(1));

    // --- route model (S1-S4)
    const gS = prog(t, T0(1) + 0.3, 2.6, ease.inOut);
    tubeS.visible = t >= T0(1) && t < T0(4) + 1.2; tubeS.geometry.setDrawRange(0, Math.floor(idxS * gS / 6) * 6);
    if (tubeS.visible) tubeS.position.y = -6 * prog(t, T0(4) + 0.2, 1.0);
    const gW = prog(t, T0(4) + 0.3, 2.0, ease.inOut);
    tubeW.visible = t >= T0(4) + 0.3; tubeW.geometry.setDrawRange(0, Math.floor(idxW * gW / 6) * 6);
    tubeW.position.y = -1.3 * prog(t, T0(4) + 1.8, 1.2);
    const onWind = t >= T0(4) + 0.8;
    pulses.forEach((m, n) => {
      const sp = t < T0(3) ? 0.09 : t < T0(4) ? 0.018 : 0.05;
      const base = t < T0(3) ? (t - T0(1)) * 0.09 : (T0(3) - T0(1)) * 0.09 + (t - T0(3)) * (t < T0(4) ? 0.018 : 0.05);
      const k = ((n / pulses.length + base) % 1 + 1) % 1;
      const curve = onWind ? windCurve : straightCurve, lim = onWind ? gW : gS;
      m.visible = (inDio) && k < lim; if (!m.visible) return;
      const p = curve.getPointAt(k); m.position.set(p.x, p.y + 0.4 + (onWind ? -1.3 * prog(t, T0(4) + 1.8, 1.2) : 0), p.z);
      const s = 0.8 + 0.3 * Math.sin(t * 6 + n); m.scale.setScalar(s);
    });
    showLbl(lblSpring, t, T0(1) + 0.2, T0(2)); showLbl(lblTown, t, T0(1) + 1.8, T0(2));
    showLbl(lblGrad, t, tW25 - 0.1, T0(4));
    surveyors.forEach((s, n) => { const k = Math.sin(t * 2 + n) * 0.6; s.p.position.x = s.x + k; s.pole.position.x = s.x + 0.9 + k; s.cross.position.x = s.x + 0.9 + k; s.cross.rotation.y = t * 0.8 + n; });
    groma.forEach((g, n) => kit.growRod(g, prog(t, T0(4) + 0.2 + n * 0.25, 0.3, ease.back)));

    // --- trough at the cliff (S5)
    trough.visible = t >= T0(5) && t < T0(6);
    if (trough.visible) {
      drops.forEach((d, n) => { const u = ((t * 0.9 + n / drops.length) % 1); d.position.set(TX1 + 0.6 + u * 4, yEdge - 0.1 - 22 * u * u * 2.2, (((n * 37) % 9) / 9 - 0.5) * 1.2); d.rotation.x = t * 3 + n; });
      ripples.forEach((r, n) => { const u = ((t * 0.12 + n / ripples.length) % 1); const x = lerp(TX1 - 70, TX1, u); r.position.set(x, Math.max(trY(x), trY(TX1)) + 0.27, ((n % 3) - 1) * 0.35); });
    }
    const dimOn = t >= T0(5) && t < T0(6);
    kit.growRod(dimRod, dimOn ? prog(t, tW49 - 0.6, 0.6, ease.out) : 0); dimTicks.forEach(d => (d.visible = dimOn && t > tW49 - 0.6));
    showLbl(lbl49, t, tW49, T0(6));

    // --- skinny arcade (S6)
    skinny.visible = t >= T0(6) && t < T0(7) + 0.4;
    if (skinny.visible) {
      const r = prog(t, T0(6) + 0.1, 0.9, ease.out); skinny.scale.y = Math.max(0.01, r);
      const wob = prog(t, T0(6) + 1.1, 0.4) * Math.sin((t - T0(6)) * 9) * 0.035 * (1 + prog(t, T0(6) + 1.5, 1.0) * 1.5);
      skinny.rotation.x = wob; skinnyMat.color.setRGB(1, 1 - 0.45 * prog(t, T0(6) + 1.2, 0.6), 1 - 0.45 * prog(t, T0(6) + 1.2, 0.6));
      skinny.position.y = -60 * prog(t, T0(7) - 0.1, 0.5, ease.in);
    }
    showLbl(warn, t, T0(6) + 1.3, T0(7));

    // --- the three tiers rise (S7-S8), stay for the rest
    const rise = [prog(t, tSix - 0.3, 1.1, ease.out), prog(t, tEleven - 0.4, 1.1, ease.out), prog(t, tFT - 0.4, 1.1, ease.out)];
    tiers.forEach((g, i) => { const T = g.userData.T; g.visible = rise[i] > 0.001; g.position.y = (T.y0 - 60) * (1 - rise[i]) * (i === 0 ? 1 : 0.6) - (1 - rise[i]) * 10; });
    cornices[0].visible = rise[1] > 0.5; cornices[1].visible = rise[2] > 0.5;
    chan.visible = rise[2] > 0.95;
    chan.position.y = 0;
    knobs.forEach(k => (k.visible = rise[1] > 0.99));
    showLbl(lblT[0], t, tSix, T0(9)); showLbl(lblT[1], t, tEleven, T0(9)); showLbl(lblT[2], t, tFT, T0(9));

    // --- span (S9)
    const spOn = t >= T0(9) && t < T0(10);
    kit.growRod(spanRod, spOn ? prog(t, tSpan - 0.4, 0.6, ease.out) : 0); spanTicks.forEach(s => (s.visible = spOn && t > tSpan - 0.4));
    showLbl(lbl25, t, tSpan, T0(10));

    // --- construction yard (S10-S14)
    yard.visible = t >= T0(10) - 0.05 && t < T0(15);
    if (yard.visible) {
      // S10 cart + elephant
      const ck = prog(t, T0(10), D(10) + 0.4, ease.linear);
      cart.position.set(lerp(29, 34, ck), 0, 70); cart.userData.roll(t); ele.userData.anim(t);
      const cg = cart.userData.cargo.getWorldPosition(V3(0, 0, 0)); lbl6t.position.set(cg.x, 4.6, 70);
      yWorkers.forEach((p, n) => { p.position.x = 12 + ((n * 7 + t * (1.2 + (n % 3) * 0.3)) % 44); });
      // S11 crane lift onto the right pier (course 7)
      const lk = prog(t, T0(11) + 0.2, D(11) * 0.75, ease.inOut);
      const up = clamp(lk / 0.6), over = clamp((lk - 0.6) / 0.4);
      const bp = V3(AX + 9, lerp(0, 9.2, ease.inOut(up)) - 1.7 * ease.inOut(over), lerp(AZ + 5.5, AZ, ease.inOut(over)));
      liftBlock.position.set(bp.x, bp.y + 0.48, bp.z); liftBlock.visible = t >= T0(10);
      pierBlocks.R.forEach(b => (b.visible = b.userData.c < 7));
      setRod(rope, tipW, V3(bp.x, bp.y + 0.96, bp.z)); crane.userData.set(t, bp.y);
      // S12 left pier: top three courses drop in, no mortar
      pierBlocks.L.forEach((b, n) => {
        const c = b.userData.c; if (c < 5) { b.visible = true; b.position.y = c + 0.48; return; }
        const td = T0(12) + 0.4 + ((c - 5) * 2 + (n % 2)) * 0.5; b.visible = t >= td - 0.5;
        b.position.y = c + 0.48 + 7 * (1 - prog(t, td - 0.5, 0.5, ease.in));
      });
      // S13: stones without a frame -> tip and fall; S14: frame, stones, keystone, frame lowers
      const s13 = t >= T0(13) && t < T0(14);
      vous.forEach((v, k) => {
        const ord = placeOrder.indexOf(k);
        let vis = false, off = V3(0, 0, 0), rz = 0;
        if (s13 && ord < 6) {
          const tp = T0(13) + 0.15 + ord * 0.22; vis = t >= tp; off.y = 5 * (1 - prog(t, tp, 0.25, ease.out));
          const f = prog(t, T0(13) + 1.65, 0.9, ease.in); const side = Math.cos(v.mid) < 0 ? -1 : 1;
          rz = -side * f * 1.2; off.y -= f * (8 + Math.sin(v.mid) * 6); off.x = -side * f * 2.5;
        } else if (t >= T0(14)) {
          const tp = T0(14) + 0.7 + ord * ((tKey - 0.3 - T0(14) - 0.7) / 12); vis = t >= tp; off.y = 5 * (1 - prog(t, tp, 0.3, ease.out));
        }
        v.piv.visible = vis; v.piv.position.set(AX + off.x, AY + off.y, AZ); v.piv.rotation.z = rz;
      });
      frame.visible = t >= T0(14);
      frame.position.y = -9 * (1 - prog(t, T0(14), 0.6, ease.out)) - 1.6 * prog(t, tKey + 0.6, 0.7);
    }
    showLbl(lbl6t, t, tSixT, T0(11)); showLbl(lblEle, t, tEle, T0(11)); showLbl(lblMortar, t, T0(12) + 0.6, T0(13)); showLbl(lblKey, t, tKey, T0(15));

    // --- protruding stones + scaffolding (S15), Gus family (S16)
    knobMat.emissiveIntensity = t >= T0(15) && t < T0(17) ? 0.35 + 0.35 * Math.sin((t - T0(15)) * 6) : 0;
    scaff.visible = t >= T0(15) && t < T0(16);
    if (scaff.visible) scaffParts.forEach((s, n) => { const k = prog(t, T0(15) + 0.4 + (s.pole ? 0 : 0.3 + s.y * 0.04), 0.5, ease.out); if (s.plank || !s.m.userData.len) kit.popScale(s.m, k); else kit.growRod(s.m, k); });
    scaffWorkers.forEach(p => (p.visible = scaff.visible && t > T0(15) + 1.5));

    // Gus
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16), 1.3, ease.out);
      gus.position.set(lerp(gusStone[0] + 16, gusStone[0], k), lerp(gusStone[1] + 9, gusStone[1] + 0.3, k), lerp(16, 3.5, k));
      gus.rotation.y = k < 0.98 ? Math.PI * 0.75 : Math.PI / 2 + Math.sin(t * 3) * 0.3; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) - 0.1) {
      gOn = true; const k = prog(t, T0(20) - 0.1, 1.2, ease.out);
      gus.position.set(lerp(-34, -20, k), lerp(TOP + 10, TOP + 0.18, k), lerp(14, 0.4, k)); gus.rotation.y = k < 0.98 ? 0.5 : Math.PI / 2 + Math.sin(t * 2.5) * 0.35; gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    fam.forEach((p, n) => {
      const ta = T0(16) + 1.0 + n * 0.32; p.visible = t >= ta && t < T0(17); if (!p.visible) return;
      const k = prog(t, ta, 1.0, ease.out), [sx, sy] = famStones[n];
      p.position.set(lerp(sx + 12 - n * 5, sx, k), lerp(sy + 8, sy + 0.3, k), lerp(14, 3.5, k));
      p.rotation.y = k < 0.98 ? Math.PI * 0.7 : Math.PI / 2 + Math.sin(t * 3 + n) * 0.4; p.userData.flap(t + n, k < 0.98);
    });
    bubHome.position.set(gusStone[0] + 0.2, gusStone[1] + 2.4, 3.8); showLbl(bubHome, t, T0(16) + 1.6, T0(17));

    // --- channel cutaway (S17-S18)
    const cut = t >= T0(17) && t < T0(19);
    coverCut.forEach(c => (c.visible = !cut)); nearCut.visible = !cut;
    layers[0].visible = cut; layers[1].visible = cut && t >= tOil; layers[2].visible = cut && t >= tLime;
    layers.forEach((g, i) => { if (g.visible) { const k = i === 0 ? 1 : prog(t, i === 1 ? tOil : tLime, 0.5, ease.out); g.scale.set(Math.max(0.01, k), 1, 1); g.position.x = CX0 * (1 - k); } });
    showLbl(lblOil, t, tOil, tLime); showLbl(lblPaste, t, tLime, T0(18));
    cutWater.visible = cut && t > tFig - 0.2;
    if (cutWater.visible) { const k = prog(t, tFig - 0.2, 1.0, ease.out); cutWater.scale.x = Math.max(0.01, k); cutWater.position.x = CX0 + (CX1 - CX0) * k / 2; }
    chWater.visible = !cut;
    flecks.forEach((f, n) => { f.visible = cutWater.visible; if (!f.visible) return; const u = ((n * 0.137 + t * 0.35) % 1); f.position.set(CX0 + u * (CX1 - CX0) * cutWater.scale.x, cutWater.position.y + 0.57, (((n * 0.61) % 1) - 0.5) * (CH.w - 0.3) * cutWater.scale.z); });
    // crust bands growing
    const crK = t >= T0(18) ? prog(t, T0(18) + 0.4, t28 - T0(18) + 0.4, ease.inOut) : 0;
    crust.forEach((g, b) => {
      const k = clamp(crK * 4 - b); g.visible = cut && k > 0.001; if (!g.visible) return;
      const th = 0.07 * k, base = 0.07 * b, { fl, fw, nw } = g.userData;
      fl.scale.y = th; fl.position.y = CH.floor + 0.14 + base + th / 2; fl.scale.z = (CH.w - 2 * base) / CH.w;
      fw.scale.set(1, TOP - CH.floor - 0.2 - base, th); fw.position.set(CX0 + 15, CH.floor + 0.14 + (TOP - CH.floor - 0.2 - base) / 2, -CH.w / 2 + 0.14 + base + th / 2);
      nw.scale.set(1, TOP - CH.floor - 0.2 - base, th); nw.position.set(nw.position.x, CH.floor + 0.14 + (TOP - CH.floor - 0.2 - base) / 2, CH.w / 2 - base - th / 2);
    });
    if (cut) { const nar = 0.28 * crK; cutWater.scale.z = (CH.w - 2 * nar) / CH.w; cutWater.position.y = CH.floor + 0.03 + nar; }
    showLbl(lblCrust, t, t28, T0(19));

    // --- titles
    showLbl(title, t, T0(19) + 0.6, T0(20)); showLbl(sub, t, T0(19) + 1.1, T0(20));
    bubNext.position.set(gus.position.x + 0.3, gus.position.y + 1.6, gus.position.z + 0.2); showLbl(bubNext, t, T0(20) + 1.1, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const C = CITY, Dd = DIO;
  const ax = AX, az = AZ;
  dir.add({ t0: 0, from: { pos: [C.x - 112, 3.2, C.z + 5], look: [C.x - 62, 2.6, C.z + 1] }, to: { pos: [C.x - 18, 5.5, C.z + 3.5], look: [C.x, 3, C.z] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [Dd.x - 285, 58, Dd.z + 120], look: [Dd.x - 245, 8, Dd.z] }, to: { pos: [Dd.x + 165, 60, Dd.z + 130], look: [Dd.x + 232, 8, Dd.z] }, ease: ease.inOut, drift: 0.1, push: 0 })
    .add({ t0: T0(2), from: { pos: [Dd.x - 306, 12, Dd.z + 30], look: [Dd.x - 268, 4, Dd.z] }, to: { pos: [Dd.x - 188, 40, Dd.z + 60], look: [Dd.x - 158, 24, Dd.z] }, push: 0.05 })
    .add({ t0: T0(4), from: { pos: [Dd.x - 48, 12, Dd.z + 152], look: [Dd.x - 110, 6, Dd.z + 100] }, to: { pos: [Dd.x - 178, 20, Dd.z + 152], look: [Dd.x - 110, 2, Dd.z + 70] }, drift: 0.2 })
    .add({ t0: T0(5), from: { pos: [-188, 50, 9], look: [-100, 24, -3] }, to: { pos: [-138, 64, 24], look: [-55, 6, -4] }, push: 0.05, drift: 0.15 })
    .add({ t0: T0(6), from: { pos: [65, 8, 95], look: [0, 25, 0] }, to: { pos: [15, 32, 55], look: [-15, 30, 0] } })
    .add({ t0: T0(7), orbit: { center: [25, 0, 0], radius: 160, radius2: 120, height: 15, height2: 55, a0: 1.15, a1: -0.35, lookY: 24 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [16, 3.5, 66], look: [-11, 10, 0] }, to: { pos: [-6, 2.5, 22], look: [-12, 11, 0] }, push: 0.05 })
    .add({ t0: T0(10), from: { pos: [39, 5.5, 91], look: [33, 3, 70] }, to: { pos: [22, 6, 90], look: [26, 3, 70] }, push: 0.08 })
    .add({ t0: T0(11), from: { pos: [ax + 30, 9, az + 30], look: [ax + 9, 7, az + 2] }, to: { pos: [ax - 16, 10, az + 20], look: [ax - 9, 7, az] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(13), from: { pos: [ax + 16, 7, az + 25], look: [ax, 11, az] }, to: { pos: [ax - 10, 12, az + 21], look: [ax, 13, az] }, push: 0.05 })
    .add({ t0: T0(15), from: { pos: [40, 10, 46], look: [-10, 12, 3] }, to: { pos: [18, 14, 26], look: [-6, 12, 3] } })
    .add({ t0: T0(16), from: { pos: [18, 17, 22], look: [3.5, 11.5, 3] }, to: { pos: [8.5, 12.5, 11.5], look: [3.2, 11.3, 3] }, push: 0, drift: 0.25 })
    .add({ t0: T0(17), from: { pos: [-12, 55, 13], look: [-1, 48, 0] }, to: { pos: [5, 53, 10], look: [0.5, 48, 0] }, push: 0.1, drift: 0.15 })
    .add({ t0: T0(18), from: { pos: [-7, 50.6, 3.8], look: [8, 47.8, 0] }, to: { pos: [1.5, 49.2, 1.5], look: [9, 47.8, 0] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(19), from: { pos: [85, 5, 150], look: [10, 30, 0] }, to: { pos: [-75, 36, 120], look: [25, 38, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(20), orbit: { center: [-20, TOP, 0], radius: 8, radius2: 4.5, height: 4, height2: 1.5, a0: 1.0, a1: -0.5, lookY: 0.8 }, push: 0 });
  dir.punch([tW50, tSmall, tW25, tW49, T0(7), tSix, tEleven, tFT, tSpan, tSixT, tEle, tKey, T0(13) + 1.65, t28, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [tW50, T0(1) + 0.2, tW25, tW49, tSix, tEleven, tFT, tSpan, tSixT, tEle, T0(12) + 0.6, tKey, tOil, tLime, t28, T0(19) + 0.6, T0(16) + 1.6, T0(20) + 1.1].forEach(t => t != null && sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: T0(12) + 0.4 + i * 0.5, type: 'thud' });
  sfx.push({ t: T0(11) + 0.2 + D(11) * 0.75, type: 'thud' }, { t: T0(13) + 2.4, type: 'thud' }, { t: tKey, type: 'ding' }, { t: T0(6) + 1.3, type: 'ding' });

  // labels always on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: warn if a shot's look target is blocked by terrain/bridge
  scene.updateMatrixWorld(true);
  const occl = [ground]; tiers.forEach(g => g.traverse(x => x.isMesh && occl.push(x)));
  dir.shots.forEach((s, n) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear(occl, e.pos, e.look, 1.5)) console.error(`pont-du-gard: shot ${n} view blocked`, e.pos); });
  console.error(`pont-du-gard: ${knobs.length} knobs, ${covers.length} covers`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
