// Itaipu Dam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { H, PLAT, RW, RZ, CELL, LAKE, NB, BW, TOE, SPZ, CHZ, CHX, rampY, pierZ, gateZ, instBoxes, prism, DAM_PROFILE, EMB_PROFILE, dumpTruck, excavator, bus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  scene.fog.near = 380; scene.fog.far = 1150;
  const GT = PLAT + 1.4;                                   // ground top (caps)

  const W = words || [];
  const atAfter = (re, t0) => (W.find(w => w.s >= t0 && re.test(w.w)) || {}).s;
  const tW = (re, i, dflt) => { const v = atAfter(re, T0(i) - 0.05); return v != null && v < T1(i) + 0.2 ? v : T0(i) + dflt; };
  const wBR = tW(/^Brazil/i, 0, 2.2), wPY = tW(/Paraguay/i, 0, 2.7);
  const w2 = tW(/^two/i, 4, 2.8), w90 = tW(/^90|^ninety/i, 4, 3.8), w50 = tW(/^50|^fifty/i, 5, 1.2), w58 = tW(/^58|^fifty/i, 6, 0.4);
  const wBlow = tW(/^blow/i, 6, 1.6), w196 = tW(/196|hundred/i, 8, 1.6), wThird = tW(/third/i, 9, 3.6), w8 = tW(/^eight|^8/i, 10, 1.4);
  const w20 = tW(/^20|^twenty/i, 14, 0.1), w10 = tW(/^10|^ten/i, 14, 2.6), w700 = tW(/700|seven/i, 14, 4.8), wBus = tW(/bus/i, 15, 1.6);
  const w40k = tW(/^40|^forty/i, 16, 0.6), w380 = tW(/380|three/i, 16, 3.3), w14 = tW(/^14|^fourteen/i, 18, 1.2), w62 = tW(/^62|^sixty/i, 18, 2.2), w40x = tW(/^40|^forty/i, 18, 6.0);
  const tBlast = wBlow;
  const tOpen = T0(17) + 2.3;

  // ---------------- terrain: river valley + plateau grid ----------------
  const SOIL = [0xa0543a, 0x93492f, 0xb3623f, 0x8a4a34], GRASS = [0x7fae5a, 0x8cbc62, 0x77a352, 0x6f9e4c];
  const soilMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const rG = rng(84), cells = [];
  for (const s of [-1, 1]) for (let k = 0; k < 41; k++) for (let i = 0; i < 100; i++) {
    const x = -750 + CELL * i + CELL / 2, z = s * (RZ + CELL * k + CELL / 2);
    let h = PLAT + rG() * 0.8, kind = 'static';
    if (s < 0 && k >= 1 && k <= 4 && x + 7.5 > 6) h = Math.max(0, Math.min(h, rampY(Math.min(300, x + 7.5)) - 1.5));
    if (s < 0 && k <= 4 && x - 7.5 >= 284) h = 0;
    if (s > 0 && k >= 1 && k <= 5 && i >= 33 && i <= 66) kind = 'dig';
    if (s > 0 && k === 0 && (i === 33 || i === 34 || i === 65 || i === 66)) kind = 'plug';
    cells.push({ x, z, h, h0: h, kind, i, k, c: SOIL[Math.floor(rG() * 4)], g: GRASS[Math.floor(rG() * 4)] });
  }
  const NC = cells.length;
  const soil = instBoxes(scene, soilMat, cells.map(c => ({ p: [c.x, (c.h - 6) / 2, c.z], s: [CELL, c.h + 6, CELL], c: c.c })));
  const caps = instBoxes(scene, capMat, cells.map(c => ({ p: [c.x, c.h + 0.3, c.z], s: [CELL, 0.6, CELL], c: c.g })), false);
  cells.forEach((c, n) => { if (c.h < PLAT - 0.5) { const d = new THREE.Object3D(); d.scale.set(0, 0, 0); d.updateMatrix(); caps.setMatrixAt(n, d.matrix); } });
  const dyn = cells.map((c, n) => ({ c, n })).filter(o => o.c.kind !== 'static');
  dyn.forEach(o => { o.dig = T0(4) + 0.2 + (o.c.i - 33) / 33 * (D(4) + D(5) - 1.2) + (o.c.k - 1) * 0.1; });
  const _d = new THREE.Object3D();
  const setCell = (o, h) => {
    if (Math.abs(o.c.h - h) < 1e-3) return; o.c.h = h;
    _d.position.set(o.c.x, (h - 6) / 2, o.c.z); _d.scale.set(CELL, h + 6, CELL); _d.updateMatrix(); soil.setMatrixAt(o.n, _d.matrix);
    _d.position.set(o.c.x, h + 0.3, o.c.z); const cap = h > PLAT - 0.5 ? 1 : 0; _d.scale.set(CELL * cap, 0.6 * cap, CELL * cap); _d.updateMatrix(); caps.setMatrixAt(o.n, _d.matrix);
    soil.instanceMatrix.needsUpdate = true; caps.instanceMatrix.needsUpdate = true;
  };
  // far ground beyond the grid
  for (const s of [-1, 1]) {
    kit.plane(scene, [5000, 3000], 0x86b55e, [0, GT - 0.2, s * (700 + RZ + 1500)]);
    for (const sx of [-1, 1]) kit.plane(scene, [2000, 616], 0x86b55e, [sx * 1750, GT - 0.2, s * (RZ + 308)]);
  }
  kit.box(scene, [5000, 6, 2 * RZ + 2], 0x8c7a62, [0, -6, 0]);          // riverbed (top y = 0)
  const rB = rng(12), bedRocks = [];
  for (let n = 0; n < 160; n++) bedRocks.push({ p: [-140 + rB() * 280, 0.6, (rB() - 0.5) * 160], s: [2 + rB() * 4, 1.2 + rB() * 1.5, 2 + rB() * 4], r: rB() * 3, c: [0x6e6256, 0x857565, 0x5f554b][n % 3] });
  instBoxes(scene, kit.mat(0xffffff), bedRocks);

  // ---------------- water ----------------
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x4f9cc4, roughness: 0.3, metalness: 0.1 });
  const plane = (w, d, x, y, z, m = waterMat) => { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const me = new THREE.Mesh(g, m); me.position.set(x, y, z); me.receiveShadow = true; scene.add(me); return me; };
  const riverUp = plane(2000, 2 * RZ, -1130, RW, 0), riverMid = plane(260, 2 * RZ, 0, RW, 0), riverDown = plane(2000, 2 * RZ, 1130, RW, 0);
  const plunge = plane(160, 80, 362, RW, -122);
  const resMat = new THREE.MeshStandardMaterial({ color: 0x3f8ab4, roughness: 0.25, metalness: 0.1 });
  const resGeo = new THREE.PlaneGeometry(2500, 3000); resGeo.rotateX(-Math.PI / 2); resGeo.translate(-1250 - 0.4, 0, 0);
  const reservoir = new THREE.Mesh(resGeo, resMat); reservoir.receiveShadow = true; scene.add(reservoir); reservoir.visible = false;
  // diversion channel water (grows from the upstream mouth)
  const chGeo = new THREE.PlaneGeometry(CHX[1] - CHX[0], CHZ[1] - CHZ[0]); chGeo.rotateX(-Math.PI / 2); chGeo.translate((CHX[1] - CHX[0]) / 2, 0, 0);
  const chWater = new THREE.Mesh(chGeo, waterMat); chWater.position.set(CHX[0], RW, (CHZ[0] + CHZ[1]) / 2); scene.add(chWater);
  const mouthUp = plane(30, 16, -240, RW, 92.5), mouthDn = plane(30, 16, 240, RW, 92.5);
  // foam
  const foamMat = kit.mat(0xf4fbff, { roughness: 0.5 }), rF = rng(9);
  const foam = [], chFoam = [], ripples = [];
  for (let n = 0; n < 700; n++) { const m = kit.box(scene, [3 + rF() * 6, 0.15, 0.6 + rF() * 0.9], 0, [0, 0, 0], { material: foamMat }); m.castShadow = false; foam.push({ m, x0: rF() * 1500, z: (rF() - 0.5) * 160, v: 16 + rF() * 18 }); }
  for (let n = 0; n < 80; n++) { const m = kit.box(scene, [4 + rF() * 6, 0.15, 0.6 + rF() * 0.8], 0, [0, 0, 0], { material: foamMat }); m.castShadow = false; chFoam.push({ m, x0: rF() * 510, z: CHZ[0] + 4 + rF() * 67, v: 22 + rF() * 16 }); }
  for (let n = 0; n < 220; n++) { const m = kit.box(scene, [3 + rF() * 6, 0.15, 0.6 + rF() * 0.8], 0, [0, 0, 0], { material: foamMat }); m.castShadow = false; ripples.push({ m, x0: rF() * 600, z: (rF() - 0.5) * 700, v: 3 + rF() * 5 }); }
  // rapids near the hook path + boulders along both cliff feet
  const rapids = [];
  for (let n = 0; n < 900; n++) { const m = kit.box(scene, [2.5 + rF() * 5, 0.18, 0.5 + rF() * 0.8], 0, [0, 0, 0], { material: foamMat }); m.castShadow = false; rapids.push({ m, x0: rF() * 500, z: -82 + rF() * 70, v: 20 + rF() * 16 }); }
  const bould = [];
  for (const s of [-1, 1]) for (let n = 0; n < 260; n++) { const w = 2 + rF() * 5; bould.push({ p: [-750 + rF() * 1500, rF() * 30 + w * 0.3, s * (RZ - 0.5 - rF() * 2.5)], s: [w, w * 0.8, w], r: rF() * 3, c: SOIL[n % 4] }); }
  instBoxes(scene, kit.mat(0xffffff), bould);
  // boats (hook)
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    if (n % 3 === 0) { kit.box(g, [22, 2, 6], 0x7a4a2e, [0, -0.8, 0]); for (let q = 0; q < 3; q++) kit.box(g, [5, 1.8, 5], [0xe86a5c, 0x4f8fd6, 0xf2c14e][q], [-6 + q * 6, 1.2, 0]); kit.box(g, [3, 3, 4], 0xf4f1ea, [9, 1.2, 0]); }
    else { kit.box(g, [7, 1.3, 2.6], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.4, 0]); kit.box(g, [2.4, 1.2, 2], 0xf4f1ea, [-0.6, 0.9, 0]); for (let q = 0; q < 2; q++) kit.person(g, [1.2 + q, 0.9, 0], 0.7); }
    const wake = kit.box(g, [14, 0.06, 2.4], 0xe8f4fa, [-12, -0.05, 0]); wake.castShadow = false;
    boats.push({ g, x0: -330 + n * 45 + (n % 2) * 20, z: [-48, 22, -30, 40, 8, -58][n], v: [18, 24, 14, 26, 20, 22][n] });
  }

  // ---------------- trees, cities, roads ----------------
  const blocked = (x, z) => (z > 88 && z < 200 && x > -275 && x < 275) || Math.abs(x - 4) < 72 || (z < -85 && z > -505 && x > 90 && x < 445) || (z < -85 && z > -175 && x > -12)
    || (x > 125 && x < 180 && z > 220 && z < 262) || (x > 270 && x < 410 && z > 195 && z < 275) || (z > 186 && z < 198) || (x > 340 && z > 230) || (x > 440 && z < -300) || Math.abs(z) < RZ + 4;
  const rT = rng(5), trees = [];
  for (let n = 0; n < 900 && trees.length < 520; n++) {
    const x = -740 + rT() * 1480, z = (rT() < 0.5 ? -1 : 1) * (RZ + 4 + Math.pow(rT(), 1.6) * 560);
    if (blocked(x, z)) continue;
    trees.push(kit.tree(scene, [x, GT - 0.5, z], 2.2 + rT() * 1.4));
  }
  const cityFoz = kit.city(scene, [350, 240, 800, 700], { seed: 21, minH: 6, maxH: 55, cell: 22, fill: 0.75 }); cityFoz.position.y = GT - 0.3;
  const cityPy = kit.city(scene, [450, -760, 800, -320], { seed: 22, minH: 6, maxH: 48, cell: 22, fill: 0.7 }); cityPy.position.y = GT - 0.3;
  const road = kit.box(scene, [700, 0.4, 8], 0x4b4b4b, [40, GT - 0.1, 192]);
  const cityCars = [];
  for (let n = 0; n < 16; n++) cityCars.push({ c: kit.car(scene, [0, GT + 0.3, 0], P.cars[n % P.cars.length], 0), x0: n * 42, v: n % 2 ? 14 : -12, z: n % 2 ? 190 : 194 });
  cityCars.forEach(o => o.c.scale.setScalar(0.6));

  // ---------------- naive wall blocks (S1-S3) ----------------
  const conc = 0xdcd6cc;
  const naive = [];
  for (let n = 0; n < 7; n++) {
    const m = kit.box(scene, [12, 15, 21], conc, [0, 0, 0], { center: true });
    const splash = [];
    for (let q = 0; q < 10; q++) { const s = kit.box(scene, [2.4, 1.4, 2.4], 0, [0, 0, 0], { material: foamMat, center: true }); s.castShadow = false; splash.push(s); }
    naive.push({ m, z: -72 + n * 24, t: T0(1) + 0.25 + n * 0.22, splash, spin: (n % 2 ? 1 : -1) * (0.6 + n * 0.1), v: 34 + (n % 3) * 9 });
  }

  // ---------------- diversion: excavators, trucks, spoil, blast ----------------
  const excs = [];
  for (let n = 0; n < 6; n++) { const e = excavator(scene, kit); e.position.set(-200 + n * 80, GT - 0.4, CHZ[1] + 6); e.rotation.y = Math.PI / 2; excs.push(e); }
  const trucks = [];
  for (let n = 0; n < 14; n++) { const tr = dumpTruck(scene, kit, n % 4 === 3 ? 0xe86a5c : 0xf2b632); trucks.push({ g: tr, x0: n * 42, z: n % 2 ? 189.5 : 194.5, v: n % 2 ? 26 : 22 }); }
  const spoil = [];
  for (const [x, z, r, h] of [[310, 215, 20, 16], [350, 250, 24, 20], [385, 212, 18, 14], [300, 255, 16, 12], [345, 222, 14, 22]]) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), kit.mat(0xa0543a)); m.position.set(x, GT - 0.5, z); m.geometry.translate(0, h / 2, 0); m.castShadow = m.receiveShadow = true; scene.add(m); spoil.push(m);
  }
  const debris = [], rD = rng(58);
  for (const mx of [-240, 240]) for (let n = 0; n < 36; n++) {
    const m = kit.box(scene, [2 + rD() * 3, 1.6 + rD() * 2.5, 2 + rD() * 3], SOIL[n % 4], [0, 0, 0], { center: true });
    debris.push({ m, x: mx + (rD() - 0.5) * 24, z: 92 + (rD() - 0.5) * 12, vx: (rD() - 0.5) * 40, vy: 22 + rD() * 30, vz: (rD() - 0.5) * 40, sp: rD() * 8 });
  }
  const flashMat = kit.mat(0xffb347, { unique: true, transparent: true, opacity: 0.9, emissive: 0xff7a1a, emissiveIntensity: 1.2 });
  const smokeMat = kit.mat(0x9b928a, { unique: true, transparent: true, opacity: 0.7 });
  const flashes = [-240, 240].map(x => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), flashMat); m.position.set(x, GT, 92); scene.add(m); return m; });
  const smoke = [];
  for (const mx of [-240, 240]) for (let n = 0; n < 7; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), smokeMat); scene.add(m); smoke.push({ m, x: mx + (n - 3) * 6, z: 92 + (n % 3 - 1) * 6, d: n * 0.07 }); }

  // cofferdams + workers in the dry bed
  const cofMat = kit.mat(0xa77b55);
  const cofs = [-130, 130].map(x => kit.box(scene, [14, 20, 2 * RZ + 2], 0, [x, 0, 0], { material: cofMat }));
  const bedCrew = [], rW = rng(33);
  for (let n = 0; n < 130; n++) {
    const up = n < 80, p = kit.person(scene, [0, 0, 0], 0.95);
    bedCrew.push({ p, x: up ? -118 + rW() * 100 : 80 + rW() * 42, z0: (rW() - 0.5) * 160, v: (rW() < 0.5 ? -1 : 1) * (2 + rW() * 2), ph: rW() * 6 });
  }
  const mixers = [];
  for (let n = 0; n < 8; n++) { const tr = dumpTruck(scene, kit, 0xf4f1ea); tr.userData.load.visible = false; tr.rotation.y = Math.PI / 2; mixers.push({ g: tr, x: n < 4 ? -40 - (n % 2) * 30 : 100 + (n % 2) * 14, z0: n * 40, v: n % 2 ? 14 : -14 }); }

  // ---------------- the dam ----------------
  const solidMat = kit.mat(conc, { unique: true, transparent: true, opacity: 1 });
  const solidG = new THREE.Group(); scene.add(solidG);
  const solid = prism(solidG, DAM_PROFILE, 2 * 84, solidMat, -84);
  const seamMat = kit.mat(0xa9a297);
  const xf = y => TOE - 64 * y / H + 0.35;
  for (let y = 7; y < H; y += 7) kit.rod(solidG, [xf(y), y, -84], [xf(y), y, 84], 0.45, 0, { material: seamMat });
  for (let z = -84 + BW; z < 84; z += BW) kit.rod(solidG, [xf(0), 0, z], [xf(H), H, z], 0.4, 0, { material: seamMat });
  const dim = kit.rod(scene, [80, 0, -60], [80, H, -60], 0.8, 0xff3b2a);
  const damMat = kit.mat(conc, { unique: true });
  const skinMat = kit.mat(0xd3ccc0, { unique: true });
  const hollow = new THREE.Group(); scene.add(hollow);
  const fins = [];
  const nrm = [98 / 117, 64 / 117];
  const skinPts = [[TOE, 0], [8, H], [8 - nrm[0] * 2.5, H - nrm[1] * 2.5], [TOE - nrm[0] * 2.5, -nrm[1] * 2.5]];
  const skins = new THREE.Group(); scene.add(skins);
  for (let b = 0; b < NB; b++) {
    const z0 = -84 + b * BW;
    fins.push(prism(hollow, DAM_PROFILE, 2.0, damMat, z0 + 0.05), prism(hollow, DAM_PROFILE, 2.0, damMat, z0 + BW - 2.05));
    kit.box(hollow, [6, H, BW], 0, [3, 0, z0 + BW / 2], { material: damMat });
    kit.box(hollow, [9, 6, BW], 0, [4.5, H - 6, z0 + BW / 2], { material: damMat });
    kit.box(hollow, [TOE, 2, BW], 0, [TOE / 2, 0, z0 + BW / 2], { material: damMat });
    prism(skins, skinPts, BW - 0.15, skinMat, z0 + 0.075);
    kit.box(skins, [2.5, 9, 6.6], 0x3c4248, [-1.2, 76, z0 + BW / 2]);            // intake racks on the upstream face
  }
  // transitions, spillway, channel plug
  const wings = new THREE.Group(); scene.add(wings);
  prism(wings, DAM_PROFILE, 16, damMat, 84); prism(wings, DAM_PROFILE, 16, damMat, -100);
  const spill = new THREE.Group(); scene.add(spill);
  prism(spill, [[-4, 0], [-4, 86], [6, 86], [300, 7], [300, 0]], 60, damMat, SPZ[0]);
  for (const z of [SPZ[0] - 1, SPZ[1]]) prism(spill, [[-4, 86], [-4, 91], [6, 91], [300, 12], [300, 7], [6, 86]], 1.2, damMat, z);
  for (let g = 0; g < 15; g++) kit.box(spill, [12, 12, 0.85], 0, [1, 86, pierZ(g)], { material: damMat });
  kit.box(spill, [6, 1.2, 60], 0xc9c1b1, [-2, H - 1.2, -130]);
  const gates = [];
  for (let g = 0; g < 14; g++) gates.push(kit.box(spill, [1.6, 11, 3.3], 0x7d848b, [3, 86, gateZ(g)]));
  const plugMat = kit.mat(conc, { unique: true });
  const chPlug = prism(scene, DAM_PROFILE, CHZ[1] - CHZ[0], plugMat, CHZ[0]);
  // spillway water: one strip per gate
  const SL = Math.hypot(294, 79), SA = Math.atan2(79, 294);
  const sheetMat = kit.mat(0x4fa8d8, { unique: true, emissive: 0x2a7fb8, emissiveIntensity: 0.25 });
  const flows = [];
  const rS = rng(62);
  for (let g = 0; g < 14; g++) {
    const grp = new THREE.Group(); grp.position.set(3.5, 87.2, gateZ(g)); grp.rotation.z = -SA; scene.add(grp);
    const geo = new THREE.PlaneGeometry(SL, 3.6); geo.rotateX(-Math.PI / 2); geo.translate(SL / 2, 0, 0);
    const sheet = new THREE.Mesh(geo, sheetMat); grp.add(sheet);
    const bits = [];
    for (let q = 0; q < 16; q++) { const m = kit.box(grp, [5 + rS() * 5, 0.5, 0.9 + rS() * 1.2], 0, [0, 0.3, (rS() - 0.5) * 2.4], { material: foamMat, center: true }); m.castShadow = false; bits.push({ m, u0: rS(), v: 0.55 + rS() * 0.3 }); }
    flows.push({ grp, sheet, bits });
  }
  const spray = [];
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [3, 3, 3], 0, [0, 0, 0], { material: foamMat, center: true }); m.castShadow = false; spray.push({ m, z: SPZ[0] + 4 + rS() * 52, ph: rS(), vx: 10 + rS() * 20, vy: 12 + rS() * 16 }); }
  // embankment wings
  const embMats = [kit.mat(0x9a8a76), kit.mat(0x8f7f6c)];
  const emb = [];
  for (const s of [1, -1]) for (let n = 0; n < 20; n++) {
    const z0 = s > 0 ? 175 + n * 25 : -160 - (n + 1) * 25;
    const g = new THREE.Group(); g.position.y = PLAT; scene.add(g);
    prism(g, EMB_PROFILE, 25, embMats[n % 2], z0);
    kit.box(g, [9, 0.4, 25], 0x55595e, [4, H - PLAT, z0 + 12.5]);
    for (let q = 0; q < 6; q++) { const m = kit.box(g, [2.5 + rS() * 2, 1.4, 2.5 + rS() * 2], 0x6e665c, [-40 + rS() * 30, 0, z0 + rS() * 25]); m.position.y = (m.position.x + 56) / 54 * (H - PLAT) * 0.95; }
    emb.push({ g, n, s });
  }
  const embTrucks = [], falling = [];
  for (let n = 0; n < 6; n++) { const tr = dumpTruck(scene, kit); tr.rotation.y = -Math.PI / 2; embTrucks.push({ g: tr, x: -64 - (n % 3) * 7, d: (n >> 1) * 10 }); }
  for (let n = 0; n < 40; n++) falling.push({ m: kit.box(scene, [2.4, 2, 2.4], [0x6e665c, 0x8a8172, 0x5f574e][n % 3], [0, 0, 0], { center: true }), x: -40 + rS() * 60, dz: rS() * 22, ph: rS(), sp: rS() * 6 });

  const axisMat = kit.mat(0xffb347, { unique: true, emissive: 0xff8a2b, emissiveIntensity: 0.9 });
  const axes = [1, -1].map(s => kit.rod(scene, [4, H + 2, 0], [4, H + 2, s * 650], 1.6, 0, { material: axisMat }));
  // penstocks + powerhouse
  const pipeMat = kit.mat(0x8e959c, { unique: true, metalness: 0.3, roughness: 0.5, emissive: 0x2fb8ff, emissiveIntensity: 0 });
  const pens = [];
  for (let b = 0; b < NB; b++) {
    const zc = -84 + b * BW + BW / 2;
    pens.push(kit.rod(scene, [19.5, 85.5, zc], [63.9, 17.5, zc], 2.6, 0, { material: pipeMat }), kit.rod(scene, [63.9, 17.5, zc], [78, 15, zc], 2.6, 0, { material: pipeMat }));
  }
  const phMat = kit.mat(0xe9e2d4, { unique: true, transparent: true, opacity: 1 });
  const ph = new THREE.Group(); scene.add(ph);
  kit.box(ph, [30, 30, 168], 0, [89, 0, 0], { material: phMat });
  const phWin = [];
  for (let b = 0; b < NB; b++) phWin.push(kit.box(ph, [0.4, 8, 5], 0x6d8ea8, [104.1, 14, -84 + b * BW + BW / 2]));
  for (let z = -78; z < 80; z += 26) kit.box(ph, [6, 4, 8], 0x8e959c, [96, 30, z]);
  const units = [];
  const genMat = kit.mat(0xd8402f, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0.2 });
  const runMat = kit.mat(0xf2b632, { unique: true, metalness: 0.3, emissive: 0xffa400, emissiveIntensity: 0.3 });
  for (let b = 0; b < NB; b++) {
    const zc = -84 + b * BW + BW / 2, g = new THREE.Group(); g.position.set(89, 0, zc); scene.add(g);
    const gen = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 5, 18), genMat); gen.position.y = 18; g.add(gen);
    const run = new THREE.Group(); run.position.y = 9; g.add(run);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.4, 10), runMat); run.add(hub);
    for (let q = 0; q < 7; q++) { const bl = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.6, 0.35), runMat); bl.position.set(Math.cos(q / 7 * 6.283) * 2, 0, Math.sin(q / 7 * 6.283) * 2); bl.rotation.y = -q / 7 * 6.283; bl.rotation.x = 0.5; run.add(bl); }
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 8, 8), kit.mat(0x555b61)); shaft.position.y = 13; g.add(shaft);
    g.visible = false; units.push({ g, run });
  }
  // crest cars (finale)
  const crestCars = [];
  for (let n = 0; n < 14; n++) { const c = kit.car(scene, [0, H, 0], P.cars[n % P.cars.length], 0); c.scale.setScalar(0.65); crestCars.push({ c, z0: n * 90, lane: n % 2 }); }

  // ---------------- bus in a pipe (S15) ----------------
  const PX = 150, PZ = 240, PY = GT + 2.63 + 0.7;
  const pipeSite = new THREE.Group(); scene.add(pipeSite);
  const demoMat = kit.mat(0x9aa3ab, { unique: true, metalness: 0.35, roughness: 0.45 }); demoMat.side = THREE.DoubleSide;
  const pg = new THREE.CylinderGeometry(2.63, 2.63, 22, 32, 1, true); pg.rotateZ(Math.PI / 2);
  const pipe = new THREE.Mesh(pg, demoMat); pipe.position.set(PX, PY, PZ); pipe.castShadow = pipe.receiveShadow = true; pipeSite.add(pipe);
  for (const dx of [-10.5, -5, 0, 5, 10.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.2, 6, 32), kit.mat(0x6f777e)); r.rotation.y = Math.PI / 2; r.position.set(PX + dx, PY, PZ); pipeSite.add(r); }
  for (const dx of [-7, 0, 7]) kit.box(pipeSite, [1.5, 1.2, 5], 0x55595e, [PX + dx, GT - 0.3, PZ]);
  kit.box(pipeSite, [22, 0.3, 2.9], 0x6a6f75, [PX, PY - 2.2, PZ]);
  kit.box(pipeSite, [30, 0.3, 4], 0x4b4b4b, [PX - 26, GT - 0.1, PZ]);
  kit.box(pipeSite, [30, 0.3, 4], 0x4b4b4b, [PX + 26, GT - 0.1, PZ]);
  const theBus = bus(pipeSite, kit);
  const dimPipe = kit.rod(pipeSite, [PX + 11.4, PY - 2.63, PZ + 3.1], [PX + 11.4, PY + 2.63, PZ + 3.1], 0.12, 0xff3b2a);
  for (let q = 0; q < 3; q++) kit.person(pipeSite, [PX + 13 + q * 1.1, GT - 0.4, PZ + 3 + q * 0.7], 0.9);

  // ---------------- Eiffel field (S16) ----------------
  const eifMat = kit.mat(0x8a6a4a);
  const eParts = [[new THREE.ConeGeometry(5, 10, 4), 5], [new THREE.BoxGeometry(6, 0.7, 6), 10.3], [new THREE.ConeGeometry(2.6, 10, 4), 15.5], [new THREE.ConeGeometry(1, 9, 4), 24.5]];
  eParts[0][0].rotateY(Math.PI / 4); eParts[2][0].rotateY(Math.PI / 4); eParts[3][0].rotateY(Math.PI / 4);
  const eMeshes = eParts.map(([g]) => { const m = new THREE.InstancedMesh(g, eifMat, 380); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; });
  const eTow = [];
  for (let r = 0; r < 19; r++) for (let c = 0; c < 20; c++) eTow.push({ x: 140 + c * 13.5, z: -205 - r * 15, d: 0 });
  eTow.forEach(e => (e.d = Math.hypot(e.x - 140, e.z + 205)));
  const eOrder = eTow.map((e, n) => n).sort((a, b) => eTow[a].d - eTow[b].d), eRank = new Array(380); eOrder.forEach((n, r) => (eRank[n] = r));
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
  const setEif = t => eTow.forEach((e, n) => {
    const k = clamp(ease.back(clamp((t - (w380 - 0.3) - eRank[n] * 0.0065) / 0.35)), 0, 1.3);
    eParts.forEach(([, y], j) => { _p.set(e.x, GT - 0.4 + y * Math.max(k, 1e-3), e.z); _s.setScalar(Math.max(k, 1e-3)); _m.compose(_p, _q, _s); eMeshes[j].setMatrixAt(n, _m); });
  });
  const marchers = [];
  for (let n = 0; n < 90; n++) marchers.push({ p: kit.person(scene, [0, 0, 0], 0.95), x0: 112 + (n % 30) * 4.5 + (n % 7), z: -188 - Math.floor(n / 30) * 3.2 - (n % 3) * 0.6 });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const lblBR = L('BRAZIL', [-470, 58, -40], 15), lblPY = L('PARAGUAY', [-470, 90, 40], 15);
  const lblCh = L('2 KM · 90 M DEEP', [-30, 84, 140], 13);
  const lbl50 = L('50,000,000 t', [300, 82, 232], 13);
  const lbl58 = L('58 t DYNAMITE', [-240, 74, 92], 13, { color: '#ffd09a' });
  const lbl196 = L('196 m', [80, 58, -50], 9);
  const lblHol = L('−1/3 CONCRETE', [36, H + 30, 0], 16);
  const lbl8 = L('≈ 8 KM', [4, 150, 300], 26);
  const lblRock = L('ROCK + EARTH', [4, 132, 330], 16);
  const lbl700 = L('20 × 700 MW', [112, 40, 0], 11);
  const lbl105 = L('10.5 m', [PX + 11.4, PY + 4.4, PZ + 3.1], 1.6);
  const lblWk = L('40,000 WORKERS', [200, 60, -200], 8), lblEf = L('380 EIFFEL TOWERS', [300, 66, -290], 11, { color: '#ffd09a' });
  const lblQ = L('62,200 m³/s', [130, 104, -130], 14), lblIg = L('≈ 40× IGUAÇU FALLS', [190, 70, -130], 9, { color: '#bfe8ff' });
  const title = L('ITAIPU DAM', [36, H + 58, 0], 26), sub = L('Paraná River · 1984', [36, H + 24, 0], 11);
  const zG = gateZ(7);
  const bubZ = kit.bubble(scene, 'Zzz…', [3.4, 97 + 2.6, zG + 0.6], 2.2); bubZ.visible = false;
  const bubAh = kit.bubble(scene, 'AAH!', [0, 0, 0], 2.2); bubAh.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [8.2, H + 3.4, 0.6], 2.4); bubNext.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showLbl = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const wrap = (v, a, b) => a + (((v - a) % (b - a)) + (b - a)) % (b - a);

  // ---------------- timeline ----------------
  on(t => {
    const fx = t < T0(4) ? -80 : t < T0(6) ? 60 : t < T0(7) ? -120 : t < T0(10) ? 30 : t < T0(12) ? 0 : t < T0(14) ? 0 : t < T0(15) ? 80 : t < T0(16) ? PX : t < T0(17) ? 260 : 60;
    const fz = t < T0(4) ? 0 : t < T0(6) ? 160 : t < T0(7) ? 80 : t < T0(10) ? 0 : t < T0(12) ? 150 : t < T0(14) ? 330 : t < T0(15) ? 0 : t < T0(16) ? PZ : t < T0(17) ? -300 : -80;
    focusSun(fx, fz);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // phases
    const drain = t >= T0(7) && t < T0(13) ? prog(t, T0(7) + 0.1, 1.2) : 0;
    const resLvl = t >= T0(13) ? lerp(PLAT - 6, LAKE, prog(t, T0(13), 1.4, ease.inOut)) : -1;
    const flooded = resLvl > PLAT + 1;
    reservoir.visible = resLvl > 0; reservoir.position.y = resLvl;
    riverMid.visible = drain < 0.98; riverMid.position.y = RW - 9 * drain;
    // ground digging + plugs
    dyn.forEach(o => {
      if (o.c.kind === 'dig') setCell(o, lerp(PLAT, 0, prog(t, o.dig, 1.1, ease.inOut)));
      else setCell(o, t >= tBlast ? 0 : PLAT);
    });
    // channel water
    const front = t >= tBlast ? prog(t, tBlast + 0.15, 1.6, ease.out) : 0;
    chWater.visible = front > 0.002; chWater.scale.x = Math.max(0.002, front);
    mouthUp.visible = t >= tBlast + 0.1; mouthDn.visible = front > 0.97;
    chFoam.forEach(f => { const x = CHX[0] + wrap(f.x0 + f.v * t, 0, 510); f.m.position.set(x, RW + 0.06, f.z); f.m.visible = x < CHX[0] + 510 * front; });
    // river foam + ripples + boats
    foam.forEach(f => {
      const x = -750 + wrap(f.x0 + f.v * t, 0, 1500); f.m.position.set(x, RW + 0.06, f.z);
      f.m.visible = !(drain > 0.05 && Math.abs(x) < 138) && !(resLvl > 0 && x < 2) && !(t < T0(4) && t >= T0(1) + 0.5 && Math.abs(x) < 10);
    });
    rapids.forEach(f => { const x = -480 + wrap(f.x0 + f.v * t, 0, 500); f.m.position.set(x, RW + 0.07, f.z); f.m.visible = t < T0(1); });
    ripples.forEach(r => { const x = -620 + wrap(r.x0 + r.v * t, 0, 600); r.m.position.set(x, resLvl + 0.08, r.z); r.m.visible = resLvl > RW + 2 && x < -14; });
    boats.forEach(b => { const x = wrap(b.x0 + b.v * t, -400, 700); b.g.position.set(x, RW + Math.sin(t * 2.5 + b.z) * 0.2, b.z); b.g.visible = t < T0(1) && !(x > -30 && x < 30); });
    trees.forEach(tr => (tr.visible = !(flooded && tr.position.x < -8)));

    // naive blocks
    naive.forEach((nb, n) => {
      const on = t >= nb.t - 0.6 && t < T0(4);
      nb.m.visible = on;
      const k = prog(t, nb.t - 0.6, 0.6, ease.in);
      let x = 0, y = lerp(95, 7.5, k), rz = 0, ry = 0;
      if (t >= T0(2)) { const w = Math.sin((t - T0(2)) * 16 + n) * 0.12; rz = w; x = 1.5 * prog(t, T0(2), D(2) + 0.4); }
      if (t >= T0(3)) { const u = Math.max(0, t - T0(3) - n * 0.08); x += nb.v * u + 9 * u * u; rz = -u * nb.spin * 2.2; ry = u * nb.spin * 0.4; y = 7.5 + Math.abs(Math.sin(u * 3.2)) * 3 - u * 1.2; }
      nb.m.position.set(x, y, nb.z); nb.m.rotation.set(0, ry, rz);
      const sp = t - nb.t;
      nb.splash.forEach((s, q) => { const a = q / 10 * 6.283; s.visible = on && sp > 0 && sp < 1.2; if (!s.visible) return; const r = 6 + sp * 22; s.position.set(Math.cos(a) * r * 0.7, RW + Math.sin(sp / 1.2 * Math.PI) * 9, nb.z + Math.sin(a) * r); s.scale.setScalar(1.2 - sp * 0.6); });
    });

    // excavators + trucks + spoil
    excs.forEach((e, n) => {
      e.visible = t >= T0(4) - 0.1 && t < tBlast;
      const ph = t * 2.2 + n * 1.3;
      e.userData.top.rotation.y = Math.sin(ph * 0.5) * 0.5;
      e.userData.boom.rotation.z = -0.35 + Math.sin(ph) * 0.3;
      e.userData.stick.rotation.z = -0.3 + Math.cos(ph) * 0.4;
    });
    trucks.forEach(tr => { const x = wrap(tr.x0 + tr.v * t, -250, 330); tr.g.position.set(x, GT + 0.1, tr.z); tr.g.visible = t >= T0(4) - 0.1 && t < T0(6) + 0.5; tr.g.userData.load.visible = x < 290; });
    spoil.forEach((m, n) => { const k = t < T0(4) ? 0.02 : lerp(0.25, 1, prog(t, T0(5) - 0.4 + n * 0.25, 2.2, ease.out)); m.scale.set(Math.max(0.02, k), Math.max(0.02, k), Math.max(0.02, k)); m.visible = t >= T0(4); });
    // blast
    const tb = t - tBlast;
    debris.forEach(d => { const on = tb > 0 && tb < 3.2; d.m.visible = on; if (!on) return; const y = GT + d.vy * tb - 15 * tb * tb; d.m.visible = y > -2; d.m.position.set(d.x + d.vx * tb, y, d.z + d.vz * tb); d.m.rotation.set(d.sp * tb, d.sp * tb * 0.7, 0); });
    flashes.forEach(f => { const on = tb > 0 && tb < 0.8; f.visible = on; if (on) f.scale.setScalar(4 + 34 * ease.out(tb / 0.8)); });
    flashMat.opacity = 0.9 * (1 - clamp(tb / 0.8));
    smoke.forEach(s => { const u = tb - s.d; const on = u > 0 && u < 3.5; s.m.visible = on; if (!on) return; s.m.position.set(s.x, GT + 6 + u * 9, s.z); s.m.scale.setScalar(5 + u * 7); });
    smokeMat.opacity = 0.65 * (1 - clamp(tb / 3.5));

    // cofferdams + crew + mixers
    cofs.forEach(c => { const k = t < T0(13) ? prog(t, T0(7) - 0.1, 0.8, ease.out) : 1 - prog(t, T0(13), 0.6); c.visible = k > 0.01; c.scale.y = Math.max(0.01, k); c.position.y = 0; });
    bedCrew.forEach(w => {
      const on = t >= T0(7) && t < T0(13) && !(t >= T0(8) && w.x > -6 && w.x < 76);
      w.p.visible = on; if (!on) return;
      const z = wrap(w.z0 + w.v * t, -82, 82); w.p.position.set(w.x + (t < T0(8) ? (1 - prog(t, T0(7), 1.5)) * (w.x < 0 ? -40 : 40) : 0), Math.abs(Math.sin(t * 9 + w.ph)) * 0.15, z);
    });
    mixers.forEach(m => { const on = t >= T0(7) && t < T0(13); m.g.visible = on; if (on) m.g.position.set(m.x, 0, wrap(m.z0 + m.v * t, -80, 80)); m.g.rotation.y = m.v > 0 ? -Math.PI / 2 : Math.PI / 2; });

    // the dam
    const xr = t >= T0(9) ? prog(t, T0(9) + 0.1, 0.8) : 0;
    const rise = prog(t, T0(8) + 0.2, 1.8, ease.out);
    solidG.visible = t >= T0(8) && t < T0(10); solidG.scale.y = Math.max(0.01, rise); solidG.children.forEach(o => { if (o !== solid) o.visible = xr < 0.2; });
        solidMat.opacity = 1 - 0.85 * xr; solidMat.depthWrite = xr < 0.5;
    hollow.visible = t >= T0(9);
    fins.forEach((f, n) => { const k = prog(t, T0(9) + 0.4 + (n >> 1) * 0.06, 0.5, ease.back); f.scale.set(1, Math.max(0.01, k), 1); });
    hollow.children.forEach(o => { if (!fins.includes(o)) o.visible = t >= T0(9) + 0.3; });
    skins.visible = t >= T0(10);
    dim.visible = t >= T0(8) && t < T0(9); kit.growRod(dim, dim.visible ? prog(t, w196 - 0.5, 0.6, ease.out) : 0);
    wings.visible = t >= T0(10); spill.visible = t >= T0(10);
    chPlug.visible = t >= T0(13); chPlug.scale.y = Math.max(0.01, prog(t, T0(13), 0.5, ease.out));
    emb.forEach(e => { const ta = T0(12) + 0.1 + e.n * 0.15; const k = t >= T0(12) ? prog(t, ta, 0.45, ease.out) : 0; e.g.visible = k > 0.01; e.g.scale.y = Math.max(0.01, k); });
    const frontZ = 175 + clamp((t - T0(12) - 0.1) / 0.15, 0, 20) * 25;
    embTrucks.forEach(et => { const on = t >= T0(11) && t < T0(13) + 0.6; et.g.visible = on; if (on) et.g.position.set(et.x, GT + 0.1, Math.min(650, (t < T0(12) ? 170 : frontZ) + 6 + et.d)); });
    falling.forEach(f => { const on = t >= T0(12) && t < T0(13) + 0.6 && frontZ < 640; f.m.visible = on; if (!on) return; const u = wrap(t * 1.6 + f.ph, 0, 1); f.m.position.set(f.x, lerp(H + 26, PLAT + 6, u * u), frontZ - 4 + f.dz * 0.5); f.m.rotation.set(t * f.sp, t, 0); });
    axes.forEach(a => kit.growRod(a, t >= T0(10) && t < T0(12) ? prog(t, T0(10) + 0.2, 2.2, ease.inOut) : 0));
    pens.forEach(p => (p.visible = t >= T0(10)));
    ph.visible = t >= T0(10);
    // turbines x-ray
    const px = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 0.1, 0.5) : 0;
    phMat.opacity = 1 - 0.85 * px; phMat.depthWrite = px < 0.5; phWin.forEach(w => (w.visible = px < 0.5));
    units.forEach((u, n) => { u.g.visible = px > 0.3; u.run.rotation.y = t * 9 + n; });
    pipeMat.emissiveIntensity = t >= T0(14) && t < T0(15) ? 0.5 + 0.5 * Math.sin(t * 8) : 0;
    genMat.emissiveIntensity = 0.3 + 0.3 * Math.sin(t * 6);
    // spillway flows + gates + spray
    const openK = g => g === 7 ? prog(t, tOpen, 0.5, ease.out) : prog(t, T0(18) + 0.15 + Math.abs(g - 7) * 0.08, 0.5, ease.out);
    gates.forEach((gm, g) => { gm.position.y = 86 + 11 * openK(g); });
    flows.forEach((f, g) => {
      const k = t >= T0(17) ? openK(g) : 0, fr = t >= T0(17) ? prog(t, (g === 7 ? tOpen : T0(18) + 0.15 + Math.abs(g - 7) * 0.08) + 0.1, 1.6, ease.out) : 0;
      f.grp.visible = k > 0.02; f.sheet.scale.x = Math.max(0.002, fr);
      f.bits.forEach(b => { const u = wrap(b.u0 + t * b.v, 0, 1); b.m.position.x = u * SL; b.m.visible = u < fr; });
    });
    const sprayOn = t >= T0(18) + 1.0 || (t >= tOpen + 1.2 && t < T0(18));
    spray.forEach((s, n) => { const on = sprayOn && (t >= T0(18) || Math.abs(s.z - zG) < 4); s.m.visible = on; if (!on) return; const u = wrap(t * 0.9 + s.ph, 0, 1); s.m.position.set(300 + s.vx * u * 1.4, RW + 2 + s.vy * u - 18 * u * u, s.z); s.m.scale.setScalar(0.6 + u * 1.6); });
    // crest cars
    crestCars.forEach(c => { const on = t >= T0(19); c.c.visible = on; if (!on) return; const z = wrap(c.z0 + (c.lane ? 22 : -22) * t, -620, 640); c.c.position.set(c.lane ? 2.4 : 5.8, H + (Math.abs(z + 130) < 30 ? 0 : 0), z); c.c.rotation.y = c.lane ? -Math.PI / 2 : Math.PI / 2; c.c.visible = Math.abs(z - 4) > 9; });
    cityCars.forEach(c => { c.c.position.set(wrap(c.x0 + c.v * t, -250, 420), GT + 0.2, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; c.c.visible = !(t >= T0(4) - 0.1 && t < T0(6) + 0.5) && !(t >= T0(12) && Math.abs(c.c.position.x - 4) < 64); });
    // bus
    theBus.visible = t >= T0(15) && t < T0(16);
    theBus.position.set(lerp(PX - 12, PX + 19, prog(t, T0(15) - 0.1, D(15) + 0.3, ease.linear)), PY - 2.05, PZ);
    // Eiffel field + marchers
    const eOn = t >= T0(16) && t < T0(17);
    eMeshes.forEach(m => (m.visible = eOn)); if (eOn) { setEif(t); eMeshes.forEach(m => (m.instanceMatrix.needsUpdate = true)); }
    marchers.forEach((m, n) => { m.p.visible = eOn && t >= w40k - 0.6; m.p.position.set(m.x0 + (t - T0(16)) * 4.2, GT - 0.4 + Math.abs(Math.sin(t * 8 + n)) * 0.2, m.z); });

    // Gus
    let gOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      if (t < tOpen + 0.35) { gus.position.set(3, 97 + 11 * openK(7), zG); gus.rotation.set(0, Math.PI / 2 + 0.6, 0); gus.userData.flap(t, false); gus.position.y += Math.sin(t * 3) * 0.05; }
      else { const u = t - tOpen - 0.35; const d = Math.min(SL, 10 * u + 6 * u * u); gus.position.set(4 + d * Math.cos(SA), 87.6 - d * Math.sin(SA) + Math.abs(Math.sin(u * 7)) * 1.2, zG + Math.sin(u * 5) * 0.8); gus.rotation.set(u * 9, 0, u * 6); gus.userData.flap(t, true); }
    } else if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 1.8, ease.out);
      gus.position.set(lerp(40, 8.4, k), H + 0.3 + lerp(26, 0, k), lerp(-36, 0, k)); gus.rotation.set(0, Math.PI * 0.9 + Math.sin(t * 2) * 0.15 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    vis(bubZ, t, T0(17) + 0.3, tOpen); if (bubZ.visible) pop(bubZ, t, T0(17) + 0.3);
    vis(bubAh, t, tOpen + 0.4, T0(18)); if (bubAh.visible) { bubAh.position.set(gus.position.x - 0.5, gus.position.y + 3.4, gus.position.z + 0.6); pop(bubAh, t, tOpen + 0.4); }

    // labels
    const lk = lookAt(t);
    lblCh.position.set(lk.x, lk.y + 62, lk.z); lblWk.position.set(lk.x, lk.y + 24, lk.z); lblEf.position.set(lk.x, lk.y + 48, lk.z);
    if (t >= T0(18)) { lblQ.position.set(lk.x, lk.y + 30, lk.z); lblIg.position.set(lk.x, lk.y - 24, lk.z); }
    showLbl(lblBR, t, wBR, T0(1)); showLbl(lblPY, t, wPY, T0(1));
    showLbl(lblCh, t, w2, T0(5));
    showLbl(lbl50, t, w50, T0(6));
    showLbl(lbl58, t, w58, T0(7));
    showLbl(lbl196, t, w196, T0(9));
    showLbl(lblHol, t, wThird, T0(10));
    showLbl(lbl8, t, w8, T0(11) + 0.2);
    showLbl(lblRock, t, T0(12) + 0.5, T0(13));
    showLbl(lbl700, t, w700 - 0.1, T0(15));
    showLbl(lbl105, t, T0(15) + 0.2, T0(16)); kit.growRod(dimPipe, t >= T0(15) && t < T0(16) ? prog(t, T0(15) + 0.1, 0.4) : 0);
    showLbl(lblWk, t, w40k, T0(17)); showLbl(lblEf, t, w380, T0(17));
    showLbl(lblQ, t, w62, T0(19)); showLbl(lblIg, t, w40x, T0(19));
    showLbl(title, t, T0(19) + 0.5, T0(19) + 2.5); showLbl(sub, t, T0(19) + 1.0, T0(19) + 2.5);
    vis(bubNext, t, T0(20) + 0.6, 1e9); if (bubNext.visible) pop(bubNext, t, T0(20) + 0.6);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const lookAt = t => {
    const sh = dir.shots; let i = 0; for (let k = 0; k < sh.length; k++) if (sh[k].t0 <= t) i = k;
    const a = sh[i], t1 = sh[i + 1] ? sh[i + 1].t0 : a.t0 + 6, k = (a.ease || ease.cruise)(clamp((t - a.t0) / (t1 - a.t0)));
    if (a.orbit) return new THREE.Vector3(...a.orbit.center).setY(a.orbit.lookY ?? 0);
    return new THREE.Vector3(...a.from.look).lerp(new THREE.Vector3(...a.to.look), k);
  };
  const zg = zG;
  dir.add({ t0: 0, from: { pos: [-15, 7, -71], look: [-115, 10, -46] }, to: { pos: [-290, 13, -67], look: [-400, 10, -32] }, ease: ease.linear, push: 0, drift: 0.1 })   // S0 hook: low fast flight
    .add({ t0: T0(1), from: { pos: [-62, 28, 66], look: [0, 12, 4] }, to: { pos: [-30, 19, 44], look: [0, 10, -12] }, drift: 0.4 })                                   // S1 blocks drop
    .add({ t0: T0(2), from: { pos: [-48, 40, 70], look: [0, 8, -8] }, to: { pos: [118, 48, 74], look: [150, 6, -10] }, push: 0 })          // S2-S3 washed away
    .add({ t0: T0(4), from: { pos: [-300, 105, 250], look: [-215, 8, 135] }, to: { pos: [10, 100, 255], look: [85, 8, 135] }, push: 0.05 })             // S4 dig
    .add({ t0: T0(5), from: { pos: [96, 52, 214], look: [150, GT + 2, 192] }, to: { pos: [176, 50, 222], look: [260, GT + 6, 205] }, push: 0.05 })     // S5 trucks
    .add({ t0: T0(6), from: { pos: [-345, 110, -40], look: [-240, 25, 100] }, to: { pos: [-255, 130, -25], look: [-150, 15, 135] }, push: 0 })              // S6 blast
    .add({ t0: T0(7), from: { pos: [-108, 16, -58], look: [0, 6, 0] }, to: { pos: [-70, 28, -82], look: [20, 6, 10] } })                                 // S7 dry bed
    .add({ t0: T0(8), from: { pos: [158, 16, 82], look: [50, 32, 18] }, to: { pos: [146, 24, -78], look: [50, 38, -36] }, push: 0, drift: 0.05 })                               // S8 solid wall
    .add({ t0: T0(9), orbit: { center: [36, 0, 0], radius: 175, radius2: 140, height: 75, height2: 100, a0: 2.35, a1: 1.25, lookY: 45 }, push: 0 })     // S9 hollow
    .add({ t0: T0(10), from: { pos: [-70, 150, -40], look: [4, 85, 70] }, to: { pos: [-110, 175, 240], look: [4, 70, 430] }, push: 0 })                // S10-S11 8 km axis
    .add({ t0: T0(12), from: { pos: [-200, 135, 190], look: [0, 60, 300] }, to: { pos: [-170, 125, 360], look: [0, 64, 500] }, push: 0 })                // S12-S13 embankment + reservoir
    .add({ t0: T0(14), from: { pos: [150, 32, -78], look: [86, 14, -30] }, to: { pos: [150, 42, 62], look: [86, 16, 28] }, push: 0.06 })                 // S14 turbines
    .add({ t0: T0(15), from: { pos: [PX + 30, PY + 2.5, PZ + 9], look: [PX + 8, PY - 0.3, PZ] }, to: { pos: [PX + 24, PY + 1.2, PZ + 8], look: [PX + 12, PY - 0.3, PZ] }, push: 0.05, drift: 0.15 }) // S15 bus
    .add({ t0: T0(16), from: { pos: [118, 50, -166], look: [165, GT + 2, -192] }, to: { pos: [225, 74, -150], look: [300, GT + 6, -290] }, push: 0.05 })          // S16 Eiffel field
    .add({ t0: T0(17), from: { pos: [14, 104, zg + 5], look: [3, 97.4, zg] }, to: { pos: [27, 103, zg + 5.5], look: [16, 89.5, zg] }, push: 0.03, drift: 0.1 }) // S17 Gus nap
    .add({ t0: T0(18), from: { pos: [100, 100, -64], look: [40, 74, -130] }, to: { pos: [205, 88, -45], look: [185, 40, -130] } })                           // S18 spillway
    .add({ t0: T0(19), from: { pos: [330, 80, 150], look: [36, 70, 0] }, to: { pos: [22, H + 5, 13], look: [8.4, H + 1.4, 0] }, ease: ease.inOut, push: 0, drift: 0.3 }); // S19-S20 hero + Gus
  dir.punch([0.4, T0(2), wBR, w2, w90, w50, w58, tBlast, w196, wThird, w8, T0(11), T0(13), w20, w700, wBus, w40k, w380, tOpen, w14, w62, w40x, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wBR, wPY, w2, w50, w58, w196, wThird, w8, w700, T0(15) + 0.2, w40k, w380, w62, w40x, T0(19) + 0.5, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  naive.forEach(nb => sfx.push({ t: nb.t, type: 'thud' }));
  sfx.push({ t: tBlast, type: 'thud' }, { t: T0(11), type: 'ding' }, { t: tOpen, type: 'thud' }, { t: T0(13), type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`itaipu: ${NC} cells, ${dyn.length} dynamic, ${trees.length} trees`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
