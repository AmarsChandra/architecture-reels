// Galician hórreo (Carnota, Galicia): a granary built to keep maize dry and rodents out in a very wet climate.
// Rain over maize fields, 1.8 m of rain a year, a naive wooden shed on the ground, damp + rats, lift on pillars,
// rats climb, mouse stones (flat caps), a rat beaten by the overhang, slatted walls + sea breeze, a narrow body,
// steps that stop short of the door, the 35 m Carnota granary on 22 pairs of feet, Gus's ski slalom, the regional
// count, families still using them, the finished granary, golden reveal, Gus on the top step.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, lakeTex, speckTex, woodTex, tileTex, cobTex, miniTex, instYXZ, withFollow, placeHud, headPivot } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  const SN = { hook: 0, rain: 1, shed: 2, damp: 3, lift: 4, climb: 5, caps: 6, over: 7, slats: 8, narrow: 9, steps: 10, long: 11, feet: 12, gag1: 13, gag2: 14, twist: 15, pride: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- constants (metres) ----------------
  const B = 35 / 21, X0 = -17.5, NB0 = 3, NBF = 21;         // bay length, west end, bays at start / finished (22 pairs of feet)
  const W0 = 3.0, W1 = 1.9;                                 // chamber width: naive / narrow
  const PH = 1.25, CAPH = 0.14, CAPW = 0.95, PW = 0.38;     // pillar height, mouse-stone thickness / width, pillar width
  const WH = 2.0, RH = 0.9;                                 // wall height, roof rise (at W0)
  const DOORX = X0 + 1.5 * B;                               // door in bay 1, south side
  const STEP_H = 0.31, STEP_D = 0.35, GAP = 0.6;
  const GS = 0.4;                                           // Gus scale
  const P1 = V3(-26, 0, -4);                                // rain tube
  const FH = { x: -45, z: 2 };                              // the family granary (S16)
  const SEA_Z = -40, BEACH_Z = -9;
  const occB = [];                                          // camera no-go boxes [x0,y0,z0,x1,y1,z1]
  const wn = {};

  // ---------------- materials ----------------
  const grassTex = speckTex(11, '#86a35e', 1600, 0.06); grassTex.repeat.set(500, 500);
  const sandTex = speckTex(12, '#e2d3a8', 1400, 0.05); sandTex.repeat.set(120, 12);
  const graniteTex = speckTex(13, '#bdb7aa', 1800, 0.1, 128);
  const stoneMat = new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.95 });
  const wTex = woodTex(5);
  const frameMat = new THREE.MeshStandardMaterial({ map: graniteTex, color: 0x9a7650, roughness: 0.9 });   // wood -> granite
  const panelMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0x9a7650, roughness: 0.9 });
  const slatMat = new THREE.MeshStandardMaterial({ map: graniteTex, color: 0xd8d2c4, roughness: 0.95 });
  const tTex = tileTex(); tTex.repeat.set(1, 2);
  const roofMat = new THREE.MeshStandardMaterial({ map: tTex, color: 0xc4673f, roughness: 0.85 });
  const cTex = cobTex(8); cTex.repeat.set(2, 2);
  const cobMat = new THREE.MeshStandardMaterial({ map: cTex, roughness: 0.8 });
  const doorMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xa07a52, roughness: 0.9 });
  const dampMat = new THREE.MeshBasicMaterial({ color: 0x2a3020, transparent: true, opacity: 0.55, depthWrite: false });

  // ---------------- ground, beach, sea, hills ----------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000), new THREE.MeshStandardMaterial({ map: grassTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, 2500 + BEACH_Z); ground.receiveShadow = true; scene.add(ground);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(5000, 60), new THREE.MeshStandardMaterial({ map: sandTex, roughness: 1 }));
  sand.rotation.x = -Math.PI / 2; sand.position.set(0, 0.0, BEACH_Z - 30); sand.receiveShadow = true; scene.add(sand);
  const lTex = lakeTex(3); lTex.repeat.set(150, 150);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 3000), new THREE.MeshStandardMaterial({ map: lTex, color: 0xa6c4c4, roughness: 0.35, metalness: 0.1 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.05, SEA_Z - 1500); sea.receiveShadow = true; scene.add(sea);
  const foam = kit.box(scene, [5000, 0.04, 1.6], 0xf4f1ea, [0, 0.03, SEA_Z + 0.4]);
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x6f8c62, roughness: 1, flatShading: true });
  const rockMat = new THREE.MeshStandardMaterial({ color: 0xa89a8c, roughness: 1, flatShading: true });
  const rH = rng(91);
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), n % 5 === 2 ? rockMat : hillMat); m.scale.set(260 + rH() * 260, 80 + rH() * 120, 180 + rH() * 120); m.position.set(-1600 + n * 220 + rH() * 80, -15, 620 + rH() * 260); scene.add(m); }
  { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), rockMat); m.scale.set(260, 210, 200); m.position.set(-520, -20, 260); scene.add(m); }   // a granite mountain to the west

  // ---------------- helpers for the countryside (instanced) ----------------
  const R2 = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  const stoneL = [], roofL = [], bodyL = [], capL = [], wallL = [], houseL = [], finL = [];
  // a small granary: length L, pillar pairs every ~1.6 m
  function miniHorreo(x, z, ry, L, occ = true) {
    const np = Math.max(2, Math.round(L / 1.6) + 1), Wm = 1.3, ph = 1.0;
    for (let k = 0; k < np; k++) for (const s of [-1, 1]) {
      const lx = -L / 2 + k * L / (np - 1), [px, pz] = R2(x, z, ry, lx, s * 0.42);
      stoneL.push({ p: [px, ph / 2, pz], s: [0.3, ph, 0.3], ry });
      capL.push({ p: [px, ph + 0.05, pz], s: [0.62, 0.1, 0.62], ry });
    }
    const [bx, bz] = R2(x, z, ry, 0, 0);
    stoneL.push({ p: [bx, ph + 0.17, bz], s: [L + 0.2, 0.14, Wm], ry });
    bodyL.push({ p: [bx, ph + 0.24 + 0.8, bz], s: [L, 1.6, Wm], ry });
    for (const s of [-1, 1]) { const [rx, rz] = R2(x, z, ry, 0, s * 0.42); roofL.push({ p: [rx, ph + 0.24 + 1.6 + 0.3, rz], s: [L + 0.4, 0.09, 1.05], ry, rx: s * 0.62 }); }
    for (const e of [-1, 1]) { const [fx, fz] = R2(x, z, ry, e * L / 2, 0); finL.push({ p: [fx, ph + 0.24 + 1.6 + 0.75, fz], s: [0.16, 0.4, 0.16], ry }); }
    if (occ) { const r = L / 2 + 1.2; occB.push([x - r, -1, z - r, x + r, 3.8, z + r]); }
  }
  function house(x, z, ry, w, d, h) {
    const [cx, cz] = R2(x, z, ry, 0, 0);
    houseL.push({ p: [cx, h / 2, cz], s: [w, h, d], ry });
    const run = d / 2 + 0.35, rise = 1.6, len = Math.hypot(run, rise), a = Math.atan2(rise, run);
    for (const s of [-1, 1]) { const [rx, rz] = R2(x, z, ry, 0, s * run / 2); roofL.push({ p: [rx, h + rise / 2, rz], s: [w + 0.6, 0.18, len], ry, rx: s * a }); }
    const [kx, kz] = R2(x, z, ry, w * 0.3, 0); stoneL.push({ p: [kx, h + 1.4, kz], s: [0.7, 1.6, 0.7], ry });
    const r = Math.max(w, d) / 2 + 1.5; occB.push([x - r, -1, z - r, x + r, h + 3, z + r]);
  }
  // the hook flies along this line; keep houses and trees clear of it
  const HK = [[78, 125], [-2, 20]];
  const corridorDist = (x, z) => { const [a, b] = HK, dx = b[0] - a[0], dz = b[1] - a[1], k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - k * dx, z - a[1] - k * dz); };
  const heroZone = (x, z) => x > -52 && x < 30 && z > -12 && z < 20;
  // maize fields [x0,z0,x1,z1, rowsAlongX]
  const fields = [[30, 82, 96, 135, 1], [5, 46, 62, 82, 1], [-14, 24, 34, 46, 1], [-130, 60, -60, 110, 0], [70, 150, 140, 205, 0], [-90, 150, -25, 200, 1], [110, 40, 170, 95, 0], [-200, 20, -140, 70, 1]];
  const inField = (x, z, m = 0) => fields.some(f => x > f[0] - m && x < f[2] + m && z > f[1] - m && z < f[3] + m);
  // village: houses, each with its own granary
  const rV = rng(23), houses = [];
  for (let n = 0; n < 420 && houses.length < 70; n++) {
    const x = -280 + rV() * 560, z = 24 + rV() * 360;
    if (corridorDist(x, z) < 22 || inField(x, z, 8) || heroZone(x, z)) continue;
    if (houses.some(h => Math.hypot(h.x - x, h.z - z) < 24)) continue;
    houses.push({ x, z, ry: (rV() - 0.5) * 1.2 });
  }
  // coastal hamlet either side of the hero yard
  for (const [x, z, ry] of [[-70, 6, 0.1], [-95, 14, -0.2], [48, 8, 0.15], [72, 4, -0.1], [98, 12, 0.3], [-120, 4, 0.05]]) houses.push({ x, z, ry });
  houses.forEach((h, i) => {
    house(h.x, h.z, h.ry, 8 + (i % 3) * 1.5, 6 + (i % 2), 4.2 + (i % 3) * 0.6);
    const [gx, gz] = R2(h.x, h.z, h.ry, 2 + (i % 3), -8.5);
    miniHorreo(gx, gz, h.ry + (i % 4 === 0 ? Math.PI / 2 : 0), 4 + (i % 4) * 1.6);
  });
  // a few granaries standing alone in the fields' edges
  const rM = rng(57);
  for (let n = 0; n < 200; n++) {
    const x = -260 + rM() * 520, z = 30 + rM() * 340;
    if (corridorDist(x, z) < 18 || inField(x, z, 4) || heroZone(x, z) || houses.some(h => Math.hypot(h.x - x, h.z - z) < 14)) continue;
    if (rM() < 0.82) continue;
    miniHorreo(x, z, rM() * 3, 3.5 + rM() * 4);
  }
  // the family granary near the yard (S16) and the farmhouse
  miniHorreo(FH.x, FH.z, 0, 6.4);
  house(-31, 14, 0.05, 9, 7, 4.8);
  // stone walls round fields and the yard
  const wallSeg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); wallL.push({ p: [(x0 + x1) / 2, 0.35, (z0 + z1) / 2], s: [L, 0.7, 0.45], ry: -Math.atan2(z1 - z0, x1 - x0) }); };
  fields.forEach(f => { wallSeg(f[0] - 1, f[1] - 1, f[2] + 1, f[1] - 1); wallSeg(f[0] - 1, f[3] + 1, f[2] - 6, f[3] + 1); wallSeg(f[0] - 1, f[1] - 1, f[0] - 1, f[3] + 1); });
  wallSeg(-24, 8, 26, 8); wallSeg(-58, 9, -26, 9);
  occB.push([-24.5, -1, 7.4, 26.5, 1.1, 8.6], [-58.5, -1, 8.4, -25.5, 1.1, 9.6]);
  instYXZ(scene, stoneMat, stoneL.concat(wallL));
  instYXZ(scene, new THREE.MeshStandardMaterial({ map: graniteTex, color: 0xe0dacd, roughness: 0.95 }), capL);
  instYXZ(scene, new THREE.MeshStandardMaterial({ map: miniTex(), color: 0xcfc7b6, roughness: 0.95 }), bodyL);
  instYXZ(scene, roofMat, roofL);
  instYXZ(scene, stoneMat, finL);
  instYXZ(scene, new THREE.MeshStandardMaterial({ map: graniteTex, color: 0xece6da, roughness: 0.95 }), houseL);

  // maize (instanced, low contrast)
  const maize = [];
  const rZ = rng(77);
  fields.forEach(f => {
    const along = f[4];
    for (let a = (along ? f[1] : f[0]) + 0.5; a < (along ? f[3] : f[2]); a += 0.95)
      for (let b = (along ? f[0] : f[1]) + 0.3; b < (along ? f[2] : f[3]); b += 0.55) {
        const x = along ? b : a, z = along ? a : b;
        if (houses.some(h => Math.abs(h.x - x) < 12 && Math.abs(h.z - z) < 12)) continue;
        const h = 1.6 + rZ() * 0.5;
        maize.push({ p: [x + (rZ() - 0.5) * 0.15, h / 2, z + (rZ() - 0.5) * 0.15], s: [0.22, h, 0.22], ry: rZ() * 3, c: [0x7f9f45, 0x8aa84e, 0x93a656, 0x78993f][Math.floor(rZ() * 4)] });
      }
  });
  instYXZ(scene, new THREE.MeshStandardMaterial({ roughness: 1 }), maize, false);
  // tassels (a little yellow at the top of every third plant)
  instYXZ(scene, new THREE.MeshStandardMaterial({ color: 0xcdbb6a, roughness: 1 }), maize.filter((o, i) => i % 3 === 0).map(o => ({ p: [o.p[0], o.s[1] + 0.12, o.p[2]], s: [0.1, 0.3, 0.1], ry: o.ry })), false);

  // trees: pines and round broadleaves
  const treeList = [];
  const rT = rng(17);
  for (let n = 0; n < 900 && treeList.length < 260; n++) {
    const x = -320 + rT() * 640, z = 14 + rT() * 420;
    if (corridorDist(x, z) < 14 || inField(x, z, 3) || heroZone(x, z) || houses.some(h => Math.hypot(h.x - x, h.z - z) < 11)) continue;
    treeList.push({ x, z, h: 7 + rT() * 6, pine: rT() < 0.55 });
  }
  {
    const trunks = treeList.map(o => ({ p: [o.x, o.h * 0.25, o.z], s: [0.4, o.h * 0.5, 0.4] }));
    instYXZ(scene, kit.mat(0x6b4f36), trunks);
    const pg = new THREE.ConeGeometry(1, 1, 7), bg = new THREE.IcosahedronGeometry(1, 0);
    instYXZ(scene, new THREE.MeshStandardMaterial({ color: 0x48693e, roughness: 1, flatShading: true }), treeList.filter(o => o.pine).map(o => ({ p: [o.x, o.h * 0.62, o.z], s: [o.h * 0.28, o.h * 0.75, o.h * 0.28] })), true, pg);
    instYXZ(scene, new THREE.MeshStandardMaterial({ color: 0x5f8a48, roughness: 1, flatShading: true }), treeList.filter(o => !o.pine).map((o, i) => ({ p: [o.x, o.h * 0.65, o.z], s: [o.h * 0.38, o.h * 0.34, o.h * 0.38], ry: i })), true, bg);
    treeList.forEach(o => occB.push([o.x - o.h * 0.4, -1, o.z - o.h * 0.4, o.x + o.h * 0.4, o.h + 1, o.z + o.h * 0.4]));
  }

  // villagers on the lane, a car on the road, cows in a meadow
  const walkers = [];
  const rW = rng(44);
  for (let n = 0; n < 10; n++) { const p = kit.person(scene, [0, 0, 0]); p.children[0].material = kit.mat([0x4f6f8f, 0xa86a4a, 0x6f8a5a, 0x8a5a7a, 0x3a3f47][n % 5]); walkers.push({ p, d: n % 2 ? 1 : -1, z: 20.5 + rW() * 1, x0: rW() * 140, v: 1.0 + rW() * 0.4, ph: rW() * 6 }); }
  kit.box(scene, [600, 0.04, 5], 0x8a8680, [0, 0, 18.5]);
  const cars = [];
  for (let n = 0; n < 3; n++) { const c = kit.car(scene, [0, 0, n % 2 ? 17.3 : 19.7], style.PALETTE.cars[[0, 1, 5][n]], n % 2 ? 0 : Math.PI); cars.push({ c, w: n % 2 === 0, x0: n * 150, v: 9 + n }); }
  const cows = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    const col = n % 2 ? 0x8a5a3a : 0xf0ece4;
    kit.box(g, [1.8, 0.8, 0.75], col, [0, 0.7, 0]);
    for (const [dx, dz] of [[0.65, 0.25], [0.65, -0.25], [-0.65, 0.25], [-0.65, -0.25]]) kit.box(g, [0.16, 0.7, 0.16], col, [dx, 0, dz]);
    const hd = new THREE.Group(); hd.position.set(0.95, 1.1, 0); g.add(hd); kit.box(hd, [0.5, 0.4, 0.4], col, [0.2, -0.2, 0]);
    g.position.set(-75 + (n % 3) * 7, 0, 26 + Math.floor(n / 3) * 6); g.rotation.y = n * 1.3;
    cows.push({ g, hd, ph: n });
  }

  // ---------------- the rain tube (S1) ----------------
  const tube = new THREE.Group(); tube.position.copy(P1); scene.add(tube);
  kit.box(tube, [0.8, 0.25, 0.8], null, [0, 0, 0], { material: stoneMat });
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0xdff0f6, transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 0.25 + 1.15; tube.add(glass);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 1, 20).translate(0, 0.5, 0), kit.mat(0x3f86c8, { emissive: 0x0d2f52 }));
  water.position.y = 0.25; tube.add(water);
  for (let k = 1; k <= 4; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.015, 6, 24), kit.mat(k === 4 ? 0xe8402f : 0x333333)); r.rotation.x = Math.PI / 2; r.position.y = 0.25 + (k === 4 ? 1.8 : k * 0.45); tube.add(r); }
  const farmer = kit.person(scene, [P1.x + 0.75, 0, P1.z + 0.15]); farmer.children[0].material = kit.mat(0x4f6f8f);
  const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 14), kit.mat(0x3a3a34)); hat.position.y = 1.68; farmer.add(hat);
  occB.push([P1.x - 0.6, -1, P1.z - 0.6, P1.x + 1.2, 2.7, P1.z + 0.6]);

  // ---------------- the hero granary ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const chamber = new THREE.Group(); hero.add(chamber);          // y = floor bottom; scale.z = W / W0
  const bays = [];
  const ra = Math.atan2(RH, W0 / 2 + 0.3), rl = Math.hypot(RH, W0 / 2 + 0.3);
  for (let i = 0; i < NBF; i++) {
    const g = new THREE.Group(); g.position.x = X0 + i * B; chamber.add(g);
    const inner = new THREE.Group(); g.add(inner);                 // scaled in x when the bay pops in
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; inner.add(o); return o; };
    add(new THREE.BoxGeometry(B, 0.15, W0), frameMat, B / 2, 0.075, 0);
    const cob = add(new THREE.BoxGeometry(B - 0.04, 1.3, W0 - 0.5), cobMat, B / 2, 0.15 + 0.65, 0);
    const panels = [], slats = [];
    for (const s of [-1, 1]) {
      const z = s * (W0 / 2 - 0.08);
      add(new THREE.BoxGeometry(B, 0.2, 0.17), frameMat, B / 2, 0.25, z);
      add(new THREE.BoxGeometry(B, 0.22, 0.19), frameMat, B / 2, 2.04, z);
      add(new THREE.BoxGeometry(0.22, 1.58, 0.19), frameMat, 0.11, 1.14, z);
      if (i === 1 && s === -1) continue;                           // the door bay
      panels.push(add(new THREE.BoxGeometry(B - 0.22, 1.58, 0.08), panelMat, 0.11 + (B - 0.22) / 2, 1.14, z));
      for (let k = 0; k < 5; k++) { const sl = add(new THREE.BoxGeometry(0.15, 1.58, 0.12), slatMat, 0.22 + (k + 0.5) * (B - 0.22) / 5, 1.14, z); sl.visible = false; slats.push(sl); }
    }
    for (const s of [-1, 1]) { const r = add(new THREE.BoxGeometry(B + 0.02, 0.1, rl), roofMat, B / 2, 2.15 + RH / 2, s * (W0 / 2 + 0.3) / 2); r.rotation.x = s * ra; }
    bays.push({ g, inner, panels, slats, cob });
  }
  // the door (bay 1, south side), hinged on its west edge
  const doorHinge = new THREE.Group(); doorHinge.position.set(X0 + B + 0.22, 0.35, -(W0 / 2 - 0.02)); chamber.add(doorHinge);
  { const d = kit.box(doorHinge, [B - 0.3, 1.58, 0.08], null, [(B - 0.3) / 2, 0, -0.02], { material: doorMat }); d.castShadow = true; }
  // gable ends (stone triangle + wall + plain finial)
  const triGeo = (() => { const sh = new THREE.Shape(); sh.moveTo(-W0 / 2 - 0.3, 0); sh.lineTo(W0 / 2 + 0.3, 0); sh.lineTo(0, RH + 0.05); sh.lineTo(-W0 / 2 - 0.3, 0); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(-0.12, 0, 0); return g; })();
  const gables = [], finials = [];
  for (let e = 0; e < 2; e++) {
    const g = new THREE.Group(); chamber.add(g);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.0, W0), frameMat); wall.position.y = 0.15 + 1.0; wall.castShadow = wall.receiveShadow = true; g.add(wall);
    const tri = new THREE.Mesh(triGeo, frameMat); tri.position.y = 2.15; tri.castShadow = true; g.add(tri);
    const fin = new THREE.Group(); fin.position.y = 2.15 + RH; g.add(fin);
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.35, 8), stoneMat); a.position.y = 0.17; fin.add(a);
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.45, 8), stoneMat); b.position.y = 0.55; fin.add(b);
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), stoneMat); c.position.y = 0.82; fin.add(c);
    [a, b, c].forEach(m => { m.castShadow = true; });
    gables.push(g); finials.push(fin);
  }
  // pillars + mouse stones (not scaled with the chamber: rows move in as it narrows)
  const pillars = [];
  const shaftGeo = new THREE.BoxGeometry(PW, 1, PW).translate(0, 0.5, 0);
  for (let j = 0; j <= NBF; j++) for (const s of [-1, 1]) {
    const g = new THREE.Group(); hero.add(g);
    const shaft = new THREE.Mesh(shaftGeo, stoneMat); shaft.castShadow = shaft.receiveShadow = true; g.add(shaft);
    const base = new THREE.Mesh(new THREE.BoxGeometry(PW + 0.16, 0.14, PW + 0.16), stoneMat); base.position.y = 0.07; base.receiveShadow = true; g.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(CAPW, CAPH, CAPW), new THREE.MeshStandardMaterial({ map: graniteTex, color: 0xe6e0d2, roughness: 0.95 })); cap.castShadow = cap.receiveShadow = true; g.add(cap);
    pillars.push({ g, shaft, cap, base, j, s });
  }
  // steps that stop short of the door
  const steps = [];
  for (let k = 0; k < 4; k++) {
    const h = (k + 1) * STEP_H;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1, STEP_D).translate(0, 0.5, 0), stoneMat); m.castShadow = m.receiveShadow = true; scene.add(m);
    m.position.set(DOORX, 0, -(W1 / 2 + GAP + (3 - k) * STEP_D + STEP_D / 2)); m.userData.h = h; m.visible = false; steps.push(m);
  }
  const STEP_TOP = V3(DOORX, 4 * STEP_H, -(W1 / 2 + GAP + STEP_D / 2));
  // damp creeping up the naive shed
  const damp = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(NB0 * B + 0.3, 1, 0.02).translate(0, 0.5, 0), dampMat); m.position.set(X0 + NB0 * B / 2, 0, s * (W0 / 2 + 0.03)); chamber.add(m); damp.push(m); }
  for (const x of [X0 - 0.15, X0 + NB0 * B + 0.15]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1, W0 + 0.06).translate(0, 0.5, 0), dampMat); m.position.set(x, 0, 0); chamber.add(m); damp.push(m); }

  // ---------------- rats ----------------
  const rats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g); g.visible = false;
    const col = 0x6b625c;
    kit.box(g, [0.3, 0.13, 0.14], col, [0, 0.02, 0]);
    const hd = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.16, 8), kit.mat(col)); hd.rotation.z = -Math.PI / 2; hd.position.set(0.22, 0.08, 0); g.add(hd);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), kit.mat(0xd9a0a0)); e.position.set(0.16, 0.16, s * 0.05); g.add(e); }
    const tail = kit.box(g, [0.34, 0.02, 0.02], 0xc9908a, [-0.3, 0.06, 0]); tail.rotation.z = 0.15;
    rats.push({ g, tail });
  }
  const climbQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V3(0, 1, 0), V3(0, 0, -1), V3(-1, 0, 0)));
  const _q = new THREE.Quaternion(), _qa = new THREE.Quaternion();
  const ratFlat = (r, x, z, head, t, run = true) => { r.g.quaternion.identity(); r.g.rotation.set(0, head, 0); r.g.position.set(x, 0.05 + (run ? Math.abs(Math.sin(t * 22 + x)) * 0.03 : 0), z); r.tail.rotation.y = 0.4 * Math.sin(t * 14 + z); r.g.visible = true; };
  const ratClimb = (r, x, y, z, tilt, t) => { _qa.setFromAxisAngle(V3(1, 0, 0), -tilt); r.g.quaternion.copy(_qa).multiply(climbQ); r.g.position.set(x, y, z); r.tail.rotation.y = 0.4 * Math.sin(t * 14); r.g.visible = true; };

  // ---------------- wind streaks + rain ----------------
  const NS = 70;
  const streakIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 2.0), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, fog: false }), NS);
  streakIM.frustumCulled = false; scene.add(streakIM);
  const rS = rng(66), streaks = []; for (let n = 0; n < NS; n++) streaks.push({ a: rS(), b: rS(), ph: rS(), v: 0.8 + rS() * 0.4 });
  const NR = 1900;
  const rainIM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.9, 0.035), new THREE.MeshBasicMaterial({ color: 0xf2f6fa, transparent: true, opacity: 0.7, fog: false }), NR);
  rainIM.frustumCulled = false; scene.add(rainIM);
  const rR = rng(5), drops = []; for (let n = 0; n < NR; n++) drops.push([rR() * 16, rR() * 16, rR() * 16, 0.9 + rR() * 0.2]);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

  // ---------------- family granary props (S16) ----------------
  const fam = new THREE.Group(); scene.add(fam);
  const ladder = new THREE.Group(); ladder.position.set(FH.x + 1.2, 0, FH.z - 1.75); ladder.rotation.x = 0.28; fam.add(ladder);
  for (const s of [-1, 1]) kit.box(ladder, [0.06, 2.6, 0.06], 0x8a6a48, [s * 0.25, 0, 0]);
  for (let k = 0; k < 7; k++) kit.box(ladder, [0.5, 0.05, 0.05], 0x8a6a48, [0, 0.3 + k * 0.33, 0]);
  const climber = kit.person(fam, [FH.x + 1.2, 0.95, FH.z - 1.45]); climber.children[0].material = kit.mat(0xa86a4a);
  const sweeper = kit.person(fam, [FH.x - 1.6, 0, FH.z - 2.4]); sweeper.children[0].material = kit.mat(0x6f8a5a);
  const broom = new THREE.Group(); broom.position.set(0.25, 0.9, -0.1); sweeper.add(broom);
  kit.box(broom, [0.04, 1.3, 0.04], 0x8a6a48, [0, -1.0, 0]); kit.box(broom, [0.3, 0.14, 0.1], 0xc9a85a, [0, -1.05, 0]);
  const kid = kit.person(fam, [FH.x, 0, FH.z - 3], 0.6); kid.children[0].material = kit.mat(0xe86a5c);
  const strings = [];
  for (let k = 0; k < 6; k++) { const g = new THREE.Group(); g.position.set(FH.x - 2.4 + k * 0.85, 2.82, FH.z - 0.95); fam.add(g); for (let c = 0; c < 5; c++) kit.box(g, [0.13, 0.22, 0.13], [0xf2c14e, 0xe39f2c, 0xf6cf5e][(c + k) % 3], [0, -0.25 - c * 0.24, 0]); g.visible = false; strings.push(g); }
  const hens = [];
  for (let k = 0; k < 3; k++) { const h = new THREE.Group(); fam.add(h); kit.box(h, [0.3, 0.22, 0.2], 0xf4efe6, [0, 0.12, 0]); kit.box(h, [0.1, 0.12, 0.1], 0xd04a3a, [0.16, 0.32, 0]); hens.push(h); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.set(0.75 * c.userData.side, 0, 0); c.scale.set(1, 1, 0.5); });
  const skis = new THREE.Group(); gus.add(skis);
  for (const s of [-1, 1]) { kit.box(skis, [2.3, 0.06, 0.16], 0xe8402f, [0.1, 0, s * 0.17]); const tip = kit.box(skis, [0.3, 0.06, 0.16], 0xe8402f, [1.32, 0.04, s * 0.17]); tip.rotation.z = 0.5; }
  const GSTART = V3(-11.5, 0, -1.6);
  const GG = T0(SN.gag1), G2 = T0(SN.gag2);
  const tGo = T1(SN.gag1) - 0.45, tEnd = G2 + 1.7, tBeach = G2 + 2.35;
  const XE = X0 + NBF * B + 1.2;
  const slalomZ = x => { const k = clamp((x - GSTART.x) / 1.5) * (1 - clamp((x - (X0 + NBF * B - 0.6)) / 1.4)); return lerp(GSTART.z, -0.65 + 0.5 * Math.cos(Math.PI * (x - X0) / B), k); };
  const BEACH = V3(XE + 5.5, 0, -14);
  const gusPos = t => {
    if (t < tGo) return GSTART.clone();
    if (t < tEnd) { const u = clamp((t - tGo) / (tEnd - tGo)), k = 0.4 * u + 0.6 * u * u; const x = lerp(GSTART.x, XE, k); return V3(x, 0, x > X0 + NBF * B ? lerp(-0.65 + 0.5 * Math.cos(Math.PI * NBF), -0.9, clamp((x - X0 - NBF * B) / 1.2)) : slalomZ(x)); }
    const k = ease.out(clamp((t - tEnd) / (tBeach - tEnd)));
    const a = V3(XE, 0, -0.9), c = V3(XE + 4.5, 0, -2.5);
    return V3(lerp(lerp(a.x, c.x, k), lerp(c.x, BEACH.x, k), k), 0, lerp(lerp(a.z, c.z, k), lerp(c.z, BEACH.z, k), k));
  };
  const gusHead = t => { const a = gusPos(t - 0.03), b = gusPos(t + 0.03); return b.distanceTo(a) < 1e-4 ? 0 : Math.atan2(-(b.z - a.z), b.x - a.x); };

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Object.assign(wn, {
    dry: wAt(/^dry/i, 0, 1.6), rats0: wAt(/^rats/i, 0, 2.6),
    rain: wAt(/^1|^one/i, 1, T0(1) + 1.2), year: wAt(/^year/i, 1, T1(1) - 0.5),
    shed: wAt(/^shed/i, 2, T0(2) + 1.4),
    damp: wAt(/^damp/i, 3, T0(3) + 0.8), mould: wAt(/^mo/i, 3, T0(3) + 2.0), rats3: wAt(/^rats/i, 3, T1(3) - 0.8),
    lift: wAt(/^lift/i, 4, T0(4) + 0.6), pillars: wAt(/^pillar/i, 4, T1(4) - 0.6),
    climb: wAt(/^climb/i, 5, T0(5) + 1.4), scurry: wAt(/^scurr/i, 5, T0(5) + 2.4),
    cap: wAt(/^cap/i, 6, T0(6) + 0.4), roof: wAt(/^roof/i, 6, T1(6) - 0.4),
    meets: wAt(/^meet/i, 7, T0(7) + 0.7), drops: wAt(/^drop/i, 7, T1(7) - 0.7),
    slat: wAt(/^slat/i, 8, T0(8) + 2.0), breeze: wAt(/^breeze/i, 8, T1(8) - 1.4),
    narrow: wAt(/^narrow/i, 9, T0(9) + 0.6), two: wAt(/^2|^two/i, 9, T0(9) + 1.4),
    stair: wAt(/^stair/i, 10, T0(10) + 1.6), gap: wAt(/^gap/i, 10, T1(10) - 0.4),
    n35: wAt(/^35|^thirty/i, 11, T1(11) - 1.2),
    n22: wAt(/^22|^twenty/i, 12, T0(12) + 0.6), n1783: wAt(/^17|^seventeen/i, 12, T1(12) - 1.0),
    skis: wAt(/^ski/i, 13, T1(13) - 0.6),
    slalom: wAt(/^slalom/i, 14, G2 + 0.3), beach: wAt(/^beach/i, 14, T1(14) - 0.5),
    n30k: wAt(/^30|^thirty/i, 15, T0(15) + 1.8), still: wAt(/^still/i, 16, T0(16) + 0.4), pride: wAt(/^pride/i, 16, T1(16) - 0.5),
    norats: wAt(/^rats/i, 17, T1(17) - 0.5),
  });
  Hh(lbl('KEEP MAIZE DRY', YEL), Math.max(wn.dry - 0.2, 0.6), T0(1), 0, YA, 0.12);
  Hh(lbl('NO RATS', ORG), wn.rats0 - 0.1, T0(1), 0, YB, 0.12);
  Hh(lbl('≈ 1.8 M OF RAIN', BLU), wn.rain - 0.1, T0(2), 0, YA, 0.12);
  Hh(lbl('EVERY YEAR', WRM), wn.year - 0.2, T0(2), 0, YB, 0.1);
  Hh(lbl('PLAIN SHED', WRM), wn.shed - 0.2, T0(3), 0, YA, 0.12);
  Hh(lbl('DAMP', ORG), wn.damp - 0.1, T0(4), 0, YA, 0.13);
  Hh(lbl('RATS!', ORG), wn.rats3 - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('ON PILLARS', YEL), wn.pillars - 0.3, T0(5), 0, YA, 0.12);
  Hh(lbl('RATS CLIMB', ORG), wn.climb - 0.2, T0(6), 0, YA, 0.12);
  Hh(lbl('MOUSE STONES', YEL), wn.cap + 0.2, T0(7), 0, YA, 0.12);
  Hh(lbl('NO WAY ROUND', GRN), wn.drops - 0.3, T0(8), 0, YA, 0.12);
  Hh(lbl('SLATTED WALLS', YEL), wn.slat - 0.2, T0(9), 0, YA, 0.12);
  Hh(lbl('SEA BREEZE', BLU), wn.breeze - 0.2, T0(9), 0, YB, 0.11);
  Hh(lbl('UNDER 2 M WIDE', YEL), wn.two - 0.2, T0(10), 0, YA, 0.12);
  Hh(lbl('GAP!', ORG), wn.gap - 0.4, T0(11), 0, YA, 0.14);
  Hh(lbl('STEPS STOP SHORT', WRM), wn.gap - 0.1, T0(11), 0, YB, 0.1);
  Hh(lbl('≈ 35 M LONG', YEL), wn.n35 - 0.1, T0(12), 0, YA, 0.13);
  Hh(lbl('22 PAIRS OF FEET', YEL), wn.n22 - 0.1, T0(13), 0, YA, 0.11);
  Hh(lbl('FINISHED 1783', WRM), wn.n1783 - 0.1, T0(13), 0, YB, 0.1);
  Hh(lbl('TINY SKIS', WRM), wn.skis - 0.2, T0(14), 0, YA, 0.11);
  Hh(kit.bubble(scene, 'Fresh powder!', [0, 0, 0], 1), tBeach - 0.15, T0(15), -0.2, 0.62, 0.12);
  Hh(lbl('≈ 30,000', YEL), wn.n30k - 0.1, T0(16), 0, YA, 0.14);
  Hh(lbl('(REPORTEDLY)', WRM), wn.n30k + 0.3, T0(16), 0, YB, 0.09);
  Hh(lbl('STILL IN USE', GRN), wn.still - 0.1, T0(17), 0, YA, 0.12);
  Hh(lbl('NO RATS INSIDE', GRN), wn.norats - 0.4, T0(18), 0, YA, 0.12);
  Hh(lbl('GALICIAN HÓRREO'), T0(18) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Carnota, Galicia, Spain', WRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.08);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.55, -0.42, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z) => { sun.target.position.set(x, y, z); sun.position.set(x + 120, y + 200, z + 140); sun.target.updateMatrixWorld(); };
  const shedK = t => prog(t, T0(SN.shed) + 0.15, 0.6, ease.back);
  const doorA = t => t < T0(SN.shed) + 0.5 ? 0 : 1.35 * prog(t, T0(SN.shed) + 0.6, 0.6) * (1 - prog(t, T0(SN.lift) - 0.1, 0.4));
  const dampK = t => prog(t, wn.damp - 0.1, 1.4) * (1 - prog(t, T0(SN.lift) + 0.3, 0.8));
  const mouldK = t => prog(t, wn.mould - 0.3, 0.9) * (1 - prog(t, T0(SN.lift) + 0.3, 1.0));
  const liftK = t => prog(t, wn.lift - 0.1, 1.7, ease.inOut);
  const CAPT = j => wn.cap + 0.1 + j * 0.12;
  const capK = (t, j) => j > NB0 ? 1 : prog(t, CAPT(j), 0.4, ease.back);
  const slatT = i => wn.slat - 0.3 + Math.min(i, NB0) * 0.12;
  const stoneK = t => prog(t, wn.slat - 0.4, 1.2);
  const widthAt = t => lerp(W0, W1, prog(t, wn.narrow - 0.2, 1.8, ease.inOut));
  const nbAt = t => NB0 + (NBF - NB0) * prog(t, T0(SN.long) + 0.4, 3.4, ease.inOut);
  const chamberY = t => liftK(t) * (PH + CAPH);
  const stepK = (t, k) => prog(t, T0(SN.steps) + 0.3 + k * 0.28, 0.5, ease.back);
  const zpAt = t => widthAt(t) / 2 - 0.3;
  const famT = T0(SN.pride);

  on(t => {
    setGolden(prog(t, T0(SN.reveal) - 0.3, 1.4));
    scene.fog.near = 260; scene.fog.far = 1500;
    lTex.offset.set(t * 0.008, t * 0.015);
    foam.position.z = SEA_Z + 0.4 + 0.5 * Math.sin(t * 1.3);
    if (t >= T0(SN.twist) && t < T0(SN.pride)) focusSun(20, 0, 110); else if (t >= T0(SN.pride) && t < T0(SN.finale)) focusSun(FH.x, 0, FH.z); else focusSun(0, 0, 0);

    // ---- village life ----
    walkers.forEach(o => { const x = -70 + (((o.x0 + o.d * o.v * t) % 140) + 140) % 140; o.p.position.set(x, Math.abs(Math.sin(t * 6 + o.ph)) * 0.04, o.z + 1.5); o.p.rotation.y = o.d > 0 ? 0 : Math.PI; });
    cars.forEach(o => { o.c.position.x = -300 + (((o.x0 + (o.w ? -1 : 1) * o.v * t) % 600) + 600) % 600; });
    cows.forEach(o => { o.hd.rotation.z = -0.5 + 0.25 * Math.sin(t * 1.5 + o.ph); });

    // ---- rain tube ----
    const tubeOn = t < T0(SN.shed) + 0.5;
    tube.visible = farmer.visible = tubeOn;
    water.scale.y = Math.max(0.01, 1.8 * prog(t, T0(SN.rain) + 0.3, D(SN.rain) - 0.6, ease.out));
    farmer.children[1].position.y = 1.5 + 0.03 * Math.sin(t * 3);
    farmer.rotation.y = -0.6 + 0.2 * Math.sin(t * 0.9);

    // ---- hero granary ----
    const sk = shedK(t), W = widthAt(t), nb = nbAt(t), cy = chamberY(t), lk = liftK(t);
    hero.visible = sk > 0.002; hero.scale.set(1, Math.max(0.002, sk), 1);
    chamber.position.y = cy; chamber.scale.z = W / W0;
    const nFull = Math.floor(nb + 1e-6), frac = nb - nFull;
    bays.forEach((b, i) => {
      const k = i < nFull ? 1 : i === nFull ? frac : 0;
      b.g.visible = k > 0.002; b.inner.scale.x = Math.max(0.002, k);
      const s = t < slatT(i) ? 0 : prog(t, slatT(i), 0.5, ease.back);
      b.panels.forEach(p => { p.visible = s < 0.5; });
      b.slats.forEach((p, n) => { p.visible = s > 0.02; p.scale.y = Math.max(0.02, s); });
    });
    gables[0].position.x = X0; gables[1].position.x = X0 + nb * B;
    const fk = prog(t, wn.slat + 0.6, 0.6, ease.back);
    finials.forEach(f => { f.visible = fk > 0.01; f.scale.setScalar(Math.max(0.01, fk)); });
    const stK = stoneK(t);
    frameMat.color.setHex(0x9a7650).lerp(new THREE.Color(0xd2ccbe), stK);
    cobMat.color.setHex(0xffffff).lerp(new THREE.Color(0x7d8a4a), mouldK(t));
    doorHinge.rotation.y = doorA(t);
    const dk = dampK(t); damp.forEach(m => { m.visible = dk > 0.01; m.scale.y = Math.max(0.01, dk * 1.1); });
    const zp = zpAt(t);
    pillars.forEach(p => {
      const vis = lk > 0.01 && p.j - 1 < nb - 1e-6;
      const pop = p.j <= NB0 ? 1 : clamp((nb - (p.j - 1)) / 1);
      p.g.visible = vis && pop > 0.02; if (!p.g.visible) return;
      p.g.position.set(X0 + p.j * B, 0, p.s * zp);
      const ck = capK(t, p.j);
      p.shaft.scale.y = Math.max(0.01, cy - ck * CAPH);
      p.cap.visible = ck > 0.01; p.cap.scale.set(Math.max(0.01, ck), 1, Math.max(0.01, ck)); p.cap.position.y = cy - CAPH / 2;
      p.g.scale.set(1, pop, 1);
    });
    steps.forEach((m, k) => { const s = stepK(t, k); m.visible = s > 0.01; m.scale.y = Math.max(0.01, s * m.userData.h); });

    // ---- rats ----
    rats.forEach(r => { r.g.visible = false; });
    if (t >= T0(SN.damp) && t < T0(SN.lift)) {                       // trotting in through the open door
      rats.forEach((r, k) => {
        const ta = wn.rats3 - 1.6 + k * 0.3, p = clamp((t - ta) / 1.9);
        if (p <= 0 || p >= 1) return;
        const A = V3(-11.6 + k * 0.35, 0, -6.2 - (k % 3) * 0.4), Dd = V3(DOORX - 0.2 + (k % 3) * 0.2, 0, -W0 / 2 - 0.2), I = V3(DOORX, 0, 0);
        const P = p < 0.8 ? A.clone().lerp(Dd, p / 0.8) : Dd.clone().lerp(I, (p - 0.8) / 0.2), Q = p < 0.8 ? Dd.clone().sub(A) : I.clone().sub(Dd);
        ratFlat(r, P.x, P.z, Math.atan2(-Q.z, Q.x), t); r.g.position.y += 0.15 * clamp((p - 0.78) / 0.05);
      });
    } else if (t >= T0(SN.lift) && t < T0(SN.climb)) {               // scattering as the store lifts off
      rats.slice(0, 4).forEach((r, k) => {
        const p = clamp((t - (T0(SN.lift) + 0.4 + k * 0.15)) / 2.2); if (p <= 0) return;
        const A = V3(DOORX - 1 + k * 0.9, 0, -0.4 + k * 0.25), a = -1.9 - k * 0.5, P = A.clone().add(V3(Math.cos(a) * 7 * p, 0, Math.sin(a) * 7 * p));
        ratFlat(r, P.x, P.z, -a, t);
      });
    } else if (t >= T0(SN.climb) && t < T0(SN.over)) {               // climbing the bare pillars, then falling off as the caps land
      rats.slice(0, 4).forEach((r, j) => {
        const x = X0 + j * B, z = -(zp + PW / 2 + 0.07), y0 = 0.08 + 1.0 * prog(t, T0(SN.climb) + 0.2 + j * 0.3, 2.6, ease.out);
        const tf = CAPT(j) + 0.15;
        if (t < tf) { ratClimb(r, x, y0, z, 0, t); return; }
        const yc = 0.08 + 1.0 * prog(tf, T0(SN.climb) + 0.2 + j * 0.3, 2.6, ease.out), dt = t - tf, y = yc - 4.9 * dt * dt;
        if (y > 0.06) ratClimb(r, x, y, z - dt * 0.6, 1.2 * clamp(dt / 0.25), t);
        else { const tl = tf + Math.sqrt((yc - 0.06) / 4.9); ratFlat(r, x - (t - tl) * 0.6, z - 0.3 - (t - tl) * 3.2, Math.PI / 2 + 0.3, t); }
      });
    } else if (t >= T0(SN.over) && t < T0(SN.slats)) {               // one rat meets the overhang upside down and drops off
      const r = rats[0], x = X0 + 2 * B, z = -(zp + PW / 2 + 0.07), yTop = PH - 0.21;
      const tm = wn.meets + 0.2, td = Math.max(tm + 0.8, wn.drops - 0.05);
      if (t < tm) ratClimb(r, x, lerp(0.15, yTop, prog(t, T0(SN.over) - 0.2, tm - T0(SN.over) + 0.2, ease.out)), z, 0, t);
      else if (t < td) ratClimb(r, x + 0.03 * Math.sin(t * 30), yTop - 0.02 * Math.abs(Math.sin(t * 17)), z, 0.35 + 0.3 * Math.sin(t * 9), t);
      else {
        const dt = t - td, y = yTop - 4.9 * dt * dt;
        if (y > 0.06) { ratClimb(r, x, y, z - dt * 0.8, 0.6 + 3 * dt, t); }
        else { const tl = td + Math.sqrt((yTop - 0.06) / 4.9); ratFlat(r, x + (t - tl) * 0.5, z - 0.4 - (t - tl) * 3.0, Math.PI / 2 + 0.2, t); }
      }
    }

    // ---- wind streaks ----
    let smode = null;
    if (t >= T0(SN.lift) + 1.2 && t < T0(SN.climb)) smode = 'under';
    else if (t >= wn.slat + 0.2 && t < T0(SN.steps)) smode = 'through';
    streakIM.visible = !!smode;
    if (smode) {
      const Lx = NB0 * B;
      streaks.forEach((o, n) => {
        const p = (o.ph + t * 0.38 * o.v) % 1;
        const x = X0 - 0.6 + o.a * (Lx + 1.2), y = smode === 'under' ? 0.2 + o.b * 1.0 : cy + 0.45 + o.b * 1.55, z = lerp(-2.4, 9, p);
        const sc = Math.min(clamp(p / 0.08), clamp((1 - p) / 0.08));
        _o.position.set(x, y, z); _o.rotation.set(0, 0, 0); _o.scale.set(1, 1, Math.max(0.02, sc)); _o.updateMatrix(); streakIM.setMatrixAt(n, _o.matrix);
      });
      streakIM.instanceMatrix.needsUpdate = true;
    }

    // ---- family granary ----
    const famOn = t >= famT - 0.05 && t < T0(SN.finale);
    fam.visible = true;
    strings.forEach((g, k) => { const s = prog(t, famT + 0.3 + k * 0.42, 0.35, ease.back); g.visible = famOn ? s > 0.01 : t >= T0(SN.finale); g.scale.y = famOn ? Math.max(0.01, s) : 1; g.rotation.z = 0.05 * Math.sin(t * 2 + k); });
    climber.children[1].position.y = 1.5 + 0.04 * Math.sin(t * 4); climber.rotation.y = Math.PI / 2 + 0.3 * Math.sin(t * 2);
    sweeper.rotation.y = 0.4 * Math.sin(t * 1.2); broom.rotation.z = 0.45 * Math.sin(t * 5);
    { const a = t * 1.1; kid.position.set(FH.x + 2.8 * Math.cos(a), Math.abs(Math.sin(t * 8)) * 0.05, FH.z - 4.2 + 1.2 * Math.sin(a)); kid.rotation.y = -a; }
    hens.forEach((h, k) => { const a = t * 0.4 + k * 2.1; h.position.set(FH.x - 3 + Math.cos(a) * 1.5 + k, 0, FH.z - 5 + Math.sin(a) * 0.8); h.rotation.set(0, -a - Math.PI / 2, 0.3 * Math.max(0, Math.sin(t * 6 + k))); });

    // ---- Gus ----
    let gOn = false; skis.visible = false;
    if (t >= GG && t < T0(SN.twist)) {
      gOn = true; fold();
      const P = gusPos(t), moving = t >= tGo && t < tBeach;
      skis.visible = t >= wn.skis - 0.05;
      skis.scale.setScalar(Math.max(0.01, prog(t, wn.skis - 0.05, 0.3, ease.back)));
      gus.position.set(P.x, 0.03 + (skis.visible ? 0.03 : 0) + (!skis.visible ? Math.abs(Math.sin((t - GG) * 7)) * 0.04 : 0), P.z);
      const hd = t < tGo ? (t < GG + 1.2 ? -0.5 + 0.5 * prog(t, GG, 1.2) : 0) : gusHead(t);
      const lean = moving && t < tEnd ? -0.35 * Math.sin(Math.PI * (P.x - X0) / B) : 0;
      gus.rotation.set(lean, hd, t >= tEnd && t < tBeach ? -0.15 : 0);
      if (t < tGo) head.rotation.set(0, 0.35 * Math.sin(t * 3), t > wn.skis ? -0.3 : 0);
      else if (t < tBeach) head.rotation.set(0, 0, 0.1);
      else head.rotation.set(0, 0.5 + 0.2 * Math.sin(t * 3), 0.15);
      if (t >= tBeach - 0.2) { wings.forEach(c => c.scale.set(1, 1, 1)); wings.forEach(c => { c.rotation.x = c.userData.side * (0.9 + 0.2 * Math.sin(t * 8)); }); }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true;
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.copy(STEP_TOP).add(V3(-0.8 * (1 - landK), 0.2 * Math.sin(landK * Math.PI), -0.4 * (1 - landK)));
      gus.rotation.set(0, finalFace(t) + 1.15, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.45 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.01 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-2.8, -2.55, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [Math.cos(a), Math.sin(a)]; };
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }
  const cat = pts => new THREE.CatmullRomCurve3(pts.map(p => V3(...p)), false, 'centripetal');

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.5 : 1, hk = t < T0(1) ? 1.6 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) { cam.rotateZ(0.1 * Math.sin(t * 2.6)); cam.rotateY(0.17 * Math.sin(t * 4.3)); cam.rotateX(0.05 * Math.sin(t * 4.1)); } cam.updateMatrixWorld(); });
  // rain follows the camera (only while it pours)
  dir.post.push((t, cam) => {
    const on = t < T0(SN.shed);
    rainIM.visible = on; if (!on) return;
    const c = cam.position;
    drops.forEach((d, i) => {
      const wx = d[0] + t * 2.2, wy = d[1] - t * 11 * d[3], wz = d[2] - t * 1.0;
      const m = v => ((v % 16) + 16) % 16 - 8;
      _o.position.set(c.x + m(wx - c.x), c.y + m(wy - c.y), c.z + m(wz - c.z)); _o.rotation.set(0.09, 0, -0.18); _o.scale.set(1, 1, 1); _o.updateMatrix();
      if (_o.position.y < 0.05) _o.position.y = 0.05;
      rainIM.setMatrixAt(i, _o.matrix);
    });
    rainIM.instanceMatrix.needsUpdate = true;
  });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));

  const hookPos = cat([[90, 2.6, 143], [62, 2.5, 108], [37, 2.55, 76], [16, 2.7, 49], [3, 3.4, 30], [-4, 5.0, 19]]);
  const hookLook = cat([[60, 2.4, 104], [38, 2.5, 76], [16, 2.6, 49], [-2, 2.6, 26], [-10, 2.6, 4], [-16, 2.0, -12]]);
  const finPos = cat([[-20.5, 0.9, -4.0], [-12, 2.6, -7.5], [0, 6.0, -13], [14, 9.0, -16], [27, 9.5, -8]]);
  const finLook = cat([[-12, 1.6, 0], [-6, 2.0, 0], [0, 2.2, 0], [2, 2.4, 0], [4, 2.4, 0]]);
  const doorZ = -(W1 / 2);
  dir
    // S0 hook: skim low over rain-soaked maize toward the coast
    .follow(T0(0), (t, u) => { const k = ease.cruise(u); return { pos: hookPos.getPoint(k).toArray(), look: hookLook.getPoint(k).toArray() }; }, { fov: 74 })
    // S1 the rain tube filling beside the farmer
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), a = lerp(-2.3, -1.25, k), R = lerp(3.4, 2.7, k); return { pos: [P1.x + 0.35 + Math.cos(a) * R, lerp(1.2, 2.1, k), P1.z + Math.sin(a) * R], look: [P1.x + 0.35, lerp(1.25, 1.55, k), P1.z] }; }, { fov: 62 })
    // S2-S3 the plain shed pops up; push in low to the open door as damp climbs and rats trot in
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-5.2, -12.6, k), lerp(3.4, 0.75, k), lerp(-10.5, -4.3, k)], look: [lerp(-15, DOORX - 0.4, k), lerp(1.3, 0.6, k), lerp(0, -1.4, k)] }; }, { fov: 62 })
    // S4 low from the south-west as the store lifts onto pillars
    .follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-21.5, -19.8, k), lerp(0.45, 1.6, k), lerp(-5.6, -6.4, k)], look: [-15, lerp(1.0, 2.0, k), 0] }; }, { fov: 64 })
    // S5-S6 along the bare pillars: rats climb, mouse stones land
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-19.4, -11.6, k), lerp(0.75, 1.5, k), lerp(-3.8, -3.6, k)], look: [lerp(-16.6, -14.0, k), lerp(0.85, 1.2, k), -1.2] }; }, { fov: 62 })
    // S7 under a mouse stone, looking up at the overhang
    .follow(T0(7), (t, u) => { const k = ease.cruise(u), x = X0 + 2 * B; return { pos: [x + lerp(1.0, 0.55, k), lerp(0.5, 0.75, k), lerp(-2.55, -2.3, k)], look: [x, lerp(0.95, 1.1, k), -1.35] }; }, { fov: 62 })
    // S8 slide along the south wall as it turns to slats and the breeze blows through
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(X0 - 1.8, X0 + NB0 * B + 1.6, k), lerp(2.2, 2.7, k), lerp(-3.4, -3.0, k)], look: [lerp(X0 + 0.8, X0 + NB0 * B - 0.6, k), 2.4, 0] }; }, { fov: 62 })
    // S9 end view: the body slims down, air streaks cross it
    .follow(T0(9), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(X0 - 5.6, X0 - 4.0, k), lerp(3.0, 2.6, k), lerp(-1.9, -0.7, k)], look: [X0, 2.3, 0] }; }, { fov: 62 })
    // S10 side view of the steps stopping short of the door
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [DOORX + lerp(3.4, 2.2, k), lerp(1.6, 1.45, k), lerp(-2.05, -1.8, k)], look: [DOORX, lerp(1.1, 1.3, k), -1.75] }; }, { fov: 62 })
    // S11 track the west-to-east growth of the long granary
    .follow(T0(11), (t, u) => { const gx = X0 + nbAt(t) * B; return { pos: [gx - 3.5 + 2.5 * u, lerp(3.4, 4.8, u), lerp(-8.4, -10.5, u)], look: [gx - 2.5 - 4 * u, 2.0, 0] }; }, { fov: 64 })
    // S12 low between the two rows of feet
    .follow(T0(12), (t, u) => { const k = ease.cruise(u), x = lerp(X0 + 33.5, X0 + 4.5, k); return { pos: [x, lerp(0.7, 0.8, k), 0.05 * Math.sin(u * 6)], look: [x - 4, 0.9, 0] }; }, { fov: 66 })
    // S13 Gus clips on his skis
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), g = gusPos(Math.min(t, tGo + 0.15)); return { pos: [g.x + lerp(1.7, 1.25, k), lerp(0.75, 0.6, k), g.z + lerp(-1.35, -1.0, k)], look: [g.x, 0.3, g.z] }; }, { fov: 56 })
    // S14 chase the slalom and the slide onto the beach
    .follow(T0(14), (t, u) => {
      const g = gusPos(t), gl = gusPos(t - 0.12), ah = g.clone().sub(gl);
      return { pos: [gl.x - 0.3, 0.85, Math.min(-2.05, gl.z - 1.4)], look: [g.x + ah.x * 0.6, 0.3, g.z + ah.z * 0.6] };
    }, { fov: 60 })
    // S15 fly over the countryside dotted with granaries
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(-30, 40, k), lerp(17, 30, k), lerp(28, 150, k)], look: [lerp(-5, 65, k), 4, lerp(80, 205, k)] }; }, { fov: 64 })
    // S16 the family granary: cobs hung up, steps swept
    .follow(T0(16), (t, u) => { const k = ease.cruise(u), a = lerp(-2.35, -0.95, k), R = lerp(7.0, 5.6, k); return { pos: [FH.x + Math.cos(a) * R, lerp(1.8, 2.5, k), FH.z - 0.8 + Math.sin(a) * R], look: [FH.x, 1.8, FH.z - 0.8] }; }, { fov: 62 })
    // S17-S18 rise along the whole granary, then the golden sweep
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: finPos.getPoint(k).toArray(), look: finLook.getPoint(k).toArray() }; }, { fov: 60 })
    // S19 Gus on the top step, camera gliding in
    .follow(T0(19), (t, u) => {
      const d = lerp(3.65, 3.3, clamp((t - T0(19)) / (END - T0(19)))), cy = STEP_TOP.y + 0.94;
      const [dx, dz] = camDirF(t);
      return { pos: [STEP_TOP.x + dx * d, cy, STEP_TOP.z + dz * d], look: [STEP_TOP.x, cy, STEP_TOP.z] };
    }, { fov: 34 });

  dir.punch([wn.dry, wn.rain, wn.damp, wn.lift, wn.cap + 0.2, wn.drops, wn.slat, wn.two, wn.gap, wn.n35, wn.n22, tBeach, wn.n30k, wn.norats, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: wn.lift + 1.4, type: 'thud' }, { t: wn.cap + 0.2, type: 'thud' }, { t: wn.n35, type: 'ding' }, { t: tBeach, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const blocked = (p, t) => {
    if (p.y < 0.3) return 'ground';
    for (const b of occB) if (p.x > b[0] && p.x < b[3] && p.y > b[1] && p.y < b[4] && p.z > b[2] && p.z < b[5]) return 'box';
    if (p.y < 2.45 && fields.some(f => p.x > f[0] && p.x < f[2] && p.z > f[1] && p.z < f[3])) return 'maize';
    if (hero.visible) {
      const W = widthAt(t), nb = nbAt(t), cy = chamberY(t), zp = zpAt(t);
      if (p.x > X0 - 0.5 && p.x < X0 + nb * B + 0.5 && Math.abs(p.z) < W / 2 + 0.5 && p.y > cy - 0.05 && p.y < cy + 3.3) return 'chamber';
      if (liftK(t) > 0.01) for (let j = 0; j <= nb; j++) for (const s of [-1, 1]) { const dx = Math.abs(p.x - (X0 + j * B)), dz = Math.abs(p.z - s * zp); if ((dx < 0.45 && dz < 0.45 && p.y < cy + 0.1) || (dx < 0.72 && dz < 0.72 && p.y > PH - 0.35 && p.y < cy + 0.1)) return 'pillar'; }
      if (steps[0].visible && Math.abs(p.x - DOORX) < 0.7 && p.z > -(W1 / 2 + GAP + 4 * STEP_D) - 0.2 && p.z < -(W1 / 2 + GAP) + 0.2 && p.y < 1.5) return 'steps';
    }
    if (gus.visible && p.distanceTo(gus.position) < 0.5) return 'gus';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`galician-horreo: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`galician-horreo: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`galician-horreo: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
