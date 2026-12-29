// Murinsel (Graz) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The river Mur runs along +x (downstream = +x), between stone quay walls at z = ±QZ.
// Normal water level y = 0, quay tops at y = QY. The floating island (group `isl`) sits at the origin and
// rides the water level: isl.position.y = water level. Old-town blocks line both banks; the castle hill with
// its clock tower rises behind the east bank (-z).
import { withFollow, placeHud, checkLabels, inst, setInst, roofGeo, setRod, tram, clockTower } from './lib.js';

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
  scene.fog.near = 320; scene.fog.far = 1300;
  camera.far = 4000; camera.updateProjectionMatrix();
  const rP = rng(11);

  // ======================= river, quays, banks =======================
  const QZ = 34, QY = 5, BED = -2.5;
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x3f8fb4, roughness: 0.32, metalness: 0.1, side: THREE.DoubleSide });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, QZ * 2 + 2), waterMat); water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(1400, QZ * 2 + 2), kit.mat(0x6d6a5c)); bed.rotation.x = -Math.PI / 2; bed.position.y = BED; scene.add(bed);
  const pebL = [];
  for (let n = 0; n < 1400; n++) { const s = 0.3 + rP() * 0.9; pebL.push({ p: [-70 + rP() * 140, BED + s * 0.2, (rP() - 0.5) * 2 * (QZ - 1)], s: [s * 1.3, s * 0.6, s], r: rP() * 6, c: [0x8c8676, 0x9d9585, 0x6f6a5d, 0xb0a894][n % 4] }); }
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const pebbles = inst(scene, kit.mat(0xffffff, { flatShading: true }), pebL, ico, false);
  const outdoor = [];
  const stoneM = kit.mat(0xb9ad97);
  for (const s of [1, -1]) {
    outdoor.push(kit.box(scene, [1400, QY - BED, 3], 0, [0, BED, s * (QZ + 1.5)], { material: stoneM }));
    for (let y = BED + 1; y < QY; y += 1.1) kit.box(scene, [1400, 0.12, 0.1], 0x8f8574, [0, y, s * (QZ + 0.02)]);
    kit.box(scene, [1400, 0.5, 3.4], 0xd8d0be, [0, QY, s * (QZ + 1.5)]);
    outdoor.push(kit.box(scene, [1400, 0.2, 400], 0x9fb87a, [0, QY - 0.2, s * (QZ + 3 + 200)]));
    kit.box(scene, [1400, 0.06, 9], 0x55595e, [0, QY, s * 46]);       // quay road
    kit.box(scene, [1400, 0.07, 4], 0xd9d2c2, [0, QY, s * 39.5]);     // promenade
  }
  // lane dashes
  const dashL = [];
  for (let x = -600; x < 600; x += 6) for (const s of [1, -1]) dashL.push({ p: [x, QY + 0.08, s * 46], s: [2.6, 0.03, 0.22], c: 0xf2efe6 });
  inst(scene, kit.mat(0xffffff), dashL, null, false);
  // stone texture dots on the quay walls (detail for low shots)
  const wallL = [];
  for (let x = -500; x < 500; x += 2.4) for (const s of [1, -1]) for (let y = BED + 0.5; y < QY - 0.3; y += 1.1) if (rP() < 0.55) wallL.push({ p: [x + rP(), y, s * (QZ + 0.05)], s: [1.6 + rP(), 0.8, 0.12], c: [0xa89c86, 0xc8bca6, 0x9a8f7b][Math.floor(rP() * 3)] });
  inst(scene, kit.mat(0xffffff), wallL, null, false);
  // trees along both quays
  const trunkL = [], crownL = [];
  for (let x = -520; x < 520; x += 9) for (const s of [1, -1]) {
    const xx = x + rP() * 3, z = s * (37.2 + rP() * 0.6), sc = 0.9 + rP() * 0.5;
    trunkL.push({ p: [xx, QY + 1.3 * sc, z], s: [0.45 * sc, 2.6 * sc, 0.45 * sc], c: 0x7a5a3e });
    crownL.push({ p: [xx, QY + 4.6 * sc, z], s: [3.0 * sc, 2.8 * sc, 3.0 * sc], r: rP() * 6, c: [0x5f9a4a, 0x6faa55, 0x7cb25e][Math.floor(rP() * 3)] });
  }
  outdoor.push(inst(scene, kit.mat(0xffffff), trunkL, new THREE.CylinderGeometry(0.5, 0.5, 1, 6)), inst(scene, kit.mat(0xffffff, { flatShading: true }), crownL, ico));
  // old-town blocks with hip roofs and window rows
  const blkL = [], roofL = [], winL = [];
  const facade = [0xf1e3c6, 0xe9cfa6, 0xf4ede0, 0xe8c7b8, 0xdcd4b8, 0xf2dcae];
  for (const s of [1, -1]) for (let row = 0; row < 4; row++) {
    let x = -560;
    while (x < 560) {
      const w = 13 + rP() * 9, d = 13, h = 13 + rP() * 9 + (row === 0 ? 0 : rP() * 5), z = s * (58 + row * 22 + rP() * 2);
      const cx = x + w / 2;
      blkL.push({ p: [cx, QY - 0.2 + h / 2, z], s: [w - 0.4, h, d], c: facade[Math.floor(rP() * facade.length)] });
      roofL.push({ p: [cx, QY - 0.2 + h, z], s: [w - 0.2, 4.5 + rP() * 2, d + 0.4], c: [0xb0553a, 0xa24a33, 0x9a5a3c, 0xc0643f][Math.floor(rP() * 4)] });
      if (row === 0) for (let wy = QY + 2.4; wy < QY + h - 2; wy += 3.2) for (let wx = x + 2; wx < x + w - 1.5; wx += 2.8) winL.push({ p: [wx, wy, z - s * (d / 2 + 0.02)], s: [1.1, 1.6, 0.1], c: 0x3a4652 });
      x += w;
    }
  }
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  outdoor.push(inst(scene, kit.mat(0xffffff), blkL, unitBox));
  outdoor.push(inst(scene, kit.mat(0xffffff), roofL, roofGeo));
  inst(scene, kit.mat(0xffffff), winL, unitBox, false);
  // castle hill with clock tower behind the east bank
  const hill = new THREE.Mesh(new THREE.ConeGeometry(95, 70, 12, 3), kit.mat(0x6f9a52, { flatShading: true })); hill.position.set(80, QY + 33, -210); hill.scale.set(1.2, 1, 0.8); scene.add(hill);
  clockTower(kit, scene, [62, QY + 52, -196], 0.9);
  // city road bridges up- and downstream (camera flies under the upstream one in the hook)
  const bridgeCars = [];
  for (const bx of [-170, 210]) {
    kit.box(scene, [14, 1.4, QZ * 2 + 8], 0xcfc8b8, [bx, QY - 0.6, 0]);
    kit.box(scene, [14.2, 0.9, 0.5], 0x6d7277, [bx, QY + 0.8, QZ + 4]);
    for (const s of [1, -1]) { kit.box(scene, [0.4, 1.1, QZ * 2 + 8], 0x6d7277, [bx + s * 6.8, QY + 0.8, 0]); kit.box(scene, [4, QY - BED, 3], 0xbdb4a2, [bx, BED, s * 12]); }
    for (let k = 0; k < 3; k++) bridgeCars.push({ c: kit.car(scene, [0, 0, 0], PALETTE_CARS(k + (bx > 0 ? 3 : 0)), 0), bx, k });
  }
  function PALETTE_CARS(i) { return style.PALETTE.cars[i % style.PALETTE.cars.length]; }
  on(t => bridgeCars.forEach(b => { const z = -45 + ((t * 11 + b.k * 30) % 90); b.c.position.set(b.bx + (b.k % 2 ? 2.5 : -2.5), QY + 0.1, b.k % 2 ? z : -z); b.c.rotation.y = b.k % 2 ? -Math.PI / 2 : Math.PI / 2; }));
  // quay traffic + tram
  const cars = [];
  for (let n = 0; n < 22; n++) { const s = n % 2 ? 1 : -1; cars.push({ c: kit.car(scene, [0, 0, 0], PALETTE_CARS(n), 0), s, ph: rP() * 600, v: 9 + rP() * 4, lane: rP() > 0.5 ? 3.2 : -3.2 }); }
  on(t => cars.forEach(c => { const dirn = c.lane > 0 ? 1 : -1, x = ((c.ph + dirn * t * c.v) % 900 + 900) % 900 - 450; c.c.position.set(x, QY + 0.05, c.s * 46 + c.lane); c.c.rotation.y = dirn > 0 ? 0 : Math.PI; }));
  const trm = tram(kit, scene);
  on(t => { trm.position.set(-300 + ((t * 8) % 600), QY + 0.05, -46); });
  // promenade walkers
  const walkers = [];
  for (let n = 0; n < 46; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), s: n % 2 ? 1 : -1, x0: -120 + rP() * 240, v: (rP() > 0.5 ? 1 : -1) * (1.1 + rP() * 0.5), z: 38.5 + rP() * 2.2, ph: rP() * 6 });
  // clouds
  const clouds = [], rCl = rng(15);
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(26 + rCl() * 20, 1), kit.mat(0xffffff, { roughness: 1 })); m.position.set(k * 36 - 72, rCl() * 10, rCl() * 30); g.add(m); } g.scale.set(1, 0.38, 1);
    clouds.push({ g, a: rCl() * 6.28, r: 700 + rCl() * 250, y: 230 + rCl() * 80, v: 0.012 + rCl() * 0.01 });
  }
  on(t => clouds.forEach(c => { const a = c.a + c.v * t; c.g.position.set(Math.cos(a) * c.r, c.y, Math.sin(a) * c.r); c.g.rotation.y = -a; }));

  // ======================= water level, flow streaks, logs =======================
  let WL = 0;              // current water level (set per frame)
  const flowL = [];
  for (let n = 0; n < 5000; n++) { const hookish = n < 2100, mid = n >= 3600; flowL.push({ x: hookish ? -330 + rP() * 300 : mid ? -95 + rP() * 170 : -300 + rP() * 600, z: hookish && n % 2 ? 12 + rP() * (QZ - 13) : (rP() - 0.5) * 2 * (QZ - 0.8), mid, ph: rP(), s: 1.2 + rP() * 2.6, w: 0.12 + rP() * 0.16, c: rP() < 0.7 ? 0xe9f6fb : 0x2a6f95 }); }
  const flow = inst(scene, kit.mat(0xffffff, { roughness: 0.5 }), flowL.map(f => ({ p: [f.x, 0.04, f.z], s: [f.s, 0.03, f.w], c: f.c })), null, false);
  let flowSpeed = 6;
  const flowWrap = x => ((x + 330) % 660 + 660) % 660 - 330;
  const logs = [];
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 6 + rP() * 4, 7), kit.mat(0x7a5638)); m.rotation.z = Math.PI / 2; m.castShadow = true; const g = new THREE.Group(); g.add(m); scene.add(g); logs.push({ g, x0: -330 + rP() * 300, z: (rP() - 0.5) * 50, ry: (rP() - 0.5) * 0.9, ph: rP() * 6 }); }
  // buoys marking the island spot (S0-S1)
  const buoys = [];
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), kit.mat(0xff7a2b)); m.position.set(Math.cos(a) * 23.5, 0.2, Math.sin(a) * 10); m.castShadow = true; scene.add(m); buoys.push(m); }
  // dotted link line bank to bank (S1)
  const dots = [];
  for (let k = 0; k < 15; k++) { const z = lerp(QZ + 2, -QZ - 2, k / 14); const m = new THREE.Mesh(new THREE.SphereGeometry(0.75, 10, 8), kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.7 })); const y = Math.abs(z) > QZ ? QY + 0.9 : 1.4 + 3.6 * (1 - Math.pow(z / QZ, 2)); m.position.set(0, y, z); scene.add(m); dots.push(m); }

  // ======================= naive concrete block + flood (S2-S4) =======================
  const block = new THREE.Group(); scene.add(block);
  kit.box(block, [40, 10.5, 18], 0x9a9a96, [0, 0, 0]);
  for (let x = -18; x <= 18; x += 4) kit.box(block, [0.25, 10.6, 18.1], 0x84847f, [x, 0, 0]);
  kit.box(block, [40.4, 0.5, 18.4], 0xb1b0aa, [0, 10.5, 0]);
  const splashL = [];
  for (let n = 0; n < 120; n++) { const a = rP() * 6.28; splashL.push({ m: new THREE.Mesh(ico, kit.mat(0xffffff, { roughness: 0.5 })), a, r: 20 + rP() * 6, vy: 6 + rP() * 10, vr: 3 + rP() * 6, s: 0.4 + rP() * 0.7 }); }
  splashL.forEach(s => scene.add(s.m));
  const floodMat = new THREE.MeshStandardMaterial({ color: 0x4f97bd, roughness: 0.3, metalness: 0.1 });
  const bulge = new THREE.Mesh(new THREE.BoxGeometry(230, 1, QZ * 2), floodMat); bulge.geometry.translate(-115, 0.5, 0); bulge.position.x = -20; scene.add(bulge);
  const spills = [1, -1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(70, 0.25, 1), floodMat); m.geometry.translate(0, 0, 0.5 * s); m.position.set(-55, QY + 0.1, s * QZ); scene.add(m); return m; });
  const runners = [];
  for (let n = 0; n < 24; n++) runners.push({ p: kit.person(scene, [0, 0, 0]), s: n % 2 ? 1 : -1, x: -85 + rP() * 60, z0: 38 + rP() * 4, v: 4 + rP() * 2 });

  // ======================= the island =======================
  const isl = new THREE.Group(); scene.add(isl);
  const DECK = 1.0, HL = 23.5;
  const hw = x => 10 * Math.pow(Math.max(0, 1 - (x / HL) ** 2), 0.55);
  const shp = new THREE.Shape();
  for (let k = 0; k <= 64; k++) { const a = k / 64 * Math.PI * 2, x = HL * Math.cos(a), z = Math.sign(Math.sin(a)) * hw(x); k ? shp.lineTo(x, z) : shp.moveTo(x, z); }
  const hullGeo = new THREE.ExtrudeGeometry(shp, { depth: 1.6, bevelEnabled: false, curveSegments: 4 }); hullGeo.rotateX(Math.PI / 2); hullGeo.translate(0, DECK, 0);
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, roughness: 0.45, metalness: 0.55 });
  const hull = new THREE.Mesh(hullGeo, hullMat); hull.castShadow = hull.receiveShadow = true; isl.add(hull);
  // deck planks
  const plankL = [];
  for (let x = -HL + 1.2; x < HL - 1; x += 0.9) { const w = hw(x) - 0.5; if (w > 0.5) plankL.push({ p: [x, DECK + 0.02, 0], s: [0.8, 0.05, 2 * w], c: (Math.round(x / 0.9) & 1) ? 0xc7c1b5 : 0xb8b2a6 }); }
  inst(isl, kit.mat(0xffffff), plankL, unitBox, false);
  // rail around the edge
  const railPts = [];
  for (let k = 0; k <= 80; k++) { const a = k / 80 * Math.PI * 2, x = (HL - 0.4) * Math.cos(a); railPts.push(V3(x, DECK + 1.1, Math.sign(Math.sin(a)) * Math.max(0, hw(x) - 0.4))); }
  const railM = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts, true), 160, 0.07, 5, true), kit.mat(0x5d666e, { metalness: 0.5 })); isl.add(railM);
  const postL = []; railPts.forEach((p, k) => { if (k % 2 === 0) postL.push({ p: [p.x, DECK + 0.55, p.z], s: [0.08, 1.1, 0.08], c: 0x5d666e }); });
  inst(isl, kit.mat(0xffffff), postL, unitBox, false);
  // hull dimension rods (S5)
  const dimM = { emissive: 0xffb000, emissiveIntensity: 0.6 };
  const dimLen = kit.rod(isl, [-HL, DECK + 0.4, 12.5], [HL, DECK + 0.4, 12.5], 0.3, 0xffd23a, dimM);
  const dimWid = kit.rod(isl, [-HL - 2.5, DECK + 0.4, -10], [-HL - 2.5, DECK + 0.4, 10], 0.3, 0xffd23a, dimM);
  dimLen.position.set(-HL, DECK + 0.4, 12.5); dimLen.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(1, 0, 0));
  dimWid.position.set(0, DECK + 0.4, -10); dimWid.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(0, 0, 1));
  const draftRod = kit.rod(isl, [0, -0.6, 10.8], [0, 0, 10.8], 0.12, 0xffd23a, dimM);
  // --- dome (cafe) on the downstream half
  const DC = V3(12, DECK, 0), DR = V3(8.5, 5, 8.0);
  const domeG = new THREE.Group(); domeG.position.copy(DC); isl.add(domeG);
  const glass = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xbfe2f2, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false, side: THREE.DoubleSide }));
  glass.scale.copy(DR); domeG.add(glass);
  const latM = kit.mat(0x6f7a84, { metalness: 0.6, roughness: 0.4 });
  for (let k = 0; k < 16; k++) for (const sg of [1, -1]) {
    const pts = []; for (let i = 0; i <= 18; i++) { const s = i / 18, ph = s * Math.PI / 2 * 0.985, th = k / 16 * Math.PI * 2 + sg * s * 1.7; pts.push(V3(DR.x * Math.cos(ph) * Math.cos(th), DR.y * Math.sin(ph), DR.z * Math.cos(ph) * Math.sin(th))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.1, 5), latM); m.castShadow = true; domeG.add(m);
  }
  const cafeG = new THREE.Group(); domeG.add(cafeG);
  const cafeFloor = new THREE.Mesh(new THREE.CircleGeometry(1, 24), kit.mat(0xd8b98a, { emissive: 0xffc070, emissiveIntensity: 0.25 })); cafeFloor.rotation.x = -Math.PI / 2; cafeFloor.position.y = 0.06; cafeFloor.scale.set(DR.x - 0.6, DR.z - 0.6, 1); cafeG.add(cafeFloor);
  kit.box(cafeG, [5, 1.1, 1], 0x6b4a30, [3, 0, -0.5]);
  const cafePeople = [];
  [[-4, 2.5], [-4, -2.5], [-1, 4], [-1, -4], [1, 2], [-6, 0], [4, 3], [4, -3.5]].forEach(([x, z], n) => {
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10), kit.mat(0xf4f1ea)); tb.position.set(x, 0.8, z); cafeG.add(tb);
    kit.rod(cafeG, [x, 0, z], [x, 0.8, z], 0.05, 0x3a3f47);
    const p = kit.person(cafeG, [x + 0.8, 0, z + 0.3], 0.95); cafePeople.push(p);
  });
  // --- amphitheatre bowl on the upstream half
  const BCX = -11.5;
  const bowlG = new THREE.Group(); bowlG.position.set(BCX, DECK, 0); isl.add(bowlG);
  const tiers = [];
  for (let i = 1; i <= 6; i++) {
    const rx = 2.4 + 1.3 * i, rz = 1.7 + 1.08 * i, per = 2 * Math.PI * Math.sqrt((rx * rx + rz * rz) / 2), n = Math.floor(per / 0.95), L = [];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; L.push({ p: [rx * Math.cos(a), 0.21 * i, rz * Math.sin(a)], s: [1.3, 0.42 * i, per / n + 0.05], r: -Math.atan2(rz * Math.cos(a), -rx * Math.sin(a)) + Math.PI / 2, c: i % 2 ? 0xd9d4cb : 0xa57f5a }); }
    const g = new THREE.Group(); bowlG.add(g); inst(g, kit.mat(0xffffff), L, unitBox); tiers.push(g);
  }
  const stage0 = new THREE.Mesh(new THREE.CircleGeometry(1, 24), kit.mat(0x8e959c)); stage0.rotation.x = -Math.PI / 2; stage0.position.y = 0.05; stage0.scale.set(3, 2.3, 1); bowlG.add(stage0);
  const audience = [];
  for (let i = 1; i <= 6; i++) { const rx = 2.4 + 1.3 * i, rz = 1.7 + 1.08 * i; for (let k = 0; k < 4 + i * 2; k++) { const a = (k + 0.5 * (i % 2)) / (4 + i * 2) * Math.PI * 2; const p = kit.person(bowlG, [rx * Math.cos(a), 0.42 * i, rz * Math.sin(a)], 0.9); audience.push({ p, i, k }); } }
  const performer = kit.person(bowlG, [0, 0.05, 0], 1.0);
  // --- twisting lattice from dome to bowl + playground below it
  const strands = [];
  for (let j = 0; j < 12; j++) {
    const a0 = (j + 0.5) / 12 * Math.PI, pts = [];
    for (let i = 0; i <= 40; i++) {
      const s = i / 40, x = lerp(6, -17, s), ang = a0 + s * Math.PI * 0.9;
      const m = ((ang % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), a = m <= Math.PI ? m : 2 * Math.PI - m;
      const ry = lerp(4.4, 3.4, s), rz = Math.min(hw(x) - 0.6, 7.8);
      pts.push(V3(x, DECK + 0.05 + ry * Math.sin(a), rz * Math.cos(a)));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.12, 5);
    const m = new THREE.Mesh(geo, latM); m.castShadow = true; isl.add(m); strands.push({ m, n: geo.index.count, j });
  }
  const playG = new THREE.Group(); playG.position.set(0, DECK, 0); isl.add(playG);
  const netM = kit.mat(0xe8402f);
  for (let k = 0; k <= 5; k++) { kit.rod(playG, [0.2, 0, -2.5 + k], [0.2, 2.6, -2.5 + k], 0.06, 0, { material: netM }); }
  for (let k = 0; k <= 4; k++) kit.rod(playG, [0.2, 0.3 + k * 0.55, -2.5], [0.2, 0.3 + k * 0.55, 2.5], 0.06, 0, { material: netM });
  kit.box(playG, [1.2, 0.15, 1.2], 0xf2c14e, [1.0, 2.2, 1.5]); kit.rod(playG, [0.5, 0, 1], [0.5, 2.2, 1], 0.07, 0xf2c14e); kit.rod(playG, [0.5, 0, 2], [0.5, 2.2, 2], 0.07, 0xf2c14e);
  const slide = kit.box(playG, [2.9, 0.12, 1.0], 0x4f8fd6, [2.6, 1.15, 1.5], { center: true }); slide.rotation.z = -0.8;
  const kids = [0, 1, 2, 3].map(() => kit.person(playG, [0, 0, 0], 0.55));
  // --- anchoring: concrete pile upstream + two cables to the island's nose
  const PILE = V3(-58, 0, 0);
  const pile = new THREE.Group(); pile.position.copy(PILE); scene.add(pile);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.8, 6.5, 12), kit.mat(0xa8a49a)); c.position.y = 3.25; c.castShadow = true; pile.add(c); kit.box(pile, [3.6, 0.5, 3.6], 0x8f8b82, [0, 6.4, 0]); for (let y = 0.8; y < 6; y += 1.2) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.08, 5, 16), kit.mat(0x7d796f)); r.rotation.x = Math.PI / 2; r.position.y = y; pile.add(r); } }
  const cableM = kit.mat(0x2b2f33, { metalness: 0.4 });
  const cables = [1, -1].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.16, 0, { material: cableM }));
  const shackles = [1, -1].map(() => kit.box(scene, [0.7, 0.7, 0.7], 0xffd23a, [0, 0, 0], { center: true, emissive: 0xffb000, emissiveIntensity: 0.4 }));
  // water gauge on the quay wall (S10)
  const gauge = new THREE.Group(); gauge.position.set(-8, 0, QZ - 0.05); gauge.scale.set(2.5, 1, 1); scene.add(gauge);
  kit.box(gauge, [1.4, 7, 0.12], 0xffffff, [0, -2, 0]);
  for (let k = 0; k < 14; k++) kit.box(gauge, [k % 2 ? 0.6 : 1.1, 0.12, 0.14], k % 4 === 0 ? 0xe8402f : 0x222222, [-0.15, -1.9 + k * 0.5, 0]);
  // --- footbridges (S11): each from the bank (group origin) out to the island
  const bridges = [[V3(-17, QY + 0.2, QZ + 0.5), V3(-3, DECK, hw(-3) - 0.2)], [V3(17, QY + 0.2, -QZ - 0.5), V3(3, DECK, -hw(3) + 0.2)]].map(([A, B]) => {
    const g = new THREE.Group(); g.position.copy(A); scene.add(g);
    const d = B.clone().sub(A), L = d.length();
    const inner = new THREE.Group(); g.add(inner);
    inner.quaternion.setFromUnitVectors(V3(1, 0, 0), d.clone().normalize());
    kit.box(inner, [L, 0.35, 2.8], 0xc9ced3, [L / 2, -0.35, 0], { metalness: 0.4 });
    kit.box(inner, [L, 0.6, 0.15], 0x6f7a84, [L / 2, -0.8, 1.3]); kit.box(inner, [L, 0.6, 0.15], 0x6f7a84, [L / 2, -0.8, -1.3]);
    for (const s of [1, -1]) { kit.box(inner, [L, 0.08, 0.08], 0x5d666e, [L / 2, 1.05, s * 1.35]); for (let x = 0.5; x < L; x += 1.5) kit.box(inner, [0.07, 1.05, 0.07], 0x5d666e, [x, 0, s * 1.35]); }
    return { g, A, B, L, d };
  });
  const crossers = [];
  for (let n = 0; n < 10; n++) crossers.push({ p: kit.person(scene, [0, 0, 0]), b: n % 2, ph: rP(), dirn: n % 3 ? 1 : -1 });
  const deckPeople = [];
  for (let n = 0; n < 10; n++) { const x = -20 + rP() * 40; if (x > -1 && x < 18) continue; deckPeople.push({ p: kit.person(isl, [0, DECK, 0]), x, z: (rP() - 0.5) * 2 * (hw(x) - 1.5), ph: rP() * 6 }); }

  // ======================= Gus gag props =======================
  const gus = kit.pigeon(scene, 0.75);
  const mask = kit.box(gus, [0.14, 0.2, 0.52], 0x2a7fd6, [0.86, 1.18, 0], { opacity: 0.85, transparent: true });
  const snork = kit.rod(gus, [0.72, 1.34, 0.26], [0.62, 1.85, 0.32], 0.045, 0xf2c14e);
  const suitcase = new THREE.Group(); scene.add(suitcase);
  kit.box(suitcase, [0.75, 0.6, 0.3], 0xd0563a, [0, 0.08, 0]); kit.box(suitcase, [0.77, 0.05, 0.32], 0x8a3a25, [0, 0.36, 0]);
  for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 8), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(s * 0.28, 0.07, 0.12); suitcase.add(w); }
  kit.rod(suitcase, [-0.2, 0.68, 0], [-0.55, 1.05, 0], 0.035, 0x3a3f47);
  const bench = new THREE.Group(); bench.position.set(-21.5, QY + 0.5, QZ + 3.2); bench.rotation.y = Math.PI; bench.scale.setScalar(1.5); scene.add(bench);
  kit.box(bench, [3, 0.12, 0.8], 0x8a5a3a, [0, 0.55, 0]); kit.box(bench, [3, 0.6, 0.1], 0x8a5a3a, [0, 0.8, -0.4]);
  for (const s of [1, -1]) kit.box(bench, [0.12, 0.55, 0.7], 0x3a3f47, [s * 1.3, 0, 0]);
  for (let k = 0; k < 9; k++) kit.box(bench, [0.12, 0.08, 0.12], 0xe9c98a, [-1 + k * 0.25 + rP() * 0.1, 0.65, (rP() - 0.5) * 0.4]);
  const gusEnd = kit.pigeon(scene, 0.8);
  const GEND = V3(HL - 0.4, DECK + 1.17, 0); // perched on the rail at the downstream nose, dome behind him
  const bubG = kit.bubble(scene, "That's MY bench!", [0, 0, 0], 1); bubG.name = 'bench';
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1); next.name = 'next';

  // ======================= HUD labels =======================
  const hud = [];
  const HUDL = (text, sx, sy, frac, a, b, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; s.name = text; hud.push({ s, sx, sy, frac, a, b }); return s; };
  const RED_L = { color: '#ff4a2e', stroke: '#ffffff' };
  const wb = (i, re, f) => (wordIn(i, re) ?? (T0(i) + f)) - 0.05;
  HUDL('ISLAND HERE?', 0, 1.0, 0.12, wb(0, /^island/i, 1.3), T1(0) + 0.05);
  HUDL('LINK BOTH BANKS', 0, 1.0, 0.1, wb(1, /^link/i, 0.4), T1(1) + 0.05);
  HUDL('SOLID BLOCK', 0, 1.0, 0.12, wb(2, /^solid/i, 1.5), T1(2) + 0.05);
  HUDL('FLOOD!', 0, 1.0, 0.15, wb(3, /^flood/i, 2.4), T1(3) + 0.05, RED_L);
  HUDL('IT FLOATS', 0, 1.0, 0.13, wb(4, /^floats/i, 2.6), T1(4) + 0.05);
  const l47 = HUDL('47 m LONG', 0, 1.0, 0.12, wb(5, /^(47|forty)/i, 1.0), wb(5, /^(20|twenty)/i, 2.2));
  HUDL('47 m × 20 m', 0, 1.0, 0.12, wb(5, /^(20|twenty)/i, 2.2), T1(5) + 0.05);
  HUDL('60 cm DEEP', 0, 1.0, 0.12, wb(6, /^(60|sixty)/i, 0.6), T1(6) + 0.05);
  HUDL('DRIFTING...', 0, 1.0, 0.12, wb(7, /^sail/i, 2.0), T1(7) + 0.05, RED_L);
  HUDL('2 CABLES', 0, 1.0, 0.12, wb(8, /^cables/i, 0.9), T1(8) + 0.05);
  HUDL('135 t EACH', 0, 1.0, 0.12, wb(9, /^(135|hundred)/i, 1.0), wb(9, /^triple/i, 2.6));
  HUDL('3× FLOOD PULL', 0, 1.0, 0.1, wb(9, /^triple/i, 2.6), T1(9) + 0.05);
  HUDL('RISES WITH IT', 0, 1.0, 0.11, wb(10, /^rises/i, 2.3), T1(10) + 0.05);
  HUDL('2 FOOTBRIDGES', 0, 1.0, 0.1, wb(11, /^footbridges/i, 0.3), T1(11) + 0.05);
  HUDL('CAFE DOME', 0, 1.0, 0.12, wb(12, /^dome/i, 2.4), T1(12) + 0.05);
  HUDL('≈ 350 PEOPLE', 0, 1.0, 0.11, wb(13, /^(350|three)/i, 2.6), T1(13) + 0.05);
  HUDL('DOME TO BOWL', 0, 1.0, 0.11, wb(14, /^twisting/i, 1.2), wb(14, /^playground/i, 3.0));
  HUDL('PLAYGROUND', 0, 1.0, 0.11, wb(14, /^playground/i, 3.0), T1(14) + 0.05);
  HUDL('2003', 0, 1.0, 0.15, wb(16, /^(2003|two)/i, 2.0), wb(16, /^work/i, 3.6));
  HUDL('VITO ACCONCI', 0, 1.0, 0.1, wb(16, /^work/i, 3.6), T1(16) + 0.05);
  HUDL('MURINSEL', 0, 1.05, 0.1, T0(17) + 0.4, T0(18));
  HUDL('Graz · Austria', 0, 0.7, 0.062, T0(17) + 0.9, T0(18));

  // ======================= timeline =======================
  const setGhost = (m, x) => { const tr = x > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = 1 - 0.78 * x; m.depthWrite = x < 0.5; };
  const _o = new THREE.Object3D();
  const gagT = () => T0(15);
  const GUS0 = V3(3.2, DECK, 8.4), GUS1 = V3(-1.5, DECK, 8.4);
  on(t => {
    setGolden(prog(t, T0(16) + 1.2, 2.2));
    // --- water level: rises in S10
    WL = inS(t, 10) ? 3.0 * sm((t - T0(10) - 0.6) / 2.2) + 0.12 * Math.sin(t * 3) * sm((t - T0(10) - 0.6) / 0.5) : 0;
    water.position.y = WL;
    flowSpeed = inS(t, 9) ? 11 : inS(t, 0, 1) ? 7 : 6;
    flowL.forEach((f, i) => { const dx = f.x + t * flowSpeed * (0.8 + f.ph * 0.5), x = f.mid ? ((dx + 95) % 170 + 170) % 170 - 95 : flowWrap(dx); setInst(flow, i, [x, WL + 0.04, f.z], [f.s * (0.8 + 0.4 * Math.sin(t * 3 + f.ph * 9)), 0.03, f.w]); });
    flow.instanceMatrix.needsUpdate = true;
    const xray = inS(t, 6);
    setGhost(waterMat, xray ? prog(t, T0(6), 0.4) : 0);
    pebbles.visible = xray; flow.visible = !xray;
    logs.forEach(l => { const vis = inS(t, 0, 1) || inS(t, 7); l.g.visible = vis; if (!vis) return; l.g.position.set(flowWrap(l.x0 + t * 7.5), WL + 0.15 + Math.sin(t * 2 + l.ph) * 0.08, l.z); l.g.rotation.set(Math.sin(t + l.ph) * 0.1, l.ry + Math.sin(t * 0.7 + l.ph) * 0.2, 0); });
    buoys.forEach((b, k) => { b.visible = inS(t, 0, 1); b.position.y = 0.2 + Math.sin(t * 3 + k) * 0.18; const pk = inS(t, 0) ? prog(t, wb(0, /^island/i, 1.3) + k * 0.03, 0.3, ease.back) : 1; b.scale.setScalar(Math.max(0.01, pk)); });
    dots.forEach((d, k) => { const pk = inS(t, 1) ? prog(t, T0(1) + 0.3 + k * 0.08, 0.3, ease.back) : 0; d.visible = pk > 0.01; d.scale.setScalar(Math.max(0.01, pk) * (1 + 0.15 * Math.sin(t * 8 + k))); });
    walkers.forEach(w => { w.p.visible = !inS(t, 3); const x = ((w.x0 + t * w.v + 120) % 240 + 240) % 240 - 120; w.p.position.set(x, QY + Math.abs(Math.sin(t * 7 + w.ph)) * 0.1, w.s * w.z); });
    // --- naive block (S2-S4)
    const bOn = inS(t, 2, 4) && !(inS(t, 4) && t > T0(4) + 1.4);
    block.visible = bOn;
    if (bOn) {
      const drop = inS(t, 2) ? prog(t, T0(2) + 0.25, 0.55, ease.in) : 1;
      const sink = inS(t, 4) ? prog(t, T0(4) + 0.1, 1.2, ease.in) : 0;
      block.position.set(0, lerp(45, BED, drop) - sink * 16, 0);
      block.rotation.z = inS(t, 3) ? Math.sin(t * 20) * 0.004 : 0;
    }
    const spT = t - (T0(2) + 0.8);
    splashL.forEach(s => { s.m.visible = inS(t, 2) && spT > 0 && spT < 1.8; if (!s.m.visible) return; const r = s.r + s.vr * spT, y = s.vy * spT - 9.8 * spT * spT / 2; s.m.position.set(Math.cos(s.a) * r * 1.1, Math.max(-1, y), Math.sin(s.a) * r * 0.55); s.m.scale.setScalar(s.s * (1 - spT / 2)); });
    // flood (S3)
    const s3 = inS(t, 3), fk = s3 ? prog(t, T0(3) + 0.4, 2.0, ease.inOut) : 0, sk = s3 ? prog(t, T0(3) + 1.9, 1.8, ease.out) : 0;
    bulge.visible = s3 && fk > 0.01; bulge.scale.y = Math.max(0.01, fk * (QY + 0.6)); bulge.position.y = 0.01;
    spills.forEach(m => { m.visible = s3 && sk > 0.01; m.scale.z = Math.max(0.01, sk * 34); });
    runners.forEach(r => { r.p.visible = s3; if (!s3) return; const u = Math.max(0, t - T0(3) - 1.2); r.p.position.set(r.x + Math.sin(r.x) * u * 0.5, QY + Math.abs(Math.sin(t * 14 + r.x)) * 0.25, r.s * (r.z0 + u * r.v)); r.p.rotation.set(-0.25 * r.s, 0, 0); });
    // --- island presence
    const islOn = t >= T0(4) + 0.9;
    isl.visible = islOn;
    let ix = 0, bob = 0;
    if (inS(t, 4)) { const k = prog(t, T0(4) + 0.9, 1.1, ease.back); bob = lerp(-3, 0, k); }
    if (inS(t, 7)) ix = 30 * prog(t, T0(7) + 0.3, D(7) - 0.2, ease.in);
    if (inS(t, 8)) { const k = prog(t, T0(8) + 1.4, 0.9, ease.back); ix = lerp(30, 0, k); }
    isl.position.set(ix, WL + bob + Math.sin(t * 1.6) * 0.06, 0);
    isl.rotation.set(Math.sin(t * 1.3) * 0.006, inS(t, 7) ? Math.sin(t * 2) * 0.03 : 0, Math.sin(t * 1.1) * 0.008);
    // dims (S5), draft (S6)
    const s5 = inS(t, 5), k47 = s5 ? prog(t, wb(5, /^(47|forty)/i, 1.0), 0.8, ease.out) : 0, k20 = s5 ? prog(t, wb(5, /^(20|twenty)/i, 2.2), 0.6, ease.out) : 0;
    dimLen.visible = s5 && k47 > 0.01; dimLen.scale.y = Math.max(0.01, 2 * HL * k47);
    dimWid.visible = s5 && k20 > 0.01; dimWid.scale.y = Math.max(0.01, 20 * k20); dimWid.position.z = -10;
    draftRod.visible = inS(t, 6); kit.growRod(draftRod, inS(t, 6) ? prog(t, T0(6) + 0.5, 0.6) : 0);
    // --- cables (S8+)
    const cOn = t >= T0(8);
    pile.visible = cOn;
    if (cOn) pile.position.y = inS(t, 8) ? lerp(-7, 0, prog(t, T0(8) + 0.2, 0.7, ease.back)) : 0;
    const ck = inS(t, 8) ? prog(t, T0(8) + 0.8, 0.7, ease.out) : 1;
    cables.forEach((c, n) => {
      c.visible = cOn && ck > 0.01; shackles[n].visible = c.visible;
      if (!c.visible) return;
      const A = V3(PILE.x + 1.4, pile.position.y + 1.2, (n ? -1 : 1) * 0.8);
      const B = V3(isl.position.x - HL + 1.6, isl.position.y + 0.4, (n ? -1 : 1) * 2.2);
      const slack = inS(t, 8) && t < T0(8) + 1.5 ? 1.5 : 0;
      const vib = inS(t, 9) ? Math.sin(t * 40 + n) * 0.06 : 0;
      const end = A.clone().lerp(B, ck); end.y -= slack * Math.sin(ck * Math.PI) + vib;
      setRod(c, A, end); shackles[n].position.copy(end);
    });
    // gauge (S10)
    gauge.visible = inS(t, 10);
    // --- footbridges (S11+)
    bridges.forEach((b, n) => { const k = inS(t, 11) ? prog(t, T0(11) + 0.2 + n * 0.35, 1.1, ease.out) : t >= T0(12) ? 1 : 0; b.g.visible = k > 0.01; b.g.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); });
    crossers.forEach(c => { const vis = t >= T0(11) + 1.3; c.p.visible = vis; if (!vis) return; const b = bridges[c.b]; let s = ((t * 0.07 + c.ph) % 1); if (c.dirn < 0) s = 1 - s; const p = b.A.clone().addScaledVector(b.d, s); p.y += Math.abs(Math.sin(t * 8 + c.ph * 9)) * 0.1; c.p.position.copy(p); c.p.position.z += (c.ph - 0.5) * 1.4; });
    deckPeople.forEach(d => { d.p.visible = t >= T0(11) + 1.0; d.p.position.set(d.x + Math.sin(t * 0.6 + d.ph) * 1.2, DECK + Math.abs(Math.sin(t * 7 + d.ph)) * 0.08, d.z); });
    // --- dome (S12+)
    const dk = inS(t, 12) ? prog(t, T0(12) + 0.5, 1.6, ease.back) : t >= T0(13) ? 1 : 0;
    domeG.visible = dk > 0.01; domeG.scale.set(1, Math.max(0.01, dk), 1);
    cafeG.visible = t > T0(12) + 1.5;
    cafePeople.forEach((p, n) => { p.rotation.y = Math.sin(t * 0.9 + n) * 0.7; p.position.y = Math.abs(Math.sin(t * 2 + n)) * 0.05; });
    // --- bowl (S13+)
    tiers.forEach((g, i) => { const k = inS(t, 13) ? prog(t, T0(13) + 0.4 + i * 0.15, 0.45, ease.back) : t >= T0(14) ? 1 : 0; g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    stage0.visible = t >= T0(13);
    audience.forEach(a => { const k = inS(t, 13) ? prog(t, wb(13, /^(350|three)/i, 2.4) + a.i * 0.08 + a.k * 0.015, 0.3, ease.back) : t >= T0(14) ? 1 : 0; a.p.visible = k > 0.01; a.p.scale.setScalar(0.9 * Math.max(0.01, k)); a.p.position.y = 0.42 * a.i + (inS(t, 13) ? Math.abs(Math.sin(t * 9 + a.k)) * 0.15 : 0); });
    performer.visible = t >= T0(13); performer.rotation.y = t * 2; performer.position.y = 0.05 + Math.abs(Math.sin(t * 5)) * 0.2;
    // --- strands (S14+)
    strands.forEach(s => { const k = inS(t, 14) ? prog(t, T0(14) + 0.2 + s.j * 0.05, 1.5, ease.inOut) : t >= T0(15) ? 1 : 0; s.m.visible = k > 0.01; s.m.geometry.setDrawRange(0, Math.floor(s.n * k / 30) * 30); });
    playG.visible = t >= wb(14, /^playground/i, 3.0) - 0.4 || t >= T0(15);
    kids.forEach((kd, n) => { const lt = (t * 0.5 + n * 0.25) % 1; if (n < 2) { kd.position.set(-0.1, 0.3 + n * 1.1 + Math.abs(Math.sin(t * 6 + n)) * 0.4, -1.5 - n); } else { kd.position.set(lerp(1.5, 3.6, lt), lerp(2.3, 0.1, lt), 1.5); } });
    // --- Gus gag (S15)
    const s15 = inS(t, 15);
    gus.visible = suitcase.visible = s15;
    if (s15) {
      const u = t - gagT(), wk = clamp(u / 2.4), stop = u > 2.4;
      const p = GUS0.clone().lerp(GUS1, ease.out(wk));
      gus.position.set(p.x, DECK + (stop ? 0 : Math.abs(Math.sin(t * 11)) * 0.12), p.z);
      const look = u > 3.0 ? prog(t, gagT() + 3.0, 0.35) : 0;      // turns to the bench
      gus.rotation.set(0, lerp(Math.PI, 4.05, look), Math.sin(t * 11) * 0.06 * (stop ? 0 : 1));
      gus.userData.flap(t, u > 3.4 && u < 4.0);
      const sp = V3(p.x + 0.85 * 0.75 + (stop ? 0.3 : 0), DECK, p.z + 0.05);
      suitcase.position.copy(sp); suitcase.rotation.set(0, 0, stop ? 0 : 0.35);
    }
    // --- end Gus
    gusEnd.visible = t >= T0(18) - 0.05;
    if (gusEnd.visible) { gusEnd.position.set(GEND.x + isl.position.x, GEND.y + isl.position.y, GEND.z); const bt = (t * 1.7) % 1; gusEnd.position.y += bt < 0.15 ? Math.sin(bt / 0.15 * Math.PI) * 0.08 : 0; gusEnd.userData.flap(t, false); }
  });

  // ======================= camera =======================
  const GD = 7.0, GH = 1.3, GL = 1.62;
  const dir = withFollow(new Director(camera));
  // S0-S1 hook: low and fast down the river, under the city bridge, past drifting logs; rise over the buoy ring,
  // then lift and swing to look across the dotted link from bank to bank.
  dir.follow(0, (t, u) => {
    if (t < T0(1)) {
      const k = clamp(t / T0(1)), x = lerp(-330, -62, 0.86 * k + 0.14 * ease.out(k)), rise = sm((k - 0.72) / 0.28);
      return { pos: [x, 1.7 + rise * 9.5 + Math.sin(t * 5) * 0.25, lerp(27.5 + Math.sin(t * 2.6) * 2.5, 4, rise)], look: [x + 26 + rise * 14, 1.0 + Math.sin(t * 3.1) * 0.8 * (1 - rise), lerp(14 + 9 * Math.sin(t * 2.2), 1, rise)] };
    }
    const k = ease.cruise(clamp((t - T0(1)) / D(1)));
    return { pos: [lerp(-62, -36, k), lerp(11.2, 24, k), lerp(4, 46, k)], look: [lerp(-22, 0, k), lerp(1.2, 3, k), lerp(0, -6, k)] };
  });
  // S2-S3 naive block: close orbit, then look upstream at the flood
  dir.follow(T0(2), (t, u) => {
    const k = ease.cruise(clamp((t - T0(2)) / D(2))), a = lerp(0.3, 1.1, k), R = 31;
    return { pos: [-10 + Math.sin(a) * R, lerp(13, 16, k), Math.cos(a) * R], look: [lerp(0, -4, k), lerp(5, 4, k), 0] };
  });
  // S3 flood: from above the west quay, looking upstream at the water piling up and spilling into town
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(0, -38, k), lerp(10, 8, k), 44.5], look: [lerp(-40, -70, k), 3, lerp(22, 30, k)] }; });
  // S4 block sinks, hull pops up: low orbit
  dir.add({ t0: T0(4), orbit: { center: [0, 1, 0], radius: 50, radius2: 38, height: 9, height2: 14, a0: 2.2, a1: 1.2, lookY: 1 }, push: 0, drift: 0 });
  // S5 dims: high sweep over the hull
  dir.add({ t0: T0(5), orbit: { center: [0, 0, 1], radius: 40, radius2: 36, height: 34, height2: 26, a0: 0.15, a1: -0.65, lookY: 0 }, push: 0, drift: 0 });
  // S6 x-ray at the water line, side on, close to the draft rod and the riverbed stones
  dir.follow(T0(6), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(7, -3, k), lerp(0.9, -0.3, k), lerp(17.5, 15.5, k)], look: [lerp(3, -2, k), lerp(-0.2, -0.1, k), 10] }; });
  // S7 drifting downstream: camera rides along, logs overtake
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(58, 30, k), lerp(2.6, 3.4, k), lerp(16, 19, k)], look: [isl.position.x + 4, 1, 0] }; });
  // S8-S9 pile rises, cables pull the island back; then close along a cable with the flow racing by
  dir.follow(T0(8), (t, u) => {
    if (t < T0(9)) { const k = ease.cruise(clamp((t - T0(8)) / D(8))), a = lerp(-2.3, -0.9, k); return { pos: [-58 + Math.cos(a) * 18, lerp(6, 4.5, k), Math.sin(a) * 18], look: [lerp(-58, -34, k), 1.5, 0] }; }
    const k = ease.cruise(clamp((t - T0(9)) / D(9)));
    const a = lerp(-2.2, 0.3, k); return { pos: [-46 + Math.cos(a) * 8.5, lerp(3.2, 2.4, k), Math.sin(a) * 8.5], look: [lerp(-52, -36, k), 1.0, 0] };
  });
  // S10 water rises: look at the gauge and hull side from across the river
  dir.follow(T0(10), (t, u) => { const k = ease.cruise(u); const x = lerp(-42, -2, k); return { pos: [x, 2.4 + WL * 0.9, -15], look: [x + 7, 1.2 + WL, 22] }; });
  // S11 bridges extend: crane shot from the west bank
  dir.add({ t0: T0(11), orbit: { center: [0, 2, 0], radius: 40, radius2: 32, height: 16, height2: 22, a0: -0.25, a1: 0.55, lookY: 1 }, push: 0, drift: 0 });
  // S12-S13 dome grows, then bowl: low glide along the deck from dome to bowl
  dir.follow(T0(12), (t, u) => {
    const k = clamp((t - T0(12)) / (T1(13) - T0(12)));
    if (t < T0(13)) { const q = ease.cruise(clamp((t - T0(12)) / D(12))); const a = lerp(-0.9, 0.2, q); return { pos: [10 + Math.sin(a) * 19, lerp(5, 8, q), -Math.cos(a) * 19], look: [10, 2.6, 0] }; }
    const q = ease.cruise(clamp((t - T0(13)) / D(13))); const a = lerp(2.1, 3.0, q);
    return { pos: [BCX + Math.sin(a) * 17, lerp(9.5, 7, q), -Math.cos(a) * 17 * 0.9], look: [BCX, 1.5, 0] };
  });
  // S14 the twist: fly through the lattice from dome toward bowl, then dip to the playground
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(18, 2.5, k), lerp(7, 3.3, k), lerp(-12, -8.6, k)], look: [lerp(-3, 1.2, k), lerp(3, 1.5, k), lerp(0, 0.3, k)] }; });
  // S15 Gus gag: side-on tracking, then over his shoulder toward the bench
  dir.follow(T0(15), (t, u) => {
    const g = gus.position, ph = sm((t - gagT() - 2.9) / 1.0);
    const A = V3(g.x - 1.6 + u * 1.2, DECK + 1.3, g.z + 4.6), Al = V3(g.x, DECK + 0.7, g.z);
    const B = V3(g.x + 2.0, DECK + 2.2, g.z - 2.8), Bl = V3(-21.5, QY + 1.2, QZ + 3.2);
    const push = sm((t - gagT() - 3.7) / 1.9);
    const pos = A.clone().lerp(B, ph).lerp(V3(-15.5, QY + 2.2, 26), push * 0.8), look = Al.clone().lerp(Bl, ph);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  // S16 finale orbit over the finished island with crowds
  dir.add({ t0: T0(16), orbit: { center: [0, 2, 0], radius: 44, radius2: 36, height: 24, height2: 15, a0: 2.6, a1: 4.0, lookY: 2 }, push: 0, drift: 0 });
  // S17 golden hero: high, the whole river, both banks and the castle hill
  dir.add({ t0: T0(17), orbit: { center: [0, 0, -6], radius: 66, radius2: 54, height: 34, height2: 24, a0: 0.95, a1: 0.3, lookY: 5 }, push: 0, drift: 0 });
  // S18 Gus on the deck by the upstream rail, camera glides alongside
  dir.follow(T0(18), (t, u) => {
    const a = lerp(0.75, 0.2, u), d = lerp(GD, GD - 0.3, u), c = gusEnd.position.clone().add(V3(0, 0.5, 0));
    const pos = V3(c.x + Math.cos(a) * d, c.y + GH, c.z + Math.sin(a) * d);
    const look = c.clone().add(V3(0, GL, 0));
    if (DEBUG && Math.abs(t - 79.9) < 0.02) console.error('CAM', pos.toArray().map(v=>v.toFixed(1)), 'GUS', gusEnd.position.toArray().map(v=>v.toFixed(1)));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  dir.punch([wordIn(0, /^island/i), wordIn(1, /^banks/i), T0(2) + 0.8, wordIn(3, /^flood/i), wordIn(4, /^floats/i), wordIn(5, /^(47|forty)/i), wordIn(5, /^(20|twenty)/i), wordIn(6, /^(60|sixty)/i), wordIn(7, /^downstream/i), T0(8) + 1.5, wordIn(9, /^(135|hundred)/i), wordIn(9, /^triple/i), wordIn(10, /^rises/i), wordIn(12, /^dome/i), wordIn(13, /^(350|three)/i), wordIn(14, /^playground/i), gagT() + 3.4, wordIn(16, /^(2003|two)/i), T0(17) + 0.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post: sun follows camera, HUD overlays, bubbles, Gus faces the camera
  const fwd = new THREE.Vector3(), _h = new THREE.Vector3();
  dir.post.push((t, cam) => {
    cam.getWorldDirection(fwd);
    const tg = cam.position.clone().addScaledVector(fwd, 40), g = prog(t, T0(16) + 1.2, 2.2);
    sun.target.position.copy(tg); sun.position.copy(tg).add(V3(120 + 100 * g, 200 - 130 * g, 140));
    hud.forEach(h => placeHud(h.s, cam, h.sx, h.sy, h.frac, t >= h.a && t < h.b ? prog(t, h.a, 0.4, ease.back) : 0));
    if (gusEnd.visible) { const toCam = cam.position.clone().sub(gusEnd.position); gusEnd.rotation.set(0, Math.atan2(-toCam.z, toCam.x) + 0.85 + Math.sin(t * 1.5) * 0.06, 0); }
    const bT = gagT() + 3.5;
    if (inS(t, 15) && t > bT) placeHud(bubG, cam, -0.15, 0.62, 0.1, prog(t, bT, 0.35, ease.back));
    else bubG.visible = false;
    if (t >= T0(18) + 0.35) {
      _h.set(0.75 * 0.8, 1.2 * 0.8, 0).add(gusEnd.position).project(cam);
      placeHud(next, cam, _h.x * 0.5625 + 0.2, -0.43, 0.085, prog(t, T0(18) + 0.35, 0.4, ease.back));
    } else next.visible = false;
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const update = t => updaters.forEach(f => f(t));
  if (DEBUG) {
    const ASPECT = 9 / 16, realFov = f => THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f / 2)) / ASPECT));
    for (let t = T0(18); t < END; t += 0.1) {
      update(t); dir.apply(t);
      if (Math.abs(t - T0(18) - 0.1) < 0.05 || t + 0.1 >= END) {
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
  sfx.push({ t: T0(2) + 0.8, type: 'thud' }, { t: T0(4) + 1.4, type: 'pop' }, { t: T0(8) + 1.5, type: 'thud' }, { t: T0(12) + 1.2, type: 'thud' }, { t: gagT() + 3.5, type: 'pop' }, { t: T0(17) + 0.4, type: 'ding' }, { t: T0(18) + 0.35, type: 'pop' });
  return { director: dir, update, sfx };
}
