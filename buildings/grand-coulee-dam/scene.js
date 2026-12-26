// Grand Coulee Dam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { H, RIM, hw, thick, PIT, ARCH, archPt, instBoxes, excavator, hud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  scene.fog.near = 320; scene.fog.far = 900;

  // ---------------- valley walls (basalt terraces) + the east mud hill ----------------
  const ROCK = [0x8d7a68, 0x6f6257, 0xa38f78, 0x7d6b5c, 0x5e544c, 0x9a8670];
  const MUD = [0x8a6440, 0x7a5636, 0x9b7148, 0x6d4c2f, 0xa47a50];
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
  const mudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 1 });
  const inMud = (x, s) => s > 0 && x > -70 && x < 90;
  const rr = rng(36), rocks = [], muds = [], chunks = [], mudChunks = [];
  for (let y0 = -16; y0 < RIM; y0 += 6) {
    const top = y0 + 6;
    for (let x = -760; x < 760; x += 20) {
      for (const s of [-1, 1]) {
        const mud = inMud(x + 10, s);
        const j = mud || Math.abs(x) < 120 ? 0 : rr() * 6;
        const zin = hw(Math.max(0, top)) + j, depth = top >= RIM ? 230 : 34;
        const col = mud ? MUD[Math.floor(rr() * MUD.length)] : (top >= RIM ? 0xb9a27e : ROCK[Math.floor(rr() * ROCK.length)]);
        (mud ? muds : rocks).push({ p: [x + 10, y0 + 3, s * (zin + depth / 2)], s: [20.2, 6, depth], c: col });
        if (top < RIM && top > 0) for (let q = 0; q < 2; q++) {
          const w = 1.6 + rr() * 3;
          (mud ? mudChunks : chunks).push({ p: [x + rr() * 20, top + w * 0.3, s * (zin - 2 - rr() * 2)], s: [w, w * 0.7, w * 0.8], r: rr() * 3, c: (mud ? MUD : ROCK)[Math.floor(rr() * 5)] });
        }
      }
    }
  }
  instBoxes(scene, rockMat, rocks); instBoxes(scene, rockMat, chunks, false);
  const mudMesh = instBoxes(scene, mudMat, muds), mudChunkMesh = instBoxes(scene, mudMat, mudChunks, false);
  for (const s of [-1, 1]) kit.plane(scene, [3000, 1400], 0xc9b48a, [0, RIM - 0.2, s * (hw(RIM) + 700)]);

  // valley floor with the excavation pit cut into the east side
  const floorC = 0xcdb994;
  const fl = (x0, x1, z0, z1) => kit.box(scene, [x1 - x0, 16, z1 - z0], floorC, [(x0 + x1) / 2, -16, (z0 + z1) / 2]);
  for (const s of [-1, 1]) {
    if (s < 0) fl(-800, 800, -125, -34);
    else { fl(-800, PIT.x0, 34, 125); fl(PIT.x1, 800, 34, 125); fl(PIT.x0, PIT.x1, 34, PIT.z0); fl(PIT.x0, PIT.x1, PIT.z1, 125); }
  }
  kit.box(scene, [PIT.x1 - PIT.x0, 2, PIT.z1 - PIT.z0], 0x8c8f93, [(PIT.x0 + PIT.x1) / 2, PIT.floor - 2, (PIT.z0 + PIT.z1) / 2]);   // granite
  kit.box(scene, [1600, 4, 70], 0x8a7a62, [0, -8, 0]);                                   // riverbed
  const rG = rng(12);
  for (let n = 0; n < 40; n++) kit.box(scene, [3 + rG() * 4, 1 + rG() * 1.5, 3 + rG() * 4], 0x7f8287, [PIT.x0 + 4 + rG() * 72, PIT.floor, PIT.z0 + 3 + rG() * 42]);

  // river water + foam
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.3, metalness: 0.1 });
  const river = new THREE.Mesh(new THREE.PlaneGeometry(1600, 70), waterMat); river.rotation.x = -Math.PI / 2; river.position.set(0, -0.6, 0); river.receiveShadow = true; scene.add(river);
  const foamMat = kit.mat(0xf4fbff, { roughness: 0.5 });
  const rF = rng(9), rT0 = rng(17), foam = [];
  for (let n = 0; n < 560; n++) { const m = kit.box(scene, [3 + rF() * 6, 0.14, 0.5 + rF() * 0.8], 0, [0, -0.5, 0], { material: foamMat }); m.castShadow = false; foam.push({ m, x0: rF() * 1600, z: (rF() - 0.5) * 62, v: 16 + rF() * 18 }); }
  // logs drifting (hook)
  const logs = [];
  for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 7, 8), kit.mat(0x7a5232)); m.rotation.z = Math.PI / 2; m.castShadow = true; scene.add(m); logs.push({ m, x0: -470 + n * 15, z: (rF() - 0.5) * 56, v: 22 + (n % 3) * 4 }); }
  for (let x = -520; x < -100; x += 7 + rT0() * 6) kit.tree(scene, [x, 0, -(38 + rT0() * 10)], 1.6 + rT0() * 1.2);
  // trees along both banks, and on the plateau
  const rT = rng(5);
  for (let n = 0; n < 150; n++) {
    const s = n % 2 ? 1 : -1, x = -620 + rT() * 560, z = s * (38 + rT() * 55);
    if (s > 0 && x > -80) continue;
    kit.tree(scene, [x, 0, z], 1.4 + rT() * 1.4);
  }
  for (let n = 0; n < 90; n++) { const x = 60 + rT() * 600, s = n % 2 ? 1 : -1, z = s * (40 + rT() * 60); if (s > 0 && x < 100) continue; kit.tree(scene, [x, 0, z], 1.3 + rT() * 1.2); }

  // ---------------- construction site props ----------------
  const exA = excavator(scene, kit, [10, PIT.floor, 70], -Math.PI / 2);
  const exB = excavator(scene, kit, [40, PIT.floor, 66], -Math.PI / 2 + 0.3, 0xe86a5c);
  const exC = excavator(scene, kit, [-8, PIT.floor, 62], -Math.PI / 2 - 0.4);
  const trucks = [];
  for (let n = 0; n < 8; n++) { const c = kit.car(scene, [0, 0, 0], [0xf2b632, 0xe86a5c, 0x4f8fd6, 0x6cc3a0][n % 4], 0); c.scale.setScalar(1.3); trucks.push({ c, u0: n / 8 }); }
  const crew = kit.crowd(scene, 40, [PIT.x0 + 4, PIT.z0 + 2, PIT.x1 - 4, PIT.z0 + 26], PIT.floor, 5);
  const crewTop = kit.crowd(scene, 50, [-60, 36, 120, 50], 0, 8);

  // planned (naive) wall, S1
  const planMat = kit.mat(0xe4ddcf, { unique: true });
  const plan = new THREE.Group(); scene.add(plan);
  for (let L = 0; L < 6; L++) { const y = L * 10; kit.box(plan, [thick(y + 5), 10, 2 * hw(y + 10) - 6], 0, [thick(y + 5) / 2, y, 0], { material: planMat }); }
  // ghost wall, hook
  const ghostMat = kit.mat(0xff8a2b, { unique: true, transparent: true, opacity: 0.8, emissive: 0xff6a10, emissiveIntensity: 0.6 });
  const ghost = kit.box(scene, [3, H, 2 * hw(H)], 0, [20, 0, 0], { material: ghostMat }); ghost.castShadow = false;

  // sliding mud chunks
  const slideMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
  const slide = [], rS = rng(21);
  const slideGeo = new THREE.BoxGeometry(1, 1, 1);
  for (let n = 0; n < 170; n++) {
    const ys = 4 + rS() * 34, x = PIT.x0 + 4 + rS() * 72;
    const m = new THREE.Mesh(slideGeo, slideMat); m.castShadow = true; m.receiveShadow = true;
    const w = 2.2 + rS() * 3.2; m.scale.set(w, w * 0.7, w * 0.9); scene.add(m);
    const col = new THREE.Color(MUD[n % MUD.length]);
    m.material = new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }); m.userData.base = col.clone();
    slide.push({ m, a: V3(x, ys + 1.5, hw(ys) + 1.5), b: V3(x + (rS() - 0.5) * 6, PIT.floor + 1 + rS() * 8, 58 + rS() * 24), d: rS(), spin: rS() * 4 });
  }
  const slidePos = (c, k) => { const p = c.a.clone().lerp(c.b, k); p.y += Math.sin(k * Math.PI) * 2.5; return p; };

  // timber barrier, S4
  const barrier = [];
  for (let n = 0; n < 16; n++) {
    const piv = new THREE.Group(); piv.position.set(PIT.x0 + 6 + n * 4.4, PIT.floor, 97); scene.add(piv);
    kit.box(piv, [4.2, 24, 1.4], 0xd9a066, [0, 0, 0]);
    kit.box(piv, [0.7, 24, 2.4], 0x7a5232, [1.9, 0, -1.2]);
    barrier.push({ piv, d: n });
  }

  // frozen arch, pipes, refrigeration plant
  const iceMat = kit.mat(0xd6f1ff, { unique: true, transparent: true, opacity: 0.92, emissive: 0x9fdcff, emissiveIntensity: 0.25, roughness: 0.25 });
  const arch = [], NA = 20;
  for (let i = 0; i < NA; i++) {
    const [x, z, a] = archPt((i + 0.5) / NA), seg = 2 * ARCH.r * Math.sin(ARCH.a / NA) * 1.04;
    const m = kit.box(scene, [seg, 28, 9], 0, [x, PIT.floor, z], { material: iceMat }); m.rotation.y = a;
    arch.push({ m, i });
  }
  const brineMat = kit.mat(0x37b6ff, { unique: true, emissive: 0x1a8fff, emissiveIntensity: 0.9 });
  const pipes = [];
  for (let i = 0; i < 30; i++) for (const r of [ARCH.r - 1, ARCH.r + 6]) {
    const [x, z] = archPt((i + 0.5) / 30, r), ytop = r > ARCH.r ? 18 : 16;
    pipes.push({ rod: kit.rod(scene, [x, ytop, z], [x, PIT.floor - 1, z], 0.45, 0, { material: brineMat }), i });
  }
  const header = [];
  for (let i = 0; i < 24; i++) { const a = archPt(i / 24, ARCH.r + 2.5), b = archPt((i + 1) / 24, ARCH.r + 2.5); header.push(kit.rod(scene, [a[0], 17, a[1]], [b[0], 17, b[1]], 0.8, 0, { material: brineMat })); }
  const plant = new THREE.Group(); plant.position.set(86, 0, 58); scene.add(plant);
  kit.box(plant, [16, 8, 10], 0xd9d4cb, [0, 0, 0]); kit.box(plant, [17, 1.2, 11], 0x8e959c, [0, 8, 0]);
  const comp = []; for (let i = 0; i < 3; i++) comp.push(kit.box(plant, [3, 3, 3], 0x4f8fd6, [-5 + i * 5, 9.2, 0]));
  for (let i = 0; i < 2; i++) kit.box(plant, [1.4, 6, 1.4], 0x8e959c, [-5 + i * 10, 9, 3.5]);
  const feed = kit.rod(scene, [78, 6, 58], archPt(1, ARCH.r + 2.5).slice(0, 1).concat([17, archPt(1, ARCH.r + 2.5)[1]]), 0.8, 0, { material: brineMat });
  const frost = [], rFr = rng(44), frostMat = kit.mat(0xffffff, { unique: true, emissive: 0xdff4ff, emissiveIntensity: 0.6 });
  for (let n = 0; n < 160; n++) { const y = rFr() * 44, x = PIT.x0 - 30 + rFr() * 140; const m = kit.box(scene, [0.9, 0.9, 0.9], 0, [x, y + 1, hw(y) + 0.6 + rFr()], { material: frostMat, center: true }); m.castShadow = false; frost.push({ m, ph: rFr() * 6 }); }

  // ---------------- the dam: blocks (columns × lifts) ----------------
  const NL = 10, LH = H / NL, BW = 12;
  const liftMats = [], blocks = [];
  const CONC = new THREE.Color(0xe4ddcf), HOT = new THREE.Color(0xff8a3d);
  for (let L = 0; L < NL; L++) liftMats.push(kit.mat(0xe4ddcf, { unique: true, emissive: 0xff4a10, emissiveIntensity: 0 }));
  for (let L = 0; L < NL; L++) {
    const y0 = L * LH, t = thick(y0 + LH / 2), lim = hw(y0 + LH) + 4;
    const nC = Math.ceil(lim / BW);
    for (let c = -nC; c < nC; c++) {
      const zc = (c + 0.5) * BW;
      if (Math.abs(zc) - BW / 2 > lim) continue;
      const m = kit.box(scene, [t, LH, BW - 0.5], 0, [t / 2, y0, zc], { material: liftMats[L] }); m.visible = false;
      blocks.push({ m, L, c, zc, y0, t, stag: (Math.abs(c) % 2) * 0.6 + ((c + 40) % 3) * 0.25 });
    }
  }
  // joints (grout) between columns
  const groutMat = kit.mat(0xfff1a0, { unique: true, emissive: 0xffc93a, emissiveIntensity: 1, transparent: true, opacity: 0.95 });
  const joints = [];
  for (let c = -15; c <= 15; c++) {
    const z = c * BW; const top = Math.min(H, (Math.abs(z) - 100) / 1.1 < 0 ? H : H - Math.max(0, (Math.abs(z) - hw(0)) / 1.1));
    if (Math.abs(z) > hw(H)) continue;
    const y0 = Math.max(0, (Math.abs(z) - 100) / 1.1);
    const m = kit.box(scene, [thick(y0) + 0.6, H - y0, 0.9], 0, [(thick(y0) + 0.6) / 2 - 0.3, y0, z], { material: groutMat }); m.visible = false; m.castShadow = false;
    joints.push({ m, c, top });
  }
  // cooling pipes inside the blocks (x-ray)
  const coolMat = kit.mat(0x37b6ff, { unique: true, emissive: 0x1a8fff, emissiveIntensity: 0.9 });
  const coolPipes = [];
  blocks.forEach(b => {
    for (const fr of [0.3, 0.7]) for (const dy of [-LH * 0.22, LH * 0.22]) {
      const x = b.t * fr, y = b.y0 + LH / 2 + dy;
      const rod = kit.rod(scene, [x, y, b.zc - BW * 0.42], [x, y, b.zc + BW * 0.42], 0.4, 0, { material: coolMat }); rod.visible = false;
      coolPipes.push({ rod, L: b.L });
    }
  });
  // heat shimmer + cracks (S10)
  const heat = [], rHt = rng(77), heatMat = kit.mat(0xffc37a, { unique: true, emissive: 0xff7a1a, emissiveIntensity: 1, transparent: true, opacity: 0.85 });
  for (let n = 0; n < 70; n++) { const m = kit.box(scene, [1.4, 1.4, 1.4], 0, [0, 0, 0], { material: heatMat, center: true }); m.castShadow = false; heat.push({ m, z: (rHt() - 0.5) * 300, x: -2 - rHt() * 10, ph: rHt() * 3 }); }
  const cracks = new THREE.Group(); scene.add(cracks);
  const crackMat = kit.mat(0x2a2522), rC = rng(4);
  for (let n = 0; n < 9; n++) {
    let p = [-0.4, 8 + rC() * 44, (rC() - 0.5) * 220];
    for (let q = 0; q < 4; q++) { const np = [-0.4, clamp(p[1] + (rC() - 0.5) * 18, 2, H - 2), p[2] + (rC() - 0.5) * 18]; kit.rod(cracks, p, np, 0.5, 0, { material: crackMat }); p = np; }
  }

  // cableway (S9-S13)
  const cableway = new THREE.Group(); scene.add(cableway);
  for (const x of [14, 30]) {
    kit.rod(cableway, [x, RIM + 30, -hw(RIM) - 10], [x, RIM + 30, hw(RIM) + 10], 0.3, 0x333333);
    for (const s of [-1, 1]) kit.box(cableway, [3, 32, 3], P.crane, [x, RIM - 2, s * (hw(RIM) + 10)]);
  }
  const buckets = [];
  for (let n = 0; n < 2; n++) {
    const g = new THREE.Group(); cableway.add(g); kit.box(g, [4, 4, 4], 0x6b6f75, [0, -2, 0]); kit.box(g, [4.4, 0.5, 4.4], 0x3a3f47, [0, 0, 0]);
    const rope = kit.rod(cableway, [0, 0, 0], [0, 1, 0], 0.12, 0x333333);
    buckets.push({ g, rope, x: n ? 30 : 14, ph: n * 0.5 });
  }
  const pour = [], pourMat = kit.mat(0xb9b3a8);
  for (let n = 0; n < 40; n++) pour.push({ m: kit.box(scene, [0.9, 0.9, 0.9], 0, [0, 0, 0], { material: pourMat, center: true }), b: n % 2, ph: (n / 40) });

  // ---------------- finished dam furniture ----------------
  const fin = new THREE.Group(); scene.add(fin);
  const resMat = new THREE.MeshStandardMaterial({ color: 0x3f8ab4, roughness: 0.25, metalness: 0.1 });
  const reservoir = new THREE.Mesh(new THREE.PlaneGeometry(800, 2 * hw(H) + 30), resMat); reservoir.rotation.x = -Math.PI / 2; reservoir.position.set(-400.3, 0, 0); reservoir.receiveShadow = true; scene.add(reservoir);
  const ripples = [];
  for (let n = 0; n < 260; n++) { const m = kit.box(scene, [3 + rF() * 5, 0.12, 0.6 + rF() * 0.7], 0, [0, 0, 0], { material: foamMat }); m.castShadow = false; ripples.push({ m, x0: rF() * 400, z: (rF() - 0.5) * 300, v: 3 + rF() * 5 }); }
  // spillway: a bright sheet on the downstream face (centre), plus foam sliding down
  const SPZ = 40;
  const spillMat = kit.mat(0xd8f1ff, { unique: true, transparent: true, opacity: 0.85, emissive: 0xaee3ff, emissiveIntensity: 0.3 });
  const faceA = V3(thick(H) + 0.6, H + 0.5, 0), faceB = V3(thick(0) + 0.6, 0, 0), faceL = faceA.distanceTo(faceB);
  const sheet = kit.box(fin, [0.8, faceL, 2 * SPZ], 0, [0, 0, 0], { material: spillMat, center: true });
  sheet.position.set((faceA.x + faceB.x) / 2, H / 2, 0); sheet.rotation.z = Math.atan2(faceB.x - faceA.x, faceA.y - faceB.y); sheet.castShadow = false;
  const spillFoam = [], rSp = rng(55);
  for (let n = 0; n < 150; n++) { const m = kit.box(fin, [1.4, 3.5, 3 + rSp() * 4], 0, [0, 0, 0], { material: foamMat, center: true }); m.castShadow = false; spillFoam.push({ m, u0: rSp(), z: (rSp() - 0.5) * 2 * (SPZ - 3) }); }
  const toeFoam = [];
  for (let n = 0; n < 80; n++) { const m = kit.box(fin, [2 + rSp() * 3, 1.2, 2 + rSp() * 3], 0, [0, 0, 0], { material: foamMat, center: true }); m.castShadow = false; toeFoam.push({ m, x: 47 + rSp() * 30, z: (rSp() - 0.5) * 2 * SPZ, ph: rSp() * 3 }); }
  // powerhouses
  for (const s of [-1, 1]) {
    kit.box(fin, [24, 18, 60], 0xe4ddcf, [thick(0) + 10, 0, s * (SPZ + 36)]);
    for (let z = SPZ + 10; z < SPZ + 64; z += 7) kit.box(fin, [24.4, 12, 2.4], 0xc9c1b1, [thick(0) + 10, 3, s * z]);
  }
  // crest road: parapets + cars
  for (const dx of [0.4, thick(H) - 0.4]) kit.box(fin, [0.8, 1.4, 2 * hw(H)], 0xf4f1ea, [dx, H, 0]);
  const crestCars = [];
  for (let n = 0; n < 12; n++) { const c = kit.car(fin, [0, H, 0], P.cars[n % P.cars.length], 0); c.scale.setScalar(0.7); crestCars.push({ c, u0: n / 12, lane: n % 2 }); }
  // pumping plant + six pipes up the west wall + feeder canal
  const pumpMat = kit.mat(0x5aa9d6, { unique: true }), pumpWater = kit.mat(0xffffff, { unique: true, emissive: 0xbfe8ff, emissiveIntensity: 1 });
  const pump = new THREE.Group(); scene.add(pump);
  const PX = [-150, -140, -130, -120, -110, -100];
  kit.box(pump, [66, 5, 10], 0xe4ddcf, [-125, H - 5, -hw(H - 5) + 6]);
  const pumpLines = PX.map(x => { const A = [x, H - 1, -hw(H - 1) + 3], B = [x, RIM + 2, -hw(RIM) - 6]; kit.rod(pump, A, B, 1.6, 0, { material: pumpMat, shadow: true }); return [V3(...A), V3(...B)]; });
  const pumpBits = [];
  pumpLines.forEach((l, n) => { for (let q = 0; q < 6; q++) pumpBits.push({ m: kit.box(pump, [1.8, 1.8, 1.8], 0, [0, 0, 0], { material: pumpWater, center: true }), l, u0: q / 6 + n * 0.07 }); });
  const canal = kit.box(pump, [700, 1, 12], 0, [-475, RIM - 0.4, -hw(RIM) - 14], { material: waterMat });
  const canalBits = [];
  for (let n = 0; n < 40; n++) canalBits.push({ m: kit.box(pump, [5, 0.3, 1], 0, [0, RIM + 0.2, 0], { material: foamMat }), x0: n * 18, z: -hw(RIM) - 14 + (n % 3 - 1) * 3 });
  // farmland on the west plateau
  const farm = new THREE.Group(); scene.add(farm);
  const fields = [], pivots = [], tractors = [], rFa = rng(66);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
    const x = -560 + i * 52, z = -hw(RIM) - 50 - j * 52;
    const f = kit.box(farm, [46, 0.6, 46], [0x86c26a, 0x9ccf7a, 0x6faa55, 0xb5d77a][Math.floor(rFa() * 4)], [x, RIM + 0.05, z]); f.castShadow = false;
    fields.push({ f, d: Math.hypot(i - 8, j) });
    if ((i + j) % 2 === 0) {
      const arm = new THREE.Group(); arm.position.set(x, RIM + 2.4, z); farm.add(arm);
      kit.box(arm, [22, 0.5, 0.5], 0xd9d4cb, [11, 0, 0]);
      for (let q = 1; q <= 3; q++) kit.box(arm, [0.4, 2.4, 0.4], 0x8e959c, [q * 7, -2.4, 0]);
      pivots.push({ arm, ph: rFa() * 6 });
    }
  }
  for (let n = 0; n < 6; n++) { const c = kit.car(farm, [0, RIM + 0.65, 0], 0x4caf50, 0); c.scale.setScalar(1.2); tractors.push({ c, n }); }
  // town on the east plateau
  const town = new THREE.Group(); town.position.set(150, RIM, 270); scene.add(town);
  kit.city(town, [-80, -60, 180, 160], { seed: 8, minH: 4, maxH: 14, cell: 16, fill: 0.7 });
  kit.crowd(town, 30, [-60, -60, 160, 120], 0, 3);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const GS = 4.2, GUS = V3(0.4, H + 1.4, 60);

  // ---------------- labels (HUD-placed every frame, kept out of the caption band) ----------------
  const L = (txt, h, o) => { const s = kit.label(scene, txt, [0, 0, 0], 4, o); s.visible = false; s.userData.frac = h; return s; };
  const lbl16 = L('1.6 KM LONG', 0.1);
  const lbl9 = L('9,000,000 m³ OF CONCRETE', 0.075);
  const lbl30 = L('ICE ARCH · 30 M', 0.09, { color: '#dff4ff' });
  const lbl15 = L('15 M BLOCKS · 1.5 M LIFTS', 0.075);
  const lbl3k = L('3,000+ KM OF PIPE', 0.09, { color: '#bfe8ff' });
  const lbl85 = L('↑ 85 M', 0.11, { color: '#bfe8ff' });
  const title = L('GRAND COULEE DAM', 0.11);
  const sub = L('Columbia River · Washington', 0.065);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 3); bubNext.visible = false;
  const huds = [];   // {s, nx, ny, frac}

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showHud = (s, t, a, b, nx = 0, ny = 0.62) => { s.visible = t >= a && t < b; s.userData.pk = Math.max(0.001, popK(t, a)); if (s.visible) huds.push({ s, nx, ny, frac: s.userData.frac }); };
  const W = words || [];
  const atAfter = (re, t0) => (W.find(w => w.s >= t0 && re.test(w.w)) || {}).s;
  const tW = (re, i, dflt) => { const v = atAfter(re, T0(i) - 0.05); return v != null && v < T1(i) ? v : T0(i) + dflt; };
  const w16 = tW(/kilomet/i, 0, 3.5), w9 = tW(/million|9/i, 1, 3.5), w30 = tW(/30|thirty/i, 7, 2.5), w15 = tW(/15|fifteen/i, 11, 2.2), w3k = tW(/3,?000|thousand/i, 12, 1.4), w85 = tW(/85|eighty/i, 14, 2.6);
  const tTopple = T0(4) + Math.min(2.6, D(4) * 0.6);

  // ---------------- timeline ----------------
  on(t => {
    huds.length = 0;
    const final = t >= T0(14);
    setGolden(prog(t, T0(15) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // river, foam, logs
    foam.forEach(f => { const x = -800 + ((f.x0 + f.v * t) % 1600 + 1600) % 1600; f.m.position.set(x, -0.5, f.z); f.m.visible = !(final && x < 0); });
    logs.forEach(l => { const x = l.x0 + l.v * t; l.m.position.set(x, -0.2, l.z + Math.sin(t + l.x0) * 1.5); l.m.rotation.y = Math.sin(t * 0.7 + l.z) * 0.4; l.m.visible = t < T0(1) && x < -20; });

    // ghost wall (hook)
    const gk = prog(t, 1.2, 1.6, ease.out); ghost.visible = t < T0(1) && gk > 0.01; ghost.scale.set(1, Math.max(0.01, gk), 1); ghost.position.y = H / 2 * ghost.scale.y; ghostMat.opacity = 0.72 + 0.12 * Math.sin(t * 8);
    showHud(lbl16, t, w16, T0(1));

    // planned wall, S1
    const pk = prog(t, T0(1) + 1.4, 2.2, ease.out); plan.visible = t >= T0(1) && t < T0(2) && pk > 0.01; plan.scale.y = Math.max(0.01, 0.7 * pk);
    showHud(lbl9, t, w9, T0(2));

    // excavators + trucks + crew (construction phases)
    const site = t >= T0(1) && t < T0(9);
    [exA, exB, exC].forEach((e, n) => { e.visible = site; e.userData.anim(t, n * 1.7, 1); });
    trucks.forEach((tr, n) => { tr.c.visible = t >= T0(1) && t < T0(14); const u = (tr.u0 + t * 0.045) % 1, x = lerp(-140, 200, u); tr.c.position.set(x, 0, n % 2 ? 40 : 45); tr.c.rotation.y = 0; });
    crew.forEach((p, n) => { p.visible = site; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const flee = t >= T0(2) && t < T0(3) ? (t - T0(2)) * 3 : 0; p.position.x = PIT.x0 + 4 + ((x0 - PIT.x0 + t * (1.2 + (n % 4) * 0.4)) % 70); p.position.z = (p.userData.z0 ?? (p.userData.z0 = p.position.z)) - flee; });
    crewTop.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(14); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + ((x0 + 60 + t * (1.5 + (n % 5) * 0.3)) % 180); });

    // mud slide
    const frozen = t >= T0(6) + 2.6;
    slide.forEach((c, n) => {
      let k = 0;
      if (t >= T0(2) && t < T0(3)) k = prog(t, T0(2) + 0.2 + c.d * (D(2) - 1.2), 1.0, ease.inOut);
      else if (t >= T0(3) && t < T0(9)) {
        const tf = Math.min(t, T0(6) + 2.6);
        k = ((tf - T0(3)) * 0.38 + c.d) % 1;
        if (t >= T0(4) && t < T0(5)) { const kb = (c.a.z - 99.5) / (c.a.z - c.b.z); k = t < tTopple + 0.3 ? Math.min(k, kb + (c.d - 0.5) * 0.05) : k; }
      }
      c.m.visible = t >= T0(2) && t < T0(9) && !(t >= T0(3) && t < T0(5) && n % 2 === 0);
      const p = slidePos(c, k); c.m.position.copy(p); c.m.rotation.set(k * c.spin, k * 2, 0);
      const ice = prog(t, T0(5) + 0.4 + c.d * 1.2, 0.8);
      c.m.material.color.copy(c.m.userData.base).lerp(new THREE.Color(0xd6f1ff), t >= T0(5) ? ice : 0);
    });
    // mud hill frosting + cutaway (from outside)
    const fr = t >= T0(5) && t < T0(9) ? prog(t, T0(5) + 0.2, 2.2) : 0;
    mudMat.color.setRGB(1, 1, 1).lerp(new THREE.Color(0xd8f2ff).multiplyScalar(1.6), fr * 0.75);
    const xr = t >= T0(6) && t < T0(7) ? prog(t, T0(6), 0.5) * (1 - prog(t, T1(6) - 0.1, 0.3)) : 0;
    mudMat.opacity = 1 - 0.7 * xr; mudMat.depthWrite = xr < 0.4;
    frost.forEach(f => { f.m.visible = fr > 0.05; f.m.scale.setScalar(Math.max(0.01, fr * (0.6 + 0.5 * Math.sin(t * 5 + f.ph)))); });

    // timber barrier, S4
    barrier.forEach(b => {
      const on = t >= T0(4) && t < T0(5); b.piv.visible = on; if (!on) return;
      const up = prog(t, T0(4) + 0.1 + b.d * 0.06, 0.6, ease.back);
      b.piv.scale.y = Math.max(0.01, up);
      b.piv.rotation.x = -1.45 * prog(t, tTopple + (b.d % 5) * 0.08, 0.9, ease.in);
    });

    // pipes + brine, S6+
    const pipeOn = t >= T0(6) && t < T0(9);
    pipes.forEach(p => kit.growRod(p.rod, pipeOn ? prog(t, T0(6) + 0.3 + p.i * 0.04, 0.7, ease.out) * (1 - prog(t, T0(7) + 0.6, 0.8)) : 0));
    header.forEach((h, n) => kit.growRod(h, pipeOn && t < T0(8) ? prog(t, T0(6) + 1.6 + n * 0.03, 0.3) : 0)); kit.growRod(feed, pipeOn ? prog(t, T0(6) + 1.4, 0.4) : 0);
    brineMat.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 7); brineMat.depthTest = t < T0(7);
    plant.visible = t >= T0(5) && t < T0(9); comp.forEach((c, n) => (c.position.y = 9.2 + Math.abs(Math.sin(t * 30 + n)) * 0.25));
    // ice arch, S7
    arch.forEach(a => { const on = t >= T0(7) && t < T0(9); const k = on ? prog(t, T0(7) + 0.2 + Math.abs(a.i - NA / 2) * 0.07, 0.7, ease.out) : 0; a.m.visible = k > 0.01; a.m.scale.y = Math.max(0.01, k); });
    showHud(lbl30, t, w30, T0(8));

    // Gus gag, S8: lands on the arch crest and skids along it
    let gusOn = false;
    if (t >= T0(8) && t < T0(9)) {
      gusOn = true; const tt = t - T0(8); gus.scale.setScalar(2.2);
      const land = prog(tt, 0, 1.1, ease.out), skid = prog(tt, 1.1, 2.6, ease.out);
      const [x, z, a] = archPt(lerp(0.08, 0.86, skid), ARCH.r);
      gus.position.set(lerp(x - 22, x, land), 14 + lerp(16, 0, land), lerp(z - 12, z, land));
      gus.rotation.set(0, -a + Math.PI * (tt > 1.1 ? 1 : 0.85) - (skid < 1 ? 0 : Math.sin(tt * 9) * 0.3), (tt > 1.1 && skid < 1) ? -0.25 : 0);
      gus.userData.flap(t, tt < 1.1 || (skid > 0.2 && skid < 0.95));
    }

    // dam blocks
    const pourStart = T0(9);
    blocks.forEach(b => {
      let k = 0;
      if (t >= T0(9) && t < T0(10)) k = clamp(prog(t, pourStart + 0.3, D(9) + 0.3) * 3 - b.L - b.stag * 0.5);
      else if (t >= T0(10) && t < T0(11)) k = clamp(prog(t, T0(10) - 0.2, 1.4, ease.out) * NL - b.L);
      else if (t >= T0(11) && t < T0(12)) k = prog(t, T0(11) + 0.2 + (b.L + b.stag) * (D(11) - 0.8) / (NL + 1.5), 0.4, ease.out);
      else if (t >= T0(12)) k = 1;
      b.m.visible = k > 0.01; b.m.scale.y = Math.max(0.02, k); b.m.position.y = b.y0 + LH * b.m.scale.y / 2;
    });
    liftMats.forEach((m, Li) => {
      let hot = 0;
      if (t >= T0(9) && t < T0(11)) hot = t < T0(10) ? 0.5 : 1;
      else if (t >= T0(11) && t < T0(12)) hot = 0.8;
      else if (t >= T0(12) && t < T0(13)) hot = 0.8 * (1 - prog(t, T0(12) + 0.8 + Li * 0.2, 1.4));
      m.color.copy(CONC).lerp(HOT, hot);
      m.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.45 + 0.25 * Math.sin(t * 6 + Li) : hot * 0.35;
      const x = t >= T0(12) && t < T0(13) ? prog(t, T0(12), 0.4) * (1 - prog(t, T1(12) - 0.1, 0.25)) : 0;
      if (m.transparent !== x > 0) { m.transparent = x > 0; m.needsUpdate = true; } m.opacity = 1 - 0.68 * x; m.depthWrite = x < 0.5;
    });
    coolPipes.forEach(p => kit.growRod(p.rod, t >= T0(12) && t < T0(13) ? prog(t, T0(12) + 0.3 + p.L * 0.12, 0.6, ease.out) : 0));
    coolMat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 7);
    heat.forEach(h => { const on = t >= T0(10) && t < T0(11); h.m.visible = on; if (!on) return; const u = (t * 0.5 + h.ph) % 1; h.m.position.set(h.x, H * 0.3 + u * 55, h.z); h.m.scale.setScalar(1.4 * (1 - u) + 0.2); h.m.rotation.set(t + h.ph, t * 1.3, 0); });
    cracks.visible = t >= T0(10) + 1.6 && t < T0(11); cracks.children.forEach((c, n) => kit.growRod(c, cracks.visible ? prog(t, T0(10) + 1.6 + (n % 9) * 0.12, 0.35) : 0));
    joints.forEach(j => { const on = t >= T0(13) && t < T0(14); j.m.visible = on && prog(t, T0(13) + 1.0 + Math.abs(j.c) * 0.08, 0.2) > 0.5; groutMat.opacity = 0.95 * (1 - prog(t, T1(13) - 0.6, 0.5)); });
    showHud(lbl15, t, w15, T0(12));
    showHud(lbl3k, t, w3k, T0(13));

    // cableway + pour
    cableway.visible = t >= T0(9) && t < T0(14);
    buckets.forEach((b, n) => {
      const u = ((t - T0(9)) * 0.16 + b.ph) % 1, z = lerp(-120, 120, Math.abs(u * 2 - 1)), drop = 22 + 10 * Math.abs(Math.sin(t * 1.1 + n));
      b.g.position.set(b.x, RIM + 30 - drop, z); b.g.rotation.z = Math.sin(t * 2 + n) * 0.12;
      b.rope.position.set(b.x, RIM + 30 - drop, z); b.rope.scale.y = drop;
    });
    pour.forEach(p => { const b = buckets[p.b]; const on = cableway.visible && t < T0(10); p.m.visible = on; if (!on) return; const u = (p.ph + t * 1.2) % 1; p.m.position.set(b.g.position.x + Math.sin(p.ph * 40) * 0.8, b.g.position.y - 4 - u * (b.g.position.y - 4 - 8), b.g.position.z + Math.cos(p.ph * 40) * 0.8); });

    // finale
    const lvl = final ? lerp(2, H - 4, t >= T0(15) ? 1 : prog(t, T0(14), 1.4, ease.out)) : -1;
    reservoir.visible = lvl > 0; reservoir.position.y = lvl;
    ripples.forEach(r => { const x = -400 + ((r.x0 + r.v * t) % 400); r.m.position.set(x, lvl + 0.08, r.z); r.m.visible = lvl > 0 && Math.abs(r.z) < hw(lvl) - 4; });
    fin.visible = final;
    const flow = t >= T0(15) ? 1 : prog(t, T0(14) + 0.6, 0.8);
    sheet.visible = final && flow > 0.02; sheet.scale.y = Math.max(0.01, flow);
    spillFoam.forEach(f => { f.m.visible = final && flow > 0.5; const u = (f.u0 + t * 0.9) % 1, p = faceA.clone().lerp(faceB, u); f.m.position.set(p.x + 0.8, p.y, f.z); f.m.rotation.z = sheet.rotation.z; });
    toeFoam.forEach(f => { f.m.visible = final && flow > 0.5; f.m.position.set(f.x + Math.sin(t * 2 + f.ph) * 2, 0.4 + Math.abs(Math.sin(t * 3 + f.ph)) * 1.5, f.z); f.m.scale.setScalar(0.7 + 0.4 * Math.sin(t * 4 + f.ph)); });
    crestCars.forEach(cc => { const span = hw(H) - 8, u = (cc.u0 + t * 0.06 * (cc.lane ? 1 : -1) + 10) % 1; cc.c.position.set(cc.lane ? 2.4 : 4.6, H, lerp(-span, span, u)); cc.c.rotation.y = cc.lane ? -Math.PI / 2 : Math.PI / 2; });
    pump.visible = final; farm.visible = final;
    pumpBits.forEach(b => { const u = (b.u0 + t * 0.55) % 1; b.m.position.copy(b.l[0]).lerp(b.l[1], u); b.m.position.x += 0; b.m.visible = final; });
    canalBits.forEach(c => { c.m.position.set(-120 - ((c.x0 + t * 14) % 700), RIM + 0.2, c.z); });
    fields.forEach(f => { const k = t >= T0(15) ? 1 : prog(t, T0(14) + 2.2 + f.d * 0.12, 0.5, ease.back); f.f.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); f.f.visible = k > 0.01; });
    pivots.forEach(p => (p.arm.rotation.y = t * 0.8 + p.ph));
    tractors.forEach(tr => { const u = (tr.n / 6 + t * 0.05) % 1; tr.c.position.set(-560 + u * 420, RIM + 0.65, -hw(RIM) - 76 - (tr.n % 3) * 52); });
    showHud(lbl85, t, w85, T0(15), -0.45, 0.62);

    // titles
    showHud(title, t, T0(15) + 0.6, T0(16), 0, 0.7); showHud(sub, t, T0(15) + 1.1, T0(16), 0, 0.5);

    // Gus on the crest, S16
    if (t >= T0(16)) {
      gusOn = true; const k = prog(t, T0(16) - 0.2, 0.9, ease.out);
      gus.scale.setScalar(GS);
      gus.position.set(GUS.x, GUS.y + lerp(8, 0, k), GUS.z + lerp(-10, 0, k));
      gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    bubNext.visible = t >= T0(16) + 0.4; bubNext.userData.pk = Math.max(0.001, popK(t, T0(16) + 0.4));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.25, drift: 0.45 });
  dir.add({ t0: 0, from: { pos: [-480, 4, -18], look: [-455, -2, -60] }, to: { pos: [-125, 13, -30], look: [20, 24, 0] }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), orbit: { center: [20, 0, 40], radius: 140, radius2: 105, height: 75, height2: 60, a0: 1.5, a1: 0.2, lookY: -2 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-75, 52, -25], look: [20, 0, 90] }, to: { pos: [-55, 42, -5], look: [22, 0, 92] } })
    .add({ t0: T0(3), from: { pos: [-16, 22, 48], look: [12, -12, 80] }, to: { pos: [6, 20, 50], look: [18, -12, 82] } })
    .add({ t0: T0(4), from: { pos: [-4, 24, 24], look: [22, -4, 97] }, to: { pos: [32, 21, 27], look: [26, -4, 97] } })
    .add({ t0: T0(5), from: { pos: [-85, 46, 15], look: [20, 12, 115] }, to: { pos: [-60, 38, 30], look: [20, 12, 115] } })
    .add({ t0: T0(6), from: { pos: [-90, 60, 20], look: [20, 4, 100] }, to: { pos: [-50, 46, 30], look: [22, 2, 100] } })
    .add({ t0: T0(7), orbit: { center: [20, PIT.floor, 80], radius: 80, radius2: 64, height: 52, height2: 40, a0: -2.6, a1: -1.9, lookY: 10 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-40, 30, 60], look: [-14, 14, 93] }, to: { pos: [40, 30, 60], look: [52, 14, 92] }, push: 0, drift: 0 })
    .add({ t0: T0(9), from: { pos: [110, 36, -75], look: [20, 32, -10] }, to: { pos: [80, 32, 60], look: [20, 28, 70] } })
    .add({ t0: T0(10), from: { pos: [-95, 62, -150], look: [0, 22, 30] }, to: { pos: [-115, 50, -70], look: [0, 22, 60] } })
    .add({ t0: T0(11), orbit: { center: [20, 0, 0], radius: 210, radius2: 170, height: 110, height2: 85, a0: 1.0, a1: 1.8, lookY: 25 }, push: 0 })
    .add({ t0: T0(12), from: { pos: [140, 70, -90], look: [20, 30, 0] }, to: { pos: [110, 50, 50], look: [20, 28, 0] } })
    .add({ t0: T0(13), from: { pos: [190, 72, -150], look: [20, 28, -20] }, to: { pos: [180, 62, 110], look: [20, 28, 40] }, ease: ease.linear })
    .add({ t0: T0(14), from: { pos: [-60, 76, -105], look: [-125, 64, -170] }, to: { pos: [-190, 122, -150], look: [-330, 72, -300] }, ease: ease.inOut })
    .add({ t0: T0(15), from: { pos: [150, 34, -70], look: [10, 28, 0] }, to: { pos: [135, 85, 100], look: [0, 40, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(16), from: { pos: [-28, H + 6, 48], look: GUS.toArray() }, to: { pos: [-20, H + 5, 52], look: GUS.toArray() }, push: 0, drift: 0 });
  dir.punch([0.4, 1.8, w16, w9, T0(2), T0(5), w30, T0(8) + 1.1, T0(10) + 1.6, w15, w3k, w85, T0(15) + 0.6, T0(16) + 0.4].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // post-camera: final Gus framing + HUD overlays
  const baseApply = dir.apply.bind(dir);
  const _v = new THREE.Vector3(), up = V3(0, 1, 0);
  dir.apply = t => {
    const i = baseApply(t);
    if (t >= T0(8) && t < T0(9)) {
      // follow Gus as he skids along the ice arch
      const u = clamp((t - T0(8)) / D(8));
      const g = gus.position, pos = V3(g.x - 18 + 4 * u, g.y + 8, g.z - 15);
      camera.position.copy(pos); camera.lookAt(g.x + 2, g.y + 7.5, g.z + 2); camera.updateMatrixWorld();
    }
    if (t >= T0(16)) {
      // camera moves toward Gus; Gus sits at ~72% of the height, left of centre; "Next?" beside his head
      const u = clamp((t - T0(16)) / Math.max(0.5, END - T0(16)));
      const d = lerp(44, 36, ease.cruise(u)), ang = -2.55 + 0.7 * u;
      const C = GUS.clone().add(V3(0, 0.8 * GS, 0));
      const pos = C.clone().add(V3(Math.cos(ang) * d, 0.5 * d, Math.sin(ang) * d));
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fwd = C.clone().sub(pos).normalize(), right = new THREE.Vector3().crossVectors(fwd, up).normalize(), cup = new THREE.Vector3().crossVectors(right, fwd);
      const dist = C.distanceTo(pos);
      const look = C.clone().addScaledVector(right, 0.25 * dist * tan).addScaledVector(cup, 0.44 * dist * tan);
      camera.position.copy(pos); camera.lookAt(look); camera.updateMatrixWorld();
      // Gus in profile, beak toward screen-right, turned a little toward the camera
      const c = V3(Math.cos(ang), 0, Math.sin(ang)), rr = V3(-fwd.z, 0, fwd.x).normalize();
      const beak = rr.multiplyScalar(0.6).addScaledVector(c, 0.8).normalize();
      gus.rotation.set(0, Math.atan2(-beak.z, beak.x) + Math.sin(t * 2.5) * 0.1, 0);
      _v.set(gus.position.x, gus.position.y + 1.25 * GS, gus.position.z).add(beak.clone().multiplyScalar(0.7 * GS)).project(camera);
      if (bubNext.visible) huds.push({ s: bubNext, nx: clamp(_v.x + 0.1, -0.9, 0.5), ny: -0.5, frac: 0.12 });
    }
    for (const h of huds) hud(camera, h.s, h.nx, h.ny, h.frac);
    return i;
  };

  // framing check: warn when a shot's start is blocked
  dir.shots.forEach((s, n) => {
    if (!s.from) return;
    updaters.forEach(f => f(s.t0 + 0.05)); scene.updateMatrixWorld(true);
    const solids = []; scene.traverseVisible(o => { if (o.isMesh) solids.push(o); });
    if (!kit.isClear(solids, s.from.pos, s.from.look, 2)) console.error(`shot ${n} start may be blocked`);
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [w16, w9, w30, w15, w3k, w85, T0(15) + 0.6, T0(16) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 1.0, type: 'thud' }, { t: tTopple + 0.7, type: 'thud' }, { t: T0(5), type: 'ding' }, { t: T0(8) + 1.1, type: 'thud' }, { t: T0(10) + 1.6, type: 'thud' }, { t: T0(13) + 1.0, type: 'ding' });

  for (const m of [coolMat, brineMat]) { m.depthTest = false; m.depthWrite = false; m.transparent = true; }
  scene.traverse(o => { if (o.isMesh && [coolMat].includes(o.material)) o.renderOrder = 5; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
