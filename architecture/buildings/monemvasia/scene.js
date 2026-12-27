// Monemvasia — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Mainland to the north (-z), open sea to the south (+z). The town hides on the south (seaward) side.
import { A, B, H, LEDGE, town, Bs, topY, zb, depth, zw, hBase, hRock, cliffZ, rockMesh, inst, setI, gableGeo, gulls } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const GABLE = gableGeo();
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);

  // ---------------- sea ----------------
  const sea = kit.water(scene, [6000, 6000], [0, 0, 0]);
  sea.material = M(P.water, { roughness: 0.3, metalness: 0.1 });
  const rW = rng(12), chopL = [];
  for (let n = 0; n < 1800; n++) {
    const x = -520 + rW() * 1040, z = -90 + Math.pow(rW(), 0.8) * 520;
    if (Math.abs(x) < A * 1.15 && Math.abs(z) < 100 && hBase(x, z) > -5) continue;
    chopL.push({ p: [x, 0.05, z], s: [2.5 + rW() * 5, 0.1, 0.4 + rW() * 0.5], r: rW() * 0.5 });
  }
  const chop = new THREE.Group(); scene.add(chop); inst(chop, M(0xd6edf6), chopL, null, false);
  // foam ring around the foot of the rock
  const foamL = [];
  for (let n = 0; n < 260; n++) {
    const a = n / 260 * Math.PI * 2, x = Math.cos(a) * A * 1.13;
    let z = Math.sin(a) * (a < Math.PI ? zb(x) + depth(x) + 0.8 : B * 1.12 * Math.sqrt(Math.max(0, 1 - (x / (A * 1.1)) ** 2)) + 1);
    if (a >= Math.PI) z = -Math.abs(z); else z = Math.abs(z);
    foamL.push({ p: [x, 0.15, z], s: [3 + (n % 3), 0.2, 1.2], r: -a + Math.PI / 2, ph: n * 0.37 });
  }
  const foamM = M(0xf6fbff);
  // whitecaps + low gulls along the hook path (sentence 0 only)
  const capsL = [], rC2 = rng(77);
  for (let n = 0; n < 4600; n++) { const x = -130 + rC2() * 410, z = 20 + rC2() * 100; if (hBase(x, z) > -5.5) continue; capsL.push({ p: [x, 0.12, z], s: [1.2 + rC2() * 2.8, 0.25, 0.5 + rC2() * 0.6], r: rC2() * 0.6, c: rC2() < 0.5 ? 0xffffff : 0x9fd0e6 }); }
  const caps = inst(scene, M(0xffffff), capsL, null, false);
  const hookGulls = []; for (let n = 0; n < 16; n++) { const g = new THREE.Group(); scene.add(g); const gm2 = kit.mat(0xf7f7f2); g.add(new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 0.35), gm2)); const wl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 3.2), gm2); g.add(wl); g.scale.setScalar(1.3); hookGulls.push({ g, wl, x0: -60 + n * 17, y: 3 + (n % 4) * 2.2, z: 50 + (n % 5) * 6 + (n % 2) * 3, ph: n }); }
  const foam = inst(scene, foamM, foamL, null, false);

  // ---------------- mainland (north) ----------------
  const SHORE = -95;
  kit.box(scene, [3000, 7, 1400], 0xb7b07a, [0, -4, SHORE - 700]);
  kit.box(scene, [3000, 0.4, 14], 0xd9cfa8, [0, 2.6, SHORE - 4]);           // beach strip
  const rL = rng(9);
  for (let n = 0; n < 16; n++) { const h = new THREE.Mesh(new THREE.IcosahedronGeometry(60 + rL() * 70, 0), M(n % 2 ? 0x9c9a62 : 0x8f8c5a, { roughness: 1 })); h.scale.y = 0.45; h.position.set(-900 + n * 120 + rL() * 40, 0, SHORE - 330 - rL() * 300); h.castShadow = true; scene.add(h); }
  for (let n = 0; n < 160; n++) { const x = -500 + rL() * 1000, z = SHORE - 25 - rL() * 260; if (x > -230 && x < -60 && z > SHORE - 110) continue; kit.tree(scene, [x, 3, z], 1.8 + rL() * 1.4); }
  // Gefyra, the little mainland village by the causeway
  const vil = kit.city(scene, [-235, SHORE - 115, -70, SHORE - 25], { seed: 4, minH: 4, maxH: 10, cell: 13, fill: 0.75 }); vil.position.y = 3;
  kit.box(scene, [700, 0.3, 8], 0x5d6066, [0, 3, SHORE - 18]);                // coast road
  const cars = []; for (let n = 0; n < 16; n++) cars.push({ c: kit.car(scene, [0, 3.2, 0], P.cars[n % 7], 0), x0: n * 44, dir: n % 2 ? 1 : -1 });
  const shoreCrowd = kit.crowd(scene, 26, [-40, SHORE - 7, 40, SHORE - 1], 3, 5);
  shoreCrowd.forEach(p => { p.rotation.y = Math.PI; p.scale.setScalar(1.2); });

  // ---------------- the rock ----------------
  const rock = rockMesh(); scene.add(rock);
  const gullUpd = gulls(scene, kit, 28, rng(4), 0, 20); on(gullUpd);

  // the old land neck (before the earthquake): three chunks between rock tip and mainland
  const neck = [];
  for (let k = 0; k < 3; k++) {
    const g = new THREE.Group(); scene.add(g);
    const z0 = SHORE + 2 + k * 30, len = 32;
    kit.box(g, [70, 14, len], 0xa8988a, [0, -6, 0]);
    kit.box(g, [64, 0.5, len - 1], 0x9c9a62, [0, 7.8, 0]);
    const rN = rng(30 + k);
    for (let n = 0; n < 7; n++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(5 + rN() * 6, 0), M(0x9d8f80, { roughness: 1 })); r.scale.y = 0.6; r.position.set(-28 + rN() * 56, 7, -12 + rN() * 24); r.castShadow = true; g.add(r); }
    for (let n = 0; n < 4; n++) kit.tree(g, [-25 + rN() * 50, 8, -10 + rN() * 20], 1.6);
    g.position.set(-160, 0, z0 + len / 2); g.visible = false; neck.push(g);
  }
  const splash = []; for (let n = 0; n < 50; n++) splash.push({ m: kit.box(scene, [2 + (n % 3), 1.2, 2 + (n % 2)], 0, [0, 0, 0], { material: foamM }), x: -190 + (n * 37) % 60, z: SHORE + 5 + (n * 53) % 85, ph: (n * 0.173) % 1 });

  // ---------------- houses: lower town ----------------
  const rH = rng(21);
  const WALLC = [0xe2d3b5, 0xd8c3a0, 0xcdb592, 0xeee4cf, 0xc9a880, 0xe6d8bd], ROOFC = [0xb4583a, 0xa8502f, 0xc0683f, 0x9c4a30];
  const lower = [];
  const slope = x => (zw(x + 0.5) - zw(x - 0.5));
  let heroIdx = -1;
  for (let row = 0; row < 3; row++) {
    let slot = 0;
    for (let x = -14 + row * 2.2; x < 112; x += 6.1, slot++) {
      if ((slot + row) % 6 === 5) continue;                                   // cross alleys
      const off = [4.4, 12.0, 19.4][row], z = zw(x) - off;
      if (z - 2.6 < zb(x) - 1.5) continue;
      const w = 5.2 + rH() * 0.6, d = 5, h = [6.5, 8, 9.5][row] + rH() * 2.5, r = -Math.atan(slope(x));
      const o = { p: [x, LEDGE, z], w, d, h, r, row, c: WALLC[Math.floor(rH() * WALLC.length)], rc: ROOFC[Math.floor(rH() * ROOFC.length)] };
      if (row === 0 && heroIdx < 0 && x > 50) { heroIdx = lower.length; o.hero = true; }
      lower.push(o);
    }
  }
  // flyers start on the north rim of the plateau (sentence 2) and fly over (sentence 4)
  const flyers = [];
  lower.forEach((o, i) => { if (!o.hero && o.row < 2 && i % 2 === 0) flyers.push(i); });
  flyers.forEach((i, k) => {
    const x = -70 + (k / flyers.length) * 170 + (rH() - 0.5) * 4, z = -B * 0.93 * Math.sqrt(Math.max(0, 1 - (x / A) ** 2)) + (k % 2) * 3;
    lower[i].pN = [x, hBase(x, z) - 0.3, z]; lower[i].fk = k;
  });
  const bodyMat = M(0xffffff), roofMat = M(0xffffff, { roughness: 0.75 });
  const lowBody = inst(scene, bodyMat, lower.map(o => ({ p: o.p, s: [1, 1, 1], c: o.c })));
  const lowRoof = inst(scene, roofMat, lower.map(o => ({ p: o.p, s: [1, 1, 1], c: o.rc })), GABLE);
  // windows/doors on the sea-facing side (static, appear with their house)
  const winM = M(0x4a3a2e);
  const setHouse = (bm, rm, i, o, p, k, spin = 0) => {
    const s = Math.max(1e-3, k);
    setI(bm, i, [p[0], p[1] + o.h * s / 2, p[2]], [o.w * s, o.h * s, o.d * s], o.r + spin);
    setI(rm, i, [p[0], p[1] + o.h * s, p[2]], [(o.w + 0.5) * s, 2.4 * s, (o.d + 0.6) * s], o.r + spin);
  };
  // the hero house (x-ray in sentence 13): stone shell + vaulted cistern + clay pipe
  const HO = lower[heroIdx], HP = V3(...HO.p);
  const hero = new THREE.Group(); hero.position.copy(HP); hero.rotation.y = HO.r; scene.add(hero);
  const hw = 6.4, hd = 6, hh = 9.6;
  const shellM = M(0xe2d3b5, { transparent: true }), heroRoofM = M(0xb4583a, { roughness: 0.75, transparent: true });
  const shell = [
    kit.box(hero, [hw, hh, 0.5], 0, [0, 0, hd / 2 - 0.25], { material: shellM }),
    kit.box(hero, [hw, hh, 0.5], 0, [0, 0, -hd / 2 + 0.25], { material: shellM }),
    kit.box(hero, [0.5, hh, hd], 0, [hw / 2 - 0.25, 0, 0], { material: shellM }),
    kit.box(hero, [0.5, hh, hd], 0, [-hw / 2 + 0.25, 0, 0], { material: shellM }),
  ];
  const hRoof = new THREE.Mesh(GABLE, heroRoofM); hRoof.scale.set(hw + 0.6, 2.6, hd + 0.8); hRoof.position.y = hh; hRoof.castShadow = true; hero.add(hRoof);
  for (const y of [3.4, 6.6]) kit.box(hero, [hw - 1, 0.3, hd - 1], 0x9a7a58, [0, y, 0]);
  for (const x of [-1.6, 1.6]) for (const y of [4.4, 7.4]) kit.box(hero, [1.1, 1.5, 0.2], 0, [x, y, hd / 2 + 0.05], { material: winM });
  kit.box(hero, [1.3, 2.2, 0.2], 0, [0, 0.2, hd / 2 + 0.05], { material: winM });
  // cistern in the vaulted ground floor
  const cisM = M(0x8e8274);
  kit.box(hero, [hw - 1.4, 2.0, hd - 1.6], 0, [0, 0, 0], { material: M(0x8e8274, { transparent: true, opacity: 0.45 }) });
  const vault = new THREE.Mesh(new THREE.CylinderGeometry((hd - 1.6) / 2, (hd - 1.6) / 2, hw - 1.4, 12, 1, true, 0, Math.PI), M(0x9d9182, { side: THREE.DoubleSide, transparent: true, opacity: 0.55 }));
  vault.rotation.z = Math.PI / 2; vault.rotation.y = Math.PI / 2; vault.position.y = 2.0; hero.add(vault);
  const cisWater = kit.box(hero, [hw - 1.7, 1, hd - 1.9], 0, [0, 0.15, 0], { material: M(0x4fa3d6, { emissive: 0x1a4f7a, emissiveIntensity: 0.4 }) });
  const gutterHero = kit.box(hero, [hw + 0.6, 0.4, 0.6], 0x8a4b2e, [0, hh - 0.2, hd / 2 + 0.5]);
  const PIPE_X = hw / 2 + 0.2;
  const pipe = kit.box(hero, [0.45, hh - 0.6, 0.45], 0xb5653a, [PIPE_X, 0.6, hd / 2 + 0.5]);
  const pipeIn = kit.box(hero, [0.45, 0.45, 1.6], 0xb5653a, [PIPE_X - 0.5, 0.8, hd / 2 - 0.4]);
  const drops = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), M(0x7cc7ff, { emissive: 0x2a7fc0, emissiveIntensity: 0.6 })); hero.add(m); drops.push({ m, ph: n / 14 }); }
  hero.visible = false;

  // ---------------- sea wall, gate, moored boats ----------------
  const wallL = [];
  for (let x = -20; x < 120; x += 2.2) wallL.push({ p: [x, LEDGE, zw(x) + 0.6], s: [2.3, 6.2, 1.8], r: -Math.atan(slope(x)) });
  const wallMesh = inst(scene, M(0xb9ab94), wallL);
  const crenL = []; for (let x = -20; x < 120; x += 4.4) crenL.push({ p: [x, LEDGE + 6.2, zw(x) + 1.1], s: [1.6, 1.1, 0.8], r: -Math.atan(slope(x)) });
  const crenMesh = inst(scene, M(0xb0a28b), crenL);
  const WALL_TOP = LEDGE + 6.2;
  // west gate: wall across the ledge with one opening
  const GX = -22;
  const gate = new THREE.Group(); scene.add(gate);
  const gz0 = zb(GX) - 3, gz1 = zw(GX) + 1.5, gm = (gz0 + gz1) / 2, gapW = 3.6;
  kit.box(gate, [3, 10, gm - gapW / 2 - gz0], 0xb3a48c, [GX, LEDGE, (gz0 + gm - gapW / 2) / 2]);
  kit.box(gate, [3, 10, gz1 - gm - gapW / 2], 0xb3a48c, [GX, LEDGE, (gz1 + gm + gapW / 2) / 2]);
  kit.box(gate, [3.4, 3.2, gapW + 1], 0xa8987f, [GX, LEDGE + 6.8, gm]);
  kit.box(gate, [4.2, 4, 4.2], 0xa8987f, [GX, LEDGE + 10, gm + gapW / 2 + 2]);
  const gateDoor = kit.box(gate, [0.3, 4.2, gapW], 0x5a3f2a, [GX - 1.2, LEDGE, gm]); gateDoor.visible = false;
  gate.visible = false;
  // east end wall
  kit.box(scene, [2.5, 7, zw(118) - zb(118) + 3], 0xb3a48c, [118, LEDGE, (zw(118) + zb(118)) / 2]);
  const boats = [];
  const boat = (col) => { const g = new THREE.Group(); scene.add(g); kit.box(g, [7, 1.4, 2.6], col, [0, -0.7, 0]); kit.box(g, [1.6, 0.8, 2.7], 0xffffff, [2.4, 0.7, 0]); kit.rod(g, [-0.5, 0.6, 0], [-0.5, 6, 0], 0.12, 0x5a4330); kit.person(g, [1.2, 0.6, 0.5], 1); return g; };
  for (let n = 0; n < 5; n++) boats.push({ g: boat([0x2f6fa8, 0xe8e2d0, 0x3d8a6a, 0xd2553e, 0xf2c14e][n]), a0: n * 1.25, rx: 205 + n * 18, rz: 100 + n * 12, w: 0.06 + n * 0.01 });
  const moored = []; for (let n = 0; n < 4; n++) { const g = boat([0x2f6fa8, 0xd2553e, 0x3d8a6a, 0xe8e2d0][n]); const x = 10 + n * 24; g.position.set(x, 0, zw(x) + 6); g.rotation.y = 0.2 * n; moored.push(g); }

  // ---------------- lower-town people walking the lanes ----------------
  const walkers = [];
  for (let n = 0; n < 20; n++) {
    const p = kit.person(scene, [0, LEDGE, 0], 1);
    const crate = kit.box(p, [0.7, 0.5, 0.6], [0x9a7347, 0x7d5a38, 0xc9a26b][n % 3], [0.35, 1.0, 0]); crate.castShadow = true;
    walkers.push({ p, lane: n % 2, x0: (n * 37) % 120, v: (n % 3 ? 1.5 : -1.3) * (1 + (n % 4) * 0.1) });
  }

  // ---------------- upper town on the plateau ----------------
  const busy = [[-48, 26, -24, 4], [60, 95, -24, 4], [-98, -48, -2, 42], [30, 60, -10, 30], [-72, -46, -16, 8]];   // cisterns, church, gag house, path top
  const upper = [];
  for (let n = 0; n < 420 && upper.length < 85; n++) {
    const x = -125 + rH() * 245, z = -30 + rH() * 70;
    const bz = z > 0 ? Bs(x) : B; if (Math.hypot(x / A, z / bz) > 0.8) continue;
    if (busy.some(b => x > b[0] && x < b[1] && z > b[2] && z < b[3])) continue;
    if (upper.some(o => Math.abs(o.p[0] - x) < 7 && Math.abs(o.p[2] - z) < 7)) continue;
    const h = 5 + rH() * 3;
    upper.push({ p: [x, hBase(x, z) - 0.6, z], w: 5 + rH(), d: 5, h, r: (rH() - 0.5) * 0.3, c: WALLC[Math.floor(rH() * WALLC.length)], rc: ROOFC[Math.floor(rH() * ROOFC.length)] });
  }
  upper.sort((a, b) => a.p[0] - b.p[0]);
  const upBody = inst(scene, bodyMat, upper.map(o => ({ p: o.p, s: [1, 1, 1], c: o.c })));
  const upRoof = inst(scene, roofMat, upper.map(o => ({ p: o.p, s: [1, 1, 1], c: o.rc })), GABLE);
  // gutters + downspouts on every house (sentence 12 on)
  const gutL = [], spoutL = [];
  [...lower.filter(o => !o.hero), ...upper].forEach(o => {
    const fx = Math.sin(o.r), fz = Math.cos(o.r);
    gutL.push({ p: [o.p[0] + fx * (o.d / 2 + 0.35), o.p[1] + o.h - 0.25, o.p[2] + fz * (o.d / 2 + 0.35)], s: [o.w + 0.4, 0.35, 0.45], r: o.r });
    const sx = o.p[0] + Math.cos(o.r) * (o.w / 2 - 0.3) + fx * (o.d / 2 + 0.35), sz = o.p[2] - Math.sin(o.r) * (o.w / 2 - 0.3) + fz * (o.d / 2 + 0.35);
    spoutL.push({ p: [sx, o.p[1] + o.h / 2 - 0.2, sz], s: [0.35, o.h, 0.35], r: o.r });
  });
  const gutMat = M(0x8a4b2e, { emissive: 0x2a7fc0, emissiveIntensity: 0 });
  const gutters = inst(scene, gutMat, gutL, null, false), spouts = inst(scene, gutMat, spoutL, null, false);
  gutters.visible = spouts.visible = false;
  // upper wall along the south rim with the one gate at the top of the path
  const PATH_X = 44;
  const upWallL = [];
  for (let x = -110; x < 118; x += 2.6) {
    if (Math.abs(x - PATH_X) < 3) continue;
    const z = Bs(x) * 0.9 * Math.sqrt(Math.max(0, 1 - (x / (A * 0.9)) ** 2)) * 0.99; const y = hBase(x, z - 1);
    upWallL.push({ p: [x, y - 1 + 2.2, z], s: [2.7, 4.4, 1.3], r: 0 });
  }
  const upWall = inst(scene, M(0xb3a48c), upWallL); upWall.visible = false;
  const topZ = Bs(PATH_X) * 0.9 * Math.sqrt(1 - (PATH_X / (A * 0.9)) ** 2) * 0.99, topYp = hBase(PATH_X, topZ - 1);
  const upGate = new THREE.Group(); scene.add(upGate);
  kit.box(upGate, [1.4, 6, 1.6], 0xa8987f, [PATH_X - 2.4, topYp - 1, topZ]); kit.box(upGate, [1.4, 6, 1.6], 0xa8987f, [PATH_X + 2.4, topYp - 1, topZ]);
  kit.box(upGate, [6.2, 1.4, 1.8], 0xa8987f, [PATH_X, topYp + 4.4, topZ]);
  upGate.visible = false;
  // zigzag path up the cliff
  const NZ = 7, pathPts = [];
  for (let k = 0; k <= NZ; k++) {
    const y = LEDGE + 0.6 + (topYp - LEDGE - 0.6) * k / NZ, x = k === NZ ? PATH_X : PATH_X + (k % 2 ? 9 : -9);
    pathPts.push(V3(x, y, (k === NZ ? topZ : cliffZ(x, y)) + 2.4));
  }
  pathPts[0].z = zb(pathPts[0].x) - 1.5;
  const pathSegs = [], pathMat = M(0xe7dcc3);
  for (let k = 0; k < NZ; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), pathMat); m.castShadow = true; scene.add(m); pathSegs.push(m); }
  const _z = V3(0, 0, 1);
  const setSeg = (m, a, b, w, h) => { m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_z, b.clone().sub(a).normalize()); m.scale.set(w, h, Math.max(0.01, a.distanceTo(b))); };
  const climbers = []; for (let n = 0; n < 6; n++) climbers.push({ p: kit.person(scene, [0, 0, 0], 1), ph: n / 6 });

  // cisterns on the plateau
  const cisterns = [];
  [[-38, -10], [-14, -16], [10, -9]].forEach(([x, z], k) => {
    const g = new THREE.Group(); const y = hBase(x, z) - 1; g.position.set(x, y, z); scene.add(g);
    const wm = M(0xb9ab94, { transparent: true });
    const walls = [kit.box(g, [13, 5, 0.8], 0, [0, 0, 4.2], { material: wm }), kit.box(g, [13, 5, 0.8], 0, [0, 0, -4.2], { material: wm }), kit.box(g, [0.8, 5, 9.2], 0, [6.1, 0, 0], { material: wm }), kit.box(g, [0.8, 5, 9.2], 0, [-6.1, 0, 0], { material: wm })];
    const vm = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 13, 14, 1, false, 0, Math.PI), wm); vm.rotation.z = Math.PI / 2; vm.rotation.y = Math.PI / 2; vm.position.y = 5; vm.castShadow = true; g.add(vm);
    const water = kit.box(g, [11.6, 1, 7.6], 0, [0, 0.3, 0], { material: M(0x4fa3d6, { emissive: 0x1a4f7a, emissiveIntensity: 0.35 }) });
    const hatch = kit.box(g, [1.6, 1.2, 1.6], 0x8e8274, [0, 9.4, 0]);
    cisterns.push({ g, wm, water, k });
  });
  // dry well + thirsty person (sentence 11)
  const WELL = V3(-62, 0, -6); WELL.y = hBase(WELL.x, WELL.z) - 0.2;
  const well = new THREE.Group(); well.position.copy(WELL); scene.add(well);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 1.3, 10, 1, true), M(0xa8987f, { side: THREE.DoubleSide })); ring.position.y = 0.65; ring.castShadow = true; well.add(ring);
  kit.box(well, [2.8, 0.1, 2.8], 0x6f6252, [0, 0.05, 0]);
  kit.rod(well, [-1.6, 0, 0], [-1.6, 3.2, 0], 0.12, 0x6d4c30); kit.rod(well, [1.6, 0, 0], [1.6, 3.2, 0], 0.12, 0x6d4c30); kit.rod(well, [-1.8, 3.1, 0], [1.8, 3.1, 0], 0.1, 0x6d4c30);
  const bucket = kit.box(well, [0.7, 0.7, 0.7], 0x7d5a38, [0, 1.2, 0]);
  const thirsty = kit.person(scene, [WELL.x + 2.6, WELL.y, WELL.z + 1.2], 1.15);
  const jug = kit.box(thirsty, [0.45, 0.7, 0.45], 0xb5653a, [0.4, 0.75, 0.2]);

  // church on the north cliff edge (only scenery) + lighthouse on the east end
  const CH = V3(76, 0, -10); CH.y = hBase(CH.x, CH.z) - 1;
  const church = new THREE.Group(); church.position.copy(CH); scene.add(church);
  kit.box(church, [16, 8, 11], 0xe6dccb, [0, 0, 0]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 3.4, 8), M(0xe6dccb)); drum.position.y = 9.7; drum.castShadow = true; church.add(drum);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.6, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0xb4583a)); dome.position.y = 11.4; dome.castShadow = true; church.add(dome);
  const LH = V3(132, 0, 2); LH.y = hBase(LH.x, LH.z) - 0.5;
  const lhouse = new THREE.Group(); lhouse.position.copy(LH); scene.add(lhouse);
  const lt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 10, 10), M(0xf4f1ea)); lt.position.y = 5; lt.castShadow = true; lhouse.add(lt);
  kit.box(lhouse, [2.6, 1.6, 2.6], 0x3a3f47, [0, 10, 0]);

  // Gus's house (sentence 15): a spout on the plateau
  const GH = V3(-75, 0, 12); GH.y = hBase(GH.x, GH.z) - 0.4;
  const gHouse = new THREE.Group(); gHouse.position.copy(GH); scene.add(gHouse);
  kit.box(gHouse, [8, 7, 6], 0xeee4cf, [0, 0, 0]);
  const gr = new THREE.Mesh(GABLE, M(0xb4583a, { roughness: 0.75 })); gr.scale.set(8.6, 2.6, 6.8); gr.position.y = 7; gr.castShadow = true; gHouse.add(gr);
  kit.box(gHouse, [8.6, 0.35, 0.5], 0x8a4b2e, [0, 6.8, 3.4]);
  const spoutG = kit.box(gHouse, [0.45, 0.45, 2.4], 0xb5653a, [2.5, 6.4, 4.6]); spoutG.rotation.x = 0.25;
  kit.box(gHouse, [1.3, 2.2, 0.2], 0x4a3a2e, [-1.5, 0, 3.05]); kit.box(gHouse, [1.1, 1.3, 0.2], 0x4a3a2e, [1.8, 3.2, 3.05]);
  const SPOUT_TIP = V3(GH.x + 2.5, GH.y + 6.05, GH.z + 5.8);
  // Gus's leaf umbrella + the glaring neighbours (sentence 15)
  const GUSG = V3(GH.x + 1.5, 0, GH.z + 8); GUSG.y = hBase(GUSG.x, GUSG.z) - 0.2;
  const leaf = new THREE.Group(); scene.add(leaf); leaf.visible = false;
  const leafTop = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), M(0x5fae4a, { roughness: 0.7 })); leafTop.scale.set(1.9, 0.18, 1.3); leafTop.position.y = 2.1; leafTop.castShadow = true; leaf.add(leafTop);
  kit.rod(leaf, [0, 0, 0], [0, 2.1, 0], 0.05, 0x4a7a33);
  const glarers = [];
  [[-5, 3], [5.5, 2], [-3, -4.5], [4, -4], [0, 6]].forEach(([dx, dz], n) => { const p = kit.person(scene, [GUSG.x + dx, GUSG.y, GUSG.z + dz], 1.15); p.visible = false; kit.box(p, [0.45, 0.7, 0.45], 0xb5653a, [0.4, 0.75, 0.2]); glarers.push({ p, dx, dz }); });
  const splashes = []; for (let n = 0; n < 16; n++) splashes.push({ m: kit.box(scene, [0.15, 0.15, 0.15], 0, [0, 0, 0], { material: M(0xdbeeff) }), ph: n / 16 });

  // causeway + bridge (sentence 16)
  const CWX = -160, CZ0 = SHORE + 2, CZ1 = 2;
  const causeway = new THREE.Group(); scene.add(causeway);
  const cwLen = CZ1 - CZ0;
  const cwBody = kit.box(causeway, [9, 4.6, cwLen], 0xa8988a, [0, -2, 0]);
  const cwRoad = kit.box(causeway, [6.6, 0.2, cwLen], 0x5d6066, [0, 2.6, 0]);
  causeway.position.set(CWX, 0, CZ0 + cwLen / 2);
  const cwCars = []; for (let n = 0; n < 5; n++) cwCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n + 2) % 7], 0), z0: n * 21, lane: n % 2 });
  const cwPeople = []; for (let n = 0; n < 16; n++) cwPeople.push({ p: kit.person(scene, [0, 0, 0], 1), u0: n / 16 });
  // road walkers along the south ledge to the gate (sentence 17)
  const roadPeople = []; for (let n = 0; n < 18; n++) roadPeople.push({ p: kit.person(scene, [0, 0, 0], 1), u0: n / 18 });

  // ---------------- rain ----------------
  const rainL = []; const rR = rng(55);
  for (let n = 0; n < 700; n++) rainL.push({ x: (rR() - 0.5) * 70, y: rR() * 50, z: (rR() - 0.5) * 70 });
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 1.6, 0.07), M(0xdbeeff, { transparent: true, opacity: 0.7 }), rainL.length);
  rain.frustumCulled = false; scene.add(rain); rain.visible = false;

  // ---------------- Gus, overlays ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const bubHey = kit.bubble(scene, "That's OUR rain!", [0, 0, 0], 1); bubHey.visible = false;
  const bubOops = kit.bubble(scene, 'Oops.', [0, 0, 0], 1); bubOops.visible = false;
  const bubSee = kit.bubble(scene, 'I can see you!', [0, 0, 0], 6); bubSee.visible = false;
  const bubEmpty = kit.bubble(scene, 'Empty rock?', [0, 0, 0], 6); bubEmpty.visible = false;
  const bubDry = kit.bubble(scene, 'Dry!', [0, 0, 0], 2); bubDry.visible = false;
  const nxt = kit.bubble(scene, 'Next?', [0, 0, 0], 3); nxt.visible = false;
  const lbl100 = kit.label(scene, '100 m', [0, 0, 0], 6); lbl100.visible = false;
  const rod100 = kit.box(scene, [0.9, 1, 0.9], 0xe8402f, [0, 0, 0]); rod100.visible = false;
  const R100X = 2, R100Z = zb(2) + 1.5;
  // HUD labels: placed in screen space every frame (yf = height fraction from top, hf = height as frame fraction)
  const hud = [];
  const H_ = (text, a, b, yf, hf, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ s, a, b, yf, hf, ar: s.scale.x / s.scale.y }); return s; };
  const B_ = (s, a, b, yf, hf, xf) => { s.visible = false; hud.push({ s, a, b, yf, hf, xf, ar: s.scale.x / s.scale.y }); };
  B_(bubHey, T0(15) + 1.9, T1(15) - 0.2, 0.25, 0.08, 0.22); B_(bubOops, T0(15) + 3.3, T0(16), 0.7, 0.065, 0.55);
  B_(bubSee, T0(3) + 1.0, T0(4), 0.68, 0.06, 0.3); B_(bubEmpty, T0(5) + 0.5, T0(6), 0.68, 0.06, 0.3);
  H_('375 AD', T0(1) + 0.4, T1(1), 0.2, 0.06);
  H_('NO SPRING', T0(11) + 0.6, T1(11), 0.2, 0.05);
  H_('ROOF  >  PIPE  >  CISTERN', T0(13) + 0.3, T1(13), 0.17, 0.034);
  H_('3 PUBLIC CISTERNS', T0(14) + 0.5, T1(14), 0.2, 0.045);
  H_('2 PEOPLE WIDE', T0(8) + 0.9, T1(8), 0.2, 0.045);
  H_('SEAWARD SIDE', T0(4) + 0.6, T1(4), 0.2, 0.045);
  H_('ONE WAY IN', T0(16) + 2.2, T1(17), 0.16, 0.05);
  H_('"MONI EMVASIS"', T0(17) + 1.0, T1(17), 0.25, 0.04, { color: '#ffe9a8' });
  H_('MONEMVASIA', T0(18) + 0.5, T0(19), 0.16, 0.065);
  H_('Laconia · Greece', T0(18) + 1.0, T0(19), 0.255, 0.036);

  // ---------------- timeline ----------------
  let wallGap = false;
  const quakeA = T0(1) + 1.0, quakeB = T0(1) + 3.4;
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  on(t => {
    setGolden(prog(t, T0(18) - 0.2, 1.4));
    // focus the shadow camera near the action
    const fx = t < T0(2) ? -60 : t < T0(6) ? 0 : t < T0(16) ? 40 : t < T0(18) ? -100 : 40;
    focusSun(fx, t >= T0(3) && t < T0(4) || t >= T0(5) && t < T0(6) ? -40 : 20);
    caps.visible = t < T0(1); hookGulls.forEach(o => { o.g.visible = t < T0(1); if (!o.g.visible) return; o.g.position.set(o.x0 + t * 16, o.y + Math.sin(t * 3 + o.ph) * 0.6, o.z); o.wl.rotation.x = Math.sin(t * 10 + o.ph) * 0.6; });
    // sea texture
    chop.position.set(Math.sin(t * 0.9) * 6, 0, Math.cos(t * 0.7) * 3);
    foamL.forEach((o, i) => setI(foam, i, [o.p[0], 0.15 + Math.max(0, Math.sin(t * 2.2 + o.ph)) * 0.25, o.p[2]], [o.s[0] * (0.7 + 0.5 * Math.abs(Math.sin(t * 1.3 + o.ph))), 0.2, o.s[2]], o.r));
    foam.instanceMatrix.needsUpdate = true;
    boats.forEach(b => { const a = b.a0 + b.w * t; b.g.position.set(Math.sin(a) * b.rx, Math.sin(t * 2 + b.a0) * 0.2, 30 + Math.cos(a) * b.rz); b.g.rotation.y = a + Math.PI; b.g.rotation.z = Math.sin(t * 1.7 + b.a0) * 0.05; });
    moored.forEach((g, n) => { g.position.y = Math.sin(t * 1.6 + n) * 0.15; g.rotation.z = Math.sin(t * 1.2 + n) * 0.04; });
    cars.forEach(o => { const L = 700; const x = ((o.x0 + o.dir * t * 14) % L + L) % L - 350; o.c.position.set(x, 3.15, SHORE - 18 + (o.dir > 0 ? 1.8 : -1.8)); o.c.rotation.y = o.dir > 0 ? 0 : Math.PI; });
    shoreCrowd.forEach((p, n) => { p.position.y = 3 + Math.abs(Math.sin(t * 3 + n)) * (t >= T0(3) && t < T0(4) ? 0.25 : 0.05); });

    // S1: the old neck, the earthquake, the split
    neck.forEach((g, k) => {
      g.visible = t >= T0(1) && t < T0(2);
      const s = t > quakeA && t < quakeB ? 1 : 0;
      const f = prog(t, quakeA + 0.5 + k * 0.35, 1.6, ease.in);
      g.position.y = -f * 26 + s * Math.sin(t * 50 + k) * 0.5;
      g.rotation.z = f * (k - 1) * 0.25; g.rotation.x = f * 0.15 * (k % 2 ? 1 : -1);
    });
    rock.position.set(t > quakeA && t < quakeB ? Math.sin(t * 47) * 0.6 : 0, 0, t > quakeA && t < quakeB ? Math.cos(t * 39) * 0.4 : 0);
    splash.forEach(o => { const on = t > quakeA + 0.6 && t < T0(2); o.m.visible = on; if (!on) return; const u = ((t - quakeA) * 0.9 + o.ph) % 1; o.m.position.set(o.x, Math.sin(u * Math.PI) * 9, o.z); o.m.rotation.y = o.ph * 6 + t; });

    // houses: lower town (flyers: S2 north rim -> S4 fly over; others pop with the wall in S7)
    lower.forEach((o, i) => {
      if (o.hero) { setHouse(lowBody, lowRoof, i, o, o.p, 0); return; }
      let p = o.p, k = 0, spin = 0;
      if (o.pN) {
        const kIn = prog(t, T0(2) + 0.2 + o.fk * 0.07, 0.45, ease.back);
        const kf = prog(t, T0(4) + 0.15 + o.fk * 0.06, 1.3, ease.inOut);
        k = t < T0(2) ? 0 : kIn;
        const a = V3(...o.pN), b = V3(...o.p), q = a.lerp(b, kf);
        q.y += Math.sin(kf * Math.PI) * 48;
        p = [q.x, q.y, q.z]; spin = Math.sin(kf * Math.PI) * 1.6;
      } else k = prog(t, T0(7) + 0.5 + ((o.p[0] + 20) / 130) * 1.6 + o.row * 0.25, 0.45, ease.back);
      setHouse(lowBody, lowRoof, i, o, p, k, spin);
    });
    lowBody.instanceMatrix.needsUpdate = lowRoof.instanceMatrix.needsUpdate = true;
    hero.visible = t >= T0(7) + 1.2;
    { const k = prog(t, T0(7) + 1.2, 0.45, ease.back); hero.scale.setScalar(Math.max(1e-3, k)); }

    // S7: sea wall rises
    const wk = i => prog(t, T0(7) + 0.1 + i / wallL.length * 1.2, 0.5, ease.out);
    wallMesh.visible = crenMesh.visible = gate.visible = t >= T0(7);
    const gapNow = t >= T0(13) && t < T1(13) + 0.1, gapChanged = gapNow !== wallGap; wallGap = gapNow;
    if (t < T0(7) + 2.5 || gapChanged) {
      wallL.forEach((o, i) => { const k = wk(i) * (gapNow && Math.abs(o.p[0] - HP.x) < 6 ? 0 : 1); setI(wallMesh, i, [o.p[0], o.p[1] + o.s[1] * k / 2, o.p[2]], [o.s[0], o.s[1] * k, o.s[2]], o.r); });
      crenL.forEach((o, i) => { const k = wk(i * 2) > 0.98 && !(gapNow && Math.abs(o.p[0] - HP.x) < 7) ? 1 : 0; setI(crenMesh, i, [o.p[0], o.p[1] + 0.55, o.p[2]], [o.s[0] * k, o.s[1] * k, o.s[2] * k], o.r); });
      wallMesh.instanceMatrix.needsUpdate = crenMesh.instanceMatrix.needsUpdate = true;
    }
    gate.scale.y = Math.max(1e-3, prog(t, T0(7) + 0.1, 0.6, ease.out));
    walkers.forEach((w, n) => {
      const onW = t >= T0(7) + 2.0; w.p.visible = onW; if (!onW) return;
      const L = 118; const x = -12 + (((w.x0 + w.v * t * 1.4) % L) + L) % L;
      const z = zw(x) - (w.lane ? 16.0 : 8.4) + (n % 2 ? 0.45 : -0.45);
      w.p.position.set(x, LEDGE + Math.abs(Math.sin(t * 8 + n)) * 0.12, z);
      w.p.rotation.y = w.v > 0 ? 0 : Math.PI;
    });

    // S9: 100 m rod; S10 upper town, wall, path
    { const on9 = t >= T0(9) && t < T0(10) + 0.5; rod100.visible = on9; const k = prog(t, T0(9) + 0.3, 1.4, ease.out); const hgt = (topY(R100X, R100Z) - LEDGE) * Math.max(1e-3, k); rod100.scale.y = hgt; rod100.position.set(R100X, LEDGE + hgt / 2, R100Z + 3); }
    lbl100.position.set(R100X, topY(R100X, 0) + 1, R100Z + 3); vis(lbl100, t, T0(9) + 1.5, T0(10) + 0.5); if (lbl100.visible) pop(lbl100, t, T0(9) + 1.5);
    upper.forEach((o, i) => { const k = prog(t, T0(10) + 0.2 + i / upper.length * 1.8, 0.45, ease.back); setHouse(upBody, upRoof, i, o, o.p, k); });
    upBody.instanceMatrix.needsUpdate = upRoof.instanceMatrix.needsUpdate = true;
    upWall.visible = upGate.visible = t >= T0(10);
    upWall.scale.y = upGate.scale.y = Math.max(1e-3, prog(t, T0(10), 0.6, ease.out));
    pathSegs.forEach((m, k) => {
      const kk = prog(t, T0(10) + 1.2 + k * 0.35, 0.4, ease.linear); m.visible = kk > 0.001;
      if (m.visible) { const a = pathPts[k], b = a.clone().lerp(pathPts[k + 1], kk); setSeg(m, a, b, 1.8, 0.5); }
    });
    climbers.forEach((c, n) => {
      const onC = t >= T0(10) + 3.6; c.p.visible = onC; if (!onC) return;
      const u = ((t - T0(10)) * 0.05 + c.ph) % 1, f = u * NZ, k = Math.min(NZ - 1, Math.floor(f));
      const q = pathPts[k].clone().lerp(pathPts[k + 1], f - k); c.p.position.set(q.x, q.y + 0.25, q.z); c.p.rotation.y = Math.atan2(pathPts[k + 1].x - pathPts[k].x, pathPts[k + 1].z - pathPts[k].z) - Math.PI / 2;
    });

    // S11 dry well; S12-13 rain, gutters; S13 hero x-ray; S14 cisterns
    bucket.position.y = 1.2 + Math.sin(t * 2) * 0.4;
    thirsty.rotation.y = -0.8 + Math.sin(t * 2.5) * 0.5;
    vis(bubDry, t, T0(11) + 1.2, T1(11)); bubDry.position.set(WELL.x + 3.2, WELL.y + 2.8, WELL.z + 1.4); if (bubDry.visible) pop(bubDry, t, T0(11) + 1.2);
    gutters.visible = spouts.visible = t >= T0(12);
    const raining = (t >= T0(12) && t < T1(13) + 0.3) || (t >= T0(15) && t < T0(16));
    gutMat.emissiveIntensity = raining ? 0.8 + Math.sin(t * 12) * 0.2 : 0;
    gutMat.color.setHex(raining ? 0x5fa8d8 : 0x8a4b2e);
    rain.visible = raining;
    hemi.intensity = raining ? 1.15 : (t >= T0(18) ? hemi.intensity : 1.5);
    const xr = t >= T0(13) ? prog(t, T0(13) + 0.1, 0.5) * (1 - prog(t, T1(13), 0.3)) : 0;
    shellM.opacity = 1 - 0.8 * xr; shellM.depthWrite = xr < 0.4; heroRoofM.opacity = 1 - 0.6 * xr;
    cisWater.scale.y = Math.max(0.05, 1.6 * prog(t, T0(13) + 0.6, D(13), ease.linear) + (t >= T1(13) ? 1.6 : 0) * 0 ); cisWater.position.y = 0.1 + cisWater.scale.y / 2 - 0.5 + 0.5;
    drops.forEach((d, n) => {
      const onD = raining && t >= T0(12) + 0.3 && t < T0(15); d.m.visible = onD; if (!onD) return;
      const u = ((t - T0(12)) * 0.8 + d.ph) % 1;
      if (u < 0.25) d.m.position.set(-hw / 2 + (u / 0.25) * (PIPE_X + hw / 2), hh + 0.2, hd / 2 + 0.5);
      else if (u < 0.85) d.m.position.set(PIPE_X, hh - ((u - 0.25) / 0.6) * (hh - 0.9), hd / 2 + 0.95);
      else d.m.position.set(PIPE_X - ((u - 0.85) / 0.15) * 1.8, 0.8, hd / 2 - 0.4 - ((u - 0.85) / 0.15) * 1.2);
    });
    cisterns.forEach(c => {
      const on14 = t >= T0(14) && t < T1(14) + 0.2;
      c.wm.opacity = on14 ? 0.35 : 1; c.wm.depthWrite = !on14;
      const k = prog(t, T0(14) + 0.3 + c.k * 0.5, D(14) - 0.6, ease.inOut);
      c.water.scale.y = Math.max(0.05, 4.2 * (t < T0(14) ? 0.15 : 0.15 + 0.85 * k)); c.water.position.y = 0.3 + c.water.scale.y / 2;
    });

    // S15 Gus gag: shelters from the rain under a leaf; the town glares
    let gOn = false;
    const glareT = T0(15) + 1.7;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; gus.scale.setScalar(2.2);
      const k = prog(t, T0(15), 0.6, ease.out);
      gus.position.set(GUSG.x + lerp(-8, 0, k), GUSG.y + lerp(6, 0, k), GUSG.z + lerp(5, 0, k));
      const shrink = t > glareT + 0.6 ? prog(t, glareT + 0.6, 0.5) : 0;
      gus.rotation.set(0, 0.6 + Math.sin(t * 3) * 0.15 * (1 - shrink), 0);
      gus.scale.set(2.2, 2.2 * (1 - 0.18 * shrink), 2.2);
      gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19)) {
      gOn = true; gus.scale.setScalar(3);
      const k = prog(t, T0(19), 0.6, ease.out);
      gus.position.set(GUSF.x + lerp(6, 0, k), GUSF.y + lerp(5, 0, k), GUSF.z);
      gus.rotation.set(0, -0.35 + Math.sin(t * 2.4) * 0.1, 0);
      const u19 = t - T0(19); gus.userData.flap(t, k < 0.98 || (u19 > 1.4 && u19 < 1.9) || (u19 > 2.8 && u19 < 3.2));
    }
    leaf.visible = t >= T0(15) + 0.5 && t < T0(16);
    if (leaf.visible) { const k = prog(t, T0(15) + 0.5, 0.4, ease.back); leaf.scale.setScalar(2.2 * Math.max(1e-3, k)); leaf.position.set(gus.position.x + 0.3, gus.position.y + 0.2, gus.position.z); leaf.rotation.z = Math.sin(t * 2.5) * 0.12; }
    splashes.forEach(o => { o.m.visible = leaf.visible; if (!o.m.visible) return; const u = (t * 2.2 + o.ph) % 1, a = o.ph * 6.28; o.m.position.set(gus.position.x + Math.cos(a) * (2 + u * 3), gus.position.y + 4.9 + Math.sin(u * Math.PI) * 1.4, gus.position.z + Math.sin(a) * (2 + u * 3)); });
    glarers.forEach((g, n) => {
      g.p.visible = t >= T0(15) && t < T0(16);
      const face = Math.atan2(-(gus.position.x - g.p.position.x), -(gus.position.z - g.p.position.z));
      const k = prog(t, glareT + n * 0.08, 0.35);
      g.p.rotation.y = lerp(face + 2.2, face, k) + Math.PI;
      g.p.position.y = GUSG.y + (t > glareT && t < glareT + 0.4 ? Math.sin((t - glareT) * 8) * 0.25 : 0);
    });
    gus.visible = gOn;

    // S3/S5 bubbles on the mainland shore
    
    

    // S16 causeway grows from the mainland; S17 people funnel through the gate
    causeway.visible = t >= T0(16);
    { const k = prog(t, T0(16) + 0.2, 1.8, ease.out); causeway.scale.z = Math.max(1e-3, k); causeway.position.z = CZ0 + cwLen * k / 2; }
    const cwDone = t >= T0(16) + 1.6;
    cwCars.forEach((o, n) => { o.c.visible = cwDone; const L = cwLen - 8; const z = CZ0 + 4 + (((o.z0 + (o.lane ? -1 : 1) * (t - T0(16)) * 12) % L) + L) % L; o.c.position.set(CWX + (o.lane ? -1.6 : 1.6), 2.75, z); o.c.rotation.y = o.lane ? Math.PI / 2 : -Math.PI / 2; });
    cwPeople.forEach((o, n) => { o.p.visible = cwDone; const u = ((t - T0(16)) * 0.06 + o.u0) % 1; o.p.position.set(CWX + 3.6 + (n % 2) * 0.5, 2.7 + Math.abs(Math.sin(t * 8 + n)) * 0.1, CZ0 + 3 + u * (cwLen - 4)); o.p.rotation.y = -Math.PI / 2; });
    roadPeople.forEach((o, n) => {
      const onR = t >= T0(16) + 1.0; o.p.visible = onR; if (!onR) return;
      const u = ((t - T0(16)) * 0.07 + o.u0) % 1; const x = lerp(-158, GX + 1, u), z = zb(x) + Math.min(depth(x), 6) * 0.55 + (n % 2 ? 0.6 : -0.6);
      const zz = x > GX - 14 ? lerp(z, gm, clamp((x - (GX - 14)) / 13)) + (n % 2 ? 0.4 : -0.4) : z;
      o.p.position.set(x, LEDGE + Math.abs(Math.sin(t * 8 + n)) * 0.1, zz); o.p.rotation.y = 0;
    });

    // S19 Next?
    nxt.position.set(GUSF.x - 3.4, GUSF.y + 1.2, GUSF.z + 1.5); vis(nxt, t, T0(19) + 0.5, 1e9); if (nxt.visible) pop(nxt, t, T0(19) + 0.5);
  });
  const GUSF = V3(76.8, WALL_TOP + 1.12, zw(76.8) + 1.1);

  // ---------------- camera ----------------
  const dir = new Director(camera, { push: 0.25, drift: 0.5 });
  // the last shot runs past the end of the video (Director gives it 6 s): extrapolate so the end frame lands on endF
  const kEnd = (timing.duration - T0(19)) / 6, ext = (a, b) => a.map((v, i) => v + (b[i] - v) / kEnd);
  const fromF = [GUSF.x + 44, GUSF.y + 1.8 + 6.0, GUSF.z + 28], endF = [GUSF.x + 7, GUSF.y + 1.8 + 4.8, GUSF.z + 17.5];
  const gzM = gm;
  const HW = V3(...HO.p);
  const fwdX = Math.sin(HO.r), fwdZ = Math.cos(HO.r);
  dir
    // S0 hook: race low along the bare south cliff, then tilt up
    .add({ t0: 0, from: { pos: [235, 2.6, 74], look: [190, 7, 42] }, to: { pos: [-70, 3.6, 80], look: [-115, 11, 50] }, ease: ease.linear, push: 0, drift: 0 })
    // S1 the neck and the quake
    .add({ t0: T0(1), from: { pos: [-285, 55, -170], look: [-160, 4, -55] }, to: { pos: [-225, 30, -120], look: [-150, 2, -45] }, push: 0.1, drift: 0.6 })
    // S2 houses on the north rim
    .add({ t0: T0(2), from: { pos: [-95, 72, -84], look: [-65, 59, -42] }, to: { pos: [60, 68, -82], look: [80, 58, -40] }, ease: ease.linear, push: 0, drift: 0.8 })
    // S3 from the mainland, sliding past the crowd
    .add({ t0: T0(3), from: { pos: [-40, 4.6, SHORE - 13], look: [0, 44, -40] }, to: { pos: [34, 5, SHORE - 12], look: [0, 46, -40] }, ease: ease.linear, push: 0, drift: 0.6 })
    // S4 houses fly over: high orbit
    .add({ t0: T0(4), orbit: { center: [20, 0, 0], radius: 150, radius2: 105, height: 130, height2: 90, a0: -1.3, a1: 0.7, lookY: 35 } })
    // S5 mainland POV again: bare rock
    .add({ t0: T0(5), from: { pos: [36, 5, SHORE - 13], look: [0, 44, -40] }, to: { pos: [-34, 4.6, SHORE - 12], look: [0, 46, -40] }, ease: ease.linear, push: 0, drift: 0.6 })
    // S6 skim along the ledge
    .add({ t0: T0(6), from: { pos: [-60, 8, zw(-60) + 16], look: [-20, 6, zw(-20) - 6] }, to: { pos: [95, 7, zw(95) + 13], look: [125, 5, zw(125) - 6] }, ease: ease.linear, push: 0, drift: 0.1 })
    // S7 wall rises, town packs in
    .add({ t0: T0(7), from: { pos: [112, 16, zw(112) + 30], look: [80, 6, zw(80) - 6] }, to: { pos: [-5, 13, zw(-5) + 26], look: [25, 7, zw(25) - 8] }, ease: ease.linear, push: 0, drift: 1.0 })
    // S8 over the lanes, rooftop height
    .add({ t0: T0(8), from: { pos: [8, 30, zw(8) + 2], look: [22, 3, zw(22) - 8.4] }, to: { pos: [52, 29, zw(52) + 2], look: [66, 3, zw(66) - 8.4] }, ease: ease.linear, push: 0, drift: 0.25 })
    // S9-S10 up the cliff to the plateau, upper town and path
    .add({ t0: T0(9), from: { pos: [24, 9, zw(24) + 18], look: [4, 16, zb(4)] }, to: { pos: [80, 95, 105], look: [30, 42, 10] }, push: 0, drift: 1.1 })
    // S11-S12 on the plateau: orbit the dry well, rise over the roofs as the rain starts
    .add({ t0: T0(11), orbit: { center: [WELL.x, WELL.y, WELL.z], radius: 12, radius2: 40, height: 6, height2: 28, a0: 0.2, a1: 5.4, lookY: 2 } })
    // S13 hero house x-ray
    .add({ t0: T0(13), from: { pos: [HW.x + 15 * fwdX + 11, 8, HW.z + 15 * fwdZ], look: [HW.x, 5.5, HW.z] }, to: { pos: [HW.x + 12 * fwdX - 2, 6.5, HW.z + 12 * fwdZ], look: [HW.x, 5, HW.z] }, push: 0.05, drift: 0.5 })
    // S14 public cisterns
    .add({ t0: T0(14), orbit: { center: [-14, 57, -12], radius: 52, radius2: 38, height: 34, height2: 24, a0: -0.7, a1: 0.7, lookY: 0 } })
    // S15 Gus gag
    .add({ t0: T0(15), orbit: { center: [GUSG.x, GUSG.y, GUSG.z], radius: 15, radius2: 10, height: 6, height2: 4.5, a0: 1.9, a1: -0.2, lookY: 2.6 }, ease: ease.linear })
    // S16-S17 causeway grows, then down beside the walkers at the rock end
    .add({ t0: T0(16), orbit: { center: [CWX, 3, -30], radius: 52, radius2: 22, height: 28, height2: 7, a0: -2.7, a1: -0.95, lookY: 0 }, ease: ease.linear })
    // S18 golden reveal along the seaward side
    .add({ t0: T0(18), from: { pos: [-80, 22, 120], look: [-40, 24, 40] }, to: { pos: [130, 16, 95], look: [105, 20, 40] }, ease: ease.linear, push: 0, drift: 0.4 })
    // S19 Gus on the sea wall, camera moving in alongside
    .add({ t0: T0(19), from: { pos: fromF, look: [GUSF.x, GUSF.y + 1.8 + 6.0, GUSF.z] }, to: { pos: ext(fromF, endF), look: ext([GUSF.x, GUSF.y + 1.8 + 6.0, GUSF.z], [GUSF.x, GUSF.y + 1.8 + 4.8, GUSF.z]) }, ease: ease.linear, push: 0, drift: 0 });

  // camera shake during the quake + screen-space HUD labels + rain around the camera
  const ap = dir.apply.bind(dir), _r = V3(0, 0, 0), _u = V3(0, 0, 0), _f = V3(0, 0, 0), _m = new THREE.Matrix4();
  dir.apply = t => {
    const i = ap(t);
    if (t < T0(1)) camera.rotateZ(lerp(0.32, -0.22, clamp(t / T0(1))) + Math.sin(t * 5.5) * 0.1);
    if (t > quakeA && t < quakeB) { const a = 1 - prog(t, quakeB - 0.8, 0.8); camera.position.x += Math.sin(t * 61) * 1.6 * a; camera.position.y += Math.cos(t * 53) * 1.2 * a; }
    camera.updateMatrixWorld(true);
    _r.setFromMatrixColumn(camera.matrixWorld, 0); _u.setFromMatrixColumn(camera.matrixWorld, 1); camera.getWorldDirection(_f);
    const Dd = 20, halfW = Dd * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), halfH = halfW * 16 / 9;
    hud.forEach(h => {
      const on = t >= h.a && t < h.b; h.s.visible = on; if (!on) return;
      const k = prog(t, h.a, 0.4, ease.back), wh = h.hf * 2 * halfH;
      h.s.position.copy(camera.position).addScaledVector(_f, Dd).addScaledVector(_u, (0.5 - h.yf) * 2 * halfH).addScaledVector(_r, ((h.xf ?? 0.5) - 0.5) * 2 * halfW);
      h.s.scale.set(wh * h.ar * Math.max(1e-3, k), wh * Math.max(1e-3, k), 1);
    });
    if (rain.visible) {
      rainL.forEach((o, n) => { const y = ((o.y - t * 38) % 50 + 50) % 50 - 18; _m.makeTranslation(camera.position.x + _f.x * 25 + o.x, camera.position.y + y, camera.position.z + _f.z * 25 + o.z); rain.setMatrixAt(n, _m); });
      rain.instanceMatrix.needsUpdate = true;
    }
    return i;
  };

  // punch-zooms on punchlines and numbers
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  dir.punch([at(/^(three|375)/i, T0(1)), T0(3), at(/^two|^2/i, T0(8)), at(/hundred|^100/i, T0(9)), T0(12), at(/^three|^3/i, T0(14)), T0(15) + 1.8, T0(17) + 0.3, T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(3) + 1.0, T0(4) + 0.6, T0(5) + 0.5, T0(8) + 0.9, T0(9) + 1.5, T0(11) + 0.6, T0(13) + 0.3, T0(14) + 0.5, T0(15) + 1.9, T0(15) + 3.3, T0(17) + 0.3, T0(18) + 0.5, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: quakeA, type: 'thud' }, { t: quakeA + 0.8, type: 'thud' }, { t: T0(7) + 0.3, type: 'thud' }, { t: T0(10) + 0.3, type: 'thud' }, { t: T0(15) + 1.7, type: 'ding' }, { t: T0(16) + 2.0, type: 'ding' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check
  scene.updateMatrixWorld(true);
  const occ = [rock];
  dir.shots.forEach((s, i) => { if (s.orbit) return; for (const e of [s.from, s.to]) if (!kit.isClear(occ, e.pos, e.look, 2)) console.error(`monemvasia: shot ${i} blocked by rock at`, JSON.stringify(e)); });
  console.error(`monemvasia: ${lower.length} lower houses (${flyers.length} flyers), ${upper.length} upper houses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
