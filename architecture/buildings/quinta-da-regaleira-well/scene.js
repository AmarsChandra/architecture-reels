// Quinta da Regaleira well (Sintra): an upside-down tower. One block per script sentence (T0(i) = start of sentence i).
import { R, WALL, DEP, LV, NLAND, RH, NR, NB, SW, CLIFF, LOW, helixY, helixPos, instBoxes, instScale,
  withFollow, hudPlace, liveLabel, fern, tallTree, house } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const TAU = Math.PI * 2;
  const Rm = R + WALL / 2;
  const r0 = rng(31);
  const wrapA0 = a => Math.atan2(Math.sin(a), Math.cos(a));

  // ---------------- ground: upper garden with a round hole, cliff, lower lake terrace ----------------
  const GRASS = 0x7db35f;
  const shp = new THREE.Shape(); shp.moveTo(-700, -700); shp.lineTo(CLIFF, -700); shp.lineTo(CLIFF, 700); shp.lineTo(-700, 700); shp.lineTo(-700, -700);
  const hole = new THREE.Path(); hole.absarc(0, 0, R + WALL, 0, TAU, true); shp.holes.push(hole);
  const gGeo = new THREE.ShapeGeometry(shp, 48);
  const ground = new THREE.Mesh(gGeo, kit.mat(GRASS)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const under = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 1, side: THREE.BackSide }));
  under.rotation.x = -Math.PI / 2; under.position.y = -0.05; scene.add(under); under.visible = false;
  kit.plane(scene, [700, 1400], 0x88b866, [CLIFF + 350, LOW, 0]);
  kit.plane(scene, [2.4, 90], 0xcdbb98, [0, 0.02, 55]);                                  // gravel path for the hook
  // distant Sintra hills
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(new THREE.ConeGeometry(90 + (i % 3) * 30, 70 + (i * 37) % 60, 7), kit.mat([0x5f8f4a, 0x6c9a52, 0x557f43][i % 3]));
    c.position.set(-420 + i * 105, 0, -420 - (i % 2) * 60); scene.add(c);
  }

  // ---------------- garden: trees + ferns ----------------
  const garden = new THREE.Group(); scene.add(garden);
  const freeAt = (x, z) => Math.hypot(x, z) > 11 && x < CLIFF - 3 && !(Math.abs(x) < 2.3 && z > 9 && z < 100) && !(x > -120 && x < -30 && z > -120 && z < -55) && !(x > -64 && x < -36 && z > 22 && z < 40);
  // hook corridor rows
  for (let z = 14, n = 0; z < 96; z += 2.4, n++) {
    const s = n % 2 ? 1 : -1;
    tallTree(kit, garden, [s * (2.5 + r0() * 1.6), 0, z + r0()], 8 + r0() * 4, n);
    tallTree(kit, garden, [-s * (5.5 + r0() * 3), 0, z + 1.2], 8 + r0() * 4, n + 1);
    fern(kit, garden, [s * (1.6 + r0() * 0.6), 0, z + 0.6], 0.8 + r0() * 0.5, n);
    if (n % 2) fern(kit, garden, [-s * (1.7 + r0() * 0.6), 0, z + 1.7], 0.7 + r0() * 0.5, n + 2);
  }
  for (let n = 0; n < 260; n++) {
    const x = -90 + r0() * (CLIFF + 90), z = -90 + r0() * 190;
    if (!freeAt(x, z)) continue;
    tallTree(kit, garden, [x, 0, z], 8 + r0() * 5, n);
  }
  // trees on the lower terrace around the lake + cliff top
  for (let n = 0; n < 70; n++) {
    const x = CLIFF + 4 + r0() * 90, z = -80 + r0() * 160;
    if (x < 82 && Math.abs(z) < 28) continue;
    tallTree(kit, garden, [x, LOW, z], 8 + r0() * 5, n);
  }
  // ferns ring the well
  const rimFerns = [];
  for (let n = 0; n < 26; n++) {
    const a = n / 26 * TAU + r0() * 0.1, rr = R + WALL + 0.9 + r0() * 2.2;
    if (Math.abs(wrapA0(a - 1.3)) < 0.75) continue;
    rimFerns.push(fern(kit, garden, [rr * Math.cos(a), 0, rr * Math.sin(a)], 0.9 + r0() * 0.7, n));
  }
  for (let n = 0; n < 60; n++) {
    const x = -40 + r0() * 70, z = -40 + r0() * 80;
    if (!freeAt(x, z) && Math.hypot(x, z) > 11) continue;
    if (Math.hypot(x, z) < 8.5) continue;
    if (Math.hypot(x, z) < 15 && Math.abs(wrapA0(Math.atan2(z, x) - 1.3)) < 0.6) continue;
    fern(kit, garden, [x, 0, z], 0.8 + r0() * 0.8, n);
  }
  // mossy boulders
  for (let n = 0; n < 30; n++) {
    const a = r0() * TAU, rr = 8 + r0() * 14;
    const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + r0() * 0.8, 0), kit.mat(n % 2 ? 0x8c9a7a : 0xa39d8f));
    b.position.set(rr * Math.cos(a), 0.2, rr * Math.sin(a)); b.castShadow = true; garden.add(b);
  }

  // the palace up the hill (generic, no signage)
  const palace = new THREE.Group(); palace.position.set(-50, 0, 30); scene.add(palace);
  const PW = 0xe9e3d6;
  kit.box(palace, [18, 12, 11], PW, [0, 0, 0]);
  for (let x = -8.5; x <= 8.5; x += 1.7) kit.box(palace, [0.9, 1.0, 11.4], PW, [x, 12, 0]);
  for (let x = -6; x <= 6; x += 4) for (const y of [3, 7.5]) kit.box(palace, [1.4, 2.4, 0.2], 0x56677a, [x, y, 5.55]);
  const ptw = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 24, 8), kit.mat(PW)); ptw.position.set(9, 12, 3); ptw.castShadow = true; palace.add(ptw);
  const psp = new THREE.Mesh(new THREE.ConeGeometry(3.0, 6, 8), kit.mat(0x8f8a80)); psp.position.set(9, 27, 3); palace.add(psp);
  for (const x of [-9, 0]) { const tt = new THREE.Mesh(new THREE.ConeGeometry(1.2, 4, 8), kit.mat(0x8f8a80)); tt.position.set(x, 14.5, 5); palace.add(tt); }

  // Sintra town (for "the whole town can see it")
  const town = new THREE.Group(); scene.add(town);
  const HC = [0xf3e3c3, 0xf0c9a8, 0xe9e5dc, 0xf2d27a, 0xd9a3a0, 0xbcd3e0];
  for (let n = 0; n < 40; n++) {
    const x = -112 + (n % 8) * 10 + r0() * 3, z = -114 + Math.floor(n / 8) * 10 + r0() * 3;
    house(kit, town, [x, 0, z], 6 + r0() * 3, 6 + r0() * 3, 4 + r0() * 5, HC[n % HC.length], (r0() - 0.5) * 0.4);
  }
  const towners = [];
  for (let n = 0; n < 14; n++) towners.push(kit.person(town, [-66 + (n % 7) * 2.2, 0, -62 + Math.floor(n / 7) * 2.5], 1));
  const whoa = kit.bubble(scene, 'Whoa!', [-60, 3.0, -60], 2.2); whoa.visible = false;

  // ---------------- the tower / shaft: 18 stone rings in a pivot group ----------------
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const STONE = [0xb9b2a5, 0xa59d90, 0xc9c2b3, 0x958e82, 0x8d9a72, 0xb4a68c, 0x7f8a68, 0xd2cab9];
  const TP = new THREE.Group(); scene.add(TP); TP.position.y = DEP / 2;
  const rings = [];
  for (let k = 0; k < NR; k++) {
    const yc = k * RH + RH / 2 - DEP / 2, list = [];
    for (let b = 0; b < NB; b++) {
      const a = (b + 0.5 * (k % 2)) * TAU / NB, jit = (r0() - 0.5) * 0.12;
      list.push({ p: [(Rm + jit) * Math.cos(a), yc, (Rm + jit) * Math.sin(a)], s: [TAU * Rm / NB * 0.94, RH * 0.9, WALL], r: -a - Math.PI / 2, c: STONE[Math.floor(r0() * STONE.length)], a });
    }
    const m = instBoxes(TP, stoneMat, list); m.userData.k = k; rings.push(m);
  }
  // crenellations on the tower top (hidden once it sinks)
  const crenList = [];
  for (let b = 0; b < 11; b++) { const a = b * TAU / 11; crenList.push({ p: [Rm * Math.cos(a), DEP / 2 + 0.55, Rm * Math.sin(a)], s: [1.3, 1.1, WALL], r: -a - Math.PI / 2, c: 0xc9c2b3 }); }
  const cren = instBoxes(TP, stoneMat, crenList);
  // disc at the tower's foot: grass cap first, then the well floor
  const capMat = kit.mat(GRASS, { unique: true });
  const cap = new THREE.Mesh(new THREE.CircleGeometry(R + 0.2, 40), capMat); cap.rotation.x = -Math.PI / 2; cap.receiveShadow = true; scene.add(cap);
  const floorG = new THREE.Group(); scene.add(floorG); floorG.visible = false;
  for (let i = 0; i < 6; i++) {
    const rg = new THREE.Mesh(new THREE.RingGeometry(i * R / 6, (i + 1) * R / 6 + 0.01, 40), kit.mat(i % 2 ? 0xd8cfbd : 0x9a8f7e));
    rg.rotation.x = -Math.PI / 2; rg.position.y = 0.02 + i * 0.001; rg.receiveShadow = true; floorG.add(rg);
  }
  // dirt chunks flying out while it sinks
  const chunks = [];
  for (let i = 0; i < 28; i++) {
    const c = kit.box(scene, [0.6 + r0() * 0.6, 0.5 + r0() * 0.4, 0.6 + r0() * 0.5], i % 3 ? 0x7a5636 : 0x5f8f48, [0, 0, 0], { center: true });
    c.userData = { a: r0() * TAU, v: 4 + r0() * 5, up: 7 + r0() * 6, ph: r0() }; c.visible = false; chunks.push(c);
  }
  // rim parapet at ground level
  const parList = [];
  for (let b = 0; b < NB; b++) { const a = (b + 0.25) * TAU / NB; parList.push({ p: [Rm * Math.cos(a), 0.45, Rm * Math.sin(a)], s: [TAU * Rm / NB * 0.96, 0.9, WALL + 0.1], r: -a - Math.PI / 2, c: STONE[b % 4 === 0 ? 4 : b % 3] }); }
  const parapet = instBoxes(scene, stoneMat, parList); parapet.visible = false;

  // ---------------- earth cut-away (only for the "nine storeys" shot) ----------------
  const earth = new THREE.Group(); scene.add(earth); earth.visible = false;
  kit.box(earth, [96, 40, 2], 0x7a5638, [-14, -40, -25]);
  const STR = [0x8a6442, 0x6e4c32, 0x9a7650, 0x5e4430, 0x84603e];
  let yy = 0; for (let i = 0; yy > -40; i++) { const h = 2 + (i * 7) % 4; kit.box(earth, [96, h, 0.3], STR[i % STR.length], [-14, yy - h, -23.9]); yy -= h; }
  for (let i = 0; i < 40; i++) kit.box(earth, [0.8 + r0() * 2, 0.6 + r0() * 1.4, 0.6], i % 2 ? 0x9b958a : 0x7d776d, [-58 + r0() * 90, -38 + r0() * 36, -23.5]);
  kit.box(earth, [96, 1, 70], 0x5a3e2a, [-14, -37, 10]);
  // ghost 9-storey block, upside down
  const ghost = new THREE.Group(); scene.add(ghost); ghost.visible = false;
  const gMat = kit.mat(0xbfe2ff, { unique: true, transparent: true, opacity: 0.75 });
  kit.box(ghost, [11, 27, 9], 0, [0, -27, 0], { material: gMat });
  for (let l = 0; l < 9; l++) kit.box(ghost, [11.2, 1.1, 9.2], 0x4f79a0, [0, -27 + l * 3 + 1.1, 0]);
  kit.box(ghost, [3, 2.2, 3], 0x8fa3b5, [2, -29.2, 0]);                  // rooftop tank, now underneath
  kit.box(ghost, [2, 2.4, 0.3], 0x5a3a28, [0, -2.6, 4.6]);                // front door, now near the top

  // ---------------- stairs, landings, columns ----------------
  const stepList = [];
  for (let k = 0; k < 9; k++) for (let j = 0; j < 12; j++) {
    const phi = k * TAU + (12.5 + 25 * j) * Math.PI / 180, yt = -LV * k - 0.25 * (j + 1), rr = R - SW / 2;
    stepList.push({ p: [rr * Math.cos(phi), yt - 0.25, rr * Math.sin(phi)], s: [rr * 25 * Math.PI / 180 * 1.06, 0.5, SW], r: -phi - Math.PI / 2, c: j % 2 ? 0xf0e4c8 : 0xdccaa6 });
  }
  const steps = instBoxes(scene, stoneMat, stepList); steps.visible = false;
  const landList = [];
  for (let k = 1; k <= NLAND; k++) for (let q = 0; q < 3; q++) {
    const phi = (k - 1) * TAU + (305 + q * 20 + 5) * Math.PI / 180, rr = R - (SW + 0.3) / 2;
    landList.push({ p: [rr * Math.cos(phi), -LV * k - 0.25, rr * Math.sin(phi)], s: [rr * 20 * Math.PI / 180 * 1.08, 0.5, SW + 0.3], r: -phi - Math.PI / 2, c: 0xfff4dc, k });
  }
  const lands = instBoxes(scene, stoneMat, landList); lands.visible = false;
  const colList = [];
  for (let k = 0; k < 9; k++) for (let j = 0; j < 12; j += 2) {
    const phi = k * TAU + (12.5 + 25 * j) * Math.PI / 180, top = -LV * k - 0.25 * (j + 1) - 0.5, bot = Math.max(top + 0.5 - LV, -DEP), rr = R - SW + 0.14;
    if (top - bot < 0.6) continue;
    colList.push({ p: [rr * Math.cos(phi), (top + bot) / 2, rr * Math.sin(phi)], s: [0.24, top - bot, 0.24], r: -phi, c: 0xefe7d8, kx: false, kz: false });
  }
  const cols = instBoxes(scene, stoneMat, colList); cols.visible = false;
  // walkers on the spiral
  const walkers = [];
  for (let n = 0; n < 12; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 0.85), phi0: n * 2.1 + 0.4, v: 0.45 + (n % 3) * 0.08 });
  walkers.forEach(w => (w.p.visible = false));
  const leaners = [0, 1, 2].map(i => { const phi = TAU + (318 + i * 14) * Math.PI / 180, rr = R - SW + 0.45; return kit.person(scene, [rr * Math.cos(phi), -6, rr * Math.sin(phi)], 0.85); });
  leaners.forEach(p => (p.visible = false));
  // tourist at the rim (S7)
  const tourist = kit.person(scene, [0, 0.0, -(R + WALL - 0.1)], 1.05); tourist.visible = false; tourist.rotation.x = 0.62;
  const uhoh = kit.bubble(scene, 'Uh-oh', [0.5, 2.6, -4.6], 1.5); uhoh.visible = false;

  // light shaft (S12)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.1, DEP, 32, 1, true), beamMat); beam.position.y = -DEP / 2; scene.add(beam); beam.visible = false;
  const glow = new THREE.PointLight(0xffe2a8, 0, 40, 1.2); scene.add(glow);

  // ---------------- tunnels, grotto, cliff, lake, waterfall ----------------
  const MOUTH = -30 * Math.PI / 180, MOUTH2 = -62 * Math.PI / 180;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(R * Math.cos(MOUTH) - 1.2, -25.7, R * Math.sin(MOUTH) + 0.7),
    new THREE.Vector3(R * Math.cos(MOUTH), -25.7, R * Math.sin(MOUTH)),
    new THREE.Vector3(9.5, -25.7, -5.4), new THREE.Vector3(15.5, -25.7, -3.2), new THREE.Vector3(21.5, -25.7, 2.6),
    new THREE.Vector3(28.5, -25.4, 0.8), new THREE.Vector3(CLIFF + 0.5, -25.3, 0), new THREE.Vector3(CLIFF + 6, -25.2, 0)]);
  const tunnel = new THREE.Group(); scene.add(tunnel); tunnel.visible = false;
  const tList = [], RK = [0x6f675c, 0x5c554c, 0x7d7468, 0x4f6a48, 0x665e53];
  const tMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 });
  const lanterns = [];
  for (let u = 0.04; u < 0.9; u += 0.012) {
    const p = curve.getPointAt(u), tg = curve.getTangentAt(u), nx = -tg.z, nz = tg.x, ang = Math.atan2(-tg.z, tg.x);
    if (Math.hypot(p.x, p.z) < R + 0.4) continue;
    const grotto = p.x > 25.5 && p.x < CLIFF - 0.5, hw = grotto ? 3.2 : 1.35, hh = grotto ? 4.2 : 2.5;
    const fl = -27;
    tList.push({ p: [p.x, fl - 0.2, p.z], s: [0.75, 0.4, hw * 2 + 1.2], r: ang, c: RK[(tList.length) % 3] });
    for (const s of [1, -1]) {
      for (let h = 0; h < hh; h += 0.85) tList.push({ p: [p.x + nx * s * (hw + 0.35 + r0() * 0.25), fl + h + 0.42, p.z + nz * s * (hw + 0.35 + r0() * 0.25)], s: [0.8, 0.8 + r0() * 0.2, 0.7 + r0() * 0.3], r: ang, c: RK[Math.floor(r0() * RK.length)] });
    }
    tList.push({ p: [p.x, fl + hh + 0.3 + r0() * 0.2, p.z], s: [0.8, 0.6, hw * 2 + 1.4], r: ang, c: RK[Math.floor(r0() * RK.length)] });
    if (Math.round(u / 0.012) % 7 === 0) {
      const s = Math.round(u / 0.012) % 14 === 0 ? 1 : -1;
      lanterns.push(kit.box(tunnel, [0.25, 0.4, 0.25], 0xffd27a, [p.x + nx * s * (hw - 0.05), fl + 1.6, p.z + nz * s * (hw - 0.05)], { unique: true, emissive: 0xffb43a, emissiveIntensity: 2 }));
    }
  }
  instBoxes(tunnel, tMat, tList);
  for (let i = 0; i < 14; i++) { const st = new THREE.Mesh(new THREE.ConeGeometry(0.3 + r0() * 0.3, 1 + r0() * 1.4, 6), kit.mat(0x8a8174)); st.rotation.x = Math.PI; st.position.set(26 + r0() * 7, -23.5 + r0() * 0.4, -2.5 + r0() * 5); tunnel.add(st); }
  const tl1 = new THREE.PointLight(0xffc070, 0, 14, 1.5), tl2 = new THREE.PointLight(0xffc070, 0, 14, 1.5); scene.add(tl1, tl2);
  const stub = kit.box(scene, [1.6, 2.6, 0.4], 0x1c1814, [(R + WALL + 0.3) * Math.cos(MOUTH2), -27, (R + WALL + 0.3) * Math.sin(MOUTH2)]); stub.rotation.y = -MOUTH2 - Math.PI / 2; stub.visible = false;
  // which shaft blocks open for the mouths (world angle after the flip = pi - a)
  const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
  const isMouth = (k, o) => (k >= NR - 2) && (Math.abs(wrapA(Math.PI - o.a - MOUTH)) < 0.27 || Math.abs(wrapA(Math.PI - o.a - MOUTH2)) < 0.2);

  // cliff face
  const cList = [];
  for (let z = -150; z <= 150; z += 2.3) for (let y = LOW; y < 0; y += 2.0) {
    if (Math.abs(z) < 2.6 && y < -22.5) continue;
    cList.push({ p: [CLIFF + 0.8 + r0() * 1.0, y + 1.0, z + (r0() - 0.5) * 0.6], s: [2.4 + r0(), 2.1 + r0() * 0.6, 2.4 + r0() * 0.6], r: (r0() - 0.5) * 0.3, c: [0x8c857a, 0x9d968a, 0x7a7469, 0x6f8a5c, 0xa8a195][Math.floor(r0() * 5)] });
  }
  instBoxes(scene, stoneMat, cList);
  // lake
  const LX0 = CLIFF + 2.5, LX1 = 80;
  kit.water(scene, [LX1 - LX0, 46], [(LX0 + LX1) / 2, LOW + 0.12, 0]);
  const stones = [];
  for (let i = 0; i < 14; i++) {
    const x = LX0 + 1.5 + i * 2.6, z = Math.sin(i * 0.9) * 1.4;
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.6, 9), kit.mat(i % 2 ? 0xbdb6a8 : 0xa59e90)); s.position.set(x, LOW + 0.25, z); s.castShadow = s.receiveShadow = true; scene.add(s); stones.push(s);
  }
  for (let i = 0; i < 40; i++) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6 + r0() * 0.9, 0), kit.mat(i % 2 ? 0x8c9a7a : 0x9f998b)); const side = i % 2 ? 1 : -1; b.position.set(LX0 + r0() * (LX1 - LX0), LOW + 0.2, side * (23 + r0() * 2)); scene.add(b); }
  for (let i = 0; i < 70; i++) { const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.5 + r0() * 0.5, 0.5, 0.05, 8), kit.mat(i % 3 ? 0x5f9e4a : 0x7fb35a)); const z = (r0() - 0.5) * 42; if (Math.abs(z) < 2.4) continue; lp.position.set(LX0 + 1 + r0() * (LX1 - LX0 - 2), LOW + 0.15, z); scene.add(lp); }
  // waterfall from a ledge on the cliff
  const WZ = 9, fall = [];
  kit.box(scene, [3.5, 1.2, 7], 0x7a7469, [CLIFF - 0.6, -9, WZ]);
  const fMat = kit.mat(0xe9f6fb, { unique: true, transparent: true, opacity: 0.85, emissive: 0x9fd4e8, emissiveIntensity: 0.3 });
  for (let i = 0; i < 36; i++) { const b = kit.box(scene, [0.35, 3.2, 0.5], 0, [0, 0, 0], { material: fMat, center: true }); b.castShadow = false; b.userData = { z: WZ - 2.6 + (i % 12) * 0.45, x: CLIFF - 0.2 + Math.floor(i / 12) * 0.5, ph: r0() }; fall.push(b); }
  const foam = [];
  for (let i = 0; i < 18; i++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5 + r0() * 0.5, 0), kit.mat(0xffffff)); f.userData = { x: CLIFF + 1 + r0() * 3, z: WZ - 3 + r0() * 6, ph: r0() * 6 }; scene.add(f); foam.push(f); }
  const lakers = [0, 1, 2, 3].map(i => kit.person(scene, [0, 0, 0], 0.95));
  const ducks = [0, 1, 2].map(i => { const g = new THREE.Group(); kit.box(g, [0.8, 0.4, 0.5], 0xf4f1ea, [0, 0, 0]); kit.box(g, [0.3, 0.35, 0.3], 0x3f7a4a, [0.4, 0.35, 0]); scene.add(g); return g; });

  // ---------------- people & props on the surface ----------------
  const client = kit.person(scene, [0.6, 0, 6.5], 1.05);
  kit.box(client, [0.55, 0.12, 0.55], 0x2b2b2b, [0, 1.68, 0]); kit.box(client, [0.34, 0.3, 0.34], 0x2b2b2b, [0, 1.78, 0]);
  const manini = kit.person(scene, [-2.2, 0, 9], 1.05);
  const plan = kit.box(manini, [1.2, 0.04, 0.8], 0xf6f1e4, [0.4, 1.05, 0.4]); plan.rotation.x = -0.8;
  const stageF = new THREE.Group(); stageF.position.set(0, 0, 7.5); scene.add(stageF); stageF.visible = false;
  kit.box(stageF, [12, 0.8, 1], 0x6b3f22, [0, 8.6, 0]); kit.box(stageF, [0.8, 9.4, 1], 0x6b3f22, [-6, 0, 0]); kit.box(stageF, [0.8, 9.4, 1], 0x6b3f22, [6, 0, 0]);
  kit.box(stageF, [12.6, 0.3, 1.1], 0xe2b648, [0, 8.4, 0.05]); kit.box(stageF, [12, 0.5, 2.2], 0x6b3f22, [0, 0, 0.4]);
  const curtains = [-1, 1].map(s => { const c = new THREE.Group(); c.position.set(s * 6, 0, 0.6); stageF.add(c); for (let i = 0; i < 6; i++) kit.box(c, [1.0, 8.2, 0.3 + (i % 2) * 0.2], i % 2 ? 0x8e1f2b : 0xa52a36, [-s * (0.5 + i * 0.98), 0.4, 0]); return c; });

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 0.55); gus.visible = false;
  const chute = new THREE.Group(); scene.add(chute); chute.visible = false;
  for (let i = 0; i < 8; i++) { const w = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 6, i * TAU / 8, TAU / 8, 0, Math.PI / 2), kit.mat(i % 2 ? 0xf2c14e : 0x3aa7a3)); chute.add(w); }
  for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; const l = kit.rod(chute, [1.15 * Math.cos(a), 0, 1.15 * Math.sin(a)], [0, -1.6, 0], 0.02, 0x333333); }
  const family = [1, 0.95, 0.65].map(s => kit.person(scene, [0, 0, 0], 0.85 * s)); family.forEach(p => (p.visible = false));
  const hiBub = kit.bubble(scene, 'Hi again!', [0, 0, 0], 0.55); hiBub.visible = false;
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 0.75); next.visible = false;

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (s, ox, oy, D = 12) => { hud.push({ s, ox, oy, D }); s.visible = false; return s; };
  const lblSintra = H(kit.label(scene, 'SINTRA', [0, 0, 0], 1.35), 0, 1.05);
  const lblSecret = H(kit.label(scene, 'SECRET TOWER', [0, 0, 0], 1.0, { color: '#ffe08a' }), 0, 0.72);
  const lblYear = H(kit.label(scene, '1900s', [0, 0, 0], 1.35), 0, 1.05);
  const lblSet = H(kit.label(scene, 'SET DESIGNER', [0, 0, 0], 1.0, { color: '#ffe08a' }), 0, 0.72);
  const lblSeen = H(kit.label(scene, 'SEEN!', [0, 0, 0], 1.5, { color: '#ffd166' }), 0, 1.0);
  const lblFlip = H(kit.label(scene, 'UPSIDE DOWN', [0, 0, 0], 1.15), 0, 1.0);
  const cntDepth = H(liveLabel(scene, [0, 0, 0], 1.5, { maxChars: 6 }), 0, 1.0);
  const lbl9 = H(kit.label(scene, '≈ 9 STOREYS', [0, 0, 0], 1.2), 0, 1.0);
  const cntLand = H(liveLabel(scene, [0, 0, 0], 1.15, { maxChars: 10 }), 0, 1.0);
  const lblDark = H(kit.label(scene, 'NO WINDOWS', [0, 0, 0], 1.15), 0, 1.0);
  const lblSky = H(kit.label(scene, 'ONE OPENING', [0, 0, 0], 1.15, { color: '#ffe08a' }), 0, 1.0);
  const lblWater = H(kit.label(scene, 'NO WATER', [0, 0, 0], 1.2), 0, 1.0);
  const lblGrotto = H(kit.label(scene, 'GROTTO', [0, 0, 0], 1.2), 0, 1.0);
  const lblStones = H(kit.label(scene, 'STEPPING STONES', [0, 0, 0], 1.0), 0, 1.0);
  const cntWave = H(liveLabel(scene, [0, 0, 0], 1.15, { maxChars: 8 }), 0, 1.05);
  const lblHidden = H(kit.label(scene, 'HIDDEN', [0, 0, 0], 1.3), 0, 1.0);
  const title = H(kit.label(scene, 'REGALEIRA WELL', [0, 0, 0], 1.3), 0, 1.15);
  const sub = H(kit.label(scene, 'Sintra · Portugal', [0, 0, 0], 0.7), 0, 0.82);

  // ---------------- timing anchors ----------------
  const STACK0 = T0(2) + 0.05, STACKD = D(2) * 0.85;
  const FLIP0 = T0(4) + 0.15, FLIPD = 1.2, SINK0 = FLIP0 + FLIPD + 0.1, SINK1 = T0(5) + D(5) * 0.8;
  const LAND0 = T0(9) + 0.35, LANDDT = (D(9) - 0.8) / NLAND;
  const GUS0 = T0(17), GUS1 = T1(17) + 0.05;
  const gusY = t => lerp(-3, -26.2, prog(t, GUS0, GUS1 - GUS0, ease.in));
  const famPhi = y => TAU * (-y / LV) + 0.15;
  const stepN = t => { const k = clamp((t - T0(8)) / D(8)); return k < 0.85 ? 28 * k / 0.85 : 28 + 80 * (k - 0.85) / 0.13; };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.4));
    // light: dark in S11, sunbeam in S12
    const dark = t >= T0(11) && t < T0(12) + 0.6 ? prog(t, T0(11), 0.6) * (1 - prog(t, T0(12) + 0.1, 0.5)) : 0;
    if (t < T0(19) - 0.3) { hemi.intensity = 1.5 - 0.75 * dark; sun.intensity = 2.6 - 1.4 * dark; }
    const bm = t >= T0(12) && t < T0(14) ? prog(t, T0(12) + 0.2, 1.4) : 0;
    beam.visible = bm > 0; beamMat.opacity = 0.16 * bm; beam.scale.y = Math.max(0.01, bm); beam.position.y = -DEP * bm / 2;
    glow.intensity = (t >= T0(12) && t < T0(19)) ? 30 * prog(t, T0(12) + 0.3, 1.2) : 0; glow.position.set(0, lerp(-2, -20, prog(t, T0(12), 2)), 0);

    // S0-S1 surface people
    client.visible = t < T0(2);
    manini.visible = t >= T0(1) - 0.01 && t < T0(2);
    stageF.visible = t >= T0(1) && t < T0(2);
    const op = prog(t, T0(1) + 0.3, 1.6, ease.inOut);
    curtains.forEach((c, i) => { c.scale.x = 1 - 0.8 * op; });
    plan.rotation.x = -0.8 + Math.sin(t * 3) * 0.1;
    client.rotation.y = Math.sin(t * 1.3) * 0.4;

    // S2 stacking, S4 flip, S4-S5 sink
    rings.forEach((m, k) => {
      const ta = STACK0 + (k / NR) * STACKD;
      if (t < STACK0 - 0.01) { m.visible = false; return; }
      const kk = prog(t, ta, 0.22, ease.in);
      m.visible = t >= ta; m.position.y = (1 - kk) * 7;
    });
    cren.visible = t >= STACK0 + STACKD && t < SINK0 + 0.9; cren.position.y = (1 - prog(t, STACK0 + STACKD, 0.25, ease.in)) * 7;
    const fl = prog(t, FLIP0, FLIPD, ease.inOut), sk = prog(t, SINK0, SINK1 - SINK0, ease.inOut);
    TP.rotation.z = Math.PI * fl;
    TP.position.y = DEP / 2 + Math.sin(fl * Math.PI) * 5 - DEP * sk;
    TP.position.x = t > SINK0 && t < SINK1 ? Math.sin(t * 47) * 0.06 : 0;
    const foot = TP.position.y - DEP / 2;                                // after the flip the foot is the bottom
    cap.visible = t < SINK0; capMat.color.set(GRASS);
    floorG.visible = t >= SINK0; floorG.position.y = Math.min(0, foot);
    // shaft mouths open in S14
    const mo = prog(t, T0(14) + 0.35, 0.8, ease.inOut);
    [NR - 2, NR - 1].forEach(k => instScale(rings[k], (i, o) => (isMouth(k, o) ? 1 - mo : 1)));
    stub.visible = t >= T0(14) + 0.8;
    chunks.forEach((c, i) => {
      const u = ((t - SINK0) * 1.1 + c.userData.ph) % 1;
      c.visible = t > SINK0 && t < SINK1 - 0.3;
      if (!c.visible) return;
      const rr = R + WALL + 0.3 + c.userData.v * u;
      c.position.set(rr * Math.cos(c.userData.a), c.userData.up * u - 14 * u * u + 0.3, rr * Math.sin(c.userData.a));
      c.rotation.set(u * 6, u * 4, 0);
    });
    parapet.visible = t >= SINK1 - 0.1; if (parapet.visible) parapet.scale.y = Math.max(0.01, prog(t, SINK1 - 0.1, 0.4, ease.back));

    // S6 cut-away
    const cut = t >= T0(6) && t < T0(7);
    earth.visible = cut; under.visible = cut; ghost.visible = cut && t > T0(6) + 0.25;
    ghost.position.set(-17, lerp(30, 0, prog(t, T0(6) + 0.25, 1.0, ease.out)), 0);
    garden.visible = !cut;

    // S7 tourist
    vis(tourist, t, T0(7), T0(8)); vis(uhoh, t, T0(7) + 1.0, T0(8)); if (uhoh.visible) pop(uhoh, t, T0(7) + 1.0);

    // S8 steps spiral in, S9 landings, S10 columns
    steps.visible = t >= T0(8);
    if (steps.visible) { const n = stepN(t); instScale(steps, i => clamp(n - i)); }
    lands.visible = t >= T0(9);
    if (lands.visible) instScale(lands, (i, o) => prog(t, LAND0 + (o.k - 1) * LANDDT, 0.3, ease.back));
    cols.visible = t >= T0(10);
    if (cols.visible) instScale(cols, i => prog(t, T0(10) + 0.1 + (i % 20) * 0.03, 0.45, ease.out));
    leaners.forEach((p, i) => { p.visible = t >= T0(10) && t < T0(12); p.rotation.z = 0.2 + Math.sin(t * 2 + i) * 0.08; });
    walkers.forEach(w => {
      w.p.visible = t >= T0(10) + 0.4 && t < T0(19) + 0.6 && !(t >= T0(14) && t < T0(17));
      if (!w.p.visible) return;
      const phi = (w.phi0 + w.v * t) % (TAU * 9);
      const p = helixPos(phi, R - SW / 2 + 0.1); w.p.position.set(p[0], p[1], p[2]); w.p.rotation.y = -phi;
      w.p.position.y += Math.abs(Math.sin(t * 8 + w.phi0)) * 0.08;
    });

    // tunnels and lake
    tunnel.visible = t >= T0(14) && t < T0(17);
    lanterns.forEach((l, i) => (l.material.emissiveIntensity = 1.6 + Math.sin(t * 9 + i) * 0.5));
    fall.forEach(b => { const u = (t * 0.9 + b.userData.ph) % 1; b.position.set(b.userData.x, lerp(-9.5, LOW + 1, u), b.userData.z); });
    foam.forEach(f => { f.position.set(f.userData.x, LOW + 0.3 + Math.abs(Math.sin(t * 3 + f.userData.ph)) * 0.6, f.userData.z); f.scale.setScalar(0.7 + 0.4 * Math.sin(t * 5 + f.userData.ph)); });
    lakers.forEach((p, i) => {
      const s = clamp((t - T0(16) + 0.3) * 1.5 - i * 1.4 + 2, 0, 12.9), si = Math.floor(s), fr = s - si;
      const a = stones[si], b = stones[Math.min(13, si + 1)];
      p.position.set(lerp(a.position.x, b.position.x, fr), LOW + 0.55 + Math.sin(fr * Math.PI) * 0.7, lerp(a.position.z, b.position.z, fr)); p.rotation.y = 0;
    });
    ducks.forEach((d, i) => { d.position.set(52 + i * 3 + Math.sin(t * 0.5 + i) * 2, LOW + 0.2, 8 + i * 2.5 + Math.cos(t * 0.6 + i) * 1.2); d.rotation.y = t * 0.5 + i; });

    // S17 Gus parachutes, family laps him
    const gOn = t >= GUS0 && t < T0(18);
    gus.visible = gOn; chute.visible = gOn;
    family.forEach(p => (p.visible = gOn));
    if (gOn) {
      const gy = gusY(t), sw = Math.sin(t * 2.2) * 0.25;
      gus.position.set(sw, gy, 0); gus.rotation.set(0, 0.9 + Math.sin(t * 1.4) * 0.3, sw * 0.4); gus.userData.flap(t, false);
      chute.position.set(sw * 0.6, gy + 2.5, 0); chute.rotation.z = sw * 0.3;
      const fphi = famPhi(gy);
      family.forEach((p, i) => { const ph = fphi - i * 0.32, q = helixPos(ph, R - SW / 2 + 0.1); p.position.set(q[0], q[1] + Math.abs(Math.sin(t * 9 + i)) * 0.08, q[2]); p.rotation.y = -ph; });
      const lead = family[0].position; hiBub.position.set(lead.x, lead.y + 1.65, lead.z);
      const camA = 0.55 + 0.25 * (t - GUS0);
      const facing = Math.cos(fphi - (camA + Math.PI));
      hiBub.visible = facing > 0.55; if (hiBub.visible) hiBub.scale.copy(hiBub.userData.baseScale || (hiBub.userData.baseScale = hiBub.scale.clone()));
      const laps = clamp(Math.floor((fphi - famPhi(-3)) / TAU + 0.5) + 1, 1, 9);
      cntWave.userData.set('WAVE ×' + laps);
    } else hiBub.visible = false;
    vis(cntWave, t, GUS0 + 0.5, T0(18));

    // S20 Gus on the rim
    const GA = 1.15, GR = Rm;
    gusF.visible = t >= T0(20) - 0.2;
    if (gusF.visible) {
      const k = prog(t, T0(20) - 0.2, 1.0, ease.out);
      gusF.position.set(GR * Math.cos(GA) + lerp(-3, 0, k), 0.9 + lerp(5, 0, k), GR * Math.sin(GA) + lerp(4, 0, k));
      gusF.userData.flap(t, k < 0.97);
    }
    vis(next, t, T0(20) + 0.6, 1e9);

    // HUD labels
    vis(lblSintra, t, 0.25, T0(1)); if (lblSintra.visible) pop(lblSintra, t, 0.25);
    vis(lblSecret, t, 1.3, T0(1)); if (lblSecret.visible) pop(lblSecret, t, 1.3);
    vis(lblYear, t, T0(1) + 2.4, T0(2)); if (lblYear.visible) pop(lblYear, t, T0(1) + 2.4);
    vis(lblSet, t, T0(1) + 1.0, T0(2)); if (lblSet.visible) pop(lblSet, t, T0(1) + 1.0);
    vis(lblSeen, t, T0(3) + 1.0, T0(4)); if (lblSeen.visible) pop(lblSeen, t, T0(3) + 1.0);
    whoa.visible = t >= T0(3) + 1.6 && t < T0(4); if (whoa.visible) pop(whoa, t, T0(3) + 1.6);
    towners.forEach((p, i) => { p.position.y = t >= T0(3) && t < T0(4) ? Math.abs(Math.sin(t * 7 + i)) * 0.25 : 0; });
    vis(lblFlip, t, T0(4) + 0.3, T0(5)); if (lblFlip.visible) pop(lblFlip, t, T0(4) + 0.3);
    vis(cntDepth, t, T0(5) + 0.1, T0(6)); if (cntDepth.visible) { pop(cntDepth, t, T0(5) + 0.1); cntDepth.userData.set(Math.round(clamp(-foot, 0, 27)) + ' M'); }
    vis(lbl9, t, T0(6) + 1.0, T0(7)); if (lbl9.visible) pop(lbl9, t, T0(6) + 1.0);
    vis(cntLand, t, LAND0, T0(10)); if (cntLand.visible) { const n = clamp(Math.floor((t - LAND0) / LANDDT) + 1, 1, 9); cntLand.userData.set(n < 9 ? 'LANDING ' + n : '9 LANDINGS'); }
    vis(lblDark, t, T0(11) + 0.3, T0(12)); if (lblDark.visible) pop(lblDark, t, T0(11) + 0.3);
    vis(lblSky, t, T0(12) + 0.6, T0(13)); if (lblSky.visible) pop(lblSky, t, T0(12) + 0.6);
    vis(lblWater, t, T0(14) + 0.5, T0(14) + 2.6); if (lblWater.visible) pop(lblWater, t, T0(14) + 0.5);
    vis(lblGrotto, t, T0(15) + 0.9, T0(16)); if (lblGrotto.visible) pop(lblGrotto, t, T0(15) + 0.9);
    vis(lblStones, t, T0(16) + 0.4, T0(17)); if (lblStones.visible) pop(lblStones, t, T0(16) + 0.4);
    vis(lblHidden, t, T0(18) + 2.2, T0(19)); if (lblHidden.visible) pop(lblHidden, t, T0(18) + 2.2);
    vis(title, t, T0(19) + 0.5, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.5);
    vis(sub, t, T0(19) + 1.0, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.0);
  });

  // ---------------- camera ----------------
  const placeNext = (t, cam) => {
    if (!gusF.visible) return;
    // Gus turns to face the camera (front three-quarter), bubble sits beside his body, camera-right
    const g = gusF.position, toCam = Math.atan2(-(cam.position.z - g.z), cam.position.x - g.x);
    gusF.rotation.y = toCam + 0.6 + Math.sin(t * 2.3) * 0.12;
    const rgt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
    next.position.set(g.x + rgt.x * 1.0, g.y + 0.55, g.z + rgt.z * 1.0);
    if (next.visible) pop(next, t, T0(20) + 0.6);
  };
  const dir = withFollow(new Director(camera, { push: 0.16, drift: 0.3 }), (t, cam) => { placeNext(t, cam); hud.forEach(h => h.s.visible && hudPlace(h.s, cam, h.ox, h.oy, h.D)); });
  const mp = [R * Math.cos(MOUTH), -25.7, R * Math.sin(MOUTH)];
  dir
    // S0 hook: fast flight between trunks toward the client
    .follow(0, (t, u) => {
      const z = lerp(84, 12.5, u), bob = Math.sin(t * 9) * 0.12;
      return { pos: [Math.sin(t * 1.7) * 0.7, 1.5 + bob + u * 0.6, z], look: [0.3 + Math.sin(t * 1.7) * 0.3, 1.6 + u * 0.3, z - 12] };
    })
    // S1 stage curtains open on Manini
    .add({ t0: T0(1), from: { pos: [0.6, 3.6, 25], look: [0, 3.8, 7] }, to: { pos: [-0.8, 2.6, 17.5], look: [-0.8, 2.8, 7] }, drift: 0.25 })
    // S2 rising alongside the stacking tower
    .follow(T0(2), (t, u) => { const a = 0.9 + u * 1.0, rr = 10.5 - u * 2; return { pos: [rr * Math.cos(a), 2 + u * 24, rr * Math.sin(a)], look: [0, 3 + u * 22, 0] }; })
    // S3 from the town: it pokes above the trees
    .add({ t0: T0(3), from: { pos: [-112, 15, -124], look: [-20, 12, -20] }, to: { pos: [-100, 13, -108], look: [0, 16, 0] }, drift: 0.1, push: 0.1, fov: 30 })
    // S4 flip and sink
    .add({ t0: T0(4), from: { pos: [20, 15, 30], look: [0, 14, 0] }, to: { pos: [13, 5, 17], look: [0, 1, 0] }, drift: 0.35 })
    // S5 plunge down inside the shaft
    .follow(T0(5), (t, u) => { const y = lerp(4, -19, ease.inOut(u)), a = t * 1.6; return { pos: [1.4 * Math.cos(a), y, 1.4 * Math.sin(a)], look: [-1.2 * Math.cos(a), y - 9, -1.2 * Math.sin(a)] }; })
    // S6 cut-away with the ghost block
    .add({ t0: T0(6), from: { pos: [-2, -10, 34], look: [-8, -14, 0] }, to: { pos: [-10, -14, 25], look: [-8, -13, 0] }, drift: 0.2, push: 0.05 })
    // S7 look up at the tourist, S8 spiral down with the new steps
    .follow(T0(7), (t, u) => {
      if (t < T0(8)) { const k = prog(t, T0(7), D(7), ease.linear); const a = 0.2 + k * 2.0; return { pos: [2.4 * Math.cos(a), lerp(-13, -3.5, k), 2.4 * Math.sin(a) + 0.6], look: [0, 1.3, -5.0] }; }
      const phi = Math.min(28, stepN(t)) / 12 * TAU - 0.25;
      const pf = Math.max(0, phi), c = helixPos(pf + Math.PI + 0.5, 1.3), l = helixPos(Math.max(0, pf - 0.4), R - SW / 2);
      return { pos: [c[0], helixY(pf) + 3.2, c[2]], look: [l[0], l[1] - 1.2, l[2]] };
    })
    // S9 looking straight down the shaft as landings slide out
    .follow(T0(9), (t, u) => { const a = u * 1.6; return { pos: [0.3, lerp(3, -4, u), 0.3], look: [0, -27, 0], up: [Math.cos(a), 0, Math.sin(a)] }; })
    // S10-S11 past the columns, descending
    .follow(T0(10), (t, u) => {
      const a = TAU + 5.6 + u * 2.6, y = lerp(-4.5, -17, u);
      const la = a + 0.75; return { pos: [1.9 * Math.cos(a), y + 0.6, 1.9 * Math.sin(a)], look: [3.6 * Math.cos(la), y - 0.9, 3.6 * Math.sin(la)] };
    })
    // S12-S13 descend in the sunbeam, then spin looking up at the circle of sky
    .follow(T0(12), (t, u) => {
      if (t < T0(13)) { const k = prog(t, T0(12), D(12), ease.linear), a = k * 2.2; return { pos: [1.6 * Math.cos(a), lerp(-12, -24.6, k), 1.6 * Math.sin(a)], look: [-0.6 * Math.cos(a), 0, -0.6 * Math.sin(a)] }; }
      const k = prog(t, T0(13), D(13), ease.linear), a = 2.2 + k * 2.6;
      return { pos: [0.5 * Math.cos(a), lerp(-24.6, -23.2, k), 0.5 * Math.sin(a)], look: [-0.15 * Math.cos(a), 5, -0.15 * Math.sin(a)], up: [Math.cos(a + 1.3), 0, Math.sin(a + 1.3)] };
    })
    // S14-S15 into the mouth, along the tunnel, out to the grotto
    .follow(T0(14), (t, u) => {
      const enter = T0(14) + 2.3;
      if (t < enter) { const k = prog(t, T0(14), enter - T0(14), ease.inOut); const a = MOUTH + Math.PI + 0.9 - k * 0.9; const st = [2.6 * Math.cos(a), -25.2, 2.6 * Math.sin(a)];
        const p0 = curve.getPointAt(0.0); return { pos: [lerp(st[0], p0.x, k * k), lerp(st[1], p0.y, k), lerp(st[2], p0.z, k * k)], look: [mp[0] * 1.6, -25.8, mp[2] * 1.6] }; }
      const k = prog(t, enter, T1(15) - enter, ease.linear), uu = Math.min(0.985, k * 1.0), p = curve.getPointAt(uu), q = curve.getPointAt(Math.min(1, uu + 0.06));
      tl1.position.set(p.x, p.y + 0.8, p.z); tl2.position.copy(curve.getPointAt(Math.min(1, uu + 0.12))).add(new THREE.Vector3(0, 0.8, 0));
      return { pos: [p.x, p.y + Math.sin(t * 7) * 0.06, p.z], look: [q.x, q.y - 0.1, q.z] };
    })
    // S16 low over the lake with the stepping stones
    .add({ t0: T0(16), from: { pos: [CLIFF + 1.5, LOW + 2.4, -3.2], look: [CLIFF + 9, LOW + 0.6, 0.5] }, to: { pos: [CLIFF + 14, LOW + 2.2, -3.0], look: [CLIFF + 22, LOW + 0.6, 0.5] }, ease: ease.linear, push: 0, drift: 0.2 })
    // S17 alongside the parachuting Gus
    .follow(T0(17), (t, u) => { const gy = gusY(t), a = 0.55 + 0.25 * (t - GUS0); return { pos: [2.6 * Math.cos(a), gy + 1.2, 2.6 * Math.sin(a)], look: [0, gy + 0.2, 0] }; })
    // S18 rise up out of the shaft and look back at the ring in the ferns
    .follow(T0(18), (t, u) => {
      if (u < 0.45) { const k = ease.inOut(u / 0.45), a = 1 + k * 1.5; return { pos: [0.6 * Math.cos(a), lerp(-14, 1.5, k), 0.6 * Math.sin(a)], look: [-0.3 * Math.cos(a), 12, -0.3 * Math.sin(a)], up: [Math.cos(a), 0, Math.sin(a)] }; }
      const k = ease.out((u - 0.45) / 0.55), a = 2.5 + k * 0.5;
      return { pos: [lerp(0.6 * Math.cos(a), 11 * Math.cos(a), k), lerp(1.5, 13, k), lerp(0.6 * Math.sin(a), 11 * Math.sin(a), k)], look: [0, lerp(12, -2, Math.min(1, k * 1.6)), 0] };
    })
    // S19 golden dive back into the well
    .follow(T0(19), (t, u) => { const a = 3.1 + u * 2.4, y = lerp(14, -9, ease.inOut(u)), rr = lerp(7, 1.3, ease.inOut(u)); return { pos: [rr * Math.cos(a), y, rr * Math.sin(a)], look: [0, y - 12, 0] }; })
    // S20 Gus on the rim, camera gliding alongside
    .follow(T0(20), (t, u) => {
      const g = [Rm * Math.cos(1.15), 0.9, Rm * Math.sin(1.15)], a = 1.15 + 0.5 - u * 0.9, d = lerp(8.6, 8.3, u);
      return { pos: [g[0] + d * Math.cos(a), 3.0, g[2] + d * Math.sin(a)], look: [g[0] + 0.3 * Math.cos(a), 3.4, g[2] + 0.3 * Math.sin(a)] };
    });

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([T0(3), T0(4), at(/^27/), at(/^nine/i, T0(6)), at(/^nine/i, T0(9)), T0(12), T0(14), at(/^nine/i, T0(17)), T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.25, 1.3, T0(1) + 1.0, T0(1) + 2.4, T0(3) + 1.0, T0(4) + 0.3, T0(6) + 1.0, T0(7) + 1.0, T0(11) + 0.3, T0(12) + 0.6, T0(14) + 0.5, T0(15) + 0.9, T0(16) + 0.4, T0(18) + 2.2, T0(19) + 0.5, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let k = 0; k < NR; k += 3) sfx.push({ t: STACK0 + (k / NR) * STACKD + 0.2, type: 'thud' });
  for (let k = 0; k < NLAND; k += 2) sfx.push({ t: LAND0 + k * LANDDT, type: 'pop' });
  sfx.push({ t: SINK1, type: 'thud' }, { t: T0(5) + 0.2, type: 'ding' }, { t: T0(12) + 0.3, type: 'ding' }, { t: T1(17) - 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
