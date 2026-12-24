// Kuwait Towers — scene + shot list. One block of actions per script sentence (T0(i) = start of sentence i).
import { withFollow, palms, needle, mushroom, discSkin, tanker, dhow, tileTex, nightTex, beam } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  renderer.localClippingEnabled = true;
  scene.fog.near = 500; scene.fog.far = 1700;
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- world: Gulf, coast, cape, city, desert ----------------
  kit.water(scene, [7000, 7000], [0, -0.6, 1000]);
  kit.plane(scene, [5000, 2600], P.ground, [0, 0, -1310]);                      // land (z < -10)
  kit.box(scene, [5000, 1.6, 2], 0xcfc6b4, [0, -1.0, -10]);                    // sea wall
  const cape = new THREE.Mesh(new THREE.CylinderGeometry(74, 78, 1.6, 56), kit.mat(0xe3d9c4)); cape.position.set(0, -0.8, 45); cape.receiveShadow = true; scene.add(cape);
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(52, 52, 0.3, 48), kit.mat(P.grass)); lawn.position.set(0, 0.05, 52); lawn.receiveShadow = true; scene.add(lawn);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(20, 20, 0.4, 32), kit.mat(0xefe8da)); plaza.position.set(-2, 0.1, 40); plaza.receiveShadow = true; scene.add(plaza);
  // corniche road + lanes
  kit.box(scene, [5000, 0.1, 13], 0x5d6168, [0, 0, -24]);
  for (let x = -1200; x < 1200; x += 14) kit.box(scene, [6, 0.12, 0.35], 0xf2f2f2, [x, 0, -24]);
  // desert dunes beyond the city
  const rD = rng(21);
  for (let n = 0; n < 40; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 8), kit.mat(0xdcc79e)); d.scale.set(60 + rD() * 90, 10 + rD() * 16, 40 + rD() * 60); d.position.set(-1400 + rD() * 2800, -4, -760 - rD() * 900); d.receiveShadow = true; scene.add(d); }
  // city (cleared around the mushroom groups and the mosque)
  const GROUPS = [[-470, -250, 7], [-210, -430, 6], [60, -310, 6], [330, -220, 6], [540, -480, 6]];
  const city = kit.city(scene, [-760, -660, 760, -140], { seed: 9, minH: 6, maxH: 58, cell: 26, fill: 0.72 });
  city.children.slice().forEach(b => { if (GROUPS.some(([x, z]) => Math.hypot(b.position.x - x, b.position.z - z) < 48)) city.remove(b); });
  // palms along the corniche and on the cape
  const pl = [], rP = rng(4);
  for (let x = -700; x < 700; x += 16) if (Math.abs(x) > 70) pl.push([x, -14, 7 + rP() * 3, rP() * 6]);
  for (let n = 0; n < 26; n++) { const a = n / 26 * Math.PI * 2; pl.push([Math.cos(a) * 62, 45 + Math.sin(a) * 62, 7 + rP() * 3, rP() * 6]); }
  for (let x = -700; x < 700; x += 22) pl.push([x, -36, 6 + rP() * 3, rP() * 6]);
  palms(scene, kit, pl);
  // street lamps (glow at night)
  const lampMat = kit.mat(0xfff4c8, { unique: true, emissive: 0xffd27a, emissiveIntensity: 0 });
  for (let x = -600; x < 600; x += 24) { if (Math.abs(x + 8) < 60) continue; kit.box(scene, [0.3, 8, 0.3], 0x555b61, [x + 8, 0, -17]); kit.box(scene, [1.2, 0.6, 1.2], 0, [x + 8, 8, -17], { material: lampMat }); }

  // traffic on the corniche + tankers
  const traffic = [];
  for (let n = 0; n < 40; n++) {
    const dirn = n % 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0.05, -24 + (dirn > 0 ? 3 : -3)], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI);
    traffic.push({ o: c, x0: n * 61, v: dirn * (14 + (n % 5) * 2) });
  }
  const tankers = [];
  for (let n = 0; n < 6; n++) { const tk = tanker(scene, kit, n % 2 ? 0xf4f1ea : 0x9fc4dd); tk.position.set(0, 0.05, -24 + (n % 2 ? 3 : -3)); tk.rotation.y = n % 2 ? 0 : Math.PI; tankers.push({ o: tk, x0: n * 37, v: (n % 2 ? 1 : -1) * 13 }); }
  on(t => {
    traffic.forEach(c => { c.o.position.x = -700 + (((c.x0 + c.v * t) % 1400) + 1400) % 1400; });
    tankers.forEach(c => { c.o.position.x = -430 + (((c.x0 + c.v * t) % 330) + 330) % 330; });
  });
  // dhows on the Gulf
  const boats = [];
  for (let n = 0; n < 8; n++) { const b = dhow(scene, kit); boats.push({ o: b, z: [150, 210, 260, 320, 120, 380, 180, 240][n], v: [5, -4, 6, -5, 4, 7, -6, 5][n], x0: n * 140 }); }
  on(t => boats.forEach(b => { const x = -500 + (((b.x0 + b.v * t) % 1000) + 1000) % 1000; b.o.position.set(x, 0, b.z); b.o.rotation.y = b.v > 0 ? 0 : Math.PI; b.o.rotation.z = Math.sin(t * 1.3 + b.x0) * 0.04; }));

  // ---------------- desalination plant (hook) ----------------
  const PX = -330, plant = new THREE.Group(); scene.add(plant); plant.position.set(PX, 0, -70);
  kit.box(plant, [70, 14, 26], 0xd8d2c6, [0, 0, -6]);
  kit.box(plant, [70, 2, 27], 0x9aa1a8, [0, 14, -6]);
  for (let x = -30; x <= 30; x += 6) kit.box(plant, [3.2, 4, 0.2], 0x6d8ea8, [x, 6, 7.05]);
  const stacks = [];
  for (const x of [-24, -8, 8, 24]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.2, 40, 14), kit.mat(0xe9e5dc)); s.position.set(x, 20, -12); s.castShadow = true; plant.add(s); kit.box(plant, [4.6, 2, 4.6], 0xe8402f, [x, 33, -12]); stacks.push(x); }
  for (const [x, z] of [[46, -4], [60, -4], [46, 12], [60, 12]]) { const tnk = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 9, 24), kit.mat(0xc9d4dc)); tnk.position.set(x, 4.5, z); tnk.castShadow = true; plant.add(tnk); }
  // intake pier out to sea + pipeline to the city
  kit.box(scene, [3, 1, 90], 0x8d9399, [PX - 20, 0, 20]);
  const pipeMat = kit.mat(0x8fb8d6, { unique: true, metalness: 0.3, roughness: 0.4 });
  const pipeA = kit.rod(scene, [PX + 35, 1.6, -52], [60, 1.6, -52], 1.0, 0, { material: pipeMat });
  const pipeB = kit.rod(scene, [PX + 35, 3.4, -52], [PX + 35, 3.4, -150], 1.0, 0, { material: pipeMat });
  for (let x = PX + 40; x < 60; x += 12) kit.box(scene, [0.5, 1.4, 2.4], 0x6b7178, [x, 0, -52]);
  const pulses = [], pulseMat = kit.mat(0x4fc3ff, { unique: true, emissive: 0x2aa8ff, emissiveIntensity: 1.2 });
  for (let n = 0; n < 26; n++) { const m = kit.box(scene, [3, 2.3, 2.3], 0, [0, 0.45, -52], { material: pulseMat }); m.castShadow = false; pulses.push(m); }
  const smoke = [];
  for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), kit.mat(0xf4f4f4, { unique: true, transparent: true, opacity: 0.8 })); m.castShadow = false; scene.add(m); smoke.push({ m, k: n % 4, ph: n / 24 }); }
  on(t => {
    pulses.forEach((m, n) => { const u = ((t * 0.12 + n / pulses.length) % 1); m.position.x = lerp(PX + 36, 58, u); });
    smoke.forEach(s => { const u = (t * 0.35 + s.ph * 4) % 1; s.m.position.set(PX + stacks[s.k] + u * 10, 41 + u * 22, -82 + u * 4); s.m.scale.setScalar(0.6 + u * 1.8); s.m.material.opacity = 0.85 * (1 - u); });
  });
  const lblRivers = kit.label(scene, 'NO RIVERS', [PX + 20, 26, -40], 6); lblRivers.visible = false;

  // ---------------- 31 mushroom towers ----------------
  const mush = [];
  GROUPS.forEach(([gx, gz, n], gi) => { for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + gi; const m = mushroom(scene, kit, 34 + ((k * 7 + gi) % 4) * 3); m.position.set(gx + Math.cos(a) * 24, 0, gz + Math.sin(a) * 24); mush.push(m); m.visible = false; } });
  const capeMush = mushroom(scene, kit, 40); capeMush.position.set(0, 0, 50); capeMush.visible = false;
  const lbl31 = kit.label(scene, '31 TOWERS', [40, 95, -330], 32); lbl31.visible = false;

  // ---------------- crowd on the cape + the Emir ----------------
  const crowd = kit.crowd(scene, 46, [-26, -6, 26, 14], 0, 3);
  const emir = kit.person(scene, [5, 0, 6], 1.05);
  const robe = kit.mat(0xfafafa); emir.traverse(o => { if (o.isMesh) o.material = robe; });
  const bubNo = kit.bubble(scene, 'Not a mushroom!', [5, 2.6, 6], 1.5); bubNo.visible = false;

  // ---------------- design studio (10 models) ----------------
  const SX = -2200, studio = new THREE.Group(); studio.position.set(SX, 0, 0); scene.add(studio);
  kit.box(studio, [90, 0.3, 90], 0xe8e2d6, [0, -0.3, 0]);
  kit.box(studio, [40, 9, 0.5], 0xf4f1ea, [0, 0, -9]);
  for (let x = -16; x <= 16; x += 8) kit.box(studio, [5.5, 4, 0.2], 0x8fb8d6, [x, 3, -8.7]);
  kit.box(studio, [15, 0.12, 6], 0x8a6a4a, [0, 1.0, 0]);
  for (const [x, z] of [[-7, -2.6], [7, -2.6], [-7, 2.6], [7, 2.6]]) kit.box(studio, [0.2, 1, 0.2], 0x5a4632, [x, 0, z]);
  const archs = []; for (const [x, z] of [[-8.4, 0.5], [8.5, -0.4], [-3, -4], [3.5, -4.2]]) archs.push(kit.person(studio, [x, 0, z], 1.05));
  const MM = (g, c, o = {}) => kit.mat(c, o);
  const models = [];
  const kinds = ['box', 'cyl', 'pyr', 'mush', 'cone', 'stack', 'arch', 'win', 'dome', 'twin'];
  kinds.forEach((kd, n) => {
    const g = new THREE.Group(); const col = n % 5, row = Math.floor(n / 5);
    g.position.set((col - 2) * 2.7, 1.12, row ? 1.4 : -1.4); studio.add(g);
    kit.box(g, [1.6, 0.08, 1.6], 0xf4f1ea, [0, 0, 0]);
    const c = 0xe9e2d4;
    if (kd === 'box') kit.box(g, [0.8, 2.2, 0.8], c, [0, 0.08, 0]);
    if (kd === 'cyl') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.0, 16), MM(g, c)); m.position.y = 1.08; g.add(m); }
    if (kd === 'pyr') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.8, 4), MM(g, c)); m.position.y = 0.98; g.add(m); }
    if (kd === 'mush') { const m = mushroom(g, kit, 40); m.scale.setScalar(0.05); }
    if (kd === 'cone') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.4, 16), MM(g, c)); m.position.y = 1.28; g.add(m); }
    if (kd === 'stack') for (let k = 0; k < 4; k++) { const b = kit.box(g, [0.9 - k * 0.15, 0.45, 0.9 - k * 0.15], c, [0, 0.08 + k * 0.45, 0]); b.rotation.y = k * 0.3; }
    if (kd === 'arch') { kit.box(g, [0.25, 1.6, 0.25], c, [-0.5, 0.08, 0]); kit.box(g, [0.25, 1.6, 0.25], c, [0.5, 0.08, 0]); kit.box(g, [1.25, 0.25, 0.25], c, [0, 1.68, 0]); }
    if (kd === 'dome') { const m = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), MM(g, 0x3f7fc0)); m.position.y = 0.08; g.add(m); }
    if (kd === 'twin') { kit.box(g, [0.35, 2.2, 0.35], c, [-0.3, 0.08, 0]); kit.box(g, [0.35, 2.0, 0.35], c, [0.3, 0.08, 0]); }
    if (kd === 'win') {
      const glow = kit.mat(0x4f8fd6, { unique: true, emissive: 0x4fc3ff, emissiveIntensity: 0 }); g.userData.glow = glow;
      for (const [x, z, h, bs] of [[0, 0, 2.6, [[1.1, 0.32], [1.6, 0.2]]], [-0.45, -0.25, 2.1, [[1.25, 0.28]]], [0.45, -0.2, 1.6, []]]) {
        needle(g, kit, h, 0.07, 0.015, 0xf1ede4).position.set(x, 0.08, z);
        bs.forEach(([y, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), glow); s.position.set(x, 0.08 + y, z); s.castShadow = true; g.add(s); });
      }
    }
    models.push({ g, kd, keep: ['mush', 'win', 'dome'].includes(kd) });
  });
  const winModel = models.find(m => m.kd === 'win');
  const lbl10 = kit.label(scene, '10 DESIGNS', [SX, 4.6, -1], 1.0); lbl10.visible = false;
  const lbl3 = kit.label(scene, 'TOP 3', [SX, 4.6, -1], 1.0); lbl3.visible = false;

  // ---------------- the towers ----------------
  const A = V3(0, 0, 50), B = V3(-36, 0, 32), C = V3(30, 0, 26);
  const HA = 187, HB = 147, HC = 113, YA1 = 82, RA1 = 16, YA2 = 123, RA2 = 10, YB1 = 95, RB1 = 14;
  const towerMat = kit.mat(0xf1ede4, { unique: true });
  const shellMat = kit.mat(0xb9c4cc, { unique: true, roughness: 0.5, metalness: 0.2 });
  const shellA1Mat = kit.mat(0xb9c4cc, { unique: true, roughness: 0.5, metalness: 0.2, transparent: true });
  const glassMat = kit.mat(0x2f4a63, { unique: true, roughness: 0.2, metalness: 0.3, transparent: true });
  const shades = [0x1d4f8c, 0x2f7fc1, 0x5fb3d9, 0x2e8f86, 0x5cbf9a, 0x8fa3b0, 0x3c5a73, 0xa9c7d6];
  // tower A
  const twA = new THREE.Group(); twA.position.copy(A); scene.add(twA);
  const shaftA = needle(twA, kit, HA, 4.4, 0.35, 0, { material: towerMat });
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), towerMat); finial.position.y = HA + 0.5; twA.add(finial);
  kit.box(twA, [16, 4, 16], 0xe9e2d4, [0, 0, 0]);                                               // base pavilion
  const sphA1 = new THREE.Group(); sphA1.position.y = YA1; twA.add(sphA1);
  const shellA1 = new THREE.Mesh(new THREE.SphereGeometry(RA1, 40, 28), shellA1Mat); shellA1.castShadow = true; sphA1.add(shellA1);
  const bandA1 = new THREE.Mesh(new THREE.CylinderGeometry(Math.sqrt(RA1 * RA1 - 49) + 0.35, Math.sqrt(RA1 * RA1 - 4) + 0.35, 5, 40, 1, true), glassMat); bandA1.position.y = 4.5; sphA1.add(bandA1);
  const discA1 = discSkin(sphA1, RA1, 1700, shades, y => y > 1.6 && y < 7.4);
  // water (clipped) + restaurant inside A1
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f8fd0, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.92, clippingPlanes: [waterPlane] });
  const water = new THREE.Mesh(new THREE.SphereGeometry(RA1 - 0.6, 32, 22), waterMat); sphA1.add(water);
  const waterTop = new THREE.Mesh(new THREE.CircleGeometry(1, 32), new THREE.MeshStandardMaterial({ color: 0x6fc3ee, roughness: 0.15, side: THREE.DoubleSide })); waterTop.rotation.x = -Math.PI / 2; sphA1.add(waterTop);
  const resto = new THREE.Group(); sphA1.add(resto); resto.position.y = 0.4;
  const floorR = new THREE.Mesh(new THREE.CylinderGeometry(RA1 - 0.8, RA1 - 0.8, 0.5, 32), kit.mat(0xd9b98a)); resto.add(floorR);
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * Math.PI * 2, r = 10.5;
    const tb = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.9, 12), kit.mat(0xf4f1ea)); tb.position.set(Math.cos(a) * r, 0.7, Math.sin(a) * r); resto.add(tb);
    kit.person(resto, [Math.cos(a) * r + 1.2, 0.25, Math.sin(a) * r], 1.0); kit.person(resto, [Math.cos(a) * r - 1.2, 0.25, Math.sin(a) * r + 0.3], 1.0);
  }
  for (let k = 0; k < 4; k++) kit.person(resto, [Math.cos(k * 1.6) * 5, 0.25, Math.sin(k * 1.6) * 5], 1.0);
  // upper (rotating) sphere
  const sphA2 = new THREE.Group(); sphA2.position.y = YA2; twA.add(sphA2);
  const rotor = new THREE.Group(); sphA2.add(rotor);
  const shellA2 = new THREE.Mesh(new THREE.SphereGeometry(RA2, 32, 24), shellMat); shellA2.castShadow = true; rotor.add(shellA2);
  const bandA2 = new THREE.Mesh(new THREE.CylinderGeometry(RA2 + 0.3, RA2 + 0.3, 3.2, 36, 1, true), kit.mat(0x2f4a63, { roughness: 0.2, metalness: 0.3 })); rotor.add(bandA2);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const mb = kit.box(rotor, [0.35, 3.4, 0.5], k % 6 ? 0xf1ede4 : 0xe8402f, [Math.cos(a) * (RA2 + 0.4), -1.7, Math.sin(a) * (RA2 + 0.4)]); mb.rotation.y = -a; }
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(RA2 + 1.2, RA2 + 1.2, 0.4, 36), kit.mat(0xe9e2d4)); deck.position.y = -1.8; rotor.add(deck);
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; kit.person(rotor, [Math.cos(a) * (RA2 + 0.6), -1.6, Math.sin(a) * (RA2 + 0.6)], 0.95); }
  const discA2 = discSkin(rotor, RA2, 700, shades, y => y > -2.2 && y < 2.2);
  // tower B
  const twB = new THREE.Group(); twB.position.copy(B); scene.add(twB);
  const shaftB = needle(twB, kit, HB, 3.8, 0.3, 0, { material: towerMat });
  kit.box(twB, [10, 3, 10], 0xe9e2d4, [0, 0, 0]);
  const sphB = new THREE.Group(); sphB.position.y = YB1; twB.add(sphB);
  const shellB = new THREE.Mesh(new THREE.SphereGeometry(RB1, 36, 26), shellMat); shellB.castShadow = true; sphB.add(shellB);
  const discB = discSkin(sphB, RB1, 1300, shades);
  // tower C (lights)
  const twC = new THREE.Group(); twC.position.copy(C); scene.add(twC);
  needle(twC, kit, HC, 2.8, 0.25, 0, { material: towerMat });
  kit.box(twC, [7, 3, 7], 0xe9e2d4, [0, 0, 0]);
  const lampC = kit.mat(0xfff1b8, { unique: true, emissive: 0xffe08a, emissiveIntensity: 0 });
  const lightRing = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.6, 3, 16), lampC); lightRing.position.y = 64; twC.add(lightRing);
  const lightRing2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.0, 2.5, 16), lampC); lightRing2.position.y = 30; twC.add(lightRing2);
  const beams = [
    beam(scene, [C.x, 64, C.z], [A.x, YA1, A.z], 17), beam(scene, [C.x, 64, C.z], [A.x, YA2, A.z], 11),
    beam(scene, [C.x, 30, C.z], [B.x, YB1, B.z], 15),
  ];
  beams.forEach(b => (b.visible = false));
  // sphere glow at night
  const glowList = [shellMat, shellA1Mat];

  // tower labels
  const lbl187 = kit.label(scene, '187 m', [A.x, HA + 14, A.z], 15); lbl187.visible = false;
  const lbl4500 = kit.label(scene, '4,500 m³', [A.x, YA1 - 9, A.z], 5.5); lbl4500.visible = false;
  const lbl123 = kit.label(scene, '123 m', [A.x, YA2 - RA2 - 3, A.z], 4.2); lbl123.visible = false;
  const lbl30 = kit.label(scene, '1 TURN = 30 MIN', [A.x, YA2 + RA2 + 3.5, A.z], 4.2); lbl30.visible = false;
  const lbl147 = kit.label(scene, '147 m', [B.x, HB + 12, B.z], 11); lbl147.visible = false;
  const lblLights = kit.label(scene, 'FLOODLIGHTS', [C.x + 6, HC + 10, C.z], 8); lblLights.visible = false;
  const lbl41 = kit.label(scene, '41,000 DISCS', [-14, 56, 40], 8); lbl41.visible = false;
  const title = kit.label(scene, 'KUWAIT TOWERS', [0, 238, 45], 26); title.visible = false;
  const sub = kit.label(scene, 'Kuwait City · 1979', [0, 205, 45], 13); sub.visible = false;

  // ---------------- pools (9,000 m³ ≈ 3.6 Olympic pools) ----------------
  const pools = [], poolPos = [[118, -56], [174, -56], [118, -86], [174, -86]];
  poolPos.forEach(([x, z], n) => {
    kit.box(scene, [54, 0.5, 29], 0xf1ede4, [x, 0, z]);
    kit.box(scene, [50, 0.3, 25], 0x9fb3c2, [x, 0.25, z]);
    for (let l = 1; l < 8; l++) kit.box(scene, [50, 0.62, 0.15], 0xffffff, [x, 0.0, z - 12.5 + l * 3.125]);
    const w = kit.box(scene, [50, 2, 25], 0, [x, 0.0, z], { material: kit.mat(0x2fa3d9, { unique: true, transparent: true, opacity: 0.85, roughness: 0.15 }) });
    w.castShadow = false; pools.push({ w, n, full: n === 3 ? 0.6 : 1 });
  });
  const swimmers = kit.crowd(scene, 30, [92, -104, 200, -40], 0.5, 12);
  const lbl9000 = kit.label(scene, '9,000 m³', [146, 16, -71], 9); lbl9000.visible = false;

  // ---------------- mosque with tiled dome ----------------
  const MQ = V3(-130, 0, -62), mosque = new THREE.Group(); mosque.position.copy(MQ); scene.add(mosque);
  kit.box(mosque, [34, 10, 30], 0xf2ead8, [0, 0, 0]);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.4, metalness: 0.15 }));
  dome.position.y = 12; dome.castShadow = true; mosque.add(dome);
  kit.box(mosque, [16, 2, 16], 0xe9e2d4, [0, 10, 0]);
  const min = needle(mosque, kit, 38, 1.8, 1.4, 0xf2ead8); min.position.set(15, 0, 13);
  const minTop = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 10), new THREE.MeshStandardMaterial({ map: tileTex(), roughness: 0.4 })); minTop.position.set(15, 40.5, 13); mosque.add(minTop);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const bubZzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 1.3); bubZzz.visible = false;
  const bubDesert = kit.bubble(scene, '…desert?!', [0, 0, 0], 1.3); bubDesert.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); bubNext.visible = false;
  const nightBg = nightTex();

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = (re, fb) => { const w = W.find(x => re.test(x.w)); return w ? w.s : fb; };
  const tw31 = at(/^31/, T0(1) + 3.5), tw10 = at(/^10$/, T0(4) + 0.6), tw187 = at(/^187/, T0(6) + 2.5), tw4500 = at(/^4$/, T0(8) + 1), tw123 = at(/^123/, T0(10) + 1.4),
    tw30 = at(/^30$/, T0(10) + 4.5), tw147 = at(/^147/, T0(12) + 3.2), tw9000 = at(/^9$/, T0(13) + 1), tw41 = at(/^41$/, T0(17) + 2.4);
  // rotation of the upper sphere: slow showcase spin, plus a half turn while Gus naps
  const rotA = t => 0.35 * Math.max(0, t - T0(10)) + Math.PI * prog(t, T0(11) + 1.3, 1.7, ease.inOut);
  const night = t => t >= T0(14) && t < T0(17);
  let dayBg = scene.background; const fogDay = scene.fog.color.clone();
  const gusLocal = V3(0, 9.55, 3.0);
  const gA0 = rotA(T0(11) + 1.0);   // Gus lands facing the sea (+z)
  const gusWorld = t => { const a = rotA(t) - gA0; const l = gusLocal.clone().applyAxisAngle(V3(0, 1, 0), a); return l.add(V3(A.x, YA2, A.z)); };
  const gusFacing = t => V3(0, 0, 1).applyAxisAngle(V3(0, 1, 0), rotA(t) - gA0);

  // ---------------- timeline ----------------
  on(t => {
    const N = night(t);
    if (!N) { if (scene.background === nightBg) { scene.background = dayBg; scene.fog.color.copy(fogDay); } setGolden(prog(t, T0(19) - 0.3, 1.6)); dayBg = scene.background; fogDay.copy(scene.fog.color); }
    else { scene.background = nightBg; scene.fog.color.set(0x2a3a62); }
    sun.intensity = N ? 0.2 : 2.6; if (N) hemi.intensity = 0.42 + 0.3 * (t >= T0(16) ? prog(t, T0(16) + 1.7, 0.6) : 0); else if (t < T0(19)) hemi.intensity = 1.5;
    lampMat.emissiveIntensity = N ? 1.6 : 0;
    // sun follows the action (shadow box)
    const fx = t < T0(1) ? PX : t >= T0(4) && t < T0(6) ? SX : t >= T0(13) && t < T0(14) ? 140 : 0, fz = t >= T0(13) && t < T0(14) ? -70 : 0;
    const gk = prog(t, T0(19) - 0.3, 1.6);
    sun.target.position.set(fx, 0, fz); sun.position.set(fx + 120 + 120 * gk, 200 - 140 * gk, fz + 140);

    // S0 hook
    showPop(lblRivers, t, 1.2, T0(1));
    // S1 mushrooms pop up across the city
    mush.forEach((m, n) => { const ta = T0(1) + 0.4 + n * 0.075; m.visible = t >= ta; if (m.visible) m.scale.set(1, Math.max(0.01, prog(t, ta, 0.5, ease.back)), 1); });
    showPop(lbl31, t, tw31 - 0.1, T0(2));
    const cm0 = T0(1) + 3.0; capeMush.visible = t >= cm0 && t < T0(4);
    if (capeMush.visible) { const up = prog(t, cm0, 0.9, ease.back), down = prog(t, T0(3) + 2.4, 1.0, ease.in); capeMush.scale.set(1, Math.max(0.01, up), 1); capeMush.position.y = -42 * down; }
    // S3 crowd + Emir
    crowd.forEach((p, n) => { p.visible = t >= T0(2) && t < T0(4); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -26 + (((x0 + 26) + t * (1.2 + (n % 4) * 0.4) * (n % 2 ? 1 : -1)) % 52 + 52) % 52; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    emir.visible = t >= T0(3) && t < T0(4); emir.rotation.y = Math.sin(t * 3) * 0.3;
    showPop(bubNo, t, T0(3) + 0.5, T0(4));
    // S4-S5 studio
    models.forEach((m, n) => { if (m.keep) { m.g.position.y = 1.12; return; } const td = T0(4) + 1.6 + n * 0.12; const k = prog(t, td, 0.5, ease.in); m.g.position.y = 1.12 - 3 * k; m.g.rotation.z = k * 0.8; m.g.visible = k < 0.99; });
    winModel.g.userData.glow.emissiveIntensity = t >= T0(5) ? 0.4 + 0.6 * Math.abs(Math.sin((t - T0(5)) * 6)) : 0;
    winModel.g.rotation.y = t >= T0(5) ? (t - T0(5)) * 1.4 : 0;
    archs.forEach((p, n) => (p.rotation.y = Math.sin(t * 2 + n) * 0.5));
    showPop(lbl10, t, tw10 - 0.1, T0(4) + 2.1);
    showPop(lbl3, t, T0(4) + 2.3, T0(6));
    // S6 main shaft grows, lower sphere pops on
    const gA = prog(t, T0(6) + 0.1, 2.4, ease.out);
    twA.visible = t >= T0(6); shaftA.scale.y = Math.max(0.01, gA); finial.visible = gA > 0.98;
    sphA1.visible = t >= T0(6) + 1.2; if (sphA1.visible) kit.popScale(sphA1, prog(t, T0(6) + 1.2, 0.6, ease.back));
    showPop(lbl187, t, tw187 - 0.1, T0(7));
    // S7-S8 x-ray: water fills the ball, then drains to the bottom half; restaurant on top
    const xr = t >= T0(7) && t < T0(9) ? prog(t, T0(7) + 0.2, 0.5) : 0;
    shellA1Mat.opacity = 1 - 0.75 * xr; shellA1Mat.depthWrite = xr < 0.5; glassMat.opacity = 1 - 0.7 * xr;
    discA1.visible = xr < 0.5;
    const lvl = t < T0(8) ? lerp(-RA1, RA1 - 0.7, prog(t, T0(7) + 0.5, 2.6, ease.inOut)) : lerp(RA1 - 0.7, 0, prog(t, T0(8) + 0.2, 1.2, ease.inOut));
    water.visible = waterTop.visible = xr > 0.3;
    waterPlane.constant = YA1 + lvl;
    const wr = Math.sqrt(Math.max(0.01, (RA1 - 0.6) ** 2 - lvl * lvl)); waterTop.scale.setScalar(wr); waterTop.position.y = lvl;
    waterTop.rotation.z = t; resto.visible = xr > 0.3 && t >= T0(8) + 1.0; if (resto.visible) kit.popScale(resto, prog(t, T0(8) + 1.0, 0.5, ease.back));
    resto.rotation.y = t * 0.2;
    showPop(lbl4500, t, tw4500 - 0.1, T0(9));
    // S10 upper sphere slides up and spins
    sphA2.visible = t >= T0(10);
    if (sphA2.visible) { sphA2.position.y = lerp(YA1 + 22, YA2, prog(t, T0(10) + 0.1, 1.4, ease.out)); kit.popScale(sphA2, prog(t, T0(10), 0.5, ease.back)); }
    rotor.rotation.y = rotA(t);
    showPop(lbl123, t, tw123 - 0.1, tw30 - 0.15);
    showPop(lbl30, t, tw30 - 0.1, T0(11));
    // S11 Gus naps on the spinning ball
    let gOn = false;
    if (t >= T0(11) && t < T0(12)) {
      gOn = true; const k = prog(t, T0(11), 1.1, ease.out), p = gusWorld(t), f = gusFacing(t);
      const s = V3(f.z, 0, -f.x);
      gus.position.copy(p).addScaledVector(f, -14 * (1 - k)).addScaledVector(s, 10 * (1 - k)); gus.position.y += 9 * (1 - k);
      gus.rotation.y = Math.atan2(-f.z, f.x); gus.userData.flap(t, k < 0.98);
      const bp = p.clone().add(V3(0, 2.0, 0)); bubZzz.position.copy(bp); bubDesert.position.copy(bp);
    }
    showPop(bubZzz, t, T0(11) + 1.15, T0(11) + 2.9);
    showPop(bubDesert, t, T0(11) + 3.05, T0(12));
    // S12 tower B rises
    const gB = prog(t, T0(12) + 0.3, 2.2, ease.out);
    twB.visible = t >= T0(12) + 0.3; shaftB.scale.y = Math.max(0.01, gB);
    sphB.visible = t >= T0(12) + 1.6; if (sphB.visible) kit.popScale(sphB, prog(t, T0(12) + 1.6, 0.6, ease.back));
    showPop(lbl147, t, tw147 - 0.1, T0(13));
    // S13 pools fill
    pools.forEach(p => { const k = prog(t, T0(13) + 0.3 + p.n * 0.55, 1.0, ease.out) * p.full; p.w.visible = k > 0.01; p.w.scale.y = Math.max(0.01, k); p.w.position.y = -0.7 + 1 * k; });
    showPop(lbl9000, t, tw9000 - 0.1, T0(14));
    // S14-S16 night; third needle + floodlights
    twC.visible = t >= T0(16);
    if (twC.visible) twC.scale.set(1, Math.max(0.01, prog(t, T0(16) + 0.1, 1.5, ease.out)), 1);
    const lit = t >= T0(16) && t < T0(17) ? prog(t, T0(16) + 1.7, 0.6) : 0;
    lampC.emissiveIntensity = 2.0 * lit;
    beams.forEach((b, n) => { b.visible = lit > 0.01; b.material.opacity = 0.22 * lit * (0.85 + 0.15 * Math.sin(t * 9 + n)); });
    glowList.forEach(m => { m.emissive.set(0xffe9b0); m.emissiveIntensity = N ? 0.05 + 0.55 * lit : 0; });
    towerMat.emissive.set(0xffe9b0); towerMat.emissiveIntensity = N ? 0.25 * lit : 0;
    showPop(lblLights, t, T0(16) + 1.8, T0(17));
    // S17 discs spiral on
    discA1.count = t < T0(17) ? 0 : Math.floor(discA1.userData.total * prog(t, T0(17) + 0.3, 2.8, ease.inOut));
    discA2.count = t < T0(17) ? 0 : Math.floor(discA2.userData.total * prog(t, T0(17) + 0.8, 2.6, ease.inOut));
    discB.count = t < T0(17) ? 0 : Math.floor(discB.userData.total * prog(t, T0(17) + 1.3, 2.8, ease.inOut));
    showPop(lbl41, t, tw41 - 0.1, T0(18));
    // S19-S20 titles, Gus on the spire
    showPop(title, t, T0(19) + 0.5, T0(20));
    showPop(sub, t, T0(19) + 1.0, T0(20));
    if (t >= T0(20) - 0.6) {
      gOn = true; const k = prog(t, T0(20) - 0.6, 1.3, ease.out);
      gus.position.set(A.x + lerp(-30, 0, k), HA + 1.3 + lerp(25, 0, k), A.z + lerp(25, 0, k)); gus.rotation.y = -0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
      bubNext.position.set(A.x + 0.4, HA + 3.6, A.z);
    }
    showPop(bubNext, t, T0(20) + 0.8, 1e9);
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const L = (p) => [p.x, p.y, p.z];
  dir
    // S0 hook: low and fast along the desalination plant, smoke and tankers
    .add({ t0: 0, from: { pos: [PX - 75, 9, 8], look: [PX - 5, 16, -70] }, to: { pos: [PX + 45, 6, -6], look: [PX + 75, 10, -66] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S1 high orbit over the city as 31 mushrooms pop up
    .add({ t0: T0(1), orbit: { center: [20, 0, -260], radius: 440, radius2: 320, height: 170, height2: 110, a0: 0.4, a1: -0.6, lookY: 10 }, push: 0 })
    // S2 push in on the lone mushroom on the cape
    .add({ t0: T0(2), from: { pos: [70, 30, 140], look: [0, 30, 50] }, to: { pos: [24, 38, 84], look: [0, 35, 50] }, push: 0.05, drift: 0.35 })
    // S3 behind the crowd on the cape
    .add({ t0: T0(3), from: { pos: [-12, 3.2, -16], look: [2, 10, 40] }, to: { pos: [12, 4.0, -9], look: [2, 12, 40] }, drift: 0.2 })
    // S4-S5 the design table
    .add({ t0: T0(4), from: { pos: [SX - 3, 7.5, 13], look: [SX, 1.6, 0] }, to: { pos: [SX + 2.0, 3.0, 5.6], look: [SX, 2.2, 1.4] }, push: 0.06, drift: 0.7 })
    // S6 tilt up the growing needle
    .add({ t0: T0(6), from: { pos: [26, 3, 82], look: [0, 30, 50] }, to: { pos: [95, 172, 150], look: [0, 160, 50] }, ease: ease.inOut, push: 0, drift: 0.5 })
    // S7-S8 orbit the x-rayed ball
    .add({ t0: T0(7), orbit: { center: [A.x, 0, A.z], radius: 50, radius2: 40, height: 96, height2: 84, a0: -1.8, a1: 1.6, lookY: YA1 - 1 }, ease: ease.linear, push: 0 })
    // S9-S10 race up the shaft, then circle the spinning ball
    .follow(T0(9), t => {
      const k1 = prog(t, T0(9), D(9) + 0.3, ease.inOut), k2 = prog(t, T0(10) + 0.3, T1(10) - T0(10), ease.smooth);
      const a = -1.1 + 2.1 * k1 + 0.8 * k2, r = lerp(lerp(44, 30, k1), 34, k2), y = lerp(lerp(104, 130, k1), 134, k2);
      const ly = lerp(lerp(84, 112, k1), YA2 + 4, k2);
      return { pos: [A.x + Math.sin(a) * r, y, A.z + Math.cos(a) * r], look: [A.x, ly, A.z] };
    })
    // S11 Gus naps on the spinning ball
    .follow(T0(11), t => {
      const tc = Math.max(t, T0(11) + 0.9), p = gusWorld(tc), f = gusFacing(tc), s = V3(f.z, 0, -f.x);
      const pos = p.clone().addScaledVector(f, -6.5).addScaledVector(s, 5.0 + 1.0 * prog(t, T0(11), D(11))).add(V3(0, 3.0, 0));
      const look = p.clone().addScaledVector(f, 5).add(V3(0, 0.4, 0));
      return { pos: L(pos), look: L(look) };
    })
    // S12 the shorter sister rises
    .add({ t0: T0(12), from: { pos: [-115, 16, 135], look: [B.x, 55, B.z] }, to: { pos: [-62, 150, 125], look: [B.x, 138, B.z] }, ease: ease.inOut, push: 0, drift: 0.45 })
    // S13 pools filling, towers behind
    .add({ t0: T0(13), from: { pos: [205, 10, -28], look: [165, 1, -72] }, to: { pos: [108, 10, -26], look: [122, 1, -76] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S14-S15 night: towers vanish; land on the empty spot
    .add({ t0: T0(14), from: { pos: [130, 45, 175], look: [0, 75, 45] }, to: { pos: [62, 30, 72], look: [C.x, 3, C.z] }, ease: ease.inOut, push: 0, drift: 0.45 })
    // S16 third needle + floodlights
    .add({ t0: T0(16), from: { pos: [62, 4, 62], look: [C.x - 6, 45, C.z] }, to: { pos: [100, 70, 125], look: [-4, 95, 42] }, ease: ease.inOut, push: 0, drift: 0.4 })
    // S17 orbit as the discs spiral on
    .add({ t0: T0(17), orbit: { center: [-12, 0, 42], radius: 92, radius2: 62, height: 112, height2: 100, a0: -0.5, a1: 0.9, lookY: 98 }, push: 0 })
    // S18 from the tiled mosque dome up to the disc sphere
    .follow(T0(18), t => {
      const k = prog(t, T0(18) + 0.9, 1.1, ease.inOut), d = t - T0(18);
      const p0 = V3(MQ.x - 20 + d * 4, 19 + d, MQ.z + 26), l0 = V3(MQ.x, 15, MQ.z);
      const a = -0.9 + 0.35 * d, p1 = V3(B.x + Math.sin(a) * 30, YB1 + 4 - d, B.z + Math.cos(a) * 30), l1 = V3(B.x, YB1, B.z);
      return { pos: L(p0.lerp(p1, k)), look: L(l0.lerp(l1, k)) };
    })
    // S19-S20 golden-hour hero, then fly up to Gus on the spire
    .follow(T0(19), t => {
      const a = lerp(1.05, 0.1, prog(t, T0(19), D(19) + 0.5, ease.linear));
      const wide = V3(A.x + Math.sin(a) * 270, lerp(70, 110, prog(t, T0(19), D(19))), A.z + Math.cos(a) * 300), wl = V3(-6, 125, 45);
      const k = prog(t, T0(20) - 0.3, 1.5, ease.inOut);
      const b = 0.9 + 0.25 * Math.max(0, t - T0(20));
      const close = V3(A.x + Math.sin(b) * 9, HA + 3.0, A.z + Math.cos(b) * 9), cl = V3(A.x, HA + 1.8, A.z);
      return { pos: L(wide.lerp(close, k)), look: L(wl.lerp(cl, k)) };
    });
  dir.punch([T0(2), T0(5), T0(9), T0(15), tw31, tw10, tw187, tw4500, tw123, tw30, tw147, tw9000, tw41, T0(19) + 0.5]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.2, tw31, tw10, T0(4) + 2.3, tw187, tw4500, tw123, tw30, T0(11) + 1.15, T0(11) + 3.05, tw147, tw9000, T0(16) + 1.8, tw41, T0(19) + 0.5, T0(20) + 0.8]
    .forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5), type: 'ding' }, { t: T0(6) + 1.2, type: 'thud' }, { t: T0(15), type: 'ding' }, { t: T0(16) + 1.7, type: 'thud' }, { t: T0(3) + 2.4, type: 'thud' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  console.error(`kuwait-towers: discs ${discA1.userData.total + discA2.userData.total + discB.userData.total}, city ${city.children.length}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
