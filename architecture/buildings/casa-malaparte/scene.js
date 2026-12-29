// Casa Malaparte (Capri) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. Sea level y = 0. A rocky headland runs along +x into the sea; its flat top sits at Y0 = 32.
// The long red house lies along x on the ridge (x -12..24), the wedge staircase climbs from the land end (x -28)
// to the roof terrace (y = ROOF). The island rises to the west (-x); the Faraglioni-like sea stacks stand to the south-east.
import { withFollow, placeHud, checkLabels, terrain, inst } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i)) || {}).s;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  scene.fog.near = 350; scene.fog.far = 1500;
  camera.far = 5000; camera.updateProjectionMatrix();

  // ======================= headland, island, sea =======================
  const Y0 = 32;
  const HX0 = -12, HX1 = 24, HW = 4.5;               // house footprint (x range, half width)
  const LOW = 3.4, FL = 3.7, TOP = 7.0, ROOFT = 7.4;   // lower storey, upper floor, wall top, roof slab top (above Y0)
  const ROOF = Y0 + ROOFT;
  const ridge = x => {
    if (x > 28) return Y0 - (Y0 + 12) * sm((x - 28) / 24);
    if (x < -70) return Y0 + 62 * sm((-70 - x) / 210);
    return Y0;
  };
  const hw = x => 13 + (x < -50 ? (-50 - x) * 0.9 : 0) - (x > 20 ? (x - 20) * 0.15 : 0);
  const fpDist = (x, z) => Math.max(0, Math.max(-30 - x, x - 27), Math.abs(z) - 6.5);
  const H = (x, z) => {
    const r = ridge(x), d = Math.abs(z) - hw(x);
    let y = d <= 0 ? r : r - (r + 12) * sm(d / 11);
    const n = 0.9 * Math.sin(x * 0.31 + z * 0.17) * Math.sin(z * 0.29 - x * 0.11) + 0.55 * Math.sin(x * 0.73 + 1.3) * Math.cos(z * 0.61);
    const wgt = d > -1 ? 2.6 : 0.5 * sm(fpDist(x, z) / 6);
    y += n * wgt;
    if (fpDist(x, z) <= 0) y = Y0 - 0.03;
    return Math.max(-12, y);
  };
  const pathZ = x => 6 * Math.sin(x * 0.03) + 1;
  const ter = terrain(scene, [-430, -270, 210, 270], 3, H, (c, y, st, x, z) => {
    if (x < -30 && x > -200 && Math.abs(z - pathZ(x)) < 1.4 && st < 0.8) c.set(0xcdb894);
    else if (y < 1.2) c.set(0x5f5850);
    else if (st > 1.1) c.set(y > 20 ? 0xa39582 : 0x8c7f6d);
    else if (st > 0.6) c.set(0x9b8f78);
    else if (x < -60) c.set(0x7d9a52);
    else c.set(0x8aa25a);
  });
  ter.material.side = THREE.FrontSide;
  const sea = kit.water(scene, [6000, 6000], [0, 0, 0]);
  const outdoor = [ter, sea];
  const rP = rng(5);
  // pines + maquis
  const trunks = [], cones = [], bushes = [];
  const addPine = (x, z, s) => {
    const y = H(x, z);
    trunks.push({ p: [x, y + 2 * s, z], s: [0.5 * s, 4 * s, 0.5 * s], c: 0x7a5a3e });
    cones.push({ p: [x, y + 6 * s, z], s: [5.2 * s, 3.4 * s, 5.2 * s], c: [0x3e6b3a, 0x4a7a43, 0x37603a][Math.floor(rP() * 3)] });
  };
  for (let n = 0; n < 6000 && trunks.length < 520; n++) {
    const x = -420 + rP() * 400, z = -250 + rP() * 500;
    if (Math.abs(z) - hw(x) > -6 || Math.abs(z - pathZ(x)) < 3 || x > -34) continue;
    if (x < -220 && Math.abs(z) < 130 && rP() < 0.7) continue;
    addPine(x, z, 0.8 + rP() * 0.6);
  }
  for (let n = 0; n < 1400; n++) {
    const x = -200 + rP() * 230, z = (rP() - 0.5) * 2 * hw(x);
    if (fpDist(x, z) < 3 || Math.abs(z - pathZ(x)) < 1.8 || Math.abs(z) - hw(x) > -1) continue;
    const sc = 0.5 + rP() * 1.1;
    bushes.push({ p: [x, H(x, z) + sc * 0.3, z], s: [sc * 1.5, sc, sc * 1.3], r: rP() * 6, c: [0x4f7d3a, 0x5f8f42, 0x6f8f4a, 0x7f9a52, 0x8aa25a][Math.floor(rP() * 5)] });
  }
  const cyl6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6), ico = new THREE.IcosahedronGeometry(1, 0);
  outdoor.push(inst(scene, kit.mat(0xffffff), trunks, cyl6), inst(scene, kit.mat(0xffffff), cones, new THREE.SphereGeometry(0.5, 7, 4)));
  const bushInst = inst(scene, kit.mat(0xffffff, { flatShading: true }), bushes, ico);
  // white Capri town on the island hill
  const blocks = [];
  for (let x = -400; x <= -230; x += 11) for (let z = -120; z <= 120; z += 11) {
    if (rP() > 0.55) continue;
    const xx = x + rP() * 4, zz = z + rP() * 4, y = H(xx, zz); if (Math.abs(zz) - hw(xx) > -8) continue;
    const w = 6 + rP() * 4, d = 6 + rP() * 4, h = 4 + rP() * 6;
    blocks.push({ p: [xx, y + h / 2 - 1, zz], s: [w, h, d], c: [0xf5f1e8, 0xf2e6cf, 0xe8dcc4, 0xfaf7f0, 0xf0d9b5][Math.floor(rP() * 5)] });
  }
  outdoor.push(inst(scene, kit.mat(0xffffff), blocks));
  // sea stacks (south-east) built from squashed rock lumps
  const stackRocks = [];
  [[150, -130, 88], [195, -165, 104], [238, -140, 72]].forEach(([x, z, h], si) => {
    for (let k = 0; k < 9; k++) { const f = k / 8, s = lerp(26, 9, f) * (0.85 + rP() * 0.3); stackRocks.push({ p: [x + (rP() - 0.5) * 6, -10 + f * h, z + (rP() - 0.5) * 6], s: [s, s * 1.1, s * 0.9], r: rP() * 6, c: [0x9d8f7c, 0x8c7f6d, 0xa89a86][(k + si) % 3] }); }
  });
  outdoor.push(inst(scene, kit.mat(0xffffff, { flatShading: true }), stackRocks, ico));
  // boulders along the shore of the headland
  const boulders = [];
  for (let n = 0; n < 420; n++) {
    const x = -120 + rP() * 190, side = rP() > 0.5 ? 1 : -1;
    let z = side * (hw(x) + 4 + rP() * 9); if (x > 46) z = (rP() - 0.5) * 30;
    const xx = x > 46 ? 50 + rP() * 12 : x;
    const s = 0.6 + rP() * 2.4;
    boulders.push({ p: [xx, Math.max(-0.6, H(xx, z)) + s * 0.2, z], s: [s * 1.3, s, s * 1.1], r: rP() * 6, c: [0x7a6f62, 0x6b6258, 0x8c7f6d][n % 3] });
  }
  const boulderInst = inst(scene, kit.mat(0xffffff, { flatShading: true }), boulders, ico);
  // shoreline foam (pulses) + wave caps (drift)
  const foamL = [];
  for (let x = -200; x < 70; x += 1.6) for (let z = -90; z < 90; z += 1.6) {
    const y = H(x, z); if (y > -2.5 && y < 0.6 && rP() < 0.75) foamL.push({ x: x + rP(), z: z + rP(), ph: rP() * 6, s: 1 + rP() * 1.5 });
  }
  const foam = inst(scene, kit.mat(0xffffff, { roughness: 0.6 }), foamL.map(f => ({ p: [f.x, 0.05, f.z], s: [f.s, 0.08, f.s * 0.6] })), null, false);
  const capL = [];
  for (let n = 0; n < 1700; n++) {
    const near = n < 900;
    const x = near ? 40 + rP() * 240 : -300 + rP() * 700, z = near ? -90 + rP() * 90 : -400 + rP() * 800;
    if (H(x, z) > -1) continue;
    capL.push({ x, z, ph: rP() * 6, s: 0.7 + rP() * 1.4, r: rP() * 0.6 });
  }
  const caps = inst(scene, kit.mat(0xffffff, { roughness: 0.6 }), capL.map(c => ({ p: [c.x, 0.08, c.z], s: [c.s, 0.1, c.s * 0.4] })), null, false);
  outdoor.push(foam, caps);
  const _oo = new THREE.Object3D();
  on(t => {
    foamL.forEach((f, i) => { const k = 0.6 + 0.5 * Math.sin(t * 2.2 + f.ph); _oo.position.set(f.x, 0.05, f.z); _oo.rotation.set(0, f.ph, 0); _oo.scale.set(f.s * k, 0.08, f.s * 0.6 * k); _oo.updateMatrix(); foam.setMatrixAt(i, _oo.matrix); });
    foam.instanceMatrix.needsUpdate = true;
    capL.forEach((c, i) => { const k = Math.max(0.05, Math.sin(t * 1.3 + c.ph)); _oo.position.set(c.x - ((t * 2.5 + c.ph * 3) % 12), 0.08, c.z); _oo.rotation.set(0, c.r, 0); _oo.scale.set(c.s * k, 0.1, c.s * 0.4 * k); _oo.updateMatrix(); caps.setMatrixAt(i, _oo.matrix); });
    caps.instanceMatrix.needsUpdate = true;
  });
  // hook corridor: swell lines across the flight path + rocks on both sides
  const hookA = V3(250, 3, -36), hookB = V3(66, 4, -2);
  const hDir = hookB.clone().sub(hookA).normalize(), hSide = V3(-hDir.z, 0, hDir.x), hLen = hookA.distanceTo(hookB);
  const swellL = [];
  for (let d = 0; d < hLen + 10; d += 2.2) for (const [off, w, c] of [[0, 0.7, 0xffffff], [0.9, 1.0, 0x3d7ea6]]) {
    const p = hookA.clone().addScaledVector(hDir, d + off);
    if (H(p.x, p.z) > -1.5) continue;
    swellL.push({ p: [p.x, 0.07 + (c === 0xffffff ? 0.03 : 0), p.z], s: [w, 0.08, 26 + (d % 7)], r: -Math.atan2(hDir.z, hDir.x), c });
  }
  const swell = inst(scene, kit.mat(0xffffff, { roughness: 0.6 }), swellL, null, false);
  const corrL = [];
  for (let d = 0; d < hLen - 8; d += 1.3) for (const sd of [-1, 1]) {
    const lat = sd * (4 + rP() * 9), p = hookA.clone().addScaledVector(hDir, d).addScaledVector(hSide, lat), s = 0.8 + rP() * 2.6;
    corrL.push({ p: [p.x, s * 0.25, p.z], s: [s * 1.3, s * (0.8 + rP() * 0.8), s], r: rP() * 6, c: [0x4a433c, 0xb8a990, 0x6b6258, 0x9d8f7c][Math.floor(rP() * 4)] });
  }
  const corr = inst(scene, kit.mat(0xffffff, { flatShading: true }), corrL, ico);
  on(t => { swell.visible = corr.visible = t < T0(1); swell.position.copy(hDir).multiplyScalar(-((t * 3) % 2.2)); });
  // clouds
  const clouds = [], rCl = rng(15);
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); scene.add(g); outdoor.push(g);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + rCl() * 22, 1), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 40 - 80, rCl() * 10, rCl() * 30); g.add(m); } g.scale.set(1, 0.38, 1);
    clouds.push({ g, a: rCl() * 6.28, r: 750 + rCl() * 300, y: 260 + rCl() * 90, v: 0.012 + rCl() * 0.01 });
  }
  on(t => clouds.forEach(c => { const a = c.a + c.v * t; c.g.position.set(Math.cos(a) * c.r, c.y, Math.sin(a) * c.r); c.g.rotation.y = -a; }));
  // spray bursts at the foot of the tip
  const sprayL = [];
  for (let n = 0; n < 70; n++) sprayL.push({ m: new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + rP() * 0.6, 0), kit.mat(0xffffff, { roughness: 0.5 })), x: 53 + rP() * 5, z: (rP() - 0.5) * 22, vx: 2 + rP() * 5, vy: 8 + rP() * 10, ph: rP() });
  sprayL.forEach(s => scene.add(s.m));
  on(t => sprayL.forEach(s => { const lt = (t * 0.6 + s.ph) % 1 * 2.2; s.m.visible = lt < 2 && t < T0(2); s.m.position.set(s.x + s.vx * lt, Math.max(0, s.vy * lt - 4.9 * lt * lt), s.z); s.m.scale.setScalar(1 - lt * 0.35); }));

  // boats (hull + cabin + wake)
  const mkBoat = (col, s = 1) => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [5 * s, 1.0 * s, 2 * s], col, [0, 0, 0]);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1 * s, 1.8 * s, 4), kit.mat(col)); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.position.set(3.3 * s, 0.5 * s, 0); bow.scale.set(1, 1, 1); g.add(bow);
    kit.box(g, [1.8 * s, 1.0 * s, 1.5 * s], 0xf4f1ea, [-0.6 * s, 1.0 * s, 0]);
    kit.box(g, [0.6 * s, 0.5 * s, 1.52 * s], 0x2d3a46, [-0.1 * s, 1.35 * s, 0]);
    const wake = []; for (let k = 0; k < 6; k++) { wake.push(kit.box(scene, [1.6, 0.08, 1.0], 0xffffff, [0, 0.05, 0], { center: true })); }
    return { g, wake };
  };
  const boats = [];
  [[0x2f6fb0, 120, 0.06, 0], [0xf2f2ee, 150, -0.05, 2], [0xd9603b, 60, 0.09, 4], [0xf2c14e, 170, 0.04, 1], [0xffffff, 90, -0.07, 5]].forEach(([c, r, v, a0]) => boats.push({ ...mkBoat(c, 1.3), r, v, a0 }));
  on(t => boats.forEach(b => {
    const vis = !interior || true; b.g.visible = vis;
    const a = b.a0 + b.v * t, cx = 150, cz = -90;
    b.g.position.set(cx + Math.cos(a) * b.r, 0.1 + Math.sin(t * 2 + b.a0) * 0.1, cz + Math.sin(a) * b.r);
    b.g.rotation.y = -a + (b.v > 0 ? -Math.PI / 2 : Math.PI / 2); b.g.rotation.z = Math.sin(t * 1.7 + b.a0) * 0.05;
    b.wake.forEach((w, k) => { const aa = a - Math.sign(b.v) * (k + 1) * 2.0 / b.r; w.position.set(150 + Math.cos(aa) * b.r, 0.06, -90 + Math.sin(aa) * b.r); w.scale.set(1 + k * 0.4, 1, 1 + k * 0.5); w.rotation.y = b.g.rotation.y; });
  }));
  // the visiting boat (S1) at the north foot of the cliff + carved steps
  const visit = mkBoat(0x3a7fc2, 1.0);
  const carved = [], CST = [];
  for (let k = 0; k < 40; k++) { const f = k / 39, x = -22 + Math.sin(f * 14) * 3, z = lerp(24.5, 13.2, Math.pow(f, 0.6)), y = Math.max(0.2, H(x, z)); CST.push(V3(x, y, z)); carved.push({ p: [x, y - 0.25, z], s: [1.6, 0.5, 1.2], c: 0xc9b89a }); }
  outdoor.push(inst(scene, kit.mat(0xffffff), carved));
  const climber = kit.person(scene, [0, 0, 0]);
  const hikers = [0, 1, 2, 3, 4].map(() => kit.person(scene, [0, 0, 0]));

  // ======================= the house =======================
  const WHITE = new THREE.Color(0xefe9df), RED = new THREE.Color(0xa8452f);
  const houseMat = new THREE.MeshStandardMaterial({ color: WHITE.clone(), roughness: 0.85 });
  const house = new THREE.Group(); house.position.set((HX0 + HX1) / 2, Y0, 0); scene.add(house);
  const HL = HX1 - HX0, cx0 = -HL / 2;            // local x from -18 to 18
  const hb = (s, p) => kit.box(house, s, 0, p, { material: houseMat });
  hb([HL, LOW, HW * 2], [0, 0, 0]);                                  // lower storey (solid)
  hb([HL, FL - LOW, HW * 2], [0, LOW, 0]);                           // floor slab
  const roofSlab = kit.box(house, [HL + 0.2, ROOFT - TOP, HW * 2 + 0.2], 0, [0, TOP, 0], { material: kit.mat(0xd9b9a0) });
  // lower storey small windows
  for (let x = -15; x <= 15; x += 3.75) for (const s of [1, -1]) kit.box(house, [1.0, 1.1, 0.1], 0x26323d, [x, 1.4, s * (HW + 0.03)]);
  // upper storey: long walls with big window openings
  const WX = [-12.5, -6.5, -0.5, 5.5, 11.5], WWID = 3.4, WY0 = FL + 0.45, WY1 = TOP - 0.35, WT = 0.4;
  for (const s of [1, -1]) {
    const z = s * (HW - WT / 2);
    hb([HL, WY0 - FL, WT], [0, FL, z]);
    hb([HL, TOP - WY1, WT], [0, WY1, z]);
    let xa = cx0;
    for (const wx of WX) { const xb = wx - WWID / 2; hb([xb - xa, WY1 - WY0, WT], [(xa + xb) / 2, WY0, z]); xa = wx + WWID / 2; }
    hb([-cx0 - xa, WY1 - WY0, WT], [(xa - cx0) / 2, WY0, z]);
  }
  // end walls: west solid; east with a small window behind the fireplace
  hb([WT, TOP - FL, HW * 2], [cx0 + WT / 2, FL, 0]);
  const FW = 1.8, FY0 = FL + 1.1, FY1 = FL + 2.5;
  { const x = -cx0 - WT / 2; hb([WT, FY0 - FL, HW * 2], [x, FL, 0]); hb([WT, TOP - FY1, HW * 2], [x, FY1, 0]); hb([WT, FY1 - FY0, HW - FW / 2], [x, FY0, (HW + FW / 2) / 2]); hb([WT, FY1 - FY0, HW - FW / 2], [x, FY0, -(HW + FW / 2) / 2]); }
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe0f0, transparent: true, opacity: 0.12, roughness: 0.1, depthWrite: false });
  for (const s of [1, -1]) for (const wx of WX) { const g = new THREE.Mesh(new THREE.PlaneGeometry(WWID, WY1 - WY0), glassMat); g.position.set(wx, (WY0 + WY1) / 2, s * (HW - WT / 2)); house.add(g); }
  // interior: stone floor, sofas, long table, fireplace with flames, wooden picture frames
  const interiorG = new THREE.Group(); house.add(interiorG);
  const tiles = [];
  for (let x = cx0 + 0.75; x < -cx0; x += 1.5) for (let z = -HW + 0.95; z < HW - 0.4; z += 1.5) tiles.push({ p: [x, FL + 0.01, z], s: [1.44, 0.02, 1.44], c: ((Math.round(x / 1.5) + Math.round(z / 1.5)) & 1) ? 0xc9c0b0 : 0xb8ae9c });
  inst(interiorG, kit.mat(0xffffff), tiles, null, false);
  kit.box(interiorG, [HL - 0.8, 0.05, HW * 2 - 0.8], 0xf1ece3, [0, TOP - 0.05, 0]);   // ceiling face
  kit.box(interiorG, [6, 0.75, 1.6], 0x6b4a30, [-4, FL, 0]);
  for (let k = 0; k < 6; k++) kit.box(interiorG, [0.7, 0.9, 0.7], 0x3a3f47, [-6.5 + k, FL, k % 2 ? 1.4 : -1.4]);
  kit.box(interiorG, [3.2, 0.7, 1.2], 0xe8dcc4, [8, FL, 2.8]); kit.box(interiorG, [3.2, 1.1, 0.3], 0xe8dcc4, [8, FL, 3.5]);
  kit.box(interiorG, [3.2, 0.7, 1.2], 0xe8dcc4, [8, FL, -2.8]); kit.box(interiorG, [3.2, 1.1, 0.3], 0xe8dcc4, [8, FL, -3.5]);
  kit.box(interiorG, [2.2, 0.4, 1.4], 0x8a6a4a, [8, FL, 0]);
  const statue = kit.box(interiorG, [0.5, 1.6, 0.5], 0xf4f1ea, [0, FL, 0]); statue.position.set(-14, FL + 0.8, 3.6); statue.geometry = new THREE.CylinderGeometry(0.25, 0.35, 1.6, 8);
  // fireplace on the east wall: stone surround around the glass window
  const fx = -cx0 - WT;
  const fpM = kit.mat(0xd8cfbe);
  kit.box(interiorG, [0.8, FY1 - FL + 0.4, 0.6], 0, [fx - 0.4, FL, FW / 2 + 0.3], { material: fpM });
  kit.box(interiorG, [0.8, FY1 - FL + 0.4, 0.6], 0, [fx - 0.4, FL, -FW / 2 - 0.3], { material: fpM });
  kit.box(interiorG, [0.8, 0.5, FW + 1.2], 0, [fx - 0.4, FY1, 0], { material: fpM });
  kit.box(interiorG, [1.6, 0.25, FW + 1.2], 0, [fx - 0.8, FL, 0], { material: fpM });
  kit.box(interiorG, [0.4, 0.2, 1.2], 0x5a3a22, [fx - 0.5, FL + 0.25, 0]).rotation.y = 0.2;
  kit.box(interiorG, [0.4, 0.2, 1.2], 0x4a2e1a, [fx - 0.5, FL + 0.45, 0]).rotation.y = -0.25;
  const fireG = new THREE.Group(); fireG.position.set(fx - 0.5, FL + 0.5, 0); interiorG.add(fireG);
  const flames = [];
  for (let k = 0; k < 9; k++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.18 + (k % 3) * 0.06, 0.9, 6), new THREE.MeshStandardMaterial({ color: k % 3 === 0 ? 0xffe27a : 0xff8a2b, emissive: k % 3 === 0 ? 0xffc040 : 0xff6a1a, emissiveIntensity: 1.6, transparent: true, opacity: 0.9 })); m.position.set((k % 2) * 0.1 - 0.05, 0.4, (k - 4) * 0.14); fireG.add(m); flames.push(m); }
  const fireLight = new THREE.PointLight(0xffa050, 0, 9, 1.5); fireLight.position.set(fx - 1.2, FL + 1.0, 0); interiorG.add(fireLight);
  const roomLight = new THREE.PointLight(0xfff1dc, 0, 30, 1.2); roomLight.position.set(0, TOP - 0.8, 0); interiorG.add(roomLight);
  // wooden picture frames around the big windows (inside face)
  const frames = [];
  const WOOD = 0x4a2e1a;
  for (const s of [1, -1]) for (const wx of WX) {
    const g = new THREE.Group(); g.position.set(wx, (WY0 + WY1) / 2, s * (HW - WT - 0.06)); interiorG.add(g);
    const fw = WWID + 0.5, fh = WY1 - WY0 + 0.5, b = 0.3;
    kit.box(g, [fw, b, 0.14], WOOD, [0, fh / 2 - b / 2, 0], { center: true }); kit.box(g, [fw, b, 0.14], WOOD, [0, -fh / 2 + b / 2, 0], { center: true });
    kit.box(g, [b, fh, 0.14], WOOD, [fw / 2 - b / 2, 0, 0], { center: true }); kit.box(g, [b, fh, 0.14], WOOD, [-fw / 2 + b / 2, 0, 0], { center: true });
    kit.box(g, [fw - 0.3, 0.06, 0.18], 0xc9a56a, [0, fh / 2 - b - 0.02, 0], { center: true });
    frames.push(g);
  }
  const guests = [kit.person(interiorG, [6.5, FL, 3.7], 1), kit.person(interiorG, [-9, FL, 3.7], 1)];

  // ======================= wedge staircase (land end) + roof wall =======================
  const NST = 14, RISE = ROOFT / NST, RUN = 1.15, SX0 = HX0 - NST * RUN;
  const stepMat = new THREE.MeshStandardMaterial({ color: RED.clone(), roughness: 0.85 });
  const treadMat = kit.mat(0xc98a6e);
  const steps = [];
  for (let i = 0; i < NST; i++) {
    const g = new THREE.Group(); g.position.set(SX0 + RUN * (i + 0.5), Y0, 0); scene.add(g);
    const h = RISE * (i + 1);
    const body = kit.box(g, [RUN, h, 1], 0, [0, 0, 0], { material: stepMat });
    const tread = kit.box(g, [RUN + 0.02, 0.06, 1.02], 0, [0, h - 0.04, 0], { material: treadMat });
    steps.push({ g, h, wFull: lerp(2.6, HW * 2, i / (NST - 1)) });
  }
  const stepY = x => { const i = Math.floor((x - SX0) / RUN); return i < 0 ? Y0 : i >= NST ? ROOF : Y0 + RISE * (i + 1); };
  // curved white windbreak on the roof: bowed in plan, falling in height toward the east
  const wallSegs = [], NW = 26;
  const wallP = s => V3(lerp(-6, 12, s), ROOF, 2.4 * Math.sin(Math.PI * s) - 1.2);
  const wallH = s => 2.5 * Math.pow(1 - s, 0.8) + 0.15;
  const wallG = new THREE.Group(); scene.add(wallG);
  const wallMat = kit.mat(0xfbf8f2);
  for (let k = 0; k < NW; k++) {
    const a = wallP(k / NW), b = wallP((k + 1) / NW), h = wallH((k + 0.5) / NW);
    const m = kit.box(wallG, [a.distanceTo(b) + 0.06, h, 0.32], 0, [(a.x + b.x) / 2, ROOF, (a.z + b.z) / 2], { material: wallMat });
    m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); wallSegs.push(m);
  }
  const wallZ = x => { const s = clamp((x + 6) / 18); return wallP(s).z; };

  // ======================= naive villa (S2-S3) =======================
  const villa = new THREE.Group(); villa.position.set(6, Y0, 0); scene.add(villa);
  const vW = kit.mat(0xf7f3ea);
  kit.box(villa, [16, 12, 11], 0, [0, 0, 0], { material: vW });
  kit.box(villa, [17, 0.6, 12], 0xb5a48a, [0, 12, 0]);
  const towers = [[-6.5, 4], [6.5, -4], [0, 4.5]].map(([x, z], n) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); villa.add(g);
    const h = [24, 20, 28][n];
    kit.box(g, [4, h, 4], 0, [0, 0, 0], { material: vW });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 4.5, 4), kit.mat(0x8a5a44)); roof.position.y = h + 2.25; roof.rotation.y = Math.PI / 4; roof.castShadow = true; g.add(roof);
    for (let y = 4; y < h - 2; y += 4) for (const sd of [1, -1]) kit.box(g, [1.2, 1.8, 0.1], 0x26323d, [0, y, sd * 2.03]);
    const flag = kit.box(g, [2.4, 1.3, 0.08], [0x4f8fd6, 0xf2c14e, 0x6cc3a0][n], [1.3, h + 5.2, 0], { center: true });
    kit.rod(g, [0, h + 4, 0], [0, h + 6.2, 0], 0.06, 0x3a3f47);
    return { g, flag, h };
  });
  const balconies = [];
  for (let y = 3.5; y < 12; y += 4) for (const x of [-4, 0, 4]) {
    const g = new THREE.Group(); g.position.set(x, y, 5.5); villa.add(g);
    kit.box(g, [2.6, 0.2, 1.4], 0xd8d2c4, [0, 0, 0.7]); kit.box(g, [2.6, 0.9, 0.08], 0xd8d2c4, [0, 0.2, 1.4]);
    const aw = kit.box(g, [2.8, 0.1, 1.6], (x + y) % 2 ? 0x4f8fd6 : 0xf2c14e, [0, 2.4, 0.7], { center: true });
    kit.box(g, [1.4, 2, 0.1], 0x26323d, [0, 0.2, -0.01]);
    balconies.push({ g, aw });
  }
  const winds = [], rW = rng(8);
  for (let n = 0; n < 130; n++) winds.push({ m: kit.box(scene, [4 + rW() * 4, 0.16, 0.16], 0xffffff, [0, 0, 0], { center: true, emissive: 0xffffff, emissiveIntensity: 0.7 }), y: rW(), z: rW(), ph: rW() });

  // ======================= paint wipe (S5) =======================
  const wipeMat = new THREE.MeshStandardMaterial({ color: RED, roughness: 0.85 });
  const wipes = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, TOP + 0.02, 0.06), wipeMat); m.geometry.translate(0.5, (TOP + 0.02) / 2, 0); m.position.set(HX0, Y0, s * (HW + 0.06)); scene.add(m); return m; });
  const roller = new THREE.Group(); scene.add(roller);
  { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, TOP, 10), kit.mat(0xd0563a)); r.position.y = TOP / 2; roller.add(r); kit.rod(roller, [0, TOP / 2, 0], [0, TOP / 2, 1.6], 0.08, 0x3a3f47); }
  const painter = kit.person(scene, [0, 0, 0]);

  const dimRod = kit.rod(scene, [6, 0, -23], [6, Y0, -23], 0.35, 0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 });
  const dimCaps = [0, Y0].map(y => kit.box(scene, [3, 0.4, 0.4], 0xffd23a, [6, y, -23], { center: true, emissive: 0xffb000, emissiveIntensity: 0.6 }));
  // ======================= rain tank (S7) =======================
  const tankG = new THREE.Group(); tankG.position.set(2, Y0 - 9, 0); scene.add(tankG);
  const tankGlass = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 6), new THREE.MeshStandardMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.25, depthWrite: false })); tankGlass.position.y = 3; tankG.add(tankGlass);
  const tankEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(16, 6, 6)), new THREE.LineBasicMaterial({ color: 0x2a5a7a })); tankEdges.position.y = 3; tankG.add(tankEdges);
  const tankWater = new THREE.Mesh(new THREE.BoxGeometry(15.8, 1, 5.8), new THREE.MeshStandardMaterial({ color: 0x3f9fd6, emissive: 0x1a6fa0, emissiveIntensity: 0.5, transparent: true, opacity: 0.85 })); tankWater.geometry.translate(0, 0.5, 0); tankG.add(tankWater);
  const rainL = [], rR = rng(21);
  for (let n = 0; n < 1100; n++) rainL.push({ x: -30 + rR() * 64, z: -28 + rR() * 56, ph: rR() });
  const rain = inst(scene, new THREE.MeshBasicMaterial({ color: 0x7fb8e0 }), rainL.map(() => ({ p: [0, 0, 0], s: [0.08, 1.6, 0.08] })), null, false);
  const pipes = [-8, 2, 12].map(x => { const m = kit.rod(scene, [x, ROOF, HW + 0.3], [x, Y0 - 3, HW + 0.3], 0.18, 0, { material: new THREE.MeshStandardMaterial({ color: 0x4fb0e8, emissive: 0x2a80c0, emissiveIntensity: 0.6 }) }); return m; });
  const pipes2 = [-8, 2, 12].map(x => kit.rod(scene, [x, Y0 - 3, HW + 0.3], [x, Y0 - 4, 1.5], 0.18, 0, { material: pipes[0].material }));

  // ======================= props: hats, towel, sitting people, climbers =======================
  const hat = new THREE.Group(); scene.add(hat);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 14), kit.mat(0xf2d27a)); hat.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.22, 12), kit.mat(0xf2d27a)); c.position.y = 0.12; hat.add(c); }
  const towel = kit.box(scene, [1.8, 0.04, 0.9], 0x4f8fd6, [0, 0, 0], { center: true });
  const roofPeople = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0]));
  const stairPeople = [0, 1, 2, 3, 4, 5].map(() => kit.person(scene, [0, 0, 0]));

  // ======================= gag: Gus vs crab, badminton over the wall =======================
  const gus = kit.pigeon(scene, 0.6);
  const crab = new THREE.Group(); scene.add(crab);
  const crabM = kit.mat(0xd8452c);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 10), crabM); b.scale.set(1.3, 0.55, 1); b.position.y = 0.32; b.castShadow = true; crab.add(b);
    for (const s of [1, -1]) { for (let k = 0; k < 3; k++) { const l = kit.rod(crab, [(k - 1) * 0.22, 0.3, s * 0.3], [(k - 1) * 0.3, 0.0, s * 0.62], 0.04, 0xb83a24); }
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), kit.mat(0x111111)); e.position.set(0.15 * s, 0.62, 0.25); crab.add(e); kit.rod(crab, [0.15 * s, 0.45, 0.22], [0.15 * s, 0.6, 0.25], 0.025, 0xb83a24); } }
  const claws = [1, -1].map(s => { const piv = new THREE.Group(); piv.position.set(0.45 * s, 0.4, 0.3); crab.add(piv); const c = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), crabM); c.scale.set(1, 0.7, 1.4); c.position.set(0.15 * s, 0.15, 0.2); piv.add(c); return piv; });
  const mkRacket = col => { const g = new THREE.Group(); kit.rod(g, [0, 0, 0], [0, 0.45, 0], 0.025, 0x3a3f47); const head = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 6, 16), kit.mat(col)); head.position.y = 0.6; g.add(head); const net = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, side: THREE.DoubleSide })); net.position.y = 0.6; g.add(net); return g; };
  const gusRacket = mkRacket(0x4f8fd6); gus.add(gusRacket); gusRacket.position.set(0.1, 0.9, 0.6); gusRacket.scale.setScalar(1.6);
  const crabRacket = mkRacket(0xf2c14e); claws[0].add(crabRacket); crabRacket.position.set(0.2, 0.2, 0.2);
  const shuttle = new THREE.Group(); scene.add(shuttle);
  { const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, side: THREE.DoubleSide })); c.rotation.x = Math.PI; c.position.y = 0.12; shuttle.add(c); const k = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0xf2c14e)); shuttle.add(k); }
  const GUSX = 8.3, GUSZ = 2.0, CRABZ = -1.7;
  const outBub = kit.bubble(scene, 'OUT!', [0, 0, 0], 1); outBub.name = 'out';
  // end Gus
  const gusEnd = kit.pigeon(scene, 0.8);
  const GEND = V3(15.5, ROOF, 2.6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';

  // ======================= HUD labels =======================
  const hud = [];
  const HUDL = (text, sx, sy, frac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx, sy, frac, a, b }); return s; };
  const RED_L = { color: '#ff4a2e', stroke: '#ffffff' };
  HUDL('SEA ON 3 SIDES', 0, 1.0, 0.1, (wordIn(0, /^sea/i) ?? 3.0) - 0.05, T1(0) + 0.05);
  HUDL('NO ROAD', 0, 1.0, 0.13, T0(1) + 0.2, T1(1) + 0.05, RED_L);
  HUDL('TOO EXPOSED', 0, 1.0, 0.11, (wordIn(3, /^lighthouse/i) ?? T0(3) + 2.0) - 0.1, T1(3) + 0.05, RED_L);
  HUDL('LONG + LOW', 0, 1.0, 0.12, (wordIn(4, /^long/i) ?? T0(4) + 1.2) - 0.05, T1(4) + 0.05);
  HUDL('CLIFF RED', 0, 1.0, 0.12, (wordIn(5, /^red/i) ?? T0(5) + 1.2) - 0.05, T1(5) + 0.05);
  HUDL('32 m', 0, 1.0, 0.14, (wordIn(6, /^(32|thirty)/i) ?? T0(6) + 0.6) - 0.05, T1(6) + 0.05);
  HUDL('RAIN TANK', 0, 1.0, 0.12, (wordIn(7, /^tank/i) ?? T0(7) + 1.0) - 0.05, T1(7) + 0.05);
  HUDL('ROOF = STAIRS', 0, 1.0, 0.11, (wordIn(8, /^staircase/i) ?? T0(8) + 2.0) - 0.3, T1(8) + 0.05);
  HUDL('WIDER & WIDER', 0, 1.0, 0.11, (wordIn(9, /^widens/i) ?? T0(9) + 1.5) - 0.05, T1(9) + 0.05);
  HUDL('NO RAILINGS', 0, 1.0, 0.12, (wordIn(10, /^railings/i) ?? T0(10) + 2.4) - 0.2, T1(10) + 0.05, RED_L);
  HUDL('WINDBREAK', 0, 1.0, 0.12, (wordIn(12, /^wall/i) ?? T0(12) + 2.0) - 0.05, T1(12) + 0.05);
  HUDL('PICTURE FRAMES', 0, 1.0, 0.1, (wordIn(13, /^frames/i) ?? T1(13) - 0.8) - 0.3, T1(13) + 0.05);
  HUDL('GLASS BACK', 0, 1.0, 0.12, (wordIn(15, /^glass/i) ?? T0(15) + 1.4) - 0.05, T1(15) + 0.05);
  HUDL('EARLY 1940s', 0, 1.0, 0.12, (wordIn(17, /^(early|19)/i) ?? T0(17) + 2.0) - 0.05, T1(17) + 0.05);
  HUDL('CASA MALAPARTE', 0, 1.05, 0.085, T0(18) + 0.4, T0(19));
  HUDL('Capri · Italy', 0, 0.7, 0.062, T0(18) + 0.9, T0(19));

  // ======================= timeline =======================
  let interior = false;
  const setGhost = (m, x) => { const tr = x > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.75 * x; m.depthWrite = x < 0.5; };
  const isInterior = t => inS(t, 13, 15);
  const _o = new THREE.Object3D();
  on(t => {
    interior = isInterior(t);
    setGolden(prog(t, T0(17) + 0.3, 2.0));
    // interior lights
    fireLight.intensity = interior ? 3.2 + Math.sin(t * 17) * 0.5 + Math.sin(t * 29) * 0.3 : 0;
    roomLight.intensity = interior ? 1.6 : 0;
    flames.forEach((f, k) => { f.scale.set(1, 0.7 + 0.45 * Math.abs(Math.sin(t * (9 + k) + k)), 1); f.rotation.y = t * 3 + k; });
    interiorG.visible = t >= T0(12);
    guests.forEach((g, n) => { g.rotation.y = Math.sin(t * 0.8 + n) * 0.8; g.position.x = (n ? -9 : 6.5) + Math.sin(t * 0.5 + n) * 0.8; g.position.z = 3.7; });
    // --- house: appears in S4 (grows along x), white until S5 paint
    const houseOn = t >= T0(4);
    house.visible = houseOn;
    house.scale.x = inS(t, 4) ? Math.max(0.02, prog(t, T0(4) + 0.9, 1.6, ease.out)) : 1;
    house.scale.y = inS(t, 4) ? lerp(0.4, 1, prog(t, T0(4) + 1.6, 1.0, ease.back)) : 1;
    // paint
    const pk = inS(t, 5) ? prog(t, T0(5) + 0.3, D(5) - 0.6, ease.linear) : t >= T0(6) ? 1 : 0;
    houseMat.color.copy(pk >= 1 ? RED : WHITE);
    wipes.forEach(w => { w.visible = inS(t, 5) && pk > 0 && pk < 1; w.scale.x = Math.max(0.01, HL * pk); });
    roller.visible = painter.visible = inS(t, 5) && pk < 1;
    if (roller.visible) { roller.position.set(HX0 + HL * pk, Y0, HW + 0.45); roller.rotation.y = 0; painter.position.set(HX0 + HL * pk - 0.2, Y0, HW + 2.2); painter.position.y = Y0 + Math.abs(Math.sin(t * 10)) * 0.12; }
    // --- naive villa (S2-S4 squash)
    const vOn = inS(t, 2, 4) && !(inS(t, 4) && t > T0(4) + 1.2);
    villa.visible = vOn;
    if (vOn) {
      const pop = inS(t, 2) ? prog(t, T0(2) + 0.15, 0.7, ease.back) : 1;
      const sq = inS(t, 4) ? prog(t, T0(4) + 0.1, 1.0, ease.in) : 0;
      villa.scale.set(1 + 0.3 * sq, Math.max(0.02, pop * (1 - sq)), 1);
      const wob = inS(t, 3) ? prog(t, T0(3) + 0.6, 1.0) : 0;
      villa.rotation.z = Math.sin(t * 6) * 0.035 * wob; villa.rotation.x = Math.cos(t * 5) * 0.02 * wob;
      towers.forEach((tw, n) => { tw.flag.rotation.y = Math.sin(t * (8 + 6 * wob) + n) * (0.3 + 0.6 * wob); tw.flag.scale.x = 1 + 0.2 * Math.sin(t * 13 + n) * wob; tw.g.rotation.z = Math.sin(t * 9 + n) * 0.05 * wob; });
      balconies.forEach((b, n) => { b.aw.rotation.x = Math.sin(t * 14 + n) * 0.45 * wob; b.aw.position.y = 2.4 + Math.abs(Math.sin(t * 11 + n)) * 0.3 * wob; });
    }
    // --- wind streaks: S3 (villa), S11 (bare roof), S12 (bend around the wall)
    const wS3 = inS(t, 3) && t > T0(3) + 0.5, wS11 = inS(t, 11), wS12 = inS(t, 12);
    winds.forEach((w, n) => {
      w.m.visible = wS3 || wS11 || wS12; if (!w.m.visible) return;
      const ph = (t * 0.9 + w.ph) % 1;
      if (wS3) { w.m.position.set(6 + (w.z - 0.5) * 20, Y0 + 2 + w.y * 28, lerp(-30, 30, ph)); w.m.rotation.y = Math.PI / 2; }
      else {
        const x = lerp(-14, 22, w.y), zz = lerp(-14, 14, ph); let y = ROOF + 0.3 + w.z * 2.6;
        let z = zz; if (wS12) { const wz = wallZ(x); const d = zz - wz; y += 2.8 * Math.exp(-d * d / 4) * sm(1 - (x + 6) / 24); }
        w.m.position.set(x, y, z); w.m.rotation.set(0, Math.PI / 2, 0);
      }
    });
    // --- spray, visiting boat, hikers, climber (S1)
    const s1 = inS(t, 1);
    visit.g.visible = s1; visit.wake.forEach(w => (w.visible = s1));
    if (s1) {
      const k = prog(t, T0(1), D(1) * 0.6, ease.out);
      visit.g.position.set(lerp(30, -20, k), 0.1 + Math.sin(t * 2.5) * 0.12, 27.5); visit.g.rotation.y = Math.PI; visit.g.rotation.z = Math.sin(t * 2) * 0.06;
      visit.wake.forEach((w, n) => { w.position.set(visit.g.position.x + 4 + n * 1.8, 0.06, 27.5); w.scale.set(1 + n * 0.3, 1, 1 + n * 0.4); w.visible = k < 0.98; });
    }
    climber.visible = s1;
    if (s1) { const k = prog(t, T0(1) + 1.2, D(1), ease.linear); const idx = k * (CST.length - 1), i0 = Math.floor(idx), p = CST[i0].clone().lerp(CST[Math.min(CST.length - 1, i0 + 1)], idx - i0); climber.position.set(p.x, Math.max(H(p.x, p.z), p.y) + 0.1 + Math.abs(Math.sin(t * 9)) * 0.1, p.z); }
    hikers.forEach((h, n) => { h.visible = s1 || inS(t, 0); const x = -95 + ((t * 2.2 + n * 6) % 60); h.position.set(x, H(x, pathZ(x)) + Math.abs(Math.sin(t * 8 + n)) * 0.12, pathZ(x)); h.rotation.y = 0; });
    // --- stairs: pop up S8 (narrow), widen S9; present after
    steps.forEach((st, i) => {
      const on8 = t >= T0(8);
      st.g.visible = on8;
      if (!on8) return;
      const up = inS(t, 8) ? prog(t, T0(8) + 0.9 + i * 0.12, 0.35, ease.back) : 1;
      const wid = t < T0(9) ? 0 : inS(t, 9) ? prog(t, T0(9) + 0.4 + i * 0.16, 0.5, ease.back) : 1;
      st.g.scale.set(1, Math.max(0.01, up), lerp(2.6, st.wFull, wid));
    });
    stepMat.color.copy(RED);
    // --- 32 m dimension (S6)
    const s6 = inS(t, 6), dk = s6 ? prog(t, T0(6) + 0.4, 1.4, ease.out) : 0;
    kit.growRod(dimRod, dk); dimRod.visible = s6 && dk > 0.001; dimCaps[0].visible = s6; dimCaps[1].visible = s6 && dk > 0.97;
    // --- rain tank (S7): ghost terrain + house
    const s7 = inS(t, 7);
    bushInst.visible = boulderInst.visible = !s7;
    setGhost(ter.material, s7 ? prog(t, T0(7), 0.4) : 0);
    tankG.visible = s7;
    const fill = s7 ? prog(t, T0(7) + 1.0, D(7) - 0.9, ease.linear) : 0;
    tankWater.scale.y = Math.max(0.05, fill * 5.6); tankWater.position.y = 0; tankWater.material.emissiveIntensity = 0.4 + 0.2 * Math.sin(t * 6);
    rain.visible = s7;
    if (s7) { rainL.forEach((r, i) => { const y = ROOF + 22 - ((t * 26 + r.ph * 40) % 40); _o.position.set(r.x, y, r.z); _o.scale.set(0.12, 2.4, 0.12); _o.rotation.set(0, 0, 0.1); _o.updateMatrix(); rain.setMatrixAt(i, _o.matrix); }); rain.instanceMatrix.needsUpdate = true; }
    pipes.forEach((p, n) => { kit.growRod(p, prog(t, T0(7) + 0.6 + n * 0.1, 0.6)); p.visible = s7 && t > T0(7) + 0.6; });
    pipes2.forEach((p, n) => { kit.growRod(p, prog(t, T0(7) + 1.2 + n * 0.1, 0.3)); p.visible = s7 && t > T0(7) + 1.2; });
    // --- roof props: hat + towel blow away (S11), people sit behind wall (S12)
    const s11 = inS(t, 11);
    hat.visible = towel.visible = s11 || inS(t, 10);
    if (hat.visible) {
      const k = s11 ? prog(t, T0(11) + 0.8, 2.0, ease.in) : 0;
      hat.position.set(4 + k * 3, ROOF + 0.05 + k * 6 + Math.sin(k * 12) * 0.6 * k, 1.5 + k * 22); hat.rotation.set(k * 8, k * 5, k * 3);
      const k2 = s11 ? prog(t, T0(11) + 1.3, 1.6, ease.in) : 0;
      towel.position.set(-2 + k2 * 2, ROOF + 0.03 + k2 * 5, -1 + k2 * 20); towel.rotation.set(k2 * 4 + Math.sin(t * 12) * 0.4 * k2, k2 * 2, Math.sin(t * 9) * 0.6 * k2);
    }
    roofPeople.forEach((p, n) => {
      const s12 = inS(t, 12) && t > T0(12) + D(12) * 0.55;
      p.visible = s12 || inS(t, 10) && n === 0 || inS(t, 11) && n === 0;
      if (inS(t, 10, 11) && n === 0) { const sway = inS(t, 11) ? Math.sin(t * 8) * 0.25 : 0; p.position.set(2, ROOF, 1.0); p.rotation.set(sway * 0.4, 0.3, sway); return; }
      const x = 0.5 + n * 2.2; p.position.set(x, ROOF, wallZ(x) - 1.0); p.scale.set(1, n === 1 ? 0.75 : 1, 1); p.rotation.set(0, Math.sin(t + n) * 0.4, 0);
    });
    // wall rises in S12
    wallG.visible = t >= T0(12);
    wallG.scale.y = inS(t, 12) ? Math.max(0.01, prog(t, T0(12) + 1.3, 1.0, ease.back)) : 1;
    wallSegs.forEach(() => {});
    // --- stair people (S9, S17-S18)
    stairPeople.forEach((p, n) => {
      p.visible = (inS(t, 9) && t > T0(9) + 1.4) || inS(t, 17, 18);
      if (!p.visible) return;
      const L = 30, s = ((t - T0(9)) * 1.3 + n * 5) % L;
      let x, y, z;
      if (s < NST * RUN + 2) { x = SX0 - 2 + s; y = stepY(x); z = (n % 3 - 1) * 1.0; }
      else { x = HX0 + (s - NST * RUN - 2) * 1.2; y = ROOF; z = (n % 3 - 1) * 1.6 + 2.2; }
      p.position.set(x, y + Math.abs(Math.sin(t * 8 + n)) * 0.1, z); p.rotation.y = 0;
    });
    // --- gag
    const s16 = inS(t, 16);
    gus.visible = crab.visible = shuttle.visible = s16;
    if (s16) {
      const u = t - T0(16), P = 0.95, hitT = D(16) - 1.6; // rally until hitT, final smash lands near Gus
      const nh = Math.floor(Math.min(u, hitT) / P), f = (Math.min(u, hitT) % P) / P;
      const pG = V3(GUSX + 0.4, ROOF + 1.15, GUSZ - 0.3), pC = V3(GUSX + 0.8 + Math.sin(nh) * 0.6, ROOF + 0.95, CRABZ + 0.4);
      const fromG = nh % 2 === 0;
      let sp;
      if (u < hitT) { const a = fromG ? pG : pC, b = fromG ? pC : pG; sp = a.clone().lerp(b, f); sp.y += Math.sin(f * Math.PI) * 3.2; }
      else { const k = clamp((u - hitT) / 0.45), land = V3(GUSX + 1.2, ROOF + 0.05, GUSZ + 0.7); sp = pC.clone().lerp(land, ease.in(k)); sp.y += Math.sin(k * Math.PI) * 1.4 * (1 - k); }
      shuttle.position.copy(sp); shuttle.rotation.set(0, 0, u < hitT ? (fromG ? -1 : 1) * 1.2 : 2.6);
      const gSwing = fromG && f < 0.15 ? Math.sin(f / 0.15 * Math.PI) : !fromG && f > 0.85 ? Math.sin((f - 0.85) / 0.15 * Math.PI) * 0.5 : 0;
      gus.position.set(GUSX + Math.sin(t * 3) * 0.25 * (u < hitT ? 1 : 0), ROOF + (u < hitT ? Math.abs(Math.sin(t * 7)) * 0.1 : 0), GUSZ);
      gus.rotation.set(0, u > hitT + 0.45 ? 0.5 : Math.PI / 2, 0);
      gusRacket.rotation.set(-gSwing * 1.6, 0, 0);
      gus.userData.flap(t, u > hitT + 0.5 && u < hitT + 1.0);
      crab.position.set(GUSX + 0.8 + Math.sin(t * 4) * 0.6, ROOF, CRABZ); crab.rotation.y = 0;
      const cSwing = !fromG && f < 0.15 ? Math.sin(f / 0.15 * Math.PI) : 0, smash = u > hitT && u < hitT + 0.3 ? Math.sin((u - hitT) / 0.3 * Math.PI) : 0;
      claws[0].rotation.set(-0.6 - cSwing * 1.2 - smash * 1.8, 0, 0); claws[1].rotation.set(u > hitT + 0.5 ? -1.2 + Math.sin(t * 14) * 0.4 : Math.sin(t * 5) * 0.3, 0, 0);
    }
    // --- end Gus
    gusEnd.visible = t >= T0(19) - 0.05;
    if (gusEnd.visible) { gusEnd.position.copy(GEND); const bob = (t * 1.7) % 1; gusEnd.position.y = ROOF + (bob < 0.15 ? Math.sin(bob / 0.15 * Math.PI) * 0.08 : 0); gusEnd.userData.flap(t, false); }
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  // S0 hook: low, fast flight over the waves straight at the headland, then up the cliff face to the empty tip
  dir.follow(0, (t, u) => {
    const k = u < 0.55 ? 0.9 * ease.linear(u / 0.55) : 0.9 + 0.1 * ease.out((u - 0.55) / 0.45);
    const p = hookA.clone().lerp(hookB, k), rise = sm((u - 0.42) / 0.5);
    const pos = V3(p.x + rise * 4, 1.5 + rise * (Y0 + 18) + Math.sin(t * 4) * 0.2, p.z + Math.sin(t * 2.1) * 1.5);
    const look = V3(p.x - 30, 1 + rise * 30, p.z * 0.6).lerp(V3(14, Y0 + 1, 0), rise);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S1 north cliff: boat to the carved steps, hikers on top
  dir.follow(T0(1), (t, u) => ({ pos: [lerp(10, -40, ease.cruise(u)), lerp(16, 30, u), lerp(56, 48, u)], look: [lerp(-5, -40, ease.cruise(u)), lerp(14, 26, u), 18] }));
  // S2-S3 villa: orbit close around the towers
  dir.follow(T0(2), (t, u) => {
    const k = clamp((t - T0(2)) / (T1(3) - T0(2))), a = lerp(0.2, 3.7, ease.cruise(k)), d = lerp(40, 24, k);
    return { pos: [6 + Math.sin(a) * d, Y0 + lerp(8, 26, k), Math.cos(a) * d], look: [6, Y0 + lerp(10, 18, k), 0] };
  });
  // S4 squash + long box grows
  dir.add({ t0: T0(4), orbit: { center: [6, Y0, 0], radius: 44, radius2: 34, height: 22, height2: 10, a0: 0.5, a1: 1.5, lookY: 4 }, push: 0, drift: 0 });
  // S5 close pass along the south wall with the roller
  dir.follow(T0(5), (t, u) => { const x = lerp(HX0 - 4, HX1 - 2, ease.cruise(u)); return { pos: [x + 9, Y0 + 4.5, HW + 14], look: [x - 2, Y0 + 3.2, HW] }; });
  // S6 drop down the cliff face from the house to the surf
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-2, 16, k), lerp(Y0 + 10, 3, k), lerp(-24, -33, k)], look: [lerp(6, 10, k), lerp(Y0 + 3, 12, k), lerp(0, -16, k)] }; });
  // S7 x-ray of the rock: tank fills
  dir.add({ t0: T0(7), orbit: { center: [2, Y0 - 3, 0], radius: 24, radius2: 17, height: 3, height2: 8, a0: 1.5, a1: -0.1, lookY: 1 }, push: 0, drift: 0 });
  // S8-S9 stairs: rise and widen; orbit from the land side
  dir.follow(T0(8), (t, u) => {
    const x = lerp(-38, -14, ease.cruise(u));
    return { pos: [x, Y0 + lerp(2.2, 4.5, u), 7.5], look: [x + 4, Y0 + lerp(2, 4, u), 0] };
  });
  dir.follow(T0(9), (t, u) => {
    const a = lerp(0.9, 2.8, ease.cruise(u)), d = lerp(15, 11, u);
    return { pos: [-20 - Math.cos(a) * d, Y0 + lerp(5, 9, u), Math.sin(a) * d], look: [-19, Y0 + 3.5, 0] };
  });
  // S10-S11 rise over the top step onto the empty terrace, then hold on the windy roof
  dir.follow(T0(10), (t, u) => {
    const k = clamp((t - T0(10)) / (T1(11) - T0(10)));
    if (k < 0.5) { const q = ease.cruise(k / 0.5); return { pos: [lerp(SX0 - 2, HX0 + 2, q), lerp(Y0 + 2.5, ROOF + 2.6, q), lerp(-1, 0, q)], look: [lerp(HX0, HX1, q), lerp(Y0 + 6, ROOF + 0.5, q), 0] }; }
    const q = ease.cruise((k - 0.5) / 0.5);
    return { pos: [lerp(HX0 + 2, HX0 + 13, q), ROOF + lerp(2.6, 1.5, q), lerp(0, -3.5, q)], look: [lerp(HX1, 12, q), ROOF + 0.6, lerp(0, 9, q)] };
  });
  // S12 wall rises; orbit low around it
  dir.add({ t0: T0(12), orbit: { center: [3, ROOF, 0], radius: 24, radius2: 19, height: 10, height2: 7, a0: -2.5, a1: -1.4, lookY: 0.5 }, push: 0, drift: 0 });
  // S13-S14 inside: glide along the living room past the framed windows
  dir.follow(T0(13), (t, u) => {
    const k = clamp((t - T0(13)) / (T1(14) - T0(13))), x = lerp(-9, 15, ease.cruise(k));
    return { pos: [x, Y0 + FL + 1.7, 2.6], look: [x + 3.5, Y0 + FL + 1.5, -HW] };
  });
  // S15 close on the fireplace, sea through the flames
  dir.follow(T0(15), (t, u) => ({ pos: [lerp(HX1 - 6.5, HX1 - 3.4, ease.cruise(u)), Y0 + FL + lerp(1.8, 1.1, u), lerp(-2.6, 1.6, u)], look: [HX1, Y0 + FL + 1.3, 0] }));
  // S16 badminton across the wall, side-on
  dir.follow(T0(16), (t, u) => ({ pos: [GUSX + lerp(8.6, 7.0, u), ROOF + lerp(2.6, 1.8, u), lerp(-2.4, 2.0, u)], look: [GUSX + 0.6, ROOF + 1.5, 0.2] }));
  // S17 sunset: people up the steps, boats circle
  dir.add({ t0: T0(17), orbit: { center: [SX0 + 10, Y0, 0], radius: 24, radius2: 17, height: 7, height2: 11, a0: -0.5, a1: -2.5, lookY: 4 }, push: 0, drift: 0 });
  // S18 golden hero orbit
  dir.add({ t0: T0(18), orbit: { center: [4, Y0 - 6, 0], radius: 78, radius2: 56, height: 18, height2: 30, a0: 0.9, a1: -0.9, lookY: 8 }, push: 0, drift: 0 });
  // S19 Gus on the roof by the white wall, camera glides alongside
  dir.follow(T0(19), (t, u) => {
    const a = lerp(0.9, -0.6, u), d = lerp(9.3, 8.9, u), c = GEND.clone().add(V3(0, 0.6, 0));
    const pos = V3(c.x + Math.cos(a) * d, c.y + 1.8, c.z + Math.sin(a) * d);
    const look = c.clone().add(V3(0, 1.9, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wordIn(0, /^cliff/i), T0(1) + 0.3, wordIn(3, /^lighthouse/i), wordIn(4, /^low/i), wordIn(5, /^red/i), wordIn(6, /^(32|thirty)/i), wordIn(7, /^tank/i), wordIn(8, /^staircase/i), wordIn(9, /^pyramid/i), wordIn(10, /^railings/i), wordIn(11, /^roof/i), wordIn(12, /^sail/i), wordIn(13, /^frames/i), wordIn(15, /^flames/i), T0(16) + D(16) - 1.6, wordIn(17, /^(19|nineteen)/i), T0(18) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sun follows camera, HUD overlays, bubbles, Gus faces the camera
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 40), g = prog(t, T0(17) + 0.3, 2.0);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(120 + 100 * g, 200 - 130 * g, 140));
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.4, ease.back) : 0));
    if (gusEnd.visible) { const toCam = cam.position.clone().sub(gusEnd.position); gusEnd.rotation.set(0, Math.atan2(-toCam.z, toCam.x) + 0.38 + Math.sin(t * 1.5) * 0.06, 0); }
    const hitT = T0(16) + D(16) - 1.6;
    if (inS(t, 16) && t > hitT + 0.45) {
      _h.set(0, 1.0, 0).add(gus.position).project(cam);
      placeHud(outBub, cam, Math.min(0.55, _h.x * 0.5625 + 0.04), 0.25, 0.11, prog(t, hitT + 0.45, 0.35, ease.back));
    } else outBub.visible = false;
    if (t >= T0(19) + 0.35) {
      _h.set(0.75 * 0.8, 1.2 * 0.8, 0).add(gusEnd.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.12, -0.41, 0.09, prog(t, T0(19) + 0.35, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const update = t => updaters.forEach(f => f(t));
  if (DEBUG) {
    const ASPECT = 9 / 16, realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / ASPECT));
    for (let t = T0(19); t < END; t += 0.1) {
      update(t); dir.apply(t);
      if (Math.abs(t - T0(19) - 0.1) < 0.05 || t + 0.1 >= END) {
        const lf = camera.fov; camera.fov = realFov(lf); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        gusEnd.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gusEnd); const c = [];
        for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) c.push(V3(x, y, z).project(camera));
        const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
        console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}% centre ${((yt + yb) * 50).toFixed(0)}%`);
        camera.fov = lf; camera.updateProjectionMatrix();
      }
    }
    checkLabels(scene, camera, update, dir, 0, END, 0.2);
  }

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: 0.3, type: 'thud' }, { t: T0(4) + 1.0, type: 'thud' }, { t: T0(8) + 1.0, type: 'thud' }, { t: T0(12) + 1.4, type: 'thud' }, { t: T0(16) + D(16) - 1.6, type: 'pop' }, { t: T0(16) + D(16) - 1.15, type: 'ding' }, { t: T0(18) + 0.4, type: 'ding' }, { t: T0(19) + 0.35, type: 'pop' });
  return { director: dir, update, sfx };
}
