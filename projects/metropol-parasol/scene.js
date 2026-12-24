// Metropol Parasol (Las Setas), Seville — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, instBoxes, liveLabel, alongPath, pathLen, PARA, field, blob, waffleList, sevilleBlocks, orangeTree, bellTower, excavator, stall, mosaicTexture } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const hidden = (...os) => os.forEach(o => (o.visible = false));

  // ---------------- ground: asphalt ring, plaza paving, the pit ----------------
  const PLZ = { x0: -100, x1: 100, z0: -56, z1: 56 };
  const PIT = { x0: -36, x1: 20, z0: -20, z1: 20, d: 7 };
  const ringPlanes = (o, i, y, m) => {
    const xs = [o.x0, i.x0, i.x1, o.x1], zs = [o.z0, i.z0, i.z1, o.z1];
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      if (a === 1 && b === 1) continue;
      const w = xs[a + 1] - xs[a], d = zs[b + 1] - zs[b]; if (w <= 0 || d <= 0) continue;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set((xs[a] + xs[a + 1]) / 2, y, (zs[b] + zs[b + 1]) / 2); p.receiveShadow = true; scene.add(p);
    }
  };
  const asphalt = kit.mat(0xa7a39b), paveMat = kit.mat(0xeadfc8, { unique: true });
  ringPlanes({ x0: -1500, x1: 1500, z0: -1500, z1: 1500 }, PLZ, 0, asphalt);
  ringPlanes(PLZ, PIT, 0.02, paveMat);
  // sidewalk kerbs around the plaza
  for (const z of [PLZ.z0 - 0.4, PLZ.z1 + 0.4]) kit.box(scene, [PLZ.x1 - PLZ.x0 + 1.6, 0.25, 0.8], 0xd8d2c4, [0, 0, z]);
  for (const x of [PLZ.x0 - 0.4, PLZ.x1 + 0.4]) kit.box(scene, [0.8, 0.25, PLZ.z1 - PLZ.z0], 0xd8d2c4, [x, 0, 0]);
  // lane markings on the ring road + the main street
  const dashes = [];
  for (let x = -104; x <= 104; x += 8) for (const z of [-64, 64]) dashes.push({ p: [x, 0.03, z], s: [3.5, 0.04, 0.3] });
  for (let z = -64; z <= 64; z += 8) for (const x of [-108, 108]) dashes.push({ p: [x, 0.03, z], s: [0.3, 0.04, 3.5] });
  for (let z = -78; z > -420; z -= 8) dashes.push({ p: [0, 0.03, z], s: [0.3, 0.04, 3.5] });
  instBoxes(scene, kit.mat(0xffffff), dashes, false);

  // pit: walls + floor that sinks while digging
  const dirt = 0xa7825a;
  const pitW = PIT.x1 - PIT.x0, pitD = PIT.z1 - PIT.z0, pcx = (PIT.x0 + PIT.x1) / 2, pcz = (PIT.z0 + PIT.z1) / 2;
  kit.box(scene, [pitW, PIT.d, 0.6], dirt, [pcx, -PIT.d, PIT.z0 - 0.3]);
  kit.box(scene, [pitW, PIT.d, 0.6], dirt, [pcx, -PIT.d, PIT.z1 + 0.3]);
  kit.box(scene, [0.6, PIT.d, pitD], dirt, [PIT.x0 - 0.3, -PIT.d, pcz]);
  kit.box(scene, [0.6, PIT.d, pitD], dirt, [PIT.x1 + 0.3, -PIT.d, pcz]);
  const floorMat = kit.mat(0xeadfc8, { unique: true });
  const pitFloor = new THREE.Mesh(new THREE.PlaneGeometry(pitW, pitD), floorMat); pitFloor.rotation.x = -Math.PI / 2; pitFloor.position.set(pcx, 0, pcz); pitFloor.receiveShadow = true; scene.add(pitFloor);
  const lid = kit.box(scene, [pitW + 1.2, 0.4, pitD + 1.2], 0xeadfc8, [pcx, -0.38, pcz]); lid.visible = false;

  // ---------------- Seville old town ----------------
  const cells = [];
  for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) {
    const cx = Math.sign(i) * (29 + 56 * (Math.abs(i) - 1)), cz = j * 56;
    if (i === 0) continue;
    if (Math.abs(cx) - 20 < 118 && Math.abs(cz) - 20 < 74) continue;
    if (Math.hypot(cx, cz) > 470) continue;
    cells.push([cx, cz, 40, 40]);
  }
  sevilleBlocks(scene, kit, rng, { cells, seed: 41 });
  bellTower(kit, scene, [60, 470], 1);
  const trees = [];
  for (let z = -84; z > -420; z -= 11) for (const x of [-8, 8]) trees.push(orangeTree(kit, scene, [x, z + (x > 0 ? 5 : 0)], 1.1));
  for (let x = -96; x <= 96; x += 12) for (const z of [-59, 59]) orangeTree(kit, scene, [x, z], 1.0);
  for (let z = -48; z <= 48; z += 12) for (const x of [-103, 103]) orangeTree(kit, scene, [x, z], 1.0);

  // traffic: ring road loop + main street
  const R0 = rng(9), cars = [];
  const ring = [V3(-107, 0, -63), V3(107, 0, -63), V3(107, 0, 63), V3(-107, 0, 63), V3(-107, 0, -63)], ringL = pathLen(ring);
  for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[n % 7]), path: ring, L: ringL, d0: n * ringL / 16, v: 9 + R0() * 3 });
  const mainA = [V3(-3, 0, -66), V3(-3, 0, -430)], mainB = [V3(3, 0, -430), V3(3, 0, -66)];
  for (let n = 0; n < 14; n++) { const p = n % 2 ? mainA : mainB; cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[(n + 3) % 7]), path: p, L: 364, d0: n * 26, v: 10 + R0() * 4 }); }
  on(t => cars.forEach(k => {
    const d = ((k.d0 + k.v * t) % k.L + k.L) % k.L, p = alongPath(k.path, d), q = alongPath(k.path, d + 1);
    k.c.position.copy(p); k.c.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x);
  }));
  // pedestrians on the main street sidewalks
  const walkers = [];
  for (let n = 0; n < 44; n++) walkers.push({ p: kit.person(scene), x: (n % 2 ? -1 : 1) * (6.2 + R0() * 1.2), z0: -80 - R0() * 330, v: (R0() < 0.5 ? -1 : 1) * (1.1 + R0() * 0.6) });
  on(t => walkers.forEach((w, n) => { const z = -80 - (((-80 - w.z0) + w.v * t) % 330 + 330) % 330; w.p.position.set(w.x, Math.abs(Math.sin(t * 8 + n)) * 0.08, z); }));

  // plaza people (wander, hurry in the heat beat)
  const plazaPeople = [];
  for (let n = 0; n < 70; n++) {
    let x, z; do { x = -95 + R0() * 190; z = -52 + R0() * 104; } while (x > PIT.x0 - 2 && x < PIT.x1 + 2 && z > PIT.z0 - 2 && z < PIT.z1 + 2);
    plazaPeople.push({ p: kit.person(scene, [x, 0, z]), x, z, a: R0() * 6.28, v: 1 + R0() });
  }
  const wrapX = x => ((x + 95) % 190 + 190) % 190 - 95, wrapZ = z => ((z + 52) % 104 + 104) % 104 - 52;

  // ---------------- naive plan: excavator + car park + market box ----------------
  const exc = excavator(kit, scene); exc.g.position.set(-6, 0, 25.5); exc.g.rotation.y = Math.PI / 2;
  const dumpTruck = kit.car(scene, [10, 0, 30], 0xf2b632, 0); dumpTruck.scale.set(1.8, 1.6, 1.4);
  const ghostMat = kit.mat(0x7fc0ea, { unique: true, transparent: true, opacity: 0.7 });
  const marketBox = kit.box(scene, [pitW - 6, 9, pitD - 6], 0, [pcx, 0, pcz], { material: ghostMat });
  const lblMarket = kit.label(scene, 'MARKET + PARKING', [pcx, 15, pcz], 3.6);
  const clank = kit.label(scene, '!', [0, 0, 0], 5, { color: '#ff4a2e', stroke: '#ffffff' });
  hidden(marketBox, lblMarket, clank);
  const dust = []; for (let k = 0; k < 10; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0xc8a77c)); scene.add(m); m.visible = false; dust.push(m); }

  // ---------------- the ruins (pit floor at -7) ----------------
  const ruins = new THREE.Group(); ruins.position.y = -PIT.d; scene.add(ruins);
  const stone = kit.mat(0xc9b08a), stoneD = kit.mat(0xa98f6c), rR = rng(77), walls = [];
  for (let x = PIT.x0 + 3; x < PIT.x1 - 2; x += 7) for (let z = PIT.z0 + 2; z < PIT.z1 - 1; z += 6.5) {
    if (x > -26 && x < -12 && z > -16 && z < -1) continue;                  // mosaic room
    if (x > 0 && x < 16 && z > -18 && z < -4) continue;                     // salting tanks
    if (rR() < 0.6) walls.push({ p: [x + 3.5, 0, z], s: [7 * (0.4 + rR() * 0.6), 1 + rR() * 1.6, 0.6] });
    if (rR() < 0.6) walls.push({ p: [x, 0, z + 3.2], s: [0.6, 1 + rR() * 1.6, 6.5 * (0.4 + rR() * 0.6)] });
  }
  const wallGeo = new THREE.BoxGeometry(1, 1, 1); wallGeo.translate(0, 0.5, 0);
  const ruinWalls = instBoxes(ruins, stone, walls, true, wallGeo);
  // Medusa mosaic room
  const mosaic = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshStandardMaterial({ map: mosaicTexture(), roughness: 0.8 })); mosaic.rotation.x = -Math.PI / 2; mosaic.position.set(-19, 0.06, -8.5); mosaic.receiveShadow = true; ruins.add(mosaic);
  for (const [dx, dz, w, d] of [[0, -6, 13, 0.6], [0, 6, 13, 0.6], [-6.3, 0, 0.6, 12], [6.3, 0, 0.6, 7]]) kit.box(ruins, [w, 1.4, d], 0xc9b08a, [-19 + dx, 0, -8.5 + dz]);
  // fish-salting tanks
  const tanks = new THREE.Group(); tanks.position.set(8, 0, -11); ruins.add(tanks);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const x = (i - 1) * 4.4, z = (j - 0.5) * 5;
    kit.box(tanks, [4, 1.6, 0.4], 0xbfa27c, [x, 0, z - 2]); kit.box(tanks, [4, 1.6, 0.4], 0xbfa27c, [x, 0, z + 2]);
    kit.box(tanks, [0.4, 1.6, 4], 0xbfa27c, [x - 2, 0, z]); kit.box(tanks, [0.4, 1.6, 4], 0xbfa27c, [x + 2, 0, z]);
    kit.box(tanks, [3.6, 0.5, 3.6], 0x7a9aa0, [x, 0, z]);
  }
  const columns = []; for (let k = 0; k < 6; k++) columns.push({ p: [-30 + k * 4.5, 0, 12], s: [1, 2 + (k % 3), 1] });
  instBoxes(ruins, stoneD, columns, true, wallGeo);
  const dirtCover = kit.box(ruins, [pitW, 0.6, pitD], dirt, [pcx, 0, pcz]);    // dirt that drops away to reveal ruins
  const lblRuins = kit.label(scene, 'ROMAN RUINS', [-12, 0.2, -6], 3.0); lblRuins.visible = false;
  // museum walkway over the ruins
  const museum = new THREE.Group(); scene.add(museum); museum.visible = false;
  const glass = kit.mat(0xbfe3f2, { unique: true, transparent: true, opacity: 0.55, roughness: 0.15 });
  const MWY = -3.4;
  kit.box(museum, [pitW - 2, 0.2, 3.2], 0, [pcx, MWY, 0], { material: glass });
  for (const z of [-1.6, 1.6]) kit.box(museum, [pitW - 2, 1.1, 0.08], 0, [pcx, MWY + 0.2, z], { material: glass });
  for (let x = PIT.x0 + 3; x < PIT.x1; x += 8) kit.box(museum, [0.3, PIT.d + MWY, 0.3], 0x8e959c, [x, -PIT.d, 0]);
  kit.box(museum, [3.2, 0.2, 18], 0, [-19, MWY, -9], { material: glass });           // spur over the mosaic
  const visitors = []; for (let n = 0; n < 14; n++) visitors.push({ p: kit.person(museum, [0, MWY + 0.1, (n % 2 - 0.5) * 1.6]), x0: n * 4, v: (n % 3 ? 1 : -1) * (1 + (n % 4) * 0.2) });
  const lblMuseum = kit.label(scene, 'MUSEUM', [pcx - 12, -1.0, -1], 2.2); lblMuseum.visible = false;

  // ---------------- heat beat: thermometer ----------------
  const thermo = new THREE.Group(); thermo.position.set(-8, 0, 33); scene.add(thermo); thermo.visible = false;
  kit.box(thermo, [1.6, 11, 1.6], 0xffffff, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.4, 16, 10), kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 })); bulb.position.y = 0.6; thermo.add(bulb);
  const mercury = kit.box(thermo, [0.8, 1, 0.8], 0xe8402f, [0, 1.6, 0.45], { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.3 });
  const lbl40 = kit.label(scene, '40°C+', [-8, 15.5, 33], 4.2, { color: '#ffd27a' });
  const tooHot = kit.bubble(scene, 'Too hot!', [0, 0, 0], 2.4);
  hidden(lbl40, tooHot);
  const runners = []; for (let n = 0; n < 14; n++) runners.push({ p: kit.person(scene), z: 38 + (n % 5) * 1.8, x0: n * 9, v: (n % 2 ? 1 : -1) * (4 + (n % 3)) });
  on(t => runners.forEach(r => { r.p.visible = t >= T0(5) && t < T0(6); if (!r.p.visible) return; r.p.position.set(-40 + (((r.x0 + r.v * t) % 70) + 70) % 70, Math.abs(Math.sin(t * 16 + r.x0)) * 0.15, r.z); }));
  const hotGuy = plazaPeople.reduce((b, p) => (Math.hypot(p.x - 4, p.z - 36) < Math.hypot(b.x - 4, b.z - 36) ? p : b));

  // ---------------- the canopy: smooth blob, then the waffle ----------------
  const blobMat = new THREE.MeshStandardMaterial({ color: 0xdcbc8a, roughness: 0.75, flatShading: true, side: THREE.DoubleSide });
  const BL = blob(blobMat); scene.add(BL.mesh); BL.mesh.visible = false;
  // lift shaft position (between parasols 1 and 2) and the rooftop path
  const SH = { x: -16, z: 1 };
  const W = waffleList(1.5, 0.24, (x, z) => Math.hypot(x - SH.x, z - SH.z) < 7.5).sort((a, b) => a.x - b.x);
  const NW = W.length;
  const wafMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const waf = instBoxes(scene, wafMat, W, true); waf.frustumCulled = false;
  const RAW = new THREE.Color(0xcf9f62), COAT = new THREE.Color(0xf1e6cf), tmpC = new THREE.Color();
  const rW = rng(34), wPh = W.map(() => rW()), wHue = W.map(() => new THREE.Color().setHSL(rW(), 0.65, 0.62));
  W.forEach((w, i) => waf.setColorAt(i, RAW)); waf.instanceColor.needsUpdate = true;
  const _m = new THREE.Object3D();
  let wafState = '', lastMode = 'count';
  const setWaffle = (t, mode, k) => {           // mode: 'count' (k = cutX), 'explode' (k = 0..1), 'coat' (k = sweep x), 'final'
    const key = mode + ':' + (mode === 'final' ? '' : k.toFixed(3));
    if (key === wafState) return; wafState = key;
    if (mode === 'count') { let n = 0; while (n < NW && W[n].x < k) n++; waf.count = n; }
    else waf.count = NW;
    const ex = mode === 'explode' ? k : 0;
    const redo = mode !== 'count' || lastMode !== 'count'; lastMode = mode;
    if (redo) {
      W.forEach((w, i) => {
        const e = ex * (6 + wPh[i] * 16);
        _m.position.set(w.p[0], w.p[1] + e, w.p[2]); _m.rotation.set(0, ex * (wPh[i] - 0.5) * 1.2, 0); _m.scale.set(...w.s); _m.updateMatrix(); waf.setMatrixAt(i, _m.matrix);
        if (mode === 'explode') waf.setColorAt(i, tmpC.copy(RAW).lerp(wHue[i], Math.min(1, ex * 2.5)));
        else if (mode === 'coat') waf.setColorAt(i, w.x < k ? COAT : RAW);
        else if (mode === 'final') waf.setColorAt(i, COAT);
        else waf.setColorAt(i, RAW);
      });
      waf.instanceMatrix.needsUpdate = true; waf.instanceColor.needsUpdate = true;
    }
  };
  // slicing blade
  const blade = kit.box(scene, [0.3, 22, 80], 0xff6b3d, [0, 0, 0], { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.8, transparent: true, opacity: 0.28 }); blade.castShadow = false; blade.visible = false;
  const lbl15 = kit.label(scene, '1.5 m', [0, 0, 0], 3.2); lbl15.visible = false;
  const cnt = liveLabel(scene, [0, 54, 0], 16, { maxChars: 6 }); cnt.visible = false;
  // dimension lines (S8)
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimL = kit.rod(scene, [-78, 31, -38], [82, 31, -38], 0.35, 0, { material: dimMat });
  const dimW = kit.rod(scene, [56, 33, -36], [56, 33, 34], 0.35, 0, { material: dimMat });
  const lbl150 = kit.label(scene, '150 m', [2, 39, -38], 12), lbl70 = kit.label(scene, '70 m', [56, 40, 0], 12);
  hidden(dimL, dimW, lbl150, lbl70);
  const warn = kit.label(scene, '!', [-46, 28, -24], 6, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const howBubble = kit.bubble(scene, 'Build THAT?', [0, 0, 0], 2.6); howBubble.visible = false;
  const blobWorkers = [kit.person(scene, [-62, 0, -40]), kit.person(scene, [-60, 0, -41.5]), kit.person(scene, [-64.5, 0, -41])];

  // ---------------- joint mock-up (S13-S14) ----------------
  const J = V3(96, 1.3, -40);
  const joint = new THREE.Group(); joint.position.copy(J); scene.add(joint);
  const beamMat = new THREE.MeshStandardMaterial({ color: 0xcf9f62, roughness: 0.7, transparent: true, opacity: 1 });
  const beamA = new THREE.Mesh(new THREE.BoxGeometry(7, 1.8, 0.36), beamMat), beamB = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.8, 7), beamMat);
  [beamA, beamB].forEach(b => { b.position.y = 0.9; b.castShadow = b.receiveShadow = true; joint.add(b); });
  for (const [x, z] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) kit.box(joint, [0.8, 1.3, 0.8], 0x6b5a48, [x, -1.3, z]);
  kit.box(joint, [0.9, 1.9, 0.9], 0x8e959c, [0, 0, 0], { metalness: 0.5, roughness: 0.4 });          // steel node
  const steel = kit.mat(0x9aa3ab, { metalness: 0.6, roughness: 0.35 });
  const glueMat = new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0xff3a1a, emissiveIntensity: 0, roughness: 0.5 });
  const rods = [];
  for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const y of [0.45, 1.35]) {
    const g = new THREE.Group(); g.position.set(ax * 0.5, y, az * 0.5); g.rotation.y = Math.atan2(-az, ax); joint.add(g);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.4, 8), steel); rod.rotation.z = Math.PI / 2; rod.position.x = 1.2; g.add(rod);
    const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), glueMat); sl.rotation.z = Math.PI / 2; sl.position.x = 1.3; g.add(sl);
    rods.push({ g, ax, az, rest: [ax * 0.5, y, az * 0.5] }); g.visible = false;
  }
  const coatMat = new THREE.MeshStandardMaterial({ color: 0xf6efe0, roughness: 0.25, transparent: true, opacity: 0.9 });
  const coatA = new THREE.Mesh(new THREE.BoxGeometry(7.08, 1.88, 0.44), coatMat), coatB = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.88, 7.08), coatMat);
  [coatA, coatB].forEach(b => { b.position.y = 0.9; joint.add(b); b.visible = false; });
  const crew = [kit.person(scene, [J.x - 4.5, 0, J.z + 2.5]), kit.person(scene, [J.x + 3.5, 0, J.z + 4.2])];
  const uhOh = kit.bubble(scene, 'Uh oh…', [J.x - 4.5, 4.2, J.z + 2.5], 1.6); uhOh.visible = false;
  const lblHot = kit.label(scene, 'GLUE + HEAT', [J.x, 7.2, J.z], 2.2, { color: '#ffd27a' }); lblHot.visible = false;
  const oven = []; for (let k = 0; k < 12; k++) { const m = kit.box(scene, [0.3, 0.3, 0.3], 0xffb347, [0, 0, 0], { unique: true, emissive: 0xff8a1f, emissiveIntensity: 1.4 }); m.visible = false; oven.push(m); }

  // ---------------- lift shaft + rooftop walkway + mirador ----------------
  const [shTop] = field(SH.x, SH.z);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, shTop + 1.4, 20), kit.mat(0xd9d4cb)); shaft.position.set(SH.x, (shTop + 1.4) / 2, SH.z); shaft.castShadow = shaft.receiveShadow = true; scene.add(shaft);
  const cabin = new THREE.Group(); scene.add(cabin);
  kit.box(cabin, [2.4, 2.8, 2.4], 0, [0, 0, 0], { material: kit.mat(0xa9d6ea, { unique: true, transparent: true, opacity: 0.5, roughness: 0.1 }) });
  kit.box(cabin, [2.5, 0.2, 2.5], 0x5d6470, [0, 2.8, 0]); kit.box(cabin, [2.5, 0.2, 2.5], 0x5d6470, [0, 0, 0]);
  kit.person(cabin, [-0.5, 0.2, 0.2]); kit.person(cabin, [0.5, 0.2, -0.2]);
  const CAB = V3(SH.x, 0, SH.z + 2.9); cabin.position.copy(CAB);
  const keyXZ = [[-55, -10], [-44, 2], [-30, 12], [SH.x, SH.z], [-4, -10], [9, 1], [20, 10], [32, 1], [44, -8], [55, 3], [64, 12]];
  const curve = new THREE.CatmullRomCurve3(keyXZ.map(([x, z]) => V3(x, 0, z)));
  const rawPath = curve.getSpacedPoints(160);
  const hAt = (x, z) => { let m = -1e3; for (const [dx, dz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) m = Math.max(m, field(x + dx, z + dz)[0]); return m; };
  const path = rawPath.map(p => V3(p.x, hAt(p.x, p.z) + 0.5, p.z));
  for (let it = 0; it < 3; it++) for (let k = 1; k < path.length - 1; k++) path[k].y = Math.max(path[k].y, (path[k - 1].y + path[k + 1].y) / 2);
  const PL = pathLen(path);
  const deck = [], rails = [];
  for (let k = 0; k < path.length - 1; k++) {
    const a = path[k], b = path[k + 1], m = a.clone().add(b).multiplyScalar(0.5), dir = b.clone().sub(a), len = dir.length();
    const ry = Math.atan2(-dir.z, dir.x), side = V3(-dir.z, 0, dir.x).normalize();
    deck.push({ a, b, m, ry, len, side });
  }
  const deckMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), kit.mat(0xe9e6e0), deck.length * 3);
  deck.forEach((d, i) => {
    const q = new THREE.Quaternion().setFromUnitVectors(V3(1, 0, 0), d.b.clone().sub(d.a).normalize());
    _m.position.copy(d.m); _m.quaternion.copy(q); _m.scale.set(d.len + 0.05, 0.3, 2.6); _m.updateMatrix(); deckMesh.setMatrixAt(i * 3, _m.matrix);
    for (const s of [1, -1]) { _m.position.copy(d.m).addScaledVector(d.side, 1.3 * s).add(V3(0, 0.6, 0)); _m.scale.set(d.len + 0.05, 0.1, 0.1); _m.updateMatrix(); deckMesh.setMatrixAt(i * 3 + (s > 0 ? 1 : 2), _m.matrix); }
  });
  deckMesh.castShadow = true; deckMesh.receiveShadow = true; scene.add(deckMesh);
  const posts = []; deck.forEach((d, i) => { if (i % 2) return; for (const s of [1, -1]) { const p = d.a.clone().addScaledVector(d.side, 1.3 * s); posts.push({ p: [p.x, p.y, p.z], s: [0.08, 0.65, 0.08] }); } });
  const postGeo = new THREE.BoxGeometry(1, 1, 1); postGeo.translate(0, 0.5, 0);
  const postMesh = instBoxes(scene, kit.mat(0x9aa3ab), posts, false, postGeo);
  // mirador on the tallest parasol
  const P2 = PARA[2], [mTop] = field(P2.x, P2.z), MY = Math.max(mTop, path.reduce((m, p) => Math.max(m, p.y), 0)) + 0.35;
  const mir = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 0.4, 32), kit.mat(0xe9e6e0)); mir.position.set(P2.x, MY, P2.z); mir.castShadow = mir.receiveShadow = true; scene.add(mir);
  const mirRail = new THREE.Mesh(new THREE.TorusGeometry(7.4, 0.08, 6, 48), kit.mat(0x9aa3ab)); mirRail.rotation.x = Math.PI / 2; mirRail.position.set(P2.x, MY + 1.1, P2.z); scene.add(mirRail);
  const roofWalkers = []; for (let n = 0; n < 26; n++) roofWalkers.push({ p: kit.person(scene), d0: (n / 26) * PL, v: (n % 3 ? 1 : -1) * (1.1 + (n % 4) * 0.2), off: (n % 2 ? 0.55 : -0.55) });
  const sideAt = d => { const a = alongPath(path, d), b = alongPath(path, d + 0.5); return V3(-(b.z - a.z), 0, b.x - a.x).normalize(); };
  const lbl250 = kit.label(scene, '250 m', [0, 0, 0], 3.4); lbl250.visible = false;
  const mirPeople = []; for (let n = 0; n < 8; n++) { const a = n / 8 * 6.28; mirPeople.push(kit.person(scene, [P2.x + Math.cos(a) * 6, MY + 0.2, P2.z + Math.sin(a) * 6])); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const gusD0 = PL * 0.37, gusD1 = gusD0 + 4.2;      // walks this stretch of the path toward the mirador
  const canFly = kit.bubble(scene, 'Wait… I can fly!', [0, 0, 0], 1.5); canFly.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); nextB.visible = false;

  // ---------------- market under the canopy (S18) ----------------
  const stalls = [], mR = rng(18);
  for (let x = -66; x <= 72; x += 6.5) for (let z = -28; z <= 30; z += 7.5) {
    const [tp, bt] = field(x, z); if (tp - bt < 0.3 || bt < 7 || Math.hypot(x - SH.x, z - SH.z) < 5) continue;
    if (mR() < 0.25) continue;
    const s = stall(kit, scene, [x + (mR() - 0.5) * 1.5, z], stalls.length); s.rotation.y = mR() < 0.5 ? 0 : Math.PI; s.visible = false;
    stalls.push({ g: s, d: Math.hypot(x + 62, z - 34) });
  }
  const shoppers = [];
  for (let n = 0; n < 130; n++) { let x, z; do { x = -70 + mR() * 145; z = -30 + mR() * 62; } while (field(x, z)[1] < 5 && field(x, z)[0] > field(x, z)[1]);
    shoppers.push({ p: kit.person(scene, [x, 0, z]), x, z, a: mR() * 6.28, v: 0.8 + mR() * 0.7 }); }
  shoppers.forEach(s => (s.p.visible = false));

  // ---------------- titles ----------------
  const title = kit.label(scene, 'METROPOL PARASOL', [6, 52, 0], 14);
  const sub = kit.label(scene, 'Seville · 2011', [6, 32, 0], 8);
  hidden(title, sub);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  let blobKey = '';
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    focusSun(t < T0(1) ? 0 : t >= T0(13) && t < T0(14) + 2 ? 70 : 0, t < T0(1) ? -120 : t >= T0(13) && t < T0(14) + 2 ? -30 : 0);

    // --- dig (S1), ruins (S3), museum (S4), lid (S5+) ---
    const dig = prog(t, T0(1) + 0.1, D(1) * 0.55, ease.inOut);
    const lidOn = t >= T0(5);
    lid.visible = lidOn;
    pitFloor.position.y = -PIT.d * dig + 0.01; floorMat.color.setHex(dig > 0.02 ? dirt : 0xeadfc8);
    pitFloor.visible = !lidOn;
    ruins.visible = !lidOn && t >= T0(3);
    const rise = prog(t, T0(3) + 0.2, 1.4, ease.out);
    ruinWalls.scale.y = Math.max(0.01, rise); tanks.scale.y = Math.max(0.01, prog(t, T0(3) + 1.6, 0.8, ease.back));
    dirtCover.position.y = 0.3 - 1.5 * rise; dirtCover.visible = rise < 0.99;
    exc.g.visible = t < T0(4);
    const cyc = t < T0(2) ? (t - T0(1)) * 0.55 : 0.25 + Math.sin((t - T0(2)) * 30) * 0.02 * (t < T0(3) ? 1 : 0);
    exc.pose(((cyc % 1) + 1) % 1); exc.upper.rotation.y = t < T0(2) ? Math.sin(t * 1.3) * 0.25 : 0;
    exc.g.position.y = t >= T0(2) && t < T0(3) ? Math.abs(Math.sin(t * 40)) * 0.08 : 0;
    dumpTruck.visible = t < T0(4); dumpTruck.position.x = 10 + 8 * Math.sin(t * 0.6);
    // ghost market box rises in the second half of S1, vanishes on "Small problem"
    marketBox.visible = t >= T0(1) + D(1) * 0.5 && t < T0(2) + 0.35;
    marketBox.scale.y = Math.max(0.01, prog(t, T0(1) + D(1) * 0.5, 1.0, ease.back) * (1 - prog(t, T0(2), 0.35)));
    vis(lblMarket, t, T0(1) + D(1) * 0.5 + 0.4, T0(2)); if (lblMarket.visible) pop(lblMarket, t, T0(1) + D(1) * 0.5 + 0.4);
    const bk = new THREE.Vector3(); exc.bucket.getWorldPosition(bk);
    clank.position.set(bk.x - 1.8, bk.y + 3.2, bk.z); vis(clank, t, T0(2) + 0.05, T0(3)); if (clank.visible) pop(clank, t, T0(2) + 0.05, 0.3);
    dust.forEach((m, k) => { const u = (t - T0(2) - k * 0.05) / 0.9; m.visible = u > 0 && u < 1 && t < T0(3) + 0.5; if (m.visible) { const a = k * 2.4; m.position.set(bk.x + Math.cos(a) * u * 3, bk.y + u * 2.5, bk.z + Math.sin(a) * u * 3); m.scale.setScalar(0.6 + u); } });
    vis(lblRuins, t, T0(3) + 1.2, T0(4)); if (lblRuins.visible) pop(lblRuins, t, T0(3) + 1.2);
    museum.visible = !lidOn && t >= T0(4);
    museum.scale.x = Math.max(0.01, prog(t, T0(4) + 0.1, 1.0, ease.out)); museum.position.x = pcx * (1 - museum.scale.x);
    visitors.forEach(v => { const L = pitW - 4; v.p.position.x = PIT.x0 + 2 + (((v.x0 + v.v * (t - T0(4))) % L) + L) % L; v.p.visible = t >= T0(4) + 0.8; });
    vis(lblMuseum, t, T0(4) + 1.0, T0(5)); if (lblMuseum.visible) pop(lblMuseum, t, T0(4) + 1.0);

    // --- plaza people; heat beat (S5) ---
    const heat = t >= T0(5) && t < T0(6) ? 1 : 0;
    plazaPeople.forEach((q, n) => {
      const sp = heat ? 3.4 : q.v, d = t * sp;
      q.p.position.set(wrapX(q.x + Math.cos(q.a) * d), Math.abs(Math.sin(t * (heat ? 14 : 8) + n)) * 0.1, wrapZ(q.z + Math.sin(q.a) * d));
      q.p.visible = t < T0(9) || t >= T0(18);
    });
    paveMat.emissive.setHex(0xff5a1a); paveMat.emissiveIntensity = heat ? 0.12 + 0.08 * Math.sin(t * 6) : 0;
    thermo.visible = heat === 1; mercury.scale.y = 0.5 + 8 * prog(t, T0(5) + 0.3, 2.2, ease.out); mercury.position.y = 1.6;
    vis(lbl40, t, T0(5) + 1.6, T0(6)); if (lbl40.visible) pop(lbl40, t, T0(5) + 1.6);
    tooHot.position.copy(hotGuy.p.position).add(V3(0.4, 2.3, 0)); vis(tooHot, t, T0(5) + 2.8, T0(6)); if (tooHot.visible) pop(tooHot, t, T0(5) + 2.8);

    // --- canopy state ---
    const gArr = PARA.map((p, i) => prog(t, T0(6) + 0.35 + i * 0.62, 1.7, ease.back));
    const growing = t >= T0(6) && t < T0(8);
    const wob = t >= T0(9) && t < T0(10) ? 1.4 * (1 - prog(t, T1(9) - 0.2, 0.4)) : 0;
    const cutX = t >= T0(11) ? lerp(-82, 86, prog(t, T0(11) + 0.15, D(11) - 0.4, ease.inOut)) : -1e9;
    const blobOn = t >= T0(6) && t < T1(11);
    BL.mesh.visible = blobOn;
    if (blobOn) {
      const key = growing ? 'g' + t.toFixed(3) : wob ? 'w' + t.toFixed(3) : 'c' + cutX.toFixed(2);
      if (key !== blobKey) { blobKey = key; BL.update(growing ? gArr : null, { cutX, wobble: wob, t }); }
    }
    waf.visible = t >= T0(11);
    if (t >= T0(11) && t < T0(12)) setWaffle(t, 'count', cutX);
    else if (t >= T0(12) && t < T0(13)) { const e = Math.sin(clamp((t - T0(12) - 0.1) / (D(12) + 0.1)) * Math.PI); setWaffle(t, 'explode', e); }
    else if (t >= T0(13) && t < T0(14) + 1.6) setWaffle(t, 'count', 1e9);
    else if (t >= T0(14) + 1.6 && t < T0(15)) setWaffle(t, 'coat', lerp(-82, 88, prog(t, T0(14) + 1.6, T1(14) - T0(14) - 1.8, ease.inOut)));
    else if (t >= T0(15)) setWaffle(t, 'final', 0);
    blade.visible = t >= T0(11) && cutX < 85 && t < T0(12); blade.position.set(cutX + 0.8, 19, 0);
    lbl15.position.set(-60, 30, -30); vis(lbl15, t, T0(11) + 1.3, T0(12)); if (lbl15.visible) pop(lbl15, t, T0(11) + 1.3);
    vis(cnt, t, T0(12) + 0.1, T0(13)); if (cnt.visible) { pop(cnt, t, T0(12) + 0.1); cnt.userData.set(Math.round(3400 * prog(t, T0(12) + 0.2, D(12) * 0.75, ease.out)).toLocaleString('en-US')); }
    // dimensions (S8)
    const dk = prog(t, T0(8) + 0.2, 1.4, ease.out), dk2 = prog(t, T0(8) + 1.9, 1.2, ease.out);
    kit.growRod(dimL, t >= T0(8) && t < T0(8) + 2.2 ? dk : 0); kit.growRod(dimW, t >= T0(8) && t < T0(9) ? dk2 : 0);
    vis(lbl150, t, T0(8) + 0.6, T0(8) + 2.2); if (lbl150.visible) pop(lbl150, t, T0(8) + 0.6);
    vis(lbl70, t, T0(8) + 2.3, T0(9)); if (lbl70.visible) pop(lbl70, t, T0(8) + 2.3);
    vis(warn, t, T0(9) + 0.3, T0(10) + 0.3); if (warn.visible) { pop(warn, t, T0(9) + 0.3); warn.position.y = 28 + Math.sin(t * 8) * 0.5; }
    blobWorkers.forEach((p, k) => (p.visible = t >= T0(9) && t < T0(12)));
    howBubble.position.set(-62, 2.4, -40); vis(howBubble, t, T0(9) + 0.9, T0(10) + 0.4); if (howBubble.visible) pop(howBubble, t, T0(9) + 0.9);

    // --- joint (S13-S14) ---
    const jOn = t >= T0(13) - 0.1 && t < T0(15);
    joint.visible = jOn; crew.forEach(p => (p.visible = jOn));
    const xr = jOn ? prog(t, T0(13) + 0.3, 0.6) * (1 - prog(t, T0(14) + 2.2, 0.6)) : 0;
    beamMat.opacity = 1 - 0.72 * xr; beamMat.depthWrite = xr < 0.5;
    const hot = prog(t, T0(13) + 1.2, 1.4) * (1 - prog(t, T0(14) + 0.2, 0.3));
    const bake = t >= T0(14) && t < T0(14) + 1.8 ? Math.sin(prog(t, T0(14), 1.8, ease.linear) * Math.PI) : 0;
    glueMat.emissiveIntensity = hot * (0.6 + 0.4 * Math.sin(t * 14)) + bake * 0.9;
    glueMat.emissive.setHex(bake > 0 ? 0xff9a2a : 0xff2a10);
    glueMat.color.setHex(t >= T0(14) + 1.0 ? 0x6f8fb0 : hot > 0.3 ? 0xe8402f : 0xf2c14e);
    rods.forEach((r, k) => { r.g.visible = xr > 0.2; const slip = hot * (0.25 + 0.12 * Math.sin(t * 11 + k)); r.g.position.set(r.rest[0] + r.ax * slip, r.rest[1], r.rest[2] + r.az * slip); });
    vis(lblHot, t, T0(13) + 1.4, T0(14)); if (lblHot.visible) pop(lblHot, t, T0(13) + 1.4);
    vis(uhOh, t, T0(13) + 2.3, T0(14)); if (uhOh.visible) pop(uhOh, t, T0(13) + 2.3);
    oven.forEach((m, k) => { const u = ((t - T0(14)) * 0.9 + k / 12) % 1; m.visible = bake > 0.05; m.position.set(J.x + Math.cos(k * 2.1) * (1.5 + u * 2), J.y + 0.5 + u * 3.5, J.z + Math.sin(k * 2.1) * (1.5 + u * 2)); m.scale.setScalar(1 - u); });
    const ck = prog(t, T0(14) + 2.0, 1.0, ease.out);
    [coatA, coatB].forEach(c => { c.visible = jOn && ck > 0.01; c.scale.set(c === coatA ? Math.max(0.01, ck) : 1, 1, c === coatB ? Math.max(0.01, ck) : 1); });

    // --- lift + walkway (S15-S16) ---
    [shaft, cabin, deckMesh, postMesh, mir, mirRail].forEach(o => (o.visible = t >= T0(15) - 0.05)); cabin.visible = t >= T0(15) - 0.05 && t < T0(17);
    const lift = prog(t, T0(15), 2.4, ease.cruise);
    cabin.position.set(CAB.x, t < T0(15) ? 0 : lift * (shTop + 0.2), CAB.z);
    roofWalkers.forEach(w => { const d = ((w.d0 + w.v * t) % PL + PL) % PL, p = alongPath(path, d); p.addScaledVector(sideAt(d), w.off); w.p.position.set(p.x, p.y + 0.15 + Math.abs(Math.sin(t * 8 + w.d0)) * 0.06, p.z); w.p.visible = t >= T0(15); });
    mirPeople.forEach(p => (p.visible = t >= T0(15)));
    const l250 = alongPath(path, lerp(PL * 0.33, PL * 0.75, prog(t, T0(16) + 1.4, T1(16) - T0(16) - 1.2, ease.inOut)) + 16); lbl250.position.set(l250.x, l250.y + 4.5, l250.z);
    vis(lbl250, t, T0(16) + 1.6, T0(17)); if (lbl250.visible) pop(lbl250, t, T0(16) + 1.6);

    // --- Gus (S17, S20) ---
    let gOn = false;
    const tStop = T0(17) + 2.0, tFly = T0(17) + 2.75;
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      const d = lerp(gusD0, gusD1, clamp((t - T0(17)) / (tStop - T0(17)))), p = alongPath(path, d), q = alongPath(path, d + 0.5);
      const fly = prog(t, tFly, 1.6, ease.in);
      gus.position.set(p.x + fly * 6, p.y + 0.15 + (t < tStop ? Math.abs(Math.sin(t * 16)) * 0.12 : 0) + fly * 14, p.z + fly * 4);
      gus.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x) + (t < tStop ? Math.sin(t * 16) * 0.12 : 0);
      gus.userData.flap(t, t >= tFly);
      canFly.position.set(p.x + 0.4, p.y + 2.2, p.z); vis(canFly, t, tStop, tFly + 0.5); if (canFly.visible) pop(canFly, t, tStop);
    } else canFly.visible = false;
    if (t >= T0(19) + 1.2) {
      gOn = true; const k = prog(t, T0(19) + 1.2, 1.8, ease.out), ang = 0.5;
      const tx = P2.x + Math.cos(ang) * 7.4, tz = P2.z + Math.sin(ang) * 7.4;
      gus.position.set(tx + lerp(26, 0, k), MY + 1.15 + lerp(16, 0, k), tz + lerp(22, 0, k)); gus.rotation.y = -0.6 + Math.sin(t * 2) * 0.12 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      nextB.position.set(tx + 0.3, MY + 3.0, tz); vis(nextB, t, T0(20) + 0.5, 1e9); if (nextB.visible) pop(nextB, t, T0(20) + 0.5);
    }
    gus.visible = gOn;

    // --- market (S18+) ---
    stalls.forEach(s => { const t0 = T0(18) + 0.1 + s.d * 0.025; s.g.visible = t >= t0; if (s.g.visible) kit.popScale(s.g, prog(t, t0, 0.45, ease.back)); });
    shoppers.forEach((s, n) => { const t0 = T0(18) + 0.3 + (n % 20) * 0.08; s.p.visible = t >= t0; if (!s.p.visible) return; const d = (t - T0(18)) * s.v; s.p.position.set(s.x + Math.cos(s.a) * d, Math.abs(Math.sin(t * 8 + n)) * 0.08, s.z + Math.sin(s.a) * d); });

    // --- titles ---
    vis(title, t, T0(19) + 0.6, T0(20) + 0.3); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20) + 0.3); if (sub.visible) pop(sub, t, T0(19) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const pAt = d => alongPath(path, d);
  const gusPos = t => { const d = lerp(gusD0, gusD1, clamp((t - T0(17)) / 2.0)); return pAt(d); };
  dir
    // S0 hook: fast low run down the main street into the empty plaza
    .add({ t0: 0, from: { pos: [1.5, 3.2, -250], look: [0, 4, -170] }, to: { pos: [0, 10, -82], look: [-8, 2, 0] }, ease: ease.linear, push: 0, drift: 0.05 })
    // S1 dig + ghost market box
    .add({ t0: T0(1), from: { pos: [16, 7, 42], look: [-6, -2, 10] }, to: { pos: [-26, 17, 46], look: [-8, 2, 0] }, drift: 0.2 })
    // S2 close on the bucket
    .add({ t0: T0(2), from: { pos: [8, 4, 30], look: [-6, 0, 16] }, to: { pos: [3, 2.5, 24], look: [-6, -1, 16] }, push: 0.05, drift: 0.1 })
    // S3 drop into the pit over the ruins
    .add({ t0: T0(3), from: { pos: [24, 10, 26], look: [-4, -7, -4] }, to: { pos: [-2, -1.5, 18], look: [-16, -7, -8] }, drift: 0.2 })
    // S4 along the museum walkway
    .add({ t0: T0(4), from: { pos: [PIT.x1 + 2, -1.6, 5], look: [PIT.x0, -4, -2] }, to: { pos: [-14, -1.4, 6.5], look: [-30, -5, -4] }, push: 0, drift: 0.1 })
    // S5 heat on the plaza
    .add({ t0: T0(5), from: { pos: [20, 2.6, 50], look: [-4, 4, 36] }, to: { pos: [-1, 3.4, 44], look: [-8, 7, 33] }, drift: 0.45 })
    // S6-S7 parasols grow (low wide, rising)
    .add({ t0: T0(6), from: { pos: [46, 3, 50], look: [10, 9, 4] }, to: { pos: [-44, 6, 54], look: [-30, 13, 2] }, ease: ease.linear, drift: 0.1, push: 0 })
    // S8 orbit with dimensions
    .add({ t0: T0(8), orbit: { center: [2, 0, 0], radius: 150, radius2: 120, height: 66, height2: 50, a0: 3.5, a1: 2.75, lookY: 10 }, push: 0 })
    // S9 wobbling blob from below, by the worried workers
    .add({ t0: T0(9), from: { pos: [-74, 3, -58], look: [-40, 12, -10] }, to: { pos: [-64, 2.5, -50], look: [-30, 16, -6] }, push: 0.05, drift: 0.2 })
    // S10-S11 the slicing blade along the canopy
    .follow(T0(10), (t, u) => {
      const cx = t < T0(11) + 0.15 ? lerp(-96, -88, u * 3) : lerp(-82, 86, prog(t, T0(11) + 0.15, D(11) - 0.4, ease.inOut));
      return { pos: [cx - 16, 19, 46], look: [cx + 5, 14, 4] };
    })
    // S12 exploded pieces + counter
    .add({ t0: T0(12), orbit: { center: [2, 0, 0], radius: 120, radius2: 100, height: 46, height2: 40, a0: 0.35, a1: -0.25, lookY: 20 }, push: 0 })
    // S13-S14 the joint, then pull back to the canopy being coated
    .add({ t0: T0(13), from: { pos: [J.x + 6.5, J.y + 3.4, J.z + 6.5], look: [J.x, J.y + 0.8, J.z] }, to: { pos: [J.x + 3.6, J.y + 2.4, J.z + 4.2], look: [J.x, J.y + 0.8, J.z] }, push: 0, drift: 0.5 })
    .add({ t0: T0(14), from: { pos: [J.x + 4.5, J.y + 3, J.z + 4.5], look: [J.x, J.y + 1, J.z] }, to: { pos: [J.x + 38, 34, J.z - 38], look: [10, 14, 0] }, ease: ease.cruise, push: 0, drift: 0.25 })
    // S15-S16 ride the lift up, then along the roof walkway
    .follow(T0(15), (t, u) => {
      const k = prog(t, T0(15), 2.4, ease.cruise), cy = k * (shTop + 0.2), ca = 0.9 + clamp((t - T0(15)) / (T0(16) + 1.4 - T0(15))) * 1.6;
      if (t < T0(16) + 1.4) return { pos: [SH.x + Math.cos(ca) * 6.8, cy + 1.0, SH.z + Math.sin(ca) * 6.8], look: [CAB.x, cy + 3.5, CAB.z] };
      const s = prog(t, T0(16) + 1.4, T1(16) - T0(16) - 1.2, ease.inOut), d = lerp(PL * 0.33, PL * 0.75, s), p = pAt(d), q = pAt(d + 10);
      const w = clamp((t - T0(16) - 1.4) / 0.7);
      const from = [SH.x + Math.cos(2.5) * 6.8, shTop + 1.2, SH.z + Math.sin(2.5) * 6.8], to = [p.x - 6, p.y + 5, p.z + 9];
      return { pos: from.map((v, i) => lerp(v, to[i], ease.inOut(w))), look: [lerp(CAB.x, q.x, ease.inOut(w)), lerp(shTop + 3.7, q.y + 1, ease.inOut(w)), lerp(CAB.z, q.z, ease.inOut(w))] };
    })
    // S17 Gus walks, then flies
    .follow(T0(17), (t, u) => {
      const g = gus.position.clone();
      const a = 0.9 + u * 0.9, r = 5.2 + u * 3.5;
      return { pos: [g.x + Math.cos(a) * r, g.y + 1.8 + u * 2.5, g.z + Math.sin(a) * r], look: [g.x, g.y + 0.7, g.z] };
    })
    // S18 market under the canopy
    .add({ t0: T0(18), from: { pos: [-62, 2.4, 34], look: [-20, 5, 0] }, to: { pos: [-14, 3.0, 30], look: [24, 6, -4] }, ease: ease.linear, push: 0, drift: 0.15 })
    // S19-S20 golden-hour hero, ends on Gus at the mirador
    .follow(T0(19), (t, u) => {
      const ang = 0.5, gx = P2.x + Math.cos(ang) * 7.4, gz = P2.z + Math.sin(ang) * 7.4;
      const a0 = 0.9 + u * 0.7, wide = [6 + Math.sin(a0) * 118, 34 - u * 4, Math.cos(a0) * 118];
      const ca = 0.83 + (t - T0(20)) * 0.25, close = [gx + Math.cos(ca) * 8.8, MY + 3.2, gz + Math.sin(ca) * 8.8];
      const k = ease.inOut(prog(t, T0(20) - 0.6, 1.9, ease.linear));
      const look = [lerp(6, gx, k), lerp(18, MY + 1.3, k), lerp(0, gz, k)];
      return { pos: wide.map((v, i) => lerp(v, close[i], k)), look };
    });
  // punches on punchlines and numbers
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(6), T0(10), at(/^40/), at(/^150/), at(/^70/), at(/^3/), at(/^250/), T0(15), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + D(1) * 0.5 + 0.4, T0(3) + 1.2, T0(4) + 1.0, T0(5) + 1.6, T0(5) + 2.8, T0(8) + 0.6, T0(8) + 2.3, T0(11) + 1.3, T0(13) + 1.4, T0(16) + 1.6, T0(17) + 2.0, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.05, type: 'thud' }, { t: T0(9) + 0.3, type: 'thud' }, { t: T0(12) + 0.2, type: 'ding' }, { t: T0(14) + 2.0, type: 'ding' }, { t: T0(15) + 2.4, type: 'ding' });

  console.error(`metropol: ${NW} waffle panels, ${stalls.length} stalls, path ${PL.toFixed(0)} m, cells ${cells.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
