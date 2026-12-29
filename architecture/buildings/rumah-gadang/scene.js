// Rumah Gadang (West Sumatra): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The house stands at the origin, long axis along x, front (stairs, carved wall) facing +z.
// Rice paddies and the village lane lie in front (+z), stepped terraces climb behind (-z), a volcano far behind.
// `house` group: posts (frame) + `body` (floor, walls, roof). Posts are buried until S5, then stand on stones.
import { withFollow, placeHud, checkLabels, inst, setInst, setRod, saddleRoof, buffalo, palm, motorbike } from './lib.js';

const DEBUG = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const W = words || [];
  const wordIn = (i, re) => (W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s <= T1(i)) || {}).s;
  const wb = (i, re, f) => (wordIn(i, re) ?? (T0(i) + f)) - 0.05;
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  renderer.localClippingEnabled = true;
  scene.fog.near = 260; scene.fog.far = 1200;
  camera.far = 4000; camera.updateProjectionMatrix();
  const rP = rng(21);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const white = kit.mat(0xffffff);

  // ======================= land: ground, village yard, lane, paddies, terraces, volcano =======================
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), kit.mat(0x86b25e)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(30, 40), kit.mat(0xcdb48a)); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.02, 2); yard.receiveShadow = true; scene.add(yard);
  kit.box(scene, [600, 0.05, 5], 0xb89f78, [0, 0, 24]);   // village lane
  // paddies in front: water squares between dikes, rice plants in rows (dense along the hook flight corridor)
  const padW = 0x7fb7c4;
  for (let x = -120; x < 120; x += 12) for (let z = 30; z < 260; z += 10) {
    kit.box(scene, [11.2, 0.04, 9.2], 0, [x + 6, 0.02, z + 5], { material: kit.mat(padW, { roughness: 0.3, metalness: 0.1 }) });
  }
  const dikeL = [];
  for (let x = -120; x <= 120; x += 12) dikeL.push({ p: [x, 0.15, 145], s: [0.8, 0.3, 230], c: 0x7c9a4e });
  for (let z = 30; z <= 260; z += 10) dikeL.push({ p: [0, 0.15, z], s: [240, 0.3, 0.8], c: 0x7c9a4e });
  inst(scene, white, dikeL, unitBox, false);
  const riceL = [], riceGeo = new THREE.ConeGeometry(0.14, 1, 4); riceGeo.translate(0, 0.5, 0);
  for (let z = 31; z < 250; z += 0.55) for (let x = -14; x < 14; x += 0.55) {
    if (Math.abs(((z - 30) % 10)) < 0.6 || Math.abs((((x + 120) % 12) + 12) % 12) < 0.6) continue;
    const h = 0.55 + rP() * 0.35; riceL.push({ p: [x + rP() * 0.15, 0, z + rP() * 0.15], s: [1, h, 1], r: rP() * 3, c: [0x6fae3e, 0x83bd47, 0x5f9c35, 0x9cc954][Math.floor(rP() * 4)] });
  }
  for (let n = 0; n < 9000; n++) { const x = (rP() < 0.5 ? -1 : 1) * (14 + rP() * 100), z = 31 + rP() * 220; riceL.push({ p: [x, 0, z], s: [1.2, 0.6 + rP() * 0.3, 1.2], r: rP() * 3, c: [0x6fae3e, 0x83bd47, 0x5f9c35][Math.floor(rP() * 3)] }); }
  const rice = inst(scene, kit.mat(0xffffff, { flatShading: true }), riceL, riceGeo, false);
  // terraces climbing behind the house
  const terL = [];
  for (let k = 0; k < 16; k++) {
    const z = -40 - k * 9, h = 1.2 + k * 1.6;
    terL.push({ p: [0, h / 2, z], s: [700, h, 9.4], c: k % 2 ? 0x7fae55 : 0x8fbd5e });
    terL.push({ p: [0, h + 0.03, z + 4.2], s: [700, 0.06, 1.0], c: 0x9fc9cf });
  }
  inst(scene, white, terL, unitBox, false);
  // side hills
  for (const [x, z, r, h] of [[-260, -120, 140, 70], [270, -90, 150, 60], [-330, 120, 120, 40], [340, 160, 140, 45]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10, 2), kit.mat(0x6f9e4c, { flatShading: true })); m.position.set(x, h / 2 - 2, z); scene.add(m);
  }
  // volcano
  const volc = new THREE.Mesh(new THREE.ConeGeometry(420, 300, 14, 3), kit.mat(0x6d8a66, { flatShading: true })); volc.position.set(-120, 140, -760); scene.add(volc);
  const volcTop = new THREE.Mesh(new THREE.ConeGeometry(120, 86, 14, 1), kit.mat(0x8a8577, { flatShading: true })); volcTop.position.set(-120, 247, -760); scene.add(volcTop);
  // palms
  const palms = [];
  [[-22, -12], [24, -10], [-30, 8], [32, 6], [-36, 20], [38, 22], [-45, -20], [48, -22], [-40, 30], [56, 42], [-27, 31], [29, 33], [-60, 5], [62, 0],
   [-9, 60], [10, 85], [-11, 110], [9, 140], [-10, 175], [11, 200]].forEach(([x, z], n) => palms.push(palm(kit, scene, [x, 0, z], 0.85 + (n % 3) * 0.12, n + 1)));
  on(t => palms.forEach((p, n) => { p.top.rotation.z = Math.sin(t * 1.3 + n) * 0.06; p.top.rotation.x = Math.cos(t * 1.1 + n) * 0.05; }));
  // ground detail (motion needs texture): grass tufts, yard pebbles and litter, shrubs
  const tuftL = [], tuftGeo = new THREE.ConeGeometry(0.35, 1, 4); tuftGeo.translate(0, 0.5, 0);
  for (let n = 0; n < 7000; n++) {
    const a = rP() * Math.PI * 2, r = 29 + Math.pow(rP(), 0.8) * 110, x = Math.cos(a) * r, z = 2 + Math.sin(a) * r;
    if (z > 28 && Math.abs(x) < 120) continue;                   // paddies
    if (z > 21 && z < 27) continue;                              // lane
    tuftL.push({ p: [x, 0, z], s: [1 + rP(), 0.35 + rP() * 0.5, 1 + rP()], r: rP() * 3, c: [0x5f8f3f, 0x9cc46a, 0x4f7f35, 0xb0cf78][Math.floor(rP() * 4)] });
  }
  inst(scene, kit.mat(0xffffff, { flatShading: true }), tuftL, tuftGeo, false);
  const pebL = [];
  for (let n = 0; n < 4200; n++) {
    const a = rP() * Math.PI * 2, r = Math.sqrt(rP()) * 29.5, x = Math.cos(a) * r, z = 2 + Math.sin(a) * r;
    const big = rP() < 0.15;
    if (Math.hypot(x - 2.0, z - 8.2) < 1.6) continue;
    pebL.push({ p: [x, 0.03, z], s: big ? [0.3 + rP() * 0.25, 0.1, 0.25 + rP() * 0.2] : [0.1 + rP() * 0.12, 0.05, 0.08 + rP() * 0.12], r: rP() * 3, c: [0x9c845e, 0xe3d2ac, 0x8a7350, 0xb59c72, 0x6f8f45][Math.floor(rP() * 5)] });
  }
  inst(scene, kit.mat(0xffffff, { flatShading: true }), pebL, ico, false);
  const shrubL = [];
  for (let n = 0; n < 160; n++) { const a = rP() * Math.PI * 2, r = 27 + rP() * 10, x = Math.cos(a) * r, z = 2 + Math.sin(a) * r; if (z > -2) continue; const sc = 0.8 + rP() * 1.4; shrubL.push({ p: [x, sc * 0.6, z], s: [sc * 1.3, sc, sc * 1.2], r: rP() * 3, c: [0x4f8a3a, 0x3f7a30, 0x6a9e48][Math.floor(rP() * 3)] }); }
  inst(scene, kit.mat(0xffffff, { flatShading: true }), shrubL, ico);
  const chickens = [];
  for (let n = 0; n < 9; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [0.4, 0.3, 0.25], n % 3 ? 0xf2ead8 : 0xa0522d, [0, 0.12, 0]); kit.box(g, [0.15, 0.18, 0.15], 0xe8402f, [0.22, 0.38, 0]); chickens.push({ g, a: rP() * 6.28, r: 9 + rP() * 7, v: (rP() > 0.5 ? 1 : -1) * (0.15 + rP() * 0.15), ph: rP() * 6 }); }
  on(t => chickens.forEach(c => { const a = c.a + c.v * t, x = Math.cos(a) * c.r, z = 3 + Math.sin(a) * c.r * 0.7; c.g.position.set(x, Math.abs(Math.sin(t * 9 + c.ph)) * 0.05, z); c.g.rotation.set(0, -a - Math.sign(c.v) * Math.PI / 2, Math.max(0, Math.sin(t * 3 + c.ph)) * 0.6); }));
  // clouds
  const clouds = [], rCl = rng(15);
  for (let n = 0; n < 22; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(26 + rCl() * 20, 1), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 36 - 72, rCl() * 10, rCl() * 30); g.add(m); } g.scale.set(1, 0.38, 1);
    clouds.push({ g, a: rCl() * 6.28, r: n < 12 ? 650 + rCl() * 250 : 300 + rCl() * 150, y: n < 12 ? 220 + rCl() * 80 : 90 + rCl() * 50, v: 0.012 + rCl() * 0.01 });
  }
  on(t => clouds.forEach(c => { const a = c.a + c.v * t; c.g.position.set(Math.cos(a) * c.r, c.y, Math.sin(a) * c.r); c.g.rotation.y = -a; }));
  // lane traffic + walkers + farmers in the paddies
  const bikes = [];
  for (let n = 0; n < 6; n++) bikes.push({ g: motorbike(kit, scene, style.PALETTE.cars[n % 7]), ph: rP() * 300, v: 7 + rP() * 4, d: n % 2 ? 1 : -1 });
  on(t => bikes.forEach(b => { const x = ((b.ph + b.d * t * b.v) % 300 + 300) % 300 - 150; b.g.position.set(x, 0.05, 24 + b.d * 1.2); b.g.rotation.y = b.d > 0 ? 0 : Math.PI; }));
  const walkers = [];
  for (let n = 0; n < 14; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: -80 + rP() * 160, v: (rP() > 0.5 ? 1 : -1) * (1 + rP() * 0.5), z: 22 + rP() * 4, ph: rP() * 6 });
  on(t => walkers.forEach(w => { const x = ((w.x0 + t * w.v + 90) % 180 + 180) % 180 - 90; w.p.position.set(x, Math.abs(Math.sin(t * 7 + w.ph)) * 0.08, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; }));
  const hatM = kit.mat(0xe2c27a);
  const farmers = [];
  [[-3.5, 70], [4, 95], [-5, 125], [3, 150], [-2.5, 180], [5.5, 55], [-6, 205]].forEach(([x, z], n) => {
    const p = kit.person(scene, [x, 0, z]);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.25, 10), hatM); hat.position.y = 1.75; p.add(hat);
    farmers.push({ p, n });
  });
  on(t => farmers.forEach(f => { f.p.rotation.x = 0.5 + Math.sin(t * 2 + f.n) * 0.15; }));
  // plot marker (S0): four stakes and a string
  const marker = new THREE.Group(); scene.add(marker);
  for (const [x, z] of [[-7, -4], [7, -4], [7, 4], [-7, 4]]) kit.box(marker, [0.15, 1.1, 0.15], 0xf6efe0, [x, 0, z]);
  [[[-7, 4], [7, 4]], [[7, 4], [7, -4]], [[7, -4], [-7, -4]], [[-7, -4], [-7, 4]]].forEach(([a, b]) => kit.rod(marker, [a[0], 0.95, a[1]], [b[0], 0.95, b[1]], 0.04, 0xff6b3d));

  // ======================= naive hut (S1-S2) + soggy ground, snake, boar =======================
  const hut = new THREE.Group(); scene.add(hut);
  kit.box(hut, [4.2, 2.3, 3.2], 0x9b7650, [0, 0, 0]);
  kit.box(hut, [0.9, 1.7, 0.08], 0x3a2a1c, [0, 0, 1.62]);
  { const sh = new THREE.Shape(); sh.moveTo(-2.0, 0); sh.lineTo(2.0, 0); sh.lineTo(0, 1.5); sh.lineTo(-2.0, 0);
    const pr = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4.8, bevelEnabled: false }), kit.mat(0xb59a64)); pr.rotation.y = Math.PI / 2; pr.position.set(-2.4, 2.3, 0); pr.scale.set(1.0, 1, 1); pr.castShadow = true; hut.add(pr); }
  const puddles = [];
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 18), kit.mat(0x6f9fb2, { roughness: 0.2, metalness: 0.2 })); m.rotation.x = -Math.PI / 2; m.position.set(-5 + rP() * 10, 0.05 + n * 0.002, -2 + rP() * 7); m.scale.set(1.2 + rP() * 1.4, 0.8 + rP(), 1); scene.add(m); puddles.push({ m, s: m.scale.clone(), d: n * 0.12 }); }
  const snake = [];
  for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16 - k * 0.006, 8, 6), kit.mat(k % 3 ? 0x4f6b2d : 0xc8b046)); m.castShadow = true; scene.add(m); snake.push(m); }
  const boar = new THREE.Group(); scene.add(boar);
  kit.box(boar, [1.3, 0.6, 0.6], 0x5e4a3c, [0, 0.35, 0]); kit.box(boar, [0.45, 0.42, 0.45], 0x4d3c30, [0.8, 0.5, 0]);
  for (const s of [1, -1]) kit.box(boar, [0.25, 0.06, 0.06], 0xf0ead8, [1.05, 0.5, s * 0.18]);
  const boarLegs = [[0.45, 0.2], [0.45, -0.2], [-0.45, 0.2], [-0.45, -0.2]].map(([x, z]) => kit.box(boar, [0.14, 0.38, 0.14], 0x3d3028, [x, 0, z]));

  // ======================= the house =======================
  const LC = 13, WD = 7.5, PH = 2.4, WH = 2.6, LE = 5, EXR = 0.4;
  const woodD = 0x4a2c1c, woodM = 0x6b4630, red = 0xb5382a, gold = 0xd9a441, blk = 0x2a201a;
  const house = new THREE.Group(); scene.add(house);
  const frame = new THREE.Group(); house.add(frame);
  const postGeo = new THREE.BoxGeometry(0.32, 1, 0.32); postGeo.translate(0, 0.5, 0);
  const postM = kit.mat(0x7a5236), dirtM = kit.mat(0x3e2e22);
  const posts = [];
  const COLS = [-6, -4, -2, 0, 2, 4, 6], ROWS = [-3.4, -1.7, 0, 1.7, 3.4];
  for (const x of COLS) for (const z of ROWS) {
    const piv = new THREE.Group(); piv.position.set(x, 0, z); frame.add(piv);
    const m = new THREE.Mesh(postGeo, postM); m.scale.y = PH; m.castShadow = true; piv.add(m);
    const d = new THREE.Mesh(postGeo, dirtM); d.scale.y = 1.2; d.position.y = -1.2; piv.add(d);
    posts.push({ piv, d, x, z });
  }
  const body = new THREE.Group(); body.position.y = PH; house.add(body);
  const bodyIn = new THREE.Group(); body.add(bodyIn);           // everything that pops in S3
  kit.box(bodyIn, [LC + 0.6, 0.3, WD + 0.6], 0x5a3a26, [0, 0, 0]);
  kit.box(bodyIn, [LC + 0.8, 0.12, WD + 0.8], gold, [0, 0.3, 0]);
  // front wall (carved): dark base, coloured carving bands, windows
  const frontWall = new THREE.Group(); frontWall.position.set(0, 0.3, WD / 2); bodyIn.add(frontWall);
  const fwM = kit.mat(woodD, { unique: true });
  kit.box(frontWall, [LC, WH, 0.2], 0, [0, 0, 0], { material: fwM });
  const carveM = kit.mat(0xffffff, { unique: true });
  const carveL = [];
  for (let x = -LC / 2 + 0.35; x < LC / 2 - 0.2; x += 0.55) {
    carveL.push({ p: [x, 0.25, 0.13], s: [0.42, 0.3, 0.06], r: 0, c: [red, gold, 0x2f6b4a][Math.round((x + 10) / 0.55) % 3] });
    carveL.push({ p: [x, WH - 0.28, 0.13], s: [0.42, 0.3, 0.06], c: [gold, red, blk][Math.round((x + 10) / 0.55) % 3] });
  }
  for (let k = 0; k < 6; k++) {
    const x = -LC / 2 + 1.3 + k * ((LC - 2.6) / 5);
    carveL.push({ p: [x, 1.45, 0.11], s: [1.25, 1.35, 0.05], c: gold });
    carveL.push({ p: [x, 1.45, 0.14], s: [1.0, 1.1, 0.05], c: 0x1e1712 });
    carveL.push({ p: [x, 1.45, 0.17], s: [0.08, 1.1, 0.04], c: red });
  }
  inst(frontWall, carveM, carveL, unitBox, false);
  // back wall (woven bamboo) + end walls
  kit.box(bodyIn, [LC, WH, 0.2], 0x9a7a50, [0, 0.3, -WD / 2]);
  for (let x = -LC / 2 + 0.5; x < LC / 2; x += 1.0) kit.box(bodyIn, [0.06, WH, 0.22], 0x7d6040, [x, 0.3, -WD / 2]);
  for (const s of [1, -1]) kit.box(bodyIn, [0.2, WH, WD], woodM, [s * LC / 2, 0.3, 0]);
  // stairs at the front centre
  const stairs = new THREE.Group(); stairs.position.set(0, 0, WD / 2 + 0.3); bodyIn.add(stairs);
  for (let k = 0; k < 6; k++) kit.box(stairs, [1.8, 0.14, 0.5], 0x6b4630, [0, -PH + 0.25 + k * 0.4, 2.6 - k * 0.45]);
  for (const s of [1, -1]) kit.rod(stairs, [s * 0.95, -PH + 0.1, 3.0], [s * 0.95, 0.3, 0.1], 0.07, 0x5a3a26);
  // rooms (sleeping alcoves) on the inside of the back wall, lit in S12/S14
  const roomMats = [];
  const addRoom = (parent, x) => { const m = kit.mat([red, gold, 0x7a2a5a][roomMats.length % 3], { unique: true, emissive: 0xffb050, emissiveIntensity: 0 }); roomMats.push(m); kit.box(parent, [1.6, 2.0, 0.1], 0, [x, 0.4, -WD / 2 + 0.2], { material: m }); return m; };
  for (let k = 0; k < 5; k++) addRoom(bodyIn, -5.2 + k * 2.6);
  // furnishing visible in the cutaway: mats and people inside
  const insiders = [];
  for (let k = 0; k < 5; k++) { kit.box(bodyIn, [1.4, 0.05, 1.0], [red, gold][k % 2], [-5.2 + k * 2.6, 0.31, 0.8]); }
  // roof (main): bare palm-leaf base + dark ijuk thatch on top (revealed by a rising clip plane)
  const roofG = new THREE.Group(); roofG.position.y = WH + 0.3; bodyIn.add(roofG);
  const bareM = new THREE.MeshStandardMaterial({ color: 0xc2a06a, roughness: 0.9, side: THREE.DoubleSide, flatShading: true });
  const thatchClip = new THREE.Plane(V3(0, -1, 0), 1e4);
  const thatchM = new THREE.MeshStandardMaterial({ color: 0x35302c, roughness: 1, side: THREE.DoubleSide, flatShading: true, clippingPlanes: [thatchClip] });
  const roofBare = saddleRoof(bareM, 64, 16), roofTh = saddleRoof(thatchM, 64, 16);
  roofG.add(roofBare.mesh, roofTh.mesh); roofTh.mesh.position.y = 0.12; roofTh.mesh.scale.set(1.01, 1, 1.02);
  const finM = kit.mat(0xd9a441, { metalness: 0.4, roughness: 0.4 });
  const fins = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 1.3, 6), finM); m.castShadow = true; roofG.add(m); return m; });
  // gable ends + eave infill that follow the roof profile
  const gableM = kit.mat(woodD, { side: THREE.DoubleSide });
  const gableTriM = kit.mat(red, { side: THREE.DoubleSide });
  const mkFill = (parent, mat) => { const m = new THREE.Mesh(new THREE.BufferGeometry(), mat); m.castShadow = true; parent.add(m); return m; };
  const gableMeshes = [mkFill(roofG, gableM), mkFill(roofG, gableM)];
  const gableStripes = [mkFill(roofG, gableTriM), mkFill(roofG, gableTriM)];
  const fasciaMeshes = [mkFill(roofG, gableM), mkFill(roofG, gableM)];
  const tmpV = new THREE.Vector3();
  // shape in the (z,y) plane at x, under roof r: from the wall line up to the roof underside
  function profileAt(r, xLocal, shrink = 0) {
    const p = r.P; const half = p.L / 2 + p.over; let u;
    if (p.one) { const hk = Math.min(1, p.Hh / 2); u = (xLocal + p.L / 2) / (p.L + p.over); }
    else u = 0.5 + xLocal / (2 * half);
    const pts = [], vw = (WD / 2 - shrink) / (p.W / 2 + p.over);
    for (let k = 0; k <= 12; k++) { const v = -vw + 2 * vw * k / 12; r.at(u, v, p, tmpV); pts.push([tmpV.z, tmpV.y - 0.05]); }
    return pts;
  }
  function setGable(mesh, r, xLocal, wallHalf, inset = 0) {
    const pts = profileAt(r, xLocal, inset);
    const sh = new THREE.Shape(); sh.moveTo(-wallHalf, 0); pts.forEach(([z, y]) => sh.lineTo(z, Math.max(0.01, y))); sh.lineTo(wallHalf, 0); sh.lineTo(-wallHalf, 0);
    mesh.geometry.dispose(); mesh.geometry = new THREE.ShapeGeometry(sh); mesh.rotation.y = Math.PI / 2; mesh.position.set(xLocal, 0, 0);
  }
  function setFascia(mesh, r, zSide, x0, x1) {
    const p = r.P, half = p.L / 2 + p.over, vw = (WD / 2) / (p.W / 2 + p.over), pts = [];
    for (let k = 0; k <= 20; k++) {
      const x = lerp(x0, x1, k / 20);
      const u = p.one ? (x + p.L / 2) / (p.L + p.over) : 0.5 + x / (2 * half);
      r.at(u, zSide * vw, p, tmpV); pts.push([x, tmpV.y - 0.04]);
    }
    const sh = new THREE.Shape(); sh.moveTo(x0, 0); pts.forEach(([x, y]) => sh.lineTo(x, Math.max(0.01, y))); sh.lineTo(x1, 0); sh.lineTo(x0, 0);
    mesh.geometry.dispose(); mesh.geometry = new THREE.ShapeGeometry(sh); mesh.position.set(0, 0, zSide * (WD / 2 + 0.02));
  }
  let lastRoofKey = '';
  function setMainRoof(Hr, Hh) {
    const key = Hr.toFixed(3) + '|' + Hh.toFixed(3); if (key === lastRoofKey) return; lastRoofKey = key;
    const q = { L: LC, W: WD, Hr, Hh, one: false, over: 0.9 };
    roofBare.set(q); roofTh.set(q);
    fins.forEach((f, n) => { roofBare.at(n, 0, roofBare.P, tmpV); f.position.set(tmpV.x + (n ? 0.1 : -0.1), tmpV.y + 0.75, 0); f.rotation.z = (n ? -1 : 1) * 0.35; f.visible = Hh > 0.3; f.scale.setScalar(clamp(Hh / 3)); });
    [-1, 1].forEach((s, n) => { setGable(gableMeshes[n], roofBare, s * LC / 2, WD / 2); setGable(gableStripes[n], roofBare, s * (LC / 2 + 0.03), WD / 2 - 0.6, 0.6); gableStripes[n].scale.set(1, 0.55, 1); gableStripes[n].position.y = 0.15; });
    [-1, 1].forEach((s, n) => setFascia(fasciaMeshes[n], roofBare, s, -LC / 2, LC / 2));
  }
  setMainRoof(1.3, 0);

  // ----- extensions (anjung) at both ends: own posts on stones, raised floor, one-horned roof, 2 rooms each
  const exts = [1, -1].map(s => {
    const g = new THREE.Group(); g.position.set(s * LC / 2, 0, 0); g.scale.x = s; body.add(g);
    const inner = new THREE.Group(); g.add(inner);
    kit.box(inner, [LE, 0.3, WD], 0x5a3a26, [LE / 2, EXR, 0]);
    kit.box(inner, [LE + 0.1, 0.12, WD + 0.2], gold, [LE / 2, EXR + 0.3, 0]);
    const fw = kit.box(inner, [LE, WH - 0.3, 0.2], 0, [LE / 2, EXR + 0.3, WD / 2 - 0.1], { material: kit.mat(woodD, { unique: true }) });
    const cl = [];
    for (let x = 0.35; x < LE - 0.2; x += 0.55) cl.push({ p: [x, EXR + 0.55, WD / 2 + 0.03], s: [0.42, 0.3, 0.06], c: [red, gold, 0x2f6b4a][Math.round(x / 0.55) % 3] });
    cl.push({ p: [LE / 2, EXR + 1.55, WD / 2 + 0.01], s: [1.2, 1.1, 0.05], c: gold }, { p: [LE / 2, EXR + 1.55, WD / 2 + 0.04], s: [0.95, 0.85, 0.05], c: 0x1e1712 });
    const ci = inst(inner, kit.mat(0xffffff, { unique: true }), cl, unitBox, false);
    kit.box(inner, [LE, WH - 0.3, 0.2], 0x9a7a50, [LE / 2, EXR + 0.3, -WD / 2 + 0.1]);
    kit.box(inner, [0.2, WH - 0.3, WD], woodM, [LE, EXR + 0.3, 0]);
    const rooms = [addRoom(inner, 1.3), addRoom(inner, 3.7)];
    inner.children.filter(c => c.material && roomMats.includes(c.material)).forEach(c => { c.position.y = EXR + 1.4; c.position.z = -WD / 2 + 0.3; });
    // posts + stones
    const st = [];
    for (const x of [2.2, 4.6]) for (const z of ROWS) {
      kit.box(inner, [0.32, PH + EXR, 0.32], 0x7a5236, [x, -PH, z]);
      const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.25, 8), kit.mat(0x9a948a, { flatShading: true })); s2.position.set(x, -PH - 0.125, z); s2.castShadow = true; inner.add(s2); st.push(s2);
    }
    const rG = new THREE.Group(); rG.position.set(LE / 2, EXR + WH, 0); inner.add(rG);
    const rb = saddleRoof(bareM, 40, 14), rt = saddleRoof(new THREE.MeshStandardMaterial({ color: 0x35302c, roughness: 1, side: THREE.DoubleSide, flatShading: true }), 40, 14);
    rG.add(rb.mesh, rt.mesh); rt.mesh.position.y = 0.12;
    const q = { L: LE, W: WD - 0.4, Hr: 4.2, Hh: 3.6, one: true, over: 0.8 }; rb.set(q); rt.set(q);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.1, 6), finM); rb.at(1, 0, rb.P, tmpV); fin.position.set(tmpV.x + 0.1, tmpV.y + 0.6, 0); fin.rotation.z = -0.35; rG.add(fin);
    const gm = mkFill(rG, gableM); setGable(gm, rb, LE / 2, (WD) / 2 - 0.1);
    const gs = mkFill(rG, gableTriM); setGable(gs, rb, LE / 2 + 0.03, WD / 2 - 0.7, 0.6); gs.scale.set(1, 0.55, 1); gs.position.y = 0.15;
    const fa = [1, -1].map(zs => { const m = mkFill(rG, gableM); setFascia(m, rb, zs, -LE / 2, LE / 2); m.position.z = zs * (WD / 2 - 0.08); return m; });
    return { g, inner, rooms, fw, ci, s };
  });

  // ----- stones under the core posts (S5+), ground cracks (S4)
  const stoneM = kit.mat(0x9a948a, { flatShading: true });
  const stones = posts.map((p, n) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.25, 8), stoneM); m.castShadow = m.receiveShadow = true; m.position.set(p.x, 0.125, p.z); m.rotation.y = n; scene.add(m); return m; });
  const cracks = [];
  posts.forEach((p, n) => { if (n % 2) return; for (let k = 0; k < 3; k++) { const m = kit.box(scene, [0.9 + rP() * 0.8, 0.03, 0.08], 0x2a1d14, [p.x, 0.04, p.z], { center: true }); m.rotation.y = rP() * 6; m.position.x += Math.cos(m.rotation.y) * 0.5; m.position.z -= Math.sin(m.rotation.y) * 0.5; cracks.push(m); } });
  const dust = [];
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(ico, kit.mat(0xd8c7a6, { roughness: 1 })); scene.add(m); dust.push({ m, p: posts[n % posts.length], a: rP() * 6.28, ph: rP() }); }
  // breeze streaks under the floor (S3)
  const breeze = [];
  for (let n = 0; n < 26; n++) { const m = kit.box(scene, [2.4, 0.06, 0.06], 0xffffff, [0, 0, 0], { center: true, emissive: 0xffffff, emissiveIntensity: 0.5 }); breeze.push({ m, y: 0.5 + rP() * 1.6, z: -3.5 + rP() * 7, ph: rP() }); }

  // ----- joint workshop (S7): post on a stone with a slot, beam slides through, peg knocked in
  const JP = V3(-15, 0, 10);
  const shop = new THREE.Group(); shop.position.copy(JP); scene.add(shop);
  { const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.3, 8), stoneM); s2.position.y = 0.15; s2.castShadow = true; shop.add(s2); }
  kit.box(shop, [0.55, 3.2, 0.55], 0x8a5e3c, [0, 0.3, 0]);
  kit.box(shop, [0.57, 0.42, 0.3], 0x2a1d14, [0, 2.0, 0]);        // mortise slot
  const beam = kit.box(shop, [3.4, 0.34, 0.26], 0xa0704a, [0, 2.04, 0], { center: true });
  const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 8), kit.mat(0xe2c08a)); peg.castShadow = true; shop.add(peg);
  const carp = kit.person(shop, [-0.9, 0, -0.9]);
  const mallet = new THREE.Group(); mallet.position.set(-0.7, 1.35, -0.65); shop.add(mallet);
  kit.rod(mallet, [0, 0, 0], [0.6, 1.25, 0.55], 0.04, 0x6b4630);
  kit.box(mallet, [0.36, 0.22, 0.22], 0x5a3a26, [0.6, 1.15, 0.55]);
  const chips = [];
  for (let n = 0; n < 14; n++) { const m = kit.box(shop, [0.08, 0.04, 0.06], 0xd9b98a, [0, 0, 0], { center: true }); chips.push({ m, a: rP() * 6.28, v: 1 + rP() * 2 }); }
  // also a log pile + timber for context
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4, 7), kit.mat(0x8a6040)); m.rotation.z = Math.PI / 2; m.position.set(2.2, 0.25 + (k > 2 ? 0.45 : 0), -0.6 + (k % 3) * 0.52); m.castShadow = true; shop.add(m); }

  // ----- rain (S8) + runoff drops sliding down the roof
  const rainL = []; for (let n = 0; n < 900; n++) rainL.push({ x: -14 + rP() * 28, z: -9 + rP() * 22, ph: rP() * 20, p: [0, 0, 0], s: [0.04, 0.9, 0.04], c: 0xcfe6f2 });
  const rain = inst(scene, kit.mat(0xffffff, { transparent: true, opacity: 0.7 }), rainL, unitBox, false); rain.frustumCulled = false;
  const leak = new THREE.Mesh(new THREE.CircleGeometry(1, 16), kit.mat(0x6fa7c4, { roughness: 0.2, metalness: 0.2, transparent: true, opacity: 0.85 })); leak.rotation.x = -Math.PI / 2; scene.add(leak);
  const dripL = []; for (let n = 0; n < 40; n++) dripL.push({ x: -4 + rP() * 8, z: -2 + rP() * 4, ph: rP(), p: [0, 0, 0], s: [0.07, 0.3, 0.07], c: 0x9fd0ea });
  const drips = inst(scene, white, dripL, unitBox, false); drips.frustumCulled = false;
  const runL = []; for (let n = 0; n < 160; n++) runL.push({ u: 0.06 + rP() * 0.88, side: n % 2 ? 1 : -1, ph: rP(), p: [0, 0, 0], s: [0.12, 0.12, 0.12], c: 0xd8f0fb });
  const runoff = inst(scene, kit.mat(0xffffff, { emissive: 0x6fb3d2, emissiveIntensity: 0.4 }), runL, new THREE.SphereGeometry(1, 6, 4), false); runoff.frustumCulled = false;

  // ----- people: women of the family (S11), coloured clothes
  const dressed = (pos, col, sc = 1) => { const p = kit.person(scene, pos, sc); p.children[0].material = kit.mat(col); const sh = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.4, 8), kit.mat(col === gold ? red : gold)); sh.position.y = 1.72; p.add(sh); return p; };
  const family = [dressed([0.6, 0, 0], red), dressed([0, 0, 0], gold, 0.9), dressed([0, 0, 0], 0x2f6b4a, 0.85), dressed([0, 0, 0], 0x7a2a5a, 0.62), dressed([0, 0, 0], 0x3a5f9a, 0.55)];
  const famSpots = [[0.2, 2.39, 4.4], [0.4, 1.59, 5.3], [-0.4, 0.79, 6.2], [-3.6, 0, 7.6], [-5.4, 0, 7.9]];

  // ----- water buffalo (S10, S15) and rice barns (S16)
  const buf = buffalo(kit, scene);
  const barns = [[-9.5, 10.5], [9.5, 10.5], [-14, 7]].map(([x, z], n) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { kit.box(g, [0.22, 1.6, 0.22], 0x7a5236, [px, 0.2, pz]); const s2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.2, 7), stoneM); s2.position.set(px, 0.1, pz); g.add(s2); }
    kit.box(g, [2.6, 2.0, 2.4], woodD, [0, 1.8, 0]);
    const bc = []; for (let k = 0; k < 4; k++) bc.push({ p: [-0.95 + k * 0.63, 2.3, 1.22], s: [0.45, 0.45, 0.05], c: [red, gold][k % 2] });
    inst(g, kit.mat(0xffffff, { unique: true }), bc, unitBox, false);
    const rg = new THREE.Group(); rg.position.y = 3.8; g.add(rg);
    const r = saddleRoof(new THREE.MeshStandardMaterial({ color: 0x35302c, roughness: 1, side: THREE.DoubleSide, flatShading: true }), 32, 10); rg.add(r.mesh);
    r.set({ L: 2.6, W: 2.4, Hr: 2.2, Hh: 2.0, one: false, over: 0.4 });
    const gm = mkFill(rg, gableM); [-1, 1].forEach(s => { const m = s < 0 ? gm : mkFill(rg, gableM); const pts = profileBarn(r, s * 1.3); const sh = new THREE.Shape(); sh.moveTo(-1.2, 0); pts.forEach(([zz, yy]) => sh.lineTo(zz, Math.max(0.01, yy))); sh.lineTo(1.2, 0); m.geometry = new THREE.ShapeGeometry(sh); m.rotation.y = Math.PI / 2; m.position.x = s * 1.3; });
    g.rotation.y = n === 2 ? 0.5 : 0;
    return g;
  });
  function profileBarn(r, x) { const p = r.P, half = p.L / 2 + p.over, u = 0.5 + x / (2 * half), pts = []; for (let k = 0; k <= 10; k++) { const v = -0.75 + 1.5 * k / 10; r.at(u, v, p, tmpV); pts.push([tmpV.z, tmpV.y - 0.05]); } return pts; }
  const carriers = [0, 1, 2].map(n => { const p = kit.person(scene, [0, 0, 0]); kit.box(p, [0.5, 0.35, 0.4], 0xe8dcc0, [0, 1.72, 0]); return p; });

  // ----- neighbouring rumah gadang for the golden finale (static, final shape)
  function miniHouse(x, z, ry, sc) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(sc); scene.add(g);
    for (const px of COLS) for (const pz of [-3.4, 0, 3.4]) kit.box(g, [0.32, PH, 0.32], 0x7a5236, [px, 0, pz]);
    kit.box(g, [LC + 2 * LE, WH + 0.3, WD], woodD, [0, PH, 0]);
    kit.box(g, [LC + 2 * LE + 0.2, 0.3, WD + 0.2], red, [0, PH + 0.3, 0]);
    const rg = new THREE.Group(); rg.position.y = PH + WH + 0.3; g.add(rg);
    const m = new THREE.MeshStandardMaterial({ color: 0x35302c, roughness: 1, side: THREE.DoubleSide, flatShading: true });
    const r = saddleRoof(m, 48, 12); rg.add(r.mesh); r.set({ L: LC, W: WD, Hr: 5.5, Hh: 4.5, one: false, over: 0.9 });
    for (const s of [1, -1]) { const eg = new THREE.Group(); eg.position.set(s * (LC / 2 + LE / 2), 0, 0); eg.scale.x = s; rg.add(eg); const e = saddleRoof(m, 32, 10); eg.add(e.mesh); e.set({ L: LE, W: WD - 0.4, Hr: 4.2, Hh: 3.6, one: true, over: 0.8 }); e.mesh.position.x = 0; }
    g.visible = false; return g;
  }
  const neighbours = [miniHouse(-62, -26, 0.25, 0.9), miniHouse(58, -34, -0.3, 0.85), miniHouse(-20, -70, 0.1, 0.8), miniHouse(40, -88, -0.15, 0.8)];

  // ======================= Gus =======================
  const gus = kit.pigeon(scene, 0.55);
  const cam0 = new THREE.Group(); cam0.position.set(1.05, 1.15, 0); gus.add(cam0);
  kit.box(cam0, [0.26, 0.26, 0.36], 0x2a2d33, [0, -0.13, 0]);
  { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.14, 10), kit.mat(0x111111)); l.rotation.z = Math.PI / 2; l.position.set(0.17, 0, 0); cam0.add(l); }
  const flash = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, fog: false })); scene.add(flash);
  const gusEnd = kit.pigeon(scene, 0.6);
  const GEND = V3(2.0, 0.02, 8.2);
  const bubG = kit.bubble(scene, 'Got it!', [0, 0, 0], 1); bubG.name = 'gotit';
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';

  // ======================= HUD labels =======================
  const hud = [];
  const HUDL = (text, sx, sy, frac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx, sy, frac, a, b }); return s; };
  const RED_L = { color: '#ff4a2e', stroke: '#ffffff' }, GRN_L = { color: '#7dff8a', stroke: 'rgba(0,0,0,0.6)' };
  HUDL('BIG FAMILY HOME', 0, 1.0, 0.113, wb(0, /^family/i, 1.6), T1(0) + 0.05);
  HUDL('HUT ON THE GROUND', 0, 1.0, 0.103, wb(1, /^hut/i, 1.4), T1(1) + 0.05);
  HUDL('SOGGY!', 0, 1.0, 0.148, wb(2, /^soggy/i, 1.6), wb(2, /^snakes/i, 2.4), RED_L);
  HUDL('SNAKES!', 0, 1.0, 0.148, wb(2, /^snakes/i, 2.4), T1(2) + 0.05, RED_L);
  HUDL('RAISED ON POSTS', 0, 1.0, 0.113, wb(3, /^posts/i, 2.0), T1(3) + 0.05);
  HUDL('QUAKE!', 0, 1.0, 0.150, wb(4, /^shakes/i, 1.3), T1(4) + 0.05, RED_L);
  HUDL('POST ON A STONE', 0, 1.0, 0.113, wb(5, /^stone/i, 2.9), T1(5) + 0.05);
  HUDL('IT SWAYS', 0, 1.0, 0.148, wb(6, /^sways/i, 1.5), T1(6) + 0.05, GRN_L);
  HUDL('PEGS, NOT NAILS', 0, 1.0, 0.113, wb(7, /^pegged/i, 1.2), T1(7) + 0.05);
  HUDL('LEAKS!', 0, 1.0, 0.148, wb(8, /^rain/i, 0.6), wb(8, /^steep/i, 2.4), RED_L);
  HUDL('STEEP ROOF', 0, 1.0, 0.128, wb(8, /^steep/i, 2.4), T1(8) + 0.05);
  HUDL('PALM FIBRE', 0, 1.0, 0.128, wb(9, /^palm/i, 1.2), wb(9, /^(hundred|100)/i, 3.0));
  HUDL('≈ 100 YEARS', 0, 1.0, 0.138, wb(9, /^(hundred|100)/i, 3.0), T1(9) + 0.05);
  HUDL('HORNS!', 0, 1.0, 0.150, wb(10, /^point/i, 2.6), T1(10) + 0.05);
  HUDL('MOTHER TO DAUGHTER', 0, 1.0, 0.103, wb(11, /^mother/i, 2.2), T1(11) + 0.05);
  HUDL('A ROOM EACH', 0, 1.0, 0.128, wb(12, /^room/i, 1.6), T1(12) + 0.05);
  HUDL('IT GROWS', 0, 1.0, 0.148, wb(13, /^longer/i, 3.0), T1(13) + 0.05, GRN_L);
  const r5 = HUDL('5 ROOMS', 0, 1.0, 0.138, T0(14) + 0.1, T0(14) + 1.2);
  const r7 = HUDL('7 ROOMS', 0, 1.0, 0.138, T0(14) + 1.2, wb(14, /^nine/i, 2.4));
  const r9 = HUDL('9 = IDEAL', 0, 1.0, 0.138, wb(14, /^nine/i, 2.4), T1(14) + 0.05);
  HUDL('RICE BARNS', 0, 1.0, 0.128, wb(16, /^barns/i, 1.8), T1(16) + 0.05);
  HUDL('RUMAH GADANG', 0, 1.05, 0.1, T0(18) + 0.3, T0(19));
  HUDL('West Sumatra · Indonesia', 0, 0.72, 0.058, T0(18) + 0.8, T0(19));

  // ======================= timeline =======================
  const ghost = (m, x) => { const tr = x > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.85 * x; m.depthWrite = x < 0.5; };
  const gagT = () => T0(15);
  let HY = 0, quake = 0, sway = 0;
  const groundJ = V3(0, 0, 0);
  on(t => {
    setGolden(prog(t, T0(17) + 0.2, 2.2));
    marker.visible = t < T0(1) + 0.3;
    // --- hut (S1-S3 start)
    const hutK = inS(t, 1) ? prog(t, T0(1) + 0.35, 0.5, ease.back) : inS(t, 2) ? 1 : inS(t, 3) ? 1 - prog(t, T0(3) + 0.1, 0.4) : 0;
    hut.visible = hutK > 0.01; hut.scale.setScalar(Math.max(0.01, hutK));
    puddles.forEach(p => { const k = inS(t, 2) ? prog(t, T0(2) + 0.9 + p.d, 0.8, ease.out) : inS(t, 3) ? 1 : 0; p.m.visible = k > 0.01; p.m.scale.set(p.s.x * Math.max(0.01, k), p.s.y * Math.max(0.01, k), 1); });
    // snake slithers to the hut door, boar trots in; in S3 the boar wanders under the raised floor
    const sOn = inS(t, 2, 3); snake.forEach(m => m.visible = sOn);
    if (sOn) { const u = t - T0(2); snake.forEach((m, k) => { const s = Math.min(u * 1.3, 7) - k * 0.22; m.position.set(-3.5 + s * 0.45 + Math.sin(s * 3) * 0.3, 0.1, 9 - s * 1.0); }); }
    boar.visible = inS(t, 2, 3);
    if (boar.visible) {
      let x, z, ry;
      if (inS(t, 2)) { const u = clamp((t - T0(2) - 1.8) / 2.0); x = lerp(6.5, 0.4, u); z = lerp(7.5, 2.2, u); ry = Math.atan2(-(2.2 - 7.5), (0.4 - 6.5)) ; }
      else { const u = clamp((t - T0(3) - 1.6) / 2.4); x = lerp(5, -4, u); z = 0.5; ry = Math.PI; }
      boar.position.set(x, Math.abs(Math.sin(t * 12)) * 0.05, z); boar.rotation.y = ry;
      boarLegs.forEach((l, k) => l.rotation.z = Math.sin(t * 14 + k * 1.6) * 0.4);
    }
    // --- house presence, height, quakes
    const hOn = t >= T0(3) + 0.35;
    house.visible = hOn;
    if (inS(t, 3)) { const pk = prog(t, T0(3) + 0.35, 0.5, ease.back); bodyIn.scale.setScalar(Math.max(0.01, pk)); HY = lerp(-PH, 0, prog(t, T0(3) + 0.8, 1.3, ease.inOut)); }
    else bodyIn.scale.setScalar(1);
    if (inS(t, 4)) HY = 0;
    let dirtK = 1;
    if (inS(t, 5)) {
      const up = prog(t, T0(5) + 0.3, 0.7, ease.out), down = prog(t, T0(5) + 2.3, 0.7, ease.inOut);
      HY = lerp(0, 1.7, up) + lerp(0, 0.25 - 1.7, down);
      dirtK = 1 - prog(t, T0(5) + 1.1, 0.5, ease.in);
    } else if (t >= T0(6)) { HY = 0.25; dirtK = 0; }
    posts.forEach(p => { p.d.visible = dirtK > 0.01; p.d.scale.y = 1.2 * Math.max(0.01, dirtK); p.d.position.y = -1.2 * Math.max(0.01, dirtK); });
    stones.forEach((s, n) => { const k = inS(t, 5) ? prog(t, T0(5) + 1.3 + (n % 7) * 0.08, 0.6, ease.out) : t >= T0(6) ? 1 : 0; s.visible = k > 0.01; s.position.z = posts[n].z + (1 - k) * 9; s.position.y = 0.125 + (1 - k) * 0.4 * Math.sin(k * Math.PI); });
    // S4: buried posts rack (jerky, big) + cracks; S6: on stones the house sways and shuffles smoothly
    quake = inS(t, 4) ? sm((t - T0(4) - 0.9) / 0.3) * (1 - sm((t - T1(4) + 0.2) / 0.3)) : 0;
    sway = inS(t, 6) ? sm((t - T0(6) - 0.4) / 0.4) * (1 - sm((t - T0(6) - 3.3) / 0.5)) : 0;
    groundJ.set((Math.sin(t * 41) + Math.sin(t * 27)) * 0.06 * (quake + sway), 0, Math.cos(t * 33) * 0.05 * (quake + sway));
    const tilt = quake * (0.10 * Math.sin(t * 19) + 0.05 * Math.sin(t * 31)) + sway * 0.03 * Math.sin(t * 6);
    posts.forEach(p => { p.piv.rotation.z = -tilt; });
    body.position.set(PH * Math.sin(tilt) + quake * 0.05 * Math.sin(t * 47), PH, 0);
    body.rotation.z = quake * 0.012 * Math.sin(t * 23);
    house.position.set(groundJ.x * (quake > 0 ? 1 : 0) + sway * 0.22 * Math.sin(t * 4.2), HY, groundJ.z * (quake > 0 ? 1 : 0));
    cracks.forEach((c, n) => { const k = inS(t, 4) ? prog(t, T0(4) + 1.2 + (n % 6) * 0.1, 0.4, ease.out) : 0; c.visible = k > 0.01; c.scale.set(Math.max(0.01, k), 1, 1); });
    dust.forEach(d => { const on6 = (inS(t, 4) && t > T0(4) + 1) || (inS(t, 6) && t > T0(6) + 0.5); d.m.visible = on6; if (!on6) return; const u = ((t * 0.9 + d.ph) % 1); d.m.position.set(d.p.x + Math.cos(d.a) * (0.3 + u * 1.2) + groundJ.x, 0.1 + u * 1.0, d.p.z + Math.sin(d.a) * (0.3 + u * 1.2)); d.m.scale.setScalar(0.12 * (1 - u) + 0.03); });
    // shake the nearby ground props
    yard.position.set(groundJ.x, 0.02, 2 + groundJ.z);
    breeze.forEach(b => { const vis = inS(t, 3) && t > T0(3) + 1.8; b.m.visible = vis; if (!vis) return; const u = (t * 0.55 + b.ph) % 1; b.m.position.set(lerp(-11, 11, u), b.y, b.z); b.m.scale.set(0.4 + Math.sin(u * Math.PI), 1, 1); });
    // --- joint workshop (S7)
    shop.visible = inS(t, 7);
    if (shop.visible) {
      const u = t - T0(7);
      const slide = prog(t, T0(7) + 0.1, 1.2, ease.out);
      beam.position.set(lerp(-3.2, 0.9, slide), 2.04, 0);
      const pg = prog(t, T0(7) + 1.4, 0.35, ease.in), hammer = prog(t, T0(7) + 1.8, 0.8);
      peg.position.set(0.0, lerp(3.6, 2.45, pg) - 0.25 * hammer, 0); peg.visible = u > 1.3;
      const sw = u > 1.6 && u < 2.8 ? Math.max(0, Math.sin((u - 1.6) * 10)) : 0;
      mallet.rotation.set(-0.5 * sw + 0.25, 0, -0.5 * sw + 0.25);
      beam.rotation.z = u > 2.7 ? Math.sin(u * 7) * 0.05 * sm((u - 2.7) / 0.3) : 0;
      chips.forEach(c => { const cu = (u - 1.8) % 0.6; c.m.visible = u > 1.8 && u < 3.0; c.m.position.set(Math.cos(c.a) * cu * c.v, 2.7 + cu * 2 - cu * cu * 6, Math.sin(c.a) * cu * c.v); });
      carp.rotation.y = -0.8 + Math.sin(u * 2) * 0.1;
    }
    // --- roof shape: low (S3-S8 start) -> steep (S8) -> horns (S10)
    const steep = inS(t, 8) ? prog(t, wb(8, /^steep/i, 2.4) - 0.2, 1.0, ease.inOut) : t >= T0(9) ? 1 : 0;
    const horn = inS(t, 10) ? prog(t, wb(10, /^curl/i, 1.0), 2.4, ease.inOut) : t >= T0(11) ? 1 : 0;
    setMainRoof(lerp(1.3, 5.5, steep), 4.5 * horn);
    // thatch sweep (S9): clip plane rises in world y
    const roofBaseY = HY + PH + WH + 0.3;
    const th = inS(t, 9) ? prog(t, T0(9) + 0.3, 2.4, ease.inOut) : t >= T0(10) ? 1 : 0;
    roofTh.mesh.visible = th > 0.005;
    thatchClip.constant = th >= 1 ? 1e4 : roofBaseY - 0.5 + th * 6.4;
    // rain + leak + runoff (S8)
    const s8 = inS(t, 8);
    rain.visible = s8; drips.visible = s8 && steep < 0.3; leak.visible = s8 && steep < 0.6; runoff.visible = s8 && steep > 0.6;
    if (s8) {
      rainL.forEach((r, i) => { const y = 22 - ((t * 16 + r.ph) % 22); setInst(rain, i, [r.x, y, r.z], r.s); }); rain.instanceMatrix.needsUpdate = true;
      leak.position.set(0, roofBaseY + 1.3 + 0.03, 0.9); leak.scale.setScalar(Math.max(0.01, prog(t, T0(8) + 0.4, 1.2) * 2.2 * (1 - steep)));
      dripL.forEach((d, i) => { const y = roofBaseY - 0.6 - ((t * 3 + d.ph * 3) % 2.6); setInst(drips, i, [d.x, y, d.z], d.s); }); drips.instanceMatrix.needsUpdate = true;
      if (runoff.visible) {
        roofBare.mesh.updateMatrixWorld();
        runL.forEach((r, i) => {
          const k = (t * 0.9 + r.ph) % 1.3;
          if (k < 1) { roofBare.at(r.u, r.side * k, roofBare.P, tmpV); tmpV.y += 0.2; roofBare.mesh.localToWorld(tmpV); }
          else { roofBare.at(r.u, r.side * 1, roofBare.P, tmpV); roofBare.mesh.localToWorld(tmpV); const f = (k - 1) * 3; tmpV.y -= 9 * f * f; tmpV.z += r.side * f * 1.2; }
          setInst(runoff, i, [tmpV.x, tmpV.y, tmpV.z], r.s);
        });
        runoff.instanceMatrix.needsUpdate = true;
      }
    }
    // --- family at the door (S11+), ghost front wall + lit rooms (S12-S14)
    family.forEach((p, n) => {
      const k = inS(t, 11) ? prog(t, T0(11) + 0.3 + n * 0.25, 0.4, ease.back) : (t >= T0(12) && t < T0(15)) || inS(t, 17, 19) ? 1 : 0;
      p.visible = k > 0.01; const [x, y, z] = famSpots[n];
      p.position.set(x, (n < 3 ? HY : 0) + y + (n >= 3 ? Math.abs(Math.sin(t * 6 + n)) * 0.12 : 0), z);
      p.scale.setScalar(Math.max(0.01, k) * [1, 0.9, 0.85, 0.62, 0.55][n]);
      p.rotation.y = Math.sin(t * 1.5 + n) * 0.4;
    });
    const gh = inS(t, 12, 14) ? prog(t, T0(12) + 0.2, 0.5) : 0;
    ghost(fwM, gh); ghost(carveM, gh); exts.forEach(e => { ghost(e.fw.material, gh); ghost(e.ci.material, gh); });
    roomMats.forEach((m, n) => {
      let lit = 0;
      if (n < 5) lit = inS(t, 12) ? prog(t, T0(12) + 0.8 + n * 0.35, 0.3) : inS(t, 13, 14) ? 1 : 0;
      else { const ln = n - 5; const tt = ln < 2 ? T0(14) + 1.0 + ln * 0.15 : wb(14, /^nine/i, 2.4) - 0.1 + (ln - 2) * 0.12; lit = inS(t, 14) ? prog(t, tt, 0.3) : 0; }
      m.emissiveIntensity = 0.9 * lit;
    });
    // --- extensions grow (S13+)
    exts.forEach((e, n) => { const k = inS(t, 13) ? prog(t, T0(13) + 1.2 + n * 0.5, 1.0, ease.back) : t >= T0(14) ? 1 : 0; e.g.visible = k > 0.01; e.g.scale.x = e.s * Math.max(0.01, k); });
    // --- buffalo: grazing in S10, lying behind Gus in S15, standing by the barns at the end
    const bOn = inS(t, 10) || inS(t, 15) || inS(t, 16, 19);
    buf.g.visible = bOn;
    if (inS(t, 10)) { buf.g.position.set(-11, 0, 9); buf.g.rotation.y = 0.5; buf.body.position.y = 0; buf.legs.forEach(l => l.scale.y = 1); buf.head.rotation.z = -0.3 + 0.3 * Math.sin(t * 1.5); }
    else if (inS(t, 15)) {
      const up = prog(t, gagT() + 2.9, 0.7, ease.out);
      buf.g.position.set(0, 0, 19.4); buf.g.rotation.y = Math.PI / 2 + 0.05;
      buf.body.position.y = lerp(-0.62, 0, up); buf.legs.forEach(l => { l.scale.y = Math.max(0.05, up); });
      buf.head.rotation.z = lerp(-0.25, 0.25, prog(t, gagT() + 3.3, 0.4));
      buf.tail.rotation.x = Math.sin(t * 5) * 0.2;
    } else if (bOn) { buf.g.position.set(-15, 0, 13); buf.g.rotation.y = -0.6; buf.body.position.y = 0; buf.legs.forEach(l => l.scale.y = 1); buf.head.rotation.z = -0.4 + 0.2 * Math.sin(t); }
    // --- Gus gag (S15): backs up in hops, last hop onto the buffalo, it stands, flash
    const s15 = inS(t, 15);
    gus.visible = s15; flash.visible = false;
    if (s15) {
      const u = t - gagT();
      const hopTimes = [0.5, 1.2, 1.9, 2.5];
      const zs = [11.5, 13.6, 15.6, 17.5, 19.4];
      let k = 0; while (k < hopTimes.length && u > hopTimes[k] + 0.35) k++;
      let z = zs[k], y = 0;
      if (k < hopTimes.length && u > hopTimes[k]) { const h = (u - hopTimes[k]) / 0.35; z = lerp(zs[k], zs[k + 1], h); y = Math.sin(h * Math.PI) * (k === 3 ? 1.0 : 0.5) + (k === 3 ? h * 1.48 : 0); }
      if (k >= 4) y = 2.1 + buf.body.position.y;
      gus.position.set(0.0, y, z);
      gus.rotation.set(0, Math.PI / 2, 0);  // beak toward -z (the house)
      gus.userData.flap(t, (k < 4 && u > hopTimes[Math.min(k, 3)] && u < hopTimes[Math.min(k, 3)] + 0.35) || (u > 2.9 && u < 3.3));
      cam0.rotation.z = 0.15;
      // little flashes each time he lines up a shot, the big one at the end
      for (const ft of [0.3, 1.0, 1.7, 3.6]) { const d = u - ft; if (d > 0 && d < 0.18) { flash.visible = true; cam0.updateMatrixWorld(); cam0.getWorldPosition(flash.position); flash.position.z -= 0.35; flash.scale.setScalar((ft > 3 ? 0.9 : 0.45) * (1 - d / 0.18) + 0.05); } }
    }
    // --- rice barns (S16+), sack carriers
    barns.forEach((g, n) => { const k = inS(t, 16) ? prog(t, wb(16, /^barns/i, 1.8) - 0.2 + n * 0.3, 0.6, ease.back) : t >= T0(17) ? 1 : 0; g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
    carriers.forEach((p, n) => { const vis = t >= T0(16) + 1.5; p.visible = vis; if (!vis) return; const u = ((t * 0.08 + n * 0.33) % 1); p.position.set(lerp(-4, -9.5, u) + n * 2.6, Math.abs(Math.sin(t * 7 + n)) * 0.08, lerp(17, 13, u)); p.rotation.y = Math.atan2(4, -5.5) + 0; });
    // --- neighbours in the golden finale
    neighbours.forEach(g => g.visible = t >= T0(17));
    // --- end Gus
    gusEnd.visible = t >= T0(19) - 0.05;
    if (gusEnd.visible) { gusEnd.position.copy(GEND); const bt = (t * 1.6) % 1; gusEnd.position.y += bt < 0.15 ? Math.sin(bt / 0.15 * Math.PI) * 0.08 : 0; gusEnd.userData.flap(t, false); }
  });

  // ======================= camera =======================
  const dir = withFollow(new Director(camera));
  const houseTop = () => HY + PH;
  // S0-S1 hook: skim low and fast over the paddies, weaving past farmers, rise to the marked plot; then whip round the new hut
  dir.follow(0, (t, u) => {
    if (t < T0(1)) {
      const k = clamp(t / T0(1)), z = lerp(245, 20, 0.88 * k + 0.12 * ease.out(k)), rise = sm((k - 0.7) / 0.3);
      const wx = Math.sin(t * 3.3) * 2.8 * (1 - rise);
      return { pos: [wx, 0.8 + rise * 7.5 + Math.sin(t * 8) * 0.12, z], look: [wx + Math.sin(t * 3.3 + 1.2) * 4.5 * (1 - rise), lerp(-1.6, 1.2, rise), lerp(z - 12, 0, rise)] };
    }
    const k = ease.cruise(clamp((t - T0(1)) / D(1))), a = lerp(1.3, -0.7, k), R = lerp(9.5, 7.5, k);
    return { pos: [Math.sin(a) * R, lerp(4.2, 2.2, k), 0.5 + Math.cos(a) * R], look: [0, 1.2, 0.5] };
  });
  // S2-S3 soggy hut with visitors (low sweep), then the house rises on posts (pull up and round)
  dir.follow(T0(2), (t, u) => {
    if (t < T0(3)) { const k = ease.cruise(clamp((t - T0(2)) / D(2))), a = lerp(1.9, -0.3, k); return { pos: [Math.sin(a) * lerp(10, 8, k), lerp(2.2, 1.6, k), 2 + Math.cos(a) * lerp(10, 8, k)], look: [lerp(1.5, 0, k), 0.7, 2.5] }; }
    const k = ease.cruise(clamp((t - T0(3)) / D(3))), a = lerp(1.1, -0.9, k), R = lerp(16, 21, k);
    return { pos: [Math.sin(a) * R, lerp(1.4, 5, k), Math.cos(a) * R], look: [0, lerp(1.5, 3.4, k), 0] };
  });
  // S4 quake: close at post height, tracking along the post rows
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(12, 5, k), lerp(0.8, 1.3, k), lerp(6.8, 5.6, k)], look: [lerp(3, -3, k), 1.7, 0] }; });
  // S5 lift + stones slide in: low sweep round the front corner
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(1.4, 0.1, k), R = lerp(12, 11, k); return { pos: [Math.sin(a) * R, lerp(1.3, 2.2, k), Math.cos(a) * R], look: [0, 1.5, 0] }; });
  // S6 sway: arc across the front, the whole house rocking on its stones
  dir.add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 16, radius2: 13, height: 2.6, height2: 5, a0: -1.9, a1: 0.8, lookY: 3.2 }, push: 0, drift: 0 });
  // S7 joint close-up: circle the post as the beam slides in and the peg is knocked home
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u), a = lerp(1.8, -0.9, k), R = lerp(4.0, 3.1, k); return { pos: [JP.x + Math.sin(a) * R, lerp(3.4, 2.7, k), JP.z + Math.cos(a) * R], look: [JP.x + 0.2, 2.2, JP.z] }; });
  // S8 rain on the roof: elevated sweep
  dir.follow(T0(8), (t, u) => { const k = ease.cruise(u), a = lerp(1.2, -0.5, k), R = lerp(19, 16, k); return { pos: [Math.sin(a) * R, lerp(10, 8, k), Math.cos(a) * R], look: [0, houseTop() + 3, 0] }; });
  // S9 thatch: skim fast along the front slope
  dir.follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-15, 11, k), houseTop() + lerp(4.0, 5.0, k), lerp(14, 12.5, k)], look: [lerp(-7, 8, k), houseTop() + 4.0, 0] }; });
  // S10 horns rise: low arc round the west end, looking up at the horn with the buffalo in front
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u), a = lerp(-0.25, -1.45, k), R = lerp(17, 15, k); return { pos: [-6 + Math.sin(a) * R, lerp(1.6, 3.4, k), Math.cos(a) * R], look: [-7, houseTop() + lerp(4.5, 6.5, k), 0] }; });
  // S11-S12 front stairs and the family, then glide past the ghosted wall to the rooms
  dir.follow(T0(11), (t, u) => {
    if (t < T0(12)) { const k = ease.cruise(clamp((t - T0(11)) / D(11))), a = lerp(1.4, -0.6, k); return { pos: [Math.sin(a) * 7.5, houseTop() + lerp(0.4, 1.4, k), 4 + Math.cos(a) * 7.5], look: [0, houseTop() + 0.4, 4.6] }; }
    const k = ease.cruise(clamp((t - T0(12)) / D(12))); return { pos: [lerp(-6, 5, k), houseTop() + 1.9, 10.5], look: [lerp(-3.5, 3.5, k), houseTop() + 1.3, -WD / 2] };
  });
  // S13 the house grows: low, sweeping arc across the front
  dir.add({ t0: T0(13), orbit: { center: [0, 3, 0], radius: 30, radius2: 26, height: 3.2, height2: 3.0, a0: 1.25, a1: -0.45, lookY: 2.6 }, push: 0, drift: 0 });
  // S14 room count: fast dolly along the ghosted front, rooms lighting up 5, 7, 9
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-13, 13, k), houseTop() + 1.5, 14], look: [lerp(-9, 9, k), houseTop() + 1.2, -WD / 2] }; });
  // S15 Gus gag: side-on tracking, arcing a little, rising with the buffalo
  dir.follow(T0(15), (t, u) => {
    const g = gus.position;
    const k = ease.cruise(u), a = lerp(1.8, 1.25, k), R = lerp(4.6, 4.0, k);
    return { pos: [Math.sin(a) * R, 0.9 + g.y * 0.8, g.z + Math.cos(a) * R], look: [0, 0.6 + g.y * 0.9, g.z - 1.0] };
  });
  // S16 barns pop up out front: sweep across the yard
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-1.2, 1.1, k), R = lerp(15, 12.5, k); return { pos: [Math.sin(a) * R, lerp(3.2, 4.2, k), 8 + Math.cos(a) * R], look: [0, 3.2, 7] }; });
  // S17 golden hero orbit with the neighbours
  dir.add({ t0: T0(17), orbit: { center: [0, 4, 0], radius: 38, radius2: 30, height: 9, height2: 6, a0: 1.6, a1: -0.3, lookY: 3 }, push: 0, drift: 0 });
  // S18 rise over the horns with the title
  dir.follow(T0(18), (t, u) => { const k = ease.cruise(u), a = lerp(-1.0, 0.35, k), R = lerp(27, 24, k); return { pos: [Math.sin(a) * R, lerp(4, 9, k), Math.cos(a) * R], look: [0, lerp(6, 7.5, k), 0] }; });
  // S19 Gus in front of the stairs, camera glides alongside
  const GD = 5.8, GH = 0.85, GL = 1.4;
  dir.follow(T0(19), (t, u) => {
    const a = lerp(1.25, 0.1, u), d = lerp(GD, GD - 0.3, u), c = GEND.clone().add(V3(0, 0.4, 0));
    const pos = V3(c.x + Math.sin(a) * d, c.y + GH, c.z + Math.cos(a) * d);
    const look = c.clone().add(V3(0, GL, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wordIn(0, /^family/i), wordIn(1, /^hut/i), wordIn(2, /^snakes/i), wordIn(3, /^posts/i), wordIn(4, /^shakes/i), wordIn(5, /^stone/i), wordIn(6, /^sways/i), T0(7) + 1.85, wordIn(8, /^steep/i), wordIn(9, /^(hundred|100)/i), wordIn(10, /^horns/i), wordIn(11, /^mother/i), wordIn(12, /^room/i), wordIn(13, /^longer/i), wordIn(14, /^nine/i), gagT() + 3.6, wordIn(16, /^barns/i), T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sun follows camera, quake camera shake, HUD, bubbles, Gus faces the camera
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 30), g = prog(t, T0(17) + 0.2, 2.2);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(120 + 100 * g, 200 - 130 * g, 140));
    if (quake + sway > 0) { cam.position.x += Math.sin(t * 53) * 0.05 * (quake + 0.5 * sway); cam.position.y += Math.sin(t * 61) * 0.04 * (quake + 0.5 * sway); cam.updateMatrixWorld(); }
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.35, ease.back) : 0));
    if (gusEnd.visible) { const toCam = cam.position.clone().sub(gusEnd.position); gusEnd.rotation.set(0, Math.atan2(-toCam.z, toCam.x) + 0.7 + Math.sin(t * 1.5) * 0.06, 0); }
    const bT = gagT() + 3.6;
    if (inS(t, 15) && t > bT) placeHud(bubG, cam, -0.2, 0.62, 0.1, prog(t, bT, 0.3, ease.back)); else bubG.visible = false;
    if (t >= T0(19) + 0.3) {
      _h.set(0.75 * 0.6, 1.2 * 0.6, 0).add(gusEnd.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.2, -0.43, 0.085, prog(t, T0(19) + 0.3, 0.4, ease.back));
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
        gusEnd.updateMatrixWorld(true); const c = []; const vv = new THREE.Vector3();
        gusEnd.traverse(o => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { vv.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); c.push(vv.clone().project(camera)); } });
        const w = (Math.max(...c.map(v => v.x)) - Math.min(...c.map(v => v.x))) / 2, yt = (1 - Math.max(...c.map(v => v.y))) / 2, yb = (1 - Math.min(...c.map(v => v.y))) / 2;
        console.error(`GUS t=${t.toFixed(1)} width ${(w * 100).toFixed(1)}% y ${(yt * 100).toFixed(0)}-${(yb * 100).toFixed(0)}% centre ${((yt + yb) * 50).toFixed(0)}%`);
        camera.fov = lf; camera.updateProjectionMatrix();
      }
    }
    checkLabels(scene, camera, update, dir, 0, END, 0.2);
  }

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.4, type: 'pop' }, { t: T0(3) + 0.4, type: 'thud' }, { t: T0(4) + 1.2, type: 'thud' }, { t: T0(5) + 2.9, type: 'thud' }, { t: T0(7) + 1.85, type: 'thud' }, { t: T0(13) + 1.3, type: 'thud' }, { t: gagT() + 3.6, type: 'pop' }, { t: T0(18) + 0.3, type: 'ding' }, { t: T0(19) + 0.3, type: 'pop' });
  return { director: dir, update, sfx };
}
