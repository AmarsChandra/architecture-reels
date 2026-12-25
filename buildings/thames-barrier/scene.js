// Thames Barrier — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the Thames runs along x (North Sea / estuary to the east, x > 0; central London upstream, x < 0).
// River 520 m wide (|z| < 260). The barrier line is x = 0: 9 piers, 10 openings.
// Rising sector gates pivot about an axis along z; rotation.z 0 = flat in the sill, PI/2 = defence, PI = maintenance.
import { withFollow, movRod, setRod, ship, tug, waveWater, rain, sectorGate, shell, placeHud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const HP = Math.PI / 2;

  // ---------------- constants ----------------
  const BED = -10, LAND = 3, BANK = 262;
  const OW = [31, 31, 31, 61, 61, 61, 61, 31, 31, 31], PW = 10;
  const open = [], piers = [];
  { let z = -260; OW.forEach((w, i) => { open.push({ i, z0: z, z1: z + w, zc: z + w / 2, w }); z += w; if (i < 9) { piers.push({ i, zc: z + PW / 2 }); z += PW; } }); }
  const RISING = [2, 3, 4, 5, 6, 7], MAIN = [3, 4, 5, 6], RADIAL = [0, 1, 8, 9];
  const G4 = open[4], G5 = open[5];
  const gateDim = i => (MAIN.includes(i) ? { R: 13, th: 0.873 } : { R: 10, th: 0.873 });
  const pivotY = i => { const { R, th } = gateDim(i); return BED + R * Math.cos(th); };

  // ---------------- sky (storm / day) ----------------
  const skyTex = (top, hor) => {
    const c = document.createElement('canvas'); c.width = 2; c.height = 512;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, top); gr.addColorStop(0.55, hor); gr.addColorStop(1, hor); g.fillStyle = gr; g.fillRect(0, 0, 2, 512);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const dayBg = skyTex(P.sky, P.skyHorizon), stormBg = skyTex('#7f8c99', '#bcc5cd');
  const dayFog = new THREE.Color(P.skyHorizon), stormFog = new THREE.Color('#bcc5cd');

  // ---------------- water, riverbed, sill ----------------
  const waveH = (x, z, t) => 0.55 * Math.sin(x * 0.15 + t * 3.2 + z * 0.05) + 0.4 * Math.sin(z * 0.21 - t * 2.7 + x * 0.06) + 0.25 * Math.sin((x - z) * 0.35 + t * 5);
  const water = waveWater(scene, P.water, [2600, 524], [400, 90], [0, 0], waveH);
  water.material.depthWrite = false; water.renderOrder = 2;
  kit.box(scene, [1300 - 16, 0.4, 524], 0xc9b48a, [-(1300 - 16) / 2 - 16, BED - 0.45, 0]);
  kit.box(scene, [1300 - 16, 0.4, 524], 0xc9b48a, [(1300 - 16) / 2 + 16, BED - 0.45, 0]);
  kit.box(scene, [34, 2.5, 524], 0xb9b3a8, [0, BED - 8, 0]);                 // sill floor
  for (const sx of [-1, 1]) kit.box(scene, [3.6, 3.2, 524], 0xb9b3a8, [sx * 15.2, BED - 5.5, 0]);   // sill walls
  { const rS = rng(31), stoneMat = kit.mat(0x9c8a6a);
    const sg = new THREE.IcosahedronGeometry(1, 0);
    const im = new THREE.InstancedMesh(sg, stoneMat, 700), o = new THREE.Object3D();
    for (let n = 0; n < 700; n++) { const sx = rS() < 0.5 ? -1 : 1; o.position.set(sx * (18 + rS() * 140), BED - 0.3, -258 + rS() * 516); o.scale.set(0.6 + rS() * 1.8, 0.4 + rS() * 0.8, 0.6 + rS() * 1.8); o.rotation.y = rS() * 3; o.updateMatrix(); im.setMatrixAt(n, o.matrix); }
    scene.add(im); }
  // underwater life for the x-ray shots: drifting silt and small fish schools
  const silt = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshBasicMaterial({ color: 0xf4efe0, fog: false }), 900);
  silt.frustumCulled = false; scene.add(silt);
  const rSi = rng(77), siltS = Array.from({ length: 900 }, () => [rSi() * 160 - 80, BED + 0.5 + rSi() * 9, -170 + rSi() * 240, rSi() * 6.28, 2 + rSi() * 3]);
  const fishMat = kit.mat(0xf08a3c), fishMat2 = kit.mat(0x5d6d7e), fish = [];
  for (let n = 0; n < 70; n++) { const f = new THREE.Group(); scene.add(f);
    kit.box(f, [1.8, 0.7, 0.5], 0, [0, 0, 0], { material: n % 3 ? fishMat : fishMat2, center: true });
    const tl = kit.box(f, [0.6, 0.8, 0.15], 0, [-1.1, 0, 0], { material: n % 3 ? fishMat : fishMat2, center: true }); tl.rotation.y = 0.5;
    fish.push({ f, x0: rSi() * 200, y: BED + 1.5 + rSi() * 7, z: -150 + rSi() * 200, v: (n % 2 ? 1 : -1) * (6 + rSi() * 5), ph: rSi() * 6 }); }
  const _o = new THREE.Object3D();
  on(t => {
    const show = water.material.opacity < 0.75;
    silt.visible = show; fish.forEach(F => (F.f.visible = show));
    if (!show) return;
    siltS.forEach(([x, y, z, ph, v], n) => { _o.position.set(-80 + (((x + 80 + v * t) % 160) + 160) % 160, y + Math.sin(t * 1.3 + ph) * 0.8, z + Math.cos(t * 0.9 + ph) * 1.2); _o.rotation.set(t + ph, t * 0.7, 0); _o.updateMatrix(); silt.setMatrixAt(n, _o.matrix); });
    silt.instanceMatrix.needsUpdate = true;
    fish.forEach(F => { const x = -100 + (((F.x0 + F.v * t) % 200) + 200) % 200; F.f.position.set(x, F.y + Math.sin(t * 2 + F.ph) * 0.6, F.z + Math.sin(t * 1.5 + F.ph) * 2); F.f.rotation.y = F.v > 0 ? 0 : Math.PI; F.f.rotation.z = Math.sin(t * 9 + F.ph) * 0.15; });
  });
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(13, 0.35, 8, 64), kit.mat(0xffd23a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.8, transparent: true }));
  wheel.position.set(0, BED + 13 * Math.cos(0.873), -66 - 0.4); scene.add(wheel);

  // ---------------- banks + London ----------------
  for (const s of [-1, 1]) {
    kit.box(scene, [2600, LAND + 14, 900], P.ground, [0, -14, s * (BANK + 450)]);
    kit.box(scene, [2600, 1.2, 4], 0xbdb6a8, [0, LAND, s * (BANK + 2)]);           // embankment wall cap
    kit.box(scene, [2600, 0.08, 10], 0x55595e, [0, LAND, s * (BANK + 22)]);         // road
    kit.box(scene, [2600, 0.06, 7], 0xd8d0c0, [0, LAND, s * (BANK + 9)]);           // riverside path
    const c = kit.city(scene, [-1000, s < 0 ? -900 : BANK + 80, 900, s < 0 ? -BANK - 60 : 900], { seed: s < 0 ? 21 : 37, minH: 8, maxH: 46, cell: 26, fill: 0.72 });
    c.position.y = LAND;
    const rT = rng(s < 0 ? 4 : 9);
    for (let n = 0; n < 70; n++) kit.tree(scene, [-700 + rT() * 1300, LAND, s * (BANK + 14 + rT() * 3)], 1.4 + rT() * 0.8);
  }
  // Canary Wharf-ish cluster upstream (north bank) and a white dome with yellow masts (south bank)
  [[-760, -420, 235, 1], [-720, -470, 200, 0], [-800, -360, 190, 0], [-690, -380, 150, 0], [-830, -480, 160, 0]].forEach(([x, z, h, py]) => {
    kit.box(scene, [34, h, 34], 0xb9c4cf, [x, LAND, z]);
    if (py) { const p = new THREE.Mesh(new THREE.ConeGeometry(25, 18, 4), kit.mat(0xcfd6dc)); p.rotation.y = Math.PI / 4; p.position.set(x, LAND + h + 9, z); scene.add(p); }
  });
  { const dome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xf4f1ea)); dome.scale.y = 0.28; dome.position.set(-560, LAND, 420); scene.add(dome);
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; kit.rod(scene, [-560 + Math.cos(a) * 70, LAND, 420 + Math.sin(a) * 70], [-560 + Math.cos(a) * 82, LAND + 70, 420 + Math.sin(a) * 82], 1.1, 0xf2c14e, { shadow: true }); } }
  // control building on the south bank
  kit.box(scene, [40, 22, 24], 0xd6d2c8, [40, LAND, BANK + 45]); kit.box(scene, [42, 3, 26], 0x6d8ea8, [40, LAND + 16, BANK + 45]);

  // cars and people along the banks
  const cars = [];
  for (let n = 0; n < 36; n++) { const s = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, LAND, 0], P.cars[n % P.cars.length]), s, x0: n * 43, v: (n % 3 ? 1 : -1) * (11 + (n % 4) * 2) }); }
  on(t => cars.forEach(c => { const x = -650 + (((c.x0 + c.v * t) % 1300) + 1300) % 1300; c.g.position.set(x, LAND, c.s * (BANK + 22 + (c.v > 0 ? -2 : 2))); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const walkers = [];
  for (let n = 0; n < 60; n++) { const s = n % 2 ? 1 : -1; walkers.push({ p: kit.person(scene, [0, LAND, 0]), s, x0: n * 17, v: (n % 3 ? 1 : -1) * (1.3 + (n % 5) * 0.2) }); }
  on(t => walkers.forEach((w, n) => { const x = -250 + (((w.x0 + w.v * t) % 500) + 500) % 500; w.p.position.set(x, LAND + Math.abs(Math.sin(t * 8 + n)) * 0.1, w.s * (BANK + 8 + (n % 3))); }));

  // ---------------- S0-S1 storm: surge wave, rain, flooded street ----------------
  const surge = new THREE.Group(); scene.add(surge);
  { const sh = new THREE.Shape(); sh.moveTo(-7, -1); sh.lineTo(0, 13); sh.quadraticCurveTo(14, 8, 60, -1); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: BANK * 2 + 20, bevelEnabled: false }); geo.translate(0, 0, -BANK - 10);
    const m = new THREE.Mesh(geo, kit.mat(0x4f8fb0, { roughness: 0.3 })); m.castShadow = true; surge.add(m);
    kit.box(surge, [6, 2.4, BANK * 2 + 22], 0xf6fbfd, [1.0, 11.6, 0]); kit.box(surge, [4, 1.2, BANK * 2 + 22], 0xf6fbfd, [-4.5, 4.5, 0]); }
  const rainFx = rain(scene, 700, rng);
  const FS = { x0: -430, x1: -250, z0: BANK, z1: 360 };
  const street = new THREE.Group(); scene.add(street);
  const rH = rng(53), houseCols = [0xc9826b, 0xd9b38c, 0xb5654f, 0xe0c9a6];
  for (let n = 0; n < 15; n++) {
    const x = FS.x0 + 8 + n * 11.5;
    for (const z of [BANK + 36, BANK + 62]) {
      kit.box(street, [10, 6.5, 9], houseCols[Math.floor(rH() * 4)], [x, LAND, z]);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 10, 3), kit.mat(0x6b4e44)); roof.rotation.z = HP; roof.rotation.x = 0; roof.position.set(x, LAND + 6.5 + 2.2, z); roof.scale.set(1, 1, 0.9); street.add(roof);
      kit.box(street, [1.6, 2.6, 0.2], 0x3a3f47, [x, LAND, z - (z < BANK + 50 ? -4.6 : 4.6)]);
    }
  }
  const floodMat = kit.mat(0x6fa9c4, { roughness: 0.3, unique: true, transparent: true, opacity: 0.92 });
  const flood = kit.box(scene, [FS.x1 - FS.x0 + 20, 0.4, FS.z1 - FS.z0 + 40], 0, [(FS.x0 + FS.x1) / 2, 0, (FS.z0 + FS.z1) / 2 + 20], { material: floodMat });
  const runners = kit.crowd(scene, 18, [FS.x0 + 20, BANK + 44, FS.x1 - 20, BANK + 54], LAND, 61);
  const lbl1953 = kit.label(scene, '1953', [0, 0, 0], 1);

  // ---------------- S2-S5 the naive wall ----------------
  const wallG = new THREE.Group(); wallG.position.y = -12; scene.add(wallG);
  kit.box(wallG, [8, 24, BANK * 2 + 4], 0xbfb9ae, [0, 0, 0]);
  kit.box(wallG, [8.4, 1.2, BANK * 2 + 4], 0x8f8a80, [0, 22.5, 0]);
  const honk = kit.bubble(scene, 'HONK!', [0, 0, 0], 7);
  const honk2 = kit.bubble(scene, 'Let us in!', [0, 0, 0], 7);

  // ---------------- ships ----------------
  const hulls = [0x3a3f47, 0xb5473a, 0x2f5f8a, 0x2f6b4f, 0x3a3f47];
  const mkShip = (k, len = 70) => ship(kit, scene, len, hulls[k % hulls.length], 100 + k, rng);
  // general traffic (lanes in the main openings 3 and 6 plus 5)
  const traffic = [
    { g: mkShip(0), z: open[3].zc, v: -8, x0: 0 }, { g: mkShip(1), z: open[6].zc, v: 7, x0: 300 },
    { g: tug(kit, scene, 0xe86a5c), z: open[6].zc + 12, v: -10, x0: 700 }, { g: mkShip(2, 60), z: open[5].zc, v: 9, x0: 1000 },
    { g: tug(kit, scene, 0xf2c14e), z: open[3].zc - 14, v: 11, x0: 500 }, { g: mkShip(3, 80), z: open[6].zc - 4, v: -6, x0: 1250 },
  ];
  const storyShip = k => mkShip(k + 5);
  const H0 = storyShip(0);                 // S0 hook ship next to the camera
  const A = storyShip(1), B = storyShip(2), C = storyShip(3), Dd = storyShip(4), E = storyShip(5);   // S3-S5 queue
  const X = storyShip(6);
  const H1 = tug(kit, scene, 0xe86a5c);                  // S10 ship sails over the hidden gate
  const gatesBusy = t => (t >= T0(11) && t < T0(15)) || t >= T0(16);

  // ---------------- S6 dimension ----------------
  const dimMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.3 });
  const dim = kit.rod(scene, [0, 9, -BANK], [0, 9, BANK], 1.3, 0, { material: dimMat });
  const ticks = [kit.rod(scene, [0, 3, -BANK], [0, 15, -BANK], 1.3, 0, { material: dimMat }), kit.rod(scene, [0, 3, BANK], [0, 15, BANK], 1.3, 0, { material: dimMat })];
  const lbl520 = kit.label(scene, '520 m', [0, 0, 0], 1);

  // ---------------- barrier: piers, shells, gates ----------------
  const shellMat = kit.mat(0xe4e9ee, { roughness: 0.22, metalness: 0.35, unique: true, emissive: 0xffffff, emissiveIntensity: 0 });
  const pierG = [], shellG = [];
  piers.forEach((p, n) => {
    const g = new THREE.Group(); g.position.set(0, 0, p.zc); scene.add(g);
    kit.box(g, [44, 18.5, PW], P.concrete, [0, -12, 0]);
    for (const sx of [-1, 1]) { const nose = kit.box(g, [7.07, 18.5, 7.07], P.concrete, [sx * 22, -12, 0]); nose.rotation.y = Math.PI / 4; }
    kit.box(g, [16, 4, 8.6], 0xcfd3d6, [-2, 6.5, 0]);
    kit.box(g, [44.2, 0.6, PW + 0.2], 0xa9a49a, [0, 6.2, 0]);
    pierG.push(g);
    const sg = new THREE.Group(); sg.position.set(0, 6.5, 0); g.add(sg);
    if (n >= 1 && n <= 7) {
      const big = n >= 3 && n <= 5 ? 1 : 0.8;
      shell(sg, 36 * big, 11 * big, 9.6, shellMat).position.x = -7 * big;
      shell(sg, 27 * big, 15 * big, 9.0, shellMat).position.x = 1 * big;
      shell(sg, 16 * big, 18 * big, 8.4, shellMat).position.x = 7 * big;
    }
    shellG.push(sg); sg.visible = false;
  });
  const skinMat = kit.mat(0x6f8597, { roughness: 0.55, metalness: 0.2, unique: true });
  const endMat = kit.mat(0x7f8b96, { roughness: 0.6 });
  const armMat = kit.mat(P.crane, { roughness: 0.6 });
  const gates = {};
  for (const i of RISING) {
    const { R, th } = gateDim(i);
    const g = sectorGate(kit, scene, R, th, open[i].w, skinMat, endMat, armMat);
    g.position.set(0, pivotY(i), open[i].zc); gates[i] = g;
  }
  // hydraulic rams: cylinder + piston from a bracket on the pier top to the lever-arm tip
  const ramMat = kit.mat(0x3a3f47), pistonMat = kit.mat(0xe9edf1, { metalness: 0.4, roughness: 0.3 });
  const rams = [];
  for (const i of RISING) for (const s of [-1, 1]) {
    const z = open[i].zc + s * (open[i].w / 2 - 0.4);
    const anchor = new THREE.Vector3(-17, 7.2, z);
    const br = kit.box(scene, [3, 1.6, 2.4], 0xf2b632, [-17.5, 6.5, z + s * 0.6]);
    rams.push({ i, s, z, anchor, br, cyl: movRod(scene, ramMat, 0.9), pis: movRod(scene, pistonMat, 0.45) });
  }
  const radials = {};
  for (const i of RADIAL) {
    const g = new THREE.Group(); g.position.set(12, 7, open[i].zc); scene.add(g);
    const panel = kit.box(g, [1.6, 17.5, open[i].w - 1.5], 0x9aa6b1, [0, 0, 0]); panel.position.x = -0.8;
    kit.box(g, [1.0, 17.5, 0.8], P.crane, [0.5, 0, open[i].w / 2 - 1.2]); kit.box(g, [1.0, 17.5, 0.8], P.crane, [0.5, 0, -open[i].w / 2 + 1.2]);
    radials[i] = g;
  }
  const lblPiers = kit.label(scene, '9 PIERS · 10 GATES', [0, 0, 0], 1);
  const lblSector = kit.label(scene, 'FLAT IN THE RIVERBED', [0, 0, 0], 1);
  const lbl90 = kit.label(scene, '90°', [0, 0, 0], 1);
  const lbl20 = kit.label(scene, '20 m TALL', [0, 0, 0], 1);
  const lbl3000 = kit.label(scene, '3,000+ TONNES', [0, 0, 0], 1);
  const dim20 = movRod(scene, dimMat, 1.1);
  const scaleCrew = kit.crowd(scene, 4, [-6, -3, 6, 3], 6.5, 71);
  const lblShell = kit.label(scene, 'STAINLESS STEEL SHELLS', [0, 0, 0], 1);
  const lbl180 = kit.label(scene, '180°', [0, 0, 0], 1);
  const lbl200 = kit.label(scene, '200+ CLOSURES', [0, 0, 0], 1);
  const lbl1982 = kit.label(scene, 'SINCE 1982', [0, 0, 0], 1);
  const title = kit.label(scene, 'THAMES BARRIER', [0, 0, 0], 1);
  const sub = kit.label(scene, 'London · 1982', [0, 0, 0], 1);

  // maintenance crew standing on the curved skin of gate 5 (upright when rotation = PI)
  const crew = [];
  for (const dz of [-14, -6, 8, 17]) { const p = kit.person(gates[5], [0, -13.02, dz], 1.1); p.rotation.z = Math.PI; crew.push(p); }
  // drips falling off gate 5 as it comes out of the water
  const drips = [], rD = rng(8);
  for (let n = 0; n < 40; n++) drips.push({ m: kit.box(scene, [0.22, 0.9, 0.22], 0xd6ecf6, [0, 0, 0], { center: true }), a: rD(), z: G5.z0 + 3 + rD() * (G5.w - 6), ph: rD() });

  // Gus: rides gate 5 (child of the gate, so he rotates with it), then lands on a shell for the outro
  const gus = kit.pigeon(scene, 2.2);
  const gusRide = kit.pigeon(gates[5], 2.2); gusRide.rotation.z = Math.PI; gusRide.position.set(0, -13.05, 4); gusRide.rotation.y = Math.PI / 2;
  const whee = kit.bubble(scene, 'Wheee…', [0, 0, 0], 4.2);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.4);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- gate timeline ----------------
  const closeK = (i, t) => {           // 0 = open (flat), 1 = closed (defence) — shared by all gates
    const st = [2, 3, 4, 5, 6, 7, 8, 9, 0, 1].indexOf(i);
    if (t < T0(11)) return 0;
    if (t < T0(14)) return prog(t, T0(11) + 0.4 + Math.abs(i - 4.5) * 0.18, 2.4, ease.inOut);
    if (t < T0(15)) return 1 - prog(t, T0(14) + 0.3, D(14) - 0.4, ease.inOut);
    if (t < T0(19)) return 0;
    return prog(t, T0(19) + 0.3 + st * 0.3, 1.8, ease.inOut);
  };
  const rotOf = (i, t) => {
    if (i === 5 && t >= T0(16) && t < T0(19) + 1.2) {
      if (t < T0(18)) return Math.PI * prog(t, T0(16) + 0.1, D(16) + 2.9, ease.inOut);
      if (t < T0(19)) return Math.PI - (HP - 0.55) * prog(t, T0(18) + 0.4, D(18) - 0.6, ease.inOut);
      return lerp(HP + 0.55, HP, prog(t, T0(19), 1.2));
    }
    return HP * closeK(i, t);
  };

  // ---------------- helpers ----------------
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const hudList = [];   // [sprite, from, to, nx, ny, hFrac]
  const hud = (s, a, b, ny, h = 0.085, nx = 0) => hudList.push([s, a, b, nx, ny, h]);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  let dir;

  // ---------------- timeline ----------------
  on(t => {
    // sky + weather
    const gold = prog(t, T0(20) - 0.3, 1.6);
    setGolden(gold);
    const storm = t < T0(2) ? 1 : 0;
    if (gold <= 0) { scene.background = storm ? stormBg : dayBg; scene.fog.color.copy(storm ? stormFog : dayFog); }
    scene.fog.near = storm ? 140 : 260; scene.fog.far = storm ? 720 : 900;
    const fx = t < T0(1) ? -120 : t < T0(2) ? -340 : t >= T0(19) && t < T0(20) ? -40 : 0;
    const fz = t < T0(2) && t >= T0(1) ? 280 : t >= T0(16) && t < T0(19) ? G5.zc : 0;
    focusSun(fx, fz);
    water.userData.update(t);
    rainFx.userData.update(t, camera.position, storm);

    // water x-ray
    let xr = 0;
    if (t >= T0(8) && t < T0(11)) xr = 1.15 * prog(t, T0(8) + 0.1, 0.6);
    else if (t >= T0(11) && t < T0(11) + 0.8) xr = 1 - prog(t, T0(11), 0.8);
    else if (t >= T0(12) && t < T0(13)) xr = prog(t, T0(12) + 0.2, 0.6);
    else if (t >= T0(13) && t < T0(15)) xr = 0.5;
    xr = Math.min(xr, 0.85);
    water.material.opacity = 1 - 0.7 * xr;

    // S0-S1 surge
    surge.visible = t < T0(2);
    surge.position.x = t < T0(1) ? 80 - 25 * t : lerp(-200, -520, prog(t, T0(1), D(1) + 0.4, ease.linear));
    const fl = prog(t, T0(1) + 1.0, 2.6, ease.out);
    flood.visible = t >= T0(1) + 0.9 && t < T0(2); flood.position.y = lerp(LAND - 0.5, LAND + 2.4, fl);
    runners.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(2); p.position.z = BANK + 44 + (n % 5) * 2 + Math.max(0, t - T0(1)) * (3 + (n % 3)); p.position.y = LAND + Math.abs(Math.sin(t * 10 + n)) * 0.25; });

    // S2-S5 wall
    wallG.visible = t >= T0(2) && t < T0(6);
    wallG.scale.y = Math.max(0.001, prog(t, T0(2) + 0.15, 1.5, ease.out) * (1 - prog(t, T0(5) + 0.1, 1.5, ease.in)));

    // ships
    traffic.forEach(s => {
      const x = -800 + (((s.x0 + s.v * t) % 1600) + 1600) % 1600;
      s.g.position.set(x, Math.sin(t * 1.6 + s.z) * 0.4, s.z); s.g.rotation.y = s.v > 0 ? 0 : Math.PI; s.g.rotation.x = Math.sin(t * 1.3 + s.z) * 0.03;
      s.g.visible = (t < T0(2) || t >= T0(6)) && !(Math.abs(x) < 60 && gatesBusy(t)) && !(t >= T0(8) && t < T0(11) && Math.abs(x) < 90);
    });
    H1.visible = t < T0(1); H1.position.set(-292 - 9 * t, Math.sin(t * 2) * 0.3, open[4].zc - 2); H1.rotation.y = Math.PI;
    H0.visible = t < T0(1); { const hx = -197 - 9 * t, d = hx - surge.position.x, hh = d < -7 ? 0 : d < 0 ? 13 * (d + 7) / 7 : Math.max(0, 13 * (1 - d / 60));
      H0.position.set(hx, hh * 0.8, open[4].zc); H0.rotation.y = Math.PI; H0.rotation.z = d > -7 && d < 0 ? -0.25 : d >= 0 && d < 60 ? 0.12 : 0; }
    const queue = (sh, z, stop, arrive, resume, v, head) => {
      sh.visible = t >= T0(2) && t < T0(6); sh.rotation.y = head > 0 ? 0 : Math.PI;
      const x = t < resume ? stop - head * Math.max(0, arrive - t) * v : stop + head * (t - resume) * v * 0.9;
      sh.position.set(x, Math.sin(t * 1.6 + z) * 0.4, z); sh.rotation.x = Math.sin(t * 1.3 + z) * 0.03; sh.userData.x = x;
    };
    queue(A, G5.zc, 64, T0(4) + 0.6, T0(5) + 0.8, 14, -1);
    queue(B, G4.zc, 72, T0(4) + 1.4, T0(5) + 1.1, 12, -1);
    queue(C, G5.zc, 150, T0(4) + 2.0, T0(5) + 1.5, 12, -1);
    queue(Dd, open[3].zc, 68, T0(4) + 1.0, T0(5) + 1.0, 12, -1);
    queue(E, open[6].zc, -66, T0(4) + 1.2, T0(5) + 0.9, 12, 1);
    vis(honk, t, T0(4) + 0.5, T0(5)); honk.position.set(A.position.x - 28, 21, A.position.z); if (honk.visible) pop(honk, t, T0(4) + 0.5);
    vis(honk2, t, T0(4) + 1.6, T0(5)); honk2.position.set(C.position.x - 28, 21, C.position.z); if (honk2.visible) pop(honk2, t, T0(4) + 1.6);
    X.visible = t >= T0(10) && t < T0(11); X.position.set(42 - 15 * (t - T0(10)), 0, G4.zc); X.rotation.y = Math.PI;

    wheel.visible = t >= T0(9) + 0.5 && t < T0(10); if (wheel.visible) { const k = prog(t, T0(9) + 0.5, 0.8, ease.out); wheel.material.opacity = k; wheel.rotation.z = (1 - k) * 2; }
    // S6 dimension
    const dk = t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.1, D(6) - 0.5, ease.inOut) : 0;
    kit.growRod(dim, dk); ticks[0].visible = dk > 0; ticks[1].visible = dk > 0.98;

    // barrier
    const built = t >= T0(7);
    pierG.forEach((g, n) => { g.visible = built && !(n === 3 && t >= T0(8) && t < T0(10)); if (built) { const k = prog(t, T0(7) + 0.2 + n * 0.36, 0.55, ease.back); g.scale.set(1, Math.max(0.001, k), 1); } });
    shellG.forEach((g, n) => { const ta = T0(15) + 0.25 + Math.abs(n - 4) * 0.45; g.visible = t >= ta; if (g.visible) kit.popScale(g, prog(t, ta, 0.6, ease.back)); });
    shellMat.emissiveIntensity = t >= T0(15) && t < T0(16) ? 0.25 * Math.max(0, Math.sin((t - T0(15)) * 2.2)) : 0;
    for (const i of RISING) {
      const g = gates[i]; g.visible = built && t >= T0(7) + 1.5; g.rotation.z = rotOf(i, t);
    }
    for (const i of RADIAL) { const g = radials[i]; g.visible = built && t >= T0(7) + 1.5; g.rotation.z = HP + HP * closeK(i, t); }
    rams.forEach(r => {
      const g = gates[r.i], vis_ = g.visible && !(r.i === 3 && r.s > 0 && t >= T0(8) && t < T0(10)); r.cyl.visible = r.pis.visible = r.br.visible = vis_;
      if (!vis_) return;
      const a = g.rotation.z, L = g.userData.tipLocal.y, tip = new THREE.Vector3(-L * Math.sin(a), g.position.y + L * Math.cos(a), r.z);
      const dirv = tip.clone().sub(r.anchor).normalize();
      setRod(r.cyl, r.anchor, r.anchor.clone().addScaledVector(dirv, 8)); setRod(r.pis, r.anchor, tip);
    });
    // S12 scale rod + crew
    const g4 = gates[4], cy4 = g4.position.y;
    dim20.visible = t >= T0(12) && t < T0(13);
    if (dim20.visible) { const k = prog(t, T0(12) + 0.3, 1.0, ease.out); setRod(dim20, new THREE.Vector3(2, cy4 - 10.2, G4.zc - 16), new THREE.Vector3(2, cy4 + 10.2, G4.zc - 16), k); }
    scaleCrew.forEach((p, n) => { p.visible = t >= T0(12) && t < T0(15); p.position.set(-8 + n * 2.2 + Math.sin(t * 1.5 + n) * 0.6, 6.5 + 0.6, -2 + (n % 2) * 2.5 + 0); });
    // S17 crew + drips on gate 5
    crew.forEach((p, n) => (p.visible = t >= T0(17) + 2.0 && t < T0(18)));
    const g5 = gates[5], a5 = g5.rotation.z;
    drips.forEach(d => {
      const on_ = t >= T0(16) + 1.2 && t < T0(18) + 1;
      const aa = a5 - 0.87 + d.a * 1.74;  // angle on the arc of the drip origin
      const ox = 13 * Math.sin(aa), oy = g5.position.y - 13 * Math.cos(aa);
      const ph = ((t * 1.4 + d.ph) % 1), y = oy * (1 - ph);
      d.m.visible = on_ && oy > 0.5 && y > 0; d.m.position.set(ox, y, d.z);
    });

    // Gus
    gusRide.visible = t >= T0(18) - 0.2 && t < T0(19) + 1.2;
    gusRide.userData.flap(t, t < T0(18) + 0.3 || (t > T0(18) + 2.6 && t < T0(18) + 3.6));
    let gOn = false;
    if (t >= T0(18) - 0.6 && t < T0(18)) { gOn = false; }
    if (t >= T0(20) + 0.8) {
      gOn = true; const k = prog(t, T0(20) + 0.8, 1.6, ease.out), top = piers[4];
      gus.position.set(lerp(-40, 8.6, k), 6.5 + 18 + lerp(25, 0, k), top.zc + lerp(-30, 0, k)); gus.rotation.y = -Math.PI * 0.75 + Math.sin(t * 2) * 0.15 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    { const wp = new THREE.Vector3(); gates[5].updateMatrixWorld(true); gusRide.getWorldPosition(wp);
      whee.position.set(wp.x - 1, wp.y + 4.5, wp.z - 2); vis(whee, t, T0(18) + 1.2, T0(19)); if (whee.visible) pop(whee, t, T0(18) + 1.2); }

    // screen-anchored labels (titles, numbers) — keep clear of the caption band (ny -0.16..0.16)
    if (dir) dir.apply(t);
    next.visible = false;
    if (t >= T0(21) + 0.3) { camera.updateMatrixWorld(); const cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      next.position.copy(gus.position).addScaledVector(cr, 2.6).add(new THREE.Vector3(0, -1.2, 0)); pop(next, t, T0(21) + 0.3); }
    for (const [s, a, b, nx, ny, h] of hudList) {
      if (t < a || t >= b) { s.visible = false; continue; }
      placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back));
    }
  });

  hud(lbl1953, T0(1) + 0.3, T0(2), 0.62, 0.11);
  hud(lbl520, T0(6) + 1.2, T0(7), 0.62, 0.11);
  hud(lblPiers, T0(7) + 0.5, T0(8), 0.64, 0.08);
  hud(lblSector, T0(9) + 0.6, T0(10), 0.64, 0.075);
  hud(lbl90, T0(11) + 1.4, T0(12), 0.62, 0.11);
  hud(lbl20, T0(12) + 0.5, T0(13), 0.64, 0.085);
  hud(lbl3000, T0(12) + 2.6, T0(13), -0.62, 0.085);
  hud(lblShell, T0(15) + 0.6, T0(16), 0.64, 0.072);
  hud(lbl180, T0(17) + 2.2, T0(18), 0.62, 0.11);
  hud(lbl200, T0(19) + 2.6, T0(20), 0.64, 0.085);
  hud(lbl1982, T0(19) + 1.0, T0(20), -0.62, 0.075);
  hud(title, T0(20) + 0.5, 1e9, 0.68, 0.1);
  hud(sub, T0(20) + 1.0, 1e9, 0.47, 0.06);

  // ---------------- camera ----------------
  dir = withFollow(new Director(camera, { push: 0.25, drift: 0.6 }));
  const z4 = G4.zc, z5 = G5.zc;
  // S0 hook: low fast run up the river into the storm, surge wave coming
  dir.follow(0, (t, u) => { const x = -250 + 34 * t; return { pos: [x, 9 + Math.sin(t * 1.7) * 0.8, z4 - 15], look: [x + 45, 6, z4 + 4] }; })
    // S1 flooded riverside street
    .add({ t0: T0(1), from: { pos: [-300, 24, BANK - 50], look: [-345, 4, BANK + 40] }, to: { pos: [-372, 13, BANK - 18], look: [-355, 5, BANK + 46] } })
    // S2 the wall rises
    .add({ t0: T0(2), from: { pos: [-110, 28, -210], look: [0, 4, -130] }, to: { pos: [-85, 20, 60], look: [0, 4, 130] } })
    // S3-S4 ship heads for the wall, queue builds up
    .add({ t0: T0(3), from: { pos: [20, 12, 78], look: [60, 6, 35] }, to: { pos: [200, 22, 78], look: [175, 6, 0] }, ease: ease.linear, push: 0.05, drift: 0.2 })
    // S5 wall sinks, ships move again
    .add({ t0: T0(5), from: { pos: [110, 8, -62], look: [80, 5, 0] }, to: { pos: [-50, 10, -62], look: [-60, 4, 20] }, ease: ease.linear, push: 0.05, drift: 0.2 })
    // S6 520 m
    .follow(T0(6), (t, u) => { const k = prog(t, T0(6) + 0.1, D(6) - 0.5, ease.inOut), z = -BANK + 2 * BANK * k; return { pos: [-42, 15, Math.max(-245, z - 40)], look: [0, 7, z + 12] }; })
    // S7 piers pop one by one
    .add({ t0: T0(7), from: { pos: [-75, 30, -300], look: [0, 3, -215] }, to: { pos: [-70, 26, 210], look: [0, 3, 280] }, push: 0, drift: 0.05, ease: ease.linear })
    // S8-S9 x-ray: gate lying in its sill
    .add({ t0: T0(8), from: { pos: [-62, 9, -112], look: [-8, -8, -64] }, to: { pos: [48, 5, -100], look: [8, -7, -58] }, push: 0.1, drift: 0.1, ease: ease.linear })
    // S10 ship glides over the gate
    .follow(T0(10), (t, u) => { const x = X.position.x; return { pos: [x + 40 - 80 * u, 28, z4 - 40], look: [lerp(20, -20, u), -6, z4] }; })
    // S11 gates rotate up
    .add({ t0: T0(11), from: { pos: [38, 10, -175], look: [0, 2, -125] }, to: { pos: [34, 10, 40], look: [0, 2, 80] }, push: 0, drift: 0.1, ease: ease.linear })
    // S12 20 m / 3000 t (x-ray)
    .add({ t0: T0(12), from: { pos: [-50, 2, -110], look: [0, -2, -75] }, to: { pos: [-40, 8, 20], look: [0, -1, -15] }, drift: 0.1, ease: ease.linear })
    // S13-S14 arms and rams on pier 4
    .add({ t0: T0(13), orbit: { center: [0, 4, -8], radius: 44, radius2: 34, height: 18, height2: 12, a0: -2.95, a1: -1.95, lookY: 0 }, push: 0 })
    // S15 shells pop along the piers
    .add({ t0: T0(15), from: { pos: [-48, 40, -200], look: [0, 12, -150] }, to: { pos: [-46, 30, 170], look: [0, 12, 220] }, push: 0, drift: 0.05, ease: ease.linear })
    // S16-S17 gate 5 turns all the way over
    .add({ t0: T0(16), orbit: { center: [0, 2, z5], radius: 50, radius2: 36, height: 12, height2: 18, a0: -2.4, a1: -0.85, lookY: 4 }, push: 0 })
    // S18 Gus rides the gate
    .follow(T0(18), (t, u) => {
      const a = gates[5].rotation.z, y0 = gates[5].position.y;
      const gx = 13.05 * Math.sin(a), gy = y0 - 13.05 * Math.cos(a), gz = z5 + 4;
      const nx = Math.sin(a), ny = -Math.cos(a);
      return { pos: [gx + nx * 20 - 4, gy + ny * 20 + 6, gz - 20 + 34 * u], look: [gx, gy - 9, gz] };
    })
    // S19 finale ripple
    .add({ t0: T0(19), from: { pos: [-80, 30, -250], look: [0, 4, -150] }, to: { pos: [-70, 26, 130], look: [0, 4, 210] }, push: 0, drift: 0.1 })
    // S20-S21 golden hero, ending close on the centre pier with Gus
    .add({ t0: T0(20), from: { pos: [-140, 18, -170], look: [0, 10, -60] }, to: { pos: [-28, 40, 26], look: [8, 36, 0] }, ease: ease.inOut, push: 0, drift: 0.3 });

  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(3), T0(8), T0(13), at(/^1953/), at(/^520/), at(/^nine/i), at(/^90/), at(/^20$/), at(/^,?000/), at(/^200/), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const [s, a] of hudList.map(h => [h[0], h[1]])) if (a < 1e8) sfx.push({ t: a, type: 'pop' });
  sfx.push({ t: T0(2) + 1.4, type: 'thud' }, { t: T0(4) + 0.5, type: 'pop' }, { t: T0(13), type: 'ding' }, { t: T0(11) + 2.6, type: 'thud' }, { t: T0(18) + 1.2, type: 'pop' }, { t: T0(21) + 0.3, type: 'pop' });

  console.error(`thames-barrier: ${piers.length} piers, ${RISING.length} rising + ${RADIAL.length} radial gates`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
