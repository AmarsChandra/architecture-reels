// Forbidden City (Hall of Supreme Harmony) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HALL, colX, colZ, TER, instBoxes, roofPoint, hipRoofGeo, roofRibs, bracketSets, rectSets, segInst, dragonList } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;
  const t650 = at(/^650/) ?? T0(10) + 2.8, t1142 = at(/^1$/) ?? T0(15) + 1.0, t10 = at(/^10$/) ?? T0(18) + 2.6, t200 = at(/^200/) ?? T0(18) + 6;

  const Wd = new THREE.Group(); scene.add(Wd);           // the whole world: shaken during quakes
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });

  // ---------------- ground, moat, palace walls ----------------
  kit.water(Wd, [3000, 3000], [0, -1.6, 0]);
  const land = (x0, x1, z0, z1, c) => kit.box(Wd, [x1 - x0, 3, z1 - z0], c, [(x0 + x1) / 2, -3, (z0 + z1) / 2]);
  land(-230, 230, -330, 330, 0xd9d1c1);                                      // inside the moat
  for (const [x0, x1, z0, z1] of [[-1400, 1400, -1400, -380], [-1400, 1400, 380, 1400], [-1400, -280, -380, 380], [280, 1400, -380, 380]]) land(x0, x1, z0, z1, 0xd3ccbc);
  const wallM = M(0x9e3d30), capM = M(0xdaa63a), redM = M(0xa8302a), whiteM = M(0xf1eee6), goldM = M(0xe0a72e, { roughness: 0.55 });
  for (const [w, d, x, z] of [[400, 8, 0, -300], [8, 600, -200, 0], [8, 600, 200, 0], [140, 8, -130, 300], [140, 8, 130, 300]]) {
    kit.box(Wd, [w, 10, d], 0, [x, 0, z], { material: wallM }); kit.box(Wd, [w + 2, 1.2, d + 2], 0, [x, 10, z], { material: capM });
  }
  // small hall with yellow roof (gates, side galleries, the other two halls, corner towers)
  function miniHall(parent, { x, z, w, d, h, rh, base = 1.5, ridge = 0.5, rot = 0, body = redM }) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; parent.add(g);
    kit.box(g, [w + 6, base, d + 6], 0, [0, 0, 0], { material: whiteM });
    kit.box(g, [w, h, d], 0, [0, base, 0], { material: body });
    const rf = new THREE.Mesh(hipRoofGeo({ W: w + 6, D: d + 6, H: rh, ridge, ridgeD: 0.05, up: 0.9, power: 2 }, 6), goldM);
    rf.position.y = base + h; rf.castShadow = rf.receiveShadow = true; g.add(rf); return g;
  }
  miniHall(Wd, { x: 0, z: 304, w: 120, d: 26, h: 12, rh: 9, base: 12 });                   // Meridian Gate
  miniHall(Wd, { x: 0, z: 196, w: 46, d: 18, h: 9, rh: 8, base: 3 });                      // Gate of Supreme Harmony
  miniHall(Wd, { x: 0, z: -66, w: 22, d: 22, h: 8, rh: 7, base: 6, ridge: 0.06 });         // Hall of Central Harmony
  miniHall(Wd, { x: 0, z: -112, w: 46, d: 22, h: 9, rh: 9, base: 6 });                     // Hall of Preserving Harmony
  for (const sx of [-1, 1]) {
    miniHall(Wd, { x: sx * 113, z: 70, w: 10, d: 230, h: 6, rh: 4, base: 1, ridge: 0.97 });  // side galleries
    miniHall(Wd, { x: sx * 70, z: 196, w: 46, d: 9, h: 6, rh: 4, base: 1, ridge: 0.95 });
    for (const sz of [-1, 1]) miniHall(Wd, { x: sx * 200, z: sz * 300, w: 14, d: 14, h: 6, rh: 6, base: 10, ridge: 0.3 });
  }
  // courtyard paving lines + imperial path
  const pave = [];
  for (let x = -108; x <= 108; x += 6) pave.push({ p: [x, 0.02, 120], s: [0.22, 0.04, 140] });
  for (let z = 50; z <= 190; z += 6) pave.push({ p: [0, 0.02, z], s: [216, 0.04, 0.22] });
  instBoxes(Wd, M(0xbfb6a4), pave, false);
  kit.box(Wd, [10, 0.08, 255], 0xece6d8, [0, 0, 175]);
  // Inner Golden Water River: bowed channel, five bridges, then east to the moat
  const riverPts = [];
  for (let k = 0; k <= 24; k++) { const x = -95 + k * 190 / 24; riverPts.push(V3(x, 0.06, 246 - 16 * Math.cos(x / 95 * Math.PI / 2))); }
  riverPts.push(V3(140, 0.06, 246), V3(232, 0.06, 246));
  const riverSegs = []; for (let k = 0; k < riverPts.length - 1; k++) riverSegs.push([riverPts[k], riverPts[k + 1]]);
  segInst(Wd, M(P.water, { roughness: 0.35 }), riverSegs, 9, 0.1);
  segInst(Wd, whiteM, riverSegs.map(([a, b]) => [a.clone().add(V3(0, 0.5, 5)), b.clone().add(V3(0, 0.5, 5))]), 0.6, 1.0);
  segInst(Wd, whiteM, riverSegs.map(([a, b]) => [a.clone().add(V3(0, 0.5, -5)), b.clone().add(V3(0, 0.5, -5))]), 0.6, 1.0);
  for (const bx of [-24, -12, 0, 12, 24]) kit.box(Wd, [6, 1.0, 16], 0xf4f1ea, [bx, 0, 246 - 16 * Math.cos(bx / 95 * Math.PI / 2)]);

  // ---------------- Beijing outside the moat ----------------
  kit.box(Wd, [2400, 0.06, 22], 0x5b6068, [0, 0, 403]);                         // avenue along the moat
  for (let x = -1200; x < 1200; x += 9) kit.box(Wd, [4, 0.07, 0.3], 0xf4f1ea, [x, 0, 403]);
  kit.box(Wd, [2400, 0.3, 6], 0xcdc6b8, [0, 0, 389]);
  kit.city(Wd, [-700, 425, 700, 900], { seed: 11, minH: 5, maxH: 40, cell: 24, fill: 0.85 });
  kit.city(Wd, [-700, -900, 700, -420], { seed: 12, minH: 5, maxH: 30, cell: 24, fill: 0.8 });
  kit.city(Wd, [-900, -380, -300, 380], { seed: 13, minH: 5, maxH: 30, cell: 24, fill: 0.8 });
  kit.city(Wd, [300, -380, 900, 380], { seed: 14, minH: 5, maxH: 30, cell: 24, fill: 0.8 });
  const rT = rng(9);
  for (let x = -380; x < 380; x += 13) kit.tree(Wd, [x + rT() * 4, 0, 384 + rT() * 2], 1.3 + rT() * 0.5);
  const cars = [];
  for (let n = 0; n < 22; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ g: kit.car(Wd, [0, 0, 0], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), z: dirn > 0 ? 409 : 397, v: dirn * (13 + (n % 4) * 2.5), x0: n * 37 }); }
  on(t => cars.forEach(c => c.g.position.set(-400 + ((((c.x0 + c.v * t) % 800) + 800) % 800), 0, c.z)));
  const walkersSt = kit.crowd(Wd, 90, [-220, 387, 120, 391], 0.3, 4);
  on(t => walkersSt.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -220 + ((((x0 + 220) + t * (n % 2 ? 1.4 : -1.4)) % 340) + 340) % 340; }));

  // ---------------- naive frame (S1-S4) ----------------
  const naive = new THREE.Group(); Wd.add(naive);
  const woodM = M(0xb98a55), nailM = M(0x4a4f55, { metalness: 0.6, roughness: 0.4 });
  const nPosts = [], nBeams = [], nNails = [];
  for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) {
    const x = -24 + i * 8, z = -12 + j * 8;
    const g = new THREE.Group(); g.position.set(x, 0, z); naive.add(g);
    kit.box(g, [0.9, 9, 0.9], 0, [0, 0, 0], { material: woodM });
    kit.box(Wd, [2.2, 0.05, 2.2], 0x6b5a44, [x, 0.01, z]).userData.naive = true;      // dug-in hole
    const r = rng(i * 7 + j + 1);
    g.userData = { ax: (r() - 0.5) * 2, az: (r() - 0.5) * 2, d: r() };
    nPosts.push(g);
    const nl = kit.box(naive, [0.35, 0.18, 0.35], 0, [x, 9.6, z], { material: nailM }); nl.userData = { x, z, d: r() }; nNails.push(nl);
  }
  for (let j = 0; j < 4; j++) nBeams.push(kit.box(naive, [50, 0.8, 0.8], 0, [0, 9, -12 + j * 8], { material: woodM }));
  for (let i = 0; i < 7; i++) nBeams.push(kit.box(naive, [0.8, 0.8, 26], 0, [-24 + i * 8, 8.6, 0], { material: woodM }));
  nBeams.forEach((b, n) => { const r = rng(100 + n); b.userData = { p0: b.position.clone(), rx: (r() - 0.5) * 1.2, rz: (r() - 0.5) * 0.9, d: r() }; });
  const holes = Wd.children.filter(o => o.userData.naive);
  // flying nails (S4)
  const flyNails = [];
  for (let n = 0; n < 40; n++) {
    const g = new THREE.Group(); Wd.add(g);
    kit.box(g, [0.14, 1.3, 0.14], 0, [0, -0.65, 0], { material: nailM }); kit.box(g, [0.4, 0.12, 0.4], 0, [0, 0, 0], { material: nailM });
    const r = rng(300 + n); g.userData = { p: V3(-20 + r() * 40, 0.5, -10 + r() * 20), v: V3((r() - 0.5) * 14, 9 + r() * 8, (r() - 0.5) * 10 + 3), w: V3(r() * 9, r() * 9, r() * 9), d: r() * 0.5 };
    g.visible = false; flyNails.push(g);
  }

  // ---------------- the hall ----------------
  const hall = new THREE.Group(); Wd.add(hall);
  const baseList = [];
  for (let i = 0; i < HALL.nx; i++) for (let j = 0; j < HALL.nz; j++) baseList.push({ p: [colX(i), HALL.baseH / 2, colZ(j)], s: [1.9, HALL.baseH, 1.9] });
  const bases = instBoxes(hall, M(0xcfc8ba), baseList);
  const frame = new THREE.Group(); hall.add(frame);         // columns (slide on bases)
  const top = new THREE.Group(); hall.add(top);             // beams + brackets + roof (sway)
  const colM = M(0xc89a62), beamM = M(0xb98a55), wallTanM = M(0xc89a62);
  const colGeo = new THREE.CylinderGeometry(HALL.colR, HALL.colR * 1.06, HALL.colH, 12); colGeo.translate(0, HALL.colH / 2, 0);
  const cols = [];
  for (let i = 0; i < HALL.nx; i++) for (let j = 0; j < HALL.nz; j++) {
    const m = new THREE.Mesh(colGeo, colM); m.castShadow = m.receiveShadow = true;
    m.position.set(colX(i), HALL.baseH, colZ(j)); m.userData = { i, j, x: colX(i), z: colZ(j) }; frame.add(m); cols.push(m);
  }
  const heroCol = cols.find(c => c.userData.i === 3 && c.userData.j === HALL.nz - 1);
  const beams = [];
  const by = HALL.beamY + HALL.beamH / 2;
  for (let j = 0; j < HALL.nz; j++) for (let i = 0; i < HALL.nx - 1; i++) {
    const len = colX(i + 1) - colX(i);
    const b = kit.box(top, [len + 0.4, HALL.beamH, 0.8], 0, [(colX(i) + colX(i + 1)) / 2, by, colZ(j)], { material: beamM, center: true });
    b.userData = { ax: 'x', p0: b.position.clone(), d: ((i + j * 3) % 11) / 11, hero: j === HALL.nz - 1 && i === 3 }; beams.push(b);
  }
  for (let i = 0; i < HALL.nx; i++) for (let j = 0; j < HALL.nz - 1; j++) {
    const len = colZ(j + 1) - colZ(j);
    const b = kit.box(top, [0.8, HALL.beamH, len + 0.4], 0, [colX(i), by - 0.02, (colZ(j) + colZ(j + 1)) / 2], { material: beamM, center: true });
    b.userData = { ax: 'z', p0: b.position.clone(), d: ((i * 5 + j) % 13) / 13 }; beams.push(b);
  }
  const heroBeam = beams.find(b => b.userData.hero);
  const tenon = kit.box(heroBeam, [1.1, 0.62, 0.5], 0xe8c28e, [-(colX(4) - colX(3)) / 2 - 0.6, 0, 0], { center: true });
  const mortise = kit.box(frame, [0.2, 0.7, 0.56], 0x3a2a1c, [heroCol.userData.x + 0.55, HALL.beamY + 0.5, heroCol.userData.z], { center: true });
  // lower dougong + roof (roofG hovers in S8, then lands)
  const lowSets = rectSets(HALL.W, HALL.D, HALL.brY, 2.9);
  const lowBr = bracketSets(top, kit, lowSets);
  const roofG = new THREE.Group(); top.add(roofG);
  const roofM = M(0x8f8a80, { roughness: 0.6 }), ribM = M(0x77726a, { roughness: 0.6 });
  const eaveO = { W: HALL.eaveW, D: HALL.eaveD, H: HALL.eaveH, ridge: 0.68, ridgeD: 0.52, power: 1.8, up: 1.4 };
  const roofO = { W: HALL.roofW, D: HALL.roofD, H: HALL.roofH, ridge: 0.5, ridgeD: 0.035, power: 2.3, up: 2.0 };
  const soffitM = M(0x3d8a8f, { emissive: 0x1f5a60, emissiveIntensity: 0.6 });
  const mkRoof = (o, y) => {
    const g = new THREE.Group(); g.position.y = y; roofG.add(g);
    const m = new THREE.Mesh(hipRoofGeo(o), roofM); m.castShadow = m.receiveShadow = true; g.add(m);
    const sof = kit.box(g, [o.W - 0.6, 0.2, o.D - 0.6], 0, [0, -0.05, 0], { material: soffitM }); sof.castShadow = false;
    segInst(g, ribM, roofRibs(o, 1.7), 0.28, 0.22);
    const hips = []; for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 6; k++) hips.push([roofPoint(o, sx * 0.5, k / 6, sz * 0.5).add(V3(0, 0.3, 0)), roofPoint(o, sx * 0.5, (k + 1) / 6, sz * 0.5).add(V3(0, 0.3, 0))]);
    segInst(g, ribM, hips, 0.7, 0.7, true);
    return g;
  };
  const eaveG = mkRoof(eaveO, HALL.eaveY);
  const upWall = kit.box(roofG, [HALL.upW, HALL.upWallH, HALL.upD], 0, [0, HALL.upWallY, 0], { material: wallTanM });
  const upSets = rectSets(HALL.upW, HALL.upD, HALL.upBrY, 2.9);
  const upBr = bracketSets(roofG, kit, upSets);
  const roofTop = mkRoof(roofO, HALL.roofY);
  const ridgeY = HALL.roofY + HALL.roofH;
  kit.box(roofG, [HALL.roofW * 0.5 + 1, 1.0, 1.3], 0, [0, ridgeY - 0.1, 0], { material: ribM });
  for (const sx of [-1, 1]) kit.box(roofG, [1.4, 3.2, 2.4], 0, [sx * (HALL.roofW * 0.25 + 0.4), ridgeY, 0], { material: ribM });
  // ten guardian figurines on every corner (upper roof hips + lower eave hips)
  const figs = [];
  for (const [o, y0, ys] of [[roofO, HALL.roofY, [0.03, 0.26]], [eaveO, HALL.eaveY, [0.05, 0.5]]])
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let k = 0; k < 10; k++) {
      const p = roofPoint(o, sx * 0.5, lerp(ys[0], ys[1], k / 9), sz * 0.5).add(V3(0, y0 + 0.95, 0));
      figs.push({ p, k, s: k === 0 ? 1.25 : 1 });
    }
  const figMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.9, 0.5), M(0xf0c04a, { roughness: 0.5 }), figs.length);
  figMesh.castShadow = true; figMesh.frustumCulled = false; roofG.add(figMesh);
  // walls + lattice doors (finale)
  const walls = new THREE.Group(); top.add(walls);
  const doorM = M(0xa8281f), latM = M(0xd9a83a);
  const bw = HALL.W / (HALL.nx - 1), bd = HALL.D / (HALL.nz - 1), wh = HALL.beamY - HALL.baseH;
  for (let i = 0; i < HALL.nx - 1; i++) {
    const x = colX(i) + bw / 2;
    kit.box(walls, [bw - 1.2, wh, 0.35], 0, [x, HALL.baseH, HALL.D / 2 - 0.6], { material: doorM });
    for (let k = 1; k < 7; k++) kit.box(walls, [bw - 1.4, 0.16, 0.2], 0, [x, HALL.baseH + k * wh / 7, HALL.D / 2 - 0.35], { material: latM });
    kit.box(walls, [bw - 1.2, wh, 0.6], 0, [x, HALL.baseH, -HALL.D / 2], { material: doorM });
  }
  for (const sx of [-1, 1]) for (let j = 0; j < HALL.nz - 1; j++) kit.box(walls, [0.6, wh, bd - 1.2], 0, [sx * HALL.W / 2, HALL.baseH, colZ(j) + bd / 2], { material: doorM });
  walls.children.forEach(o => { o.position.y -= HALL.baseH; }); walls.position.y = HALL.baseH;

  // ---------------- terrace (S13 on) ----------------
  const ter = new THREE.Group(); ter.position.z = TER.z; Wd.add(ter);
  const th = TER.h / 3, marbleM = M(0xf3f0e8), mouldM = M(0xe0dbd0);
  const dragons = [], posts = [], rails = [];
  TER.tiers.forEach(([w, d], k) => {
    kit.box(ter, [w, th, d], 0, [0, k * th, 0], { material: marbleM });
    kit.box(ter, [w + 0.8, 0.5, d + 0.8], 0, [0, k * th, 0], { material: mouldM });
    kit.box(ter, [w + 0.5, 0.35, d + 0.5], 0, [0, (k + 1) * th - 0.35, 0], { material: mouldM });
    // stairs (front + back), five steps per tier
    for (const sz of [1, -1]) for (let s = 0; s < 5; s++) kit.box(ter, [18, th * (5 - s) / 5, 1.3], 0, [0, k * th, sz * (d / 2 + 0.65 + s * 1.3)], { material: marbleM });
    const y = (k + 1) * th, hw = w / 2 - 0.4, hd = d / 2 - 0.4, skip = (x, z) => Math.abs(x) < 9.5 && Math.abs(z) > hd - 1;
    const edges = [
      { a: [-hw, hd], b: [hw, hd], out: [0, 1], face: 'S' }, { a: [-hw, -hd], b: [hw, -hd], out: [0, -1], face: 'N' },
      { a: [hw, -hd], b: [hw, hd], out: [1, 0], face: 'E' }, { a: [-hw, -hd], b: [-hw, hd], out: [-1, 0], face: 'W' }];
    for (const e of edges) {
      e.y = y; e.tier = k; e.skip = skip;
      dragonList([e], 2.3).forEach(dd => { posts.push({ p: [dd.x, y + 0.65, dd.z], s: [0.36, 1.3, 0.36] }); dragons.push({ ...dd, x: dd.x + dd.nx * 0.4, z: dd.z + dd.nz * 0.4, y: y - 0.55 }); });
      const A = V3(e.a[0], 0, e.a[1]), B = V3(e.b[0], 0, e.b[1]);
      const cut = e.face === 'S' || e.face === 'N';
      const parts = cut ? [[A, V3(-9.5, 0, A.z)], [V3(9.5, 0, A.z), B]] : [[A, B]];
      for (const [a, b] of parts) for (const yy of [y + 0.45, y + 1.15]) rails.push([a.clone().setY(yy), b.clone().setY(yy)]);
    }
  });
  instBoxes(ter, whiteM, posts);
  segInst(ter, whiteM, rails, 0.22, 0.2, true);
  const dragonMat = M(0xe9e5da);
  const dHead = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.62, 0.7), dragonMat, dragons.length);
  const dSnout = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.36, 0.75), dragonMat, dragons.length);
  const dHorn = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.36, 0.16), dragonMat, dragons.length * 2);
  { const d = new THREE.Object3D(); dragons.forEach((g, i) => {
      const f = V3(g.nx, 0, g.nz), sd = V3(g.nz, 0, -g.nx);
      d.rotation.set(0, g.r, 0);
      d.position.set(g.x + f.x * 0.25, g.y, g.z + f.z * 0.25); d.updateMatrix(); dHead.setMatrixAt(i, d.matrix);
      d.position.set(g.x + f.x * 0.85, g.y - 0.1, g.z + f.z * 0.85); d.updateMatrix(); dSnout.setMatrixAt(i, d.matrix);
      for (const s of [0, 1]) { d.position.set(g.x + sd.x * (s ? 0.22 : -0.22), g.y + 0.45, g.z + sd.z * (s ? 0.22 : -0.22)); d.updateMatrix(); dHorn.setMatrixAt(i * 2 + s, d.matrix); }
    }); }
  [dHead, dSnout, dHorn].forEach(m => { m.castShadow = true; m.receiveShadow = true; ter.add(m); });
  // water jets from every dragon mouth
  const NJ = 6, jets = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.3, 0.6), M(0x9fd4f0, { roughness: 0.2, emissive: 0x4a9ccc, emissiveIntensity: 0.35 }), dragons.length * NJ);
  jets.frustumCulled = false; jets.visible = false; ter.add(jets);
  const dimRod = kit.rod(Wd, [-63, 0, TER.z + 47], [-63, 8, TER.z + 47], 0.25, 0xff6b3d);
  const dimCaps = [kit.box(Wd, [2.4, 0.25, 0.25], 0xff6b3d, [-63, 0, TER.z + 47]), kit.box(Wd, [2.4, 0.25, 0.25], 0xff6b3d, [-63, 7.75, TER.z + 47])];

  // ---------------- weather ----------------
  const NR = 1500, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 2.2, 0.07), M(0xc9dbe8, { transparent: true, opacity: 0.6 }), NR);
  rain.frustumCulled = false; rain.castShadow = false; Wd.add(rain);
  const rr = rng(77), rainP = Array.from({ length: NR }, () => [-80 + rr() * 160, rr(), -50 + rr() * 170]);
  const clouds = [];
  for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), M(0x6f7682)); m.scale.set(40 + rr() * 30, 9 + rr() * 6, 26 + rr() * 20); m.userData = { x: -240 + rr() * 480, z: -160 + rr() * 380, y: 85 + rr() * 25 }; m.visible = false; Wd.add(m); clouds.push(m); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 40), M(0x7fa9c4, { roughness: 0.15, metalness: 0.2 }));
  puddle.rotation.x = -Math.PI / 2; puddle.position.set(0, 0.05, 4); puddle.receiveShadow = true; Wd.add(puddle);
  // courtyard runoff streaks (S16)
  const NS = 260, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.08, 6), M(0x2f8fd0, { emissive: 0x1f6fb0, emissiveIntensity: 0.6 }), NS);
  streaks.frustumCulled = false; Wd.add(streaks);
  const sr = rng(5), streakP = Array.from({ length: NS }, () => [-104 + sr() * 208, sr()]);
  const NRV = 140, rivS = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.08, 4), M(0xc8ecff, { emissive: 0x5aa8d8, emissiveIntensity: 0.6 }), NRV);
  rivS.frustumCulled = false; Wd.add(rivS);
  const rivLen = riverSegs.reduce((a, [p, q]) => a + p.distanceTo(q), 0);
  const alongRiver = u => { let d = u * rivLen; for (const [p, q] of riverSegs) { const l = p.distanceTo(q); if (d <= l) return [p.clone().lerp(q, d / l), Math.atan2(q.x - p.x, q.z - p.z)]; d -= l; } const [p, q] = riverSegs[riverSegs.length - 1]; return [q.clone(), Math.atan2(q.x - p.x, q.z - p.z)]; };

  // ---------------- people ----------------
  const workers = kit.crowd(Wd, 36, [-55, 50, 55, 75], 0, 21);
  const tourists = kit.crowd(Wd, 160, [-100, 52, 100, 185], 0, 22);
  tourists.forEach(p => (p.visible = false));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(Wd, 1.0); gus.visible = false;
  const gusD = dragons.filter(g => g.tier === 2 && g.face === 'S' && g.x < -14 && g.x > -20).sort((a, b) => b.x - a.x)[0];
  const gusIdx = dragons.indexOf(gusD);
  const gD = V3(gusD.x, gusD.y, gusD.z + TER.z);                 // world position (terrace up)

  // ---------------- labels ----------------
  const L = (txt, p, h, o) => { const s = kit.label(scene, txt, p, h, o); s.visible = false; return s; };
  const red = { color: '#ff5a3c', stroke: '#ffffff' };
  const lblBeijing = L('BEIJING', [0, 42, 304], 9);
  const lblQuake = L('QUAKE ZONE', [0, 42, 304], 9, red);
  const lblStiff = L('STIFF + NAILED', [0, 15, 0], 5);
  const lblSnap = L('SNAP!', [0, 14, 0], 4.5, red);
  const lblNails = L('0 NAILS', [0, 11, 0], 4.2, red);
  const hx = heroCol.userData.x, hz = heroCol.userData.z;
  const lblJoint = L('WOOD JOINTS', [hx + 2.5, HALL.beamY + 3.2, hz + 1.5], 1.4);
  const lblLoose = L('NOT ANCHORED', [hx + 0.2, 2.2, hz + 1.2], 0.5);
  const lblRoof = L('HEAVY ROOF', [0, 57, 0], 8);
  const lbl650 = L('650 SETS', [9, 9.8, HALL.D / 2 + 6.5], 1.1);
  const lblAbs = L('SHOCK ABSORBERS', [1, 10.2, HALL.D / 2 + 8], 0.8);
  const lbl8 = L('8 m', [-63, 11, TER.z + 47], 3.2, { color: '#ffffff', stroke: 'rgba(0,0,0,0.6)' });
  const lbl1142 = L('1,142', [-22, 6.8, TER.z + 50], 2.2);
  const lblSouth = L('TILTED SOUTH', [0, 22, 120], 14);
  const lblMoat = L('TO THE MOAT', [45, 24, 225], 9);
  const zzz = kit.bubble(Wd, 'Zzz', [0, 0, 0], 1.1); zzz.visible = false;
  const brr = kit.bubble(Wd, 'Brr!', [0, 0, 0], 1.3); brr.visible = false;
  const lblFig = L('10 GUARDIANS', [0, 0, 0], 2.6);
  const lbl200 = L('200+ QUAKES', [0, 58, 0], 7, red);
  const title = L('FORBIDDEN CITY', [0, 62, 0], 9);
  const sub = L('Hall of Supreme Harmony · Beijing', [0, 49.5, 0], 5);
  const next = kit.bubble(Wd, 'Next?', [0, 0, 0], 1.5); next.visible = false;

  // ---------------- timing helpers ----------------
  const quakes = [[T0(0) + 2.3, 2.2, 0.45], [T0(2), D(2) + 1.6, 0.12], [T0(3) + 1.4, 2.4, 0.5], [T0(7) + 2.2, T1(7) - T0(7) - 2.0, 0.35], [T0(11) - 0.1, D(11) + 0.2, 0.35], [t200 - 0.15, 2.2, 0.45]];
  const quakeEnv = t => quakes.reduce((a, [t0, d, amp]) => Math.max(a, t >= t0 && t < t0 + d ? amp * Math.sin(Math.PI * (t - t0) / d) ** 0.5 : 0), 0);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + 120 * goldK, sun.position.y, z + 140); };
  let goldK = 0;
  const D0 = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const cBase = { col: new THREE.Color(0xc89a62), colF: new THREE.Color(0xb3261e), beam: new THREE.Color(0xb98a55), beamF: new THREE.Color(0x2f6f8f),
    roof: new THREE.Color(0x8f8a80), roofF: new THREE.Color(0xe8ac2c), rib: new THREE.Color(0x77726a), ribF: new THREE.Color(0xc98d1c) };

  // ---------------- timeline ----------------
  on(t => {
    goldK = prog(t, T0(19) - 0.4, 1.6);
    setGolden(goldK);
    focusSun(t < T0(1) ? 0 : 0, t < T0(1) ? 360 : 40);
    const storm = prog(t, T0(12), 0.8) * (1 - prog(t, T0(18) - 0.2, 1.0));
    hemi.intensity = (1.5 - 0.5 * goldK) * (1 - 0.35 * storm);
    sun.intensity = 2.6 * (1 - 0.6 * storm);

    // quake: shake the world
    const q = quakeEnv(t);
    Wd.position.set(q * (Math.sin(t * 43) * 0.6 + Math.sin(t * 29) * 0.4), q * 0.25 * Math.sin(t * 37), q * (Math.sin(t * 31 + 1) * 0.6 + Math.sin(t * 23) * 0.4));
    walkersSt.forEach((p, n) => (p.position.y = 0.3 + (q > 0.05 ? Math.abs(Math.sin(t * 15 + n)) * 0.25 : 0)));

    // S0 labels
    vis(lblBeijing, t, 0.3, T0(0) + 2.2); if (lblBeijing.visible) pop(lblBeijing, t, 0.3);
    vis(lblQuake, t, T0(0) + 2.3, T0(1)); if (lblQuake.visible) pop(lblQuake, t, T0(0) + 2.3);

    // S1-S4 naive frame: rise, nails, wobble, collapse
    const nOn = t >= T0(1) && t < T0(5);
    naive.visible = nOn; holes.forEach(h => (h.visible = nOn));
    const collapseT = T0(3) + 2.0;
    nPosts.forEach((g, n) => {
      const k = prog(t, T0(1) + 0.1 + g.userData.d * 0.8, 0.5, ease.back);
      const fall = prog(t, collapseT + g.userData.d * 0.5, 0.9, ease.in);
      g.scale.set(1, Math.max(0.01, k), 1);
      g.rotation.set(g.userData.ax * 1.3 * fall + (t > T0(2) && t < collapseT ? Math.sin(t * 17 + n) * 0.04 : 0), 0, g.userData.az * 1.3 * fall);
    });
    nBeams.forEach((b, n) => {
      const k = prog(t, T0(1) + 1.2 + b.userData.d * 0.8, 0.5, ease.out);
      const fall = prog(t, collapseT + 0.2 + b.userData.d * 0.4, 0.8, ease.in);
      b.position.copy(b.userData.p0); b.position.y += (1 - k) * 12 - fall * (b.userData.p0.y - 0.5);
      b.visible = k > 0.01; b.rotation.set(b.userData.rx * fall, 0, b.userData.rz * fall);
    });
    nNails.forEach(nl => { const k = prog(t, T0(1) + 2.2 + nl.userData.d * 1.6, 0.25, ease.in); nl.visible = k > 0 && t < collapseT; nl.position.y = 9.5 + (1 - k) * 2.5; });
    vis(lblStiff, t, T0(1) + 2.0, T0(2)); if (lblStiff.visible) pop(lblStiff, t, T0(1) + 2.0);
    vis(lblSnap, t, collapseT, T0(4)); if (lblSnap.visible) pop(lblSnap, t, collapseT);
    flyNails.forEach(g => {
      const u = t - (T0(4) + 0.1 + g.userData.d); g.visible = u > 0 && t < T0(5);
      if (!g.visible) return;
      const { p, v, w } = g.userData; g.position.set(p.x + v.x * u, p.y + v.y * u - 9.8 * u * u * 0.5, p.z + v.z * u); g.rotation.set(w.x * u, w.y * u, w.z * u);
    });
    vis(lblNails, t, T0(4) + 0.3, T0(5)); if (lblNails.visible) pop(lblNails, t, T0(4) + 0.3);

    // S5+ the real hall: columns rise, beams slide in and lock
    const hOn = t >= T0(5);
    hall.visible = hOn;
    const terK = prog(t, T0(13) + 0.2, 2.4, ease.inOut);
    hall.position.y = TER.h * terK;
    cols.forEach(c => {
      const k = prog(t, T0(5) + ((c.userData.i + c.userData.j * 2) % 9) * 0.07, 0.4, ease.out);
      c.scale.set(1, Math.max(0.01, k), 1);
    });
    beams.forEach(b => {
      const t0 = b.userData.hero ? T0(5) + 1.3 : T0(5) + 0.5 + b.userData.d * 1.8;
      const k = prog(t, t0, b.userData.hero ? 1.1 : 0.5, b.userData.hero ? ease.inOut : ease.out);
      b.visible = t >= t0; b.position.copy(b.userData.p0);
      if (b.userData.ax === 'x') b.position.x += (1 - k) * (b.userData.hero ? 5 : 6); else b.position.z += (1 - k) * 6;
    });
    vis(lblJoint, t, T0(5) + 2.3, T0(6)); if (lblJoint.visible) pop(lblJoint, t, T0(5) + 2.3);
    mortise.visible = t > T0(5) + 0.8 && t < T0(5) + 2.5;

    // S6-S7: hero column lifts off its stone, sits back down; then the quake rocks it
    const lift = t >= T0(6) && t < T0(7) + 1.2 ? Math.sin(Math.PI * clamp((t - T0(6)) / (T0(7) + 1.2 - T0(6)))) * 1.6 : 0;
    const swayOn = q > 0 && t >= T0(5);
    const sway = swayOn ? q * 0.9 * Math.sin(t * 8.5) : 0, slide = swayOn ? q * 0.6 * Math.sin(t * 6.2 + 1) : 0;
    cols.forEach(c => { c.position.x = c.userData.x + slide; c.rotation.z = -Math.atan2(sway, HALL.colH); c.position.y = HALL.baseH + (c === heroCol ? lift : 0); });
    mortise.position.x = hx + 0.55 + slide;
    top.position.x = slide + sway; top.position.y = 0;
    vis(lblLoose, t, T0(7) + 0.4, T0(7) + 2.4); if (lblLoose.visible) pop(lblLoose, t, T0(7) + 0.4);

    // S8-S10 roof hovers, brackets pop in, roof lands
    const roofOn = t >= T0(8);
    roofG.visible = roofOn;
    const land = prog(t, T1(10) - 1.0, 0.8, ease.in);
    roofG.position.y = roofOn ? (1 - land) * 18 + (t < T1(10) - 1.0 ? Math.sin(t * 2.2) * 0.6 : 0) : 0;
    roofG.scale.setScalar(roofOn ? Math.max(0.01, prog(t, T0(8), 0.5, ease.back)) : 0.01);
    vis(lblRoof, t, T0(8) + 0.5, T0(9)); if (lblRoof.visible) pop(lblRoof, t, T0(8) + 0.5);
    const brFn = (lo) => (s) => {
      const t0 = T0(10) + 0.15 + (s.side === 'S' ? s.u : s.side === 'N' ? 1 - s.u : s.side === 'E' ? 1 : 0) * 2.4 + (lo ? 0 : 0.3);
      const popK = t < t0 ? 0 : prog(t, t0, 0.35, ease.back);
      const flex = t >= T0(11) - 0.1 && t < T1(11) + 0.3 ? q : q * 0.5;
      return { pop: popK, shear: flex * 0.35 * Math.sin(t * 9 + s.u * 4), squeeze: flex * 0.18 * (0.5 + 0.5 * Math.sin(t * 13 + s.u * 6)) };
    };
    lowBr.update(brFn(true)); upBr.update(brFn(false));
    lbl650.position.x = lerp(-30, 26, clamp((t - T0(9)) / (T0(11) - T0(9)))) - 3;
    vis(lbl650, t, t650 - 0.05, T0(11)); if (lbl650.visible) pop(lbl650, t, t650 - 0.05);
    vis(lblAbs, t, T0(11) + 0.5, T0(12) - 0.7); if (lblAbs.visible) pop(lblAbs, t, T0(11) + 0.5);

    // S12 storm
    const rainK = t < T0(12) ? 0 : t < T0(17) ? 1 : t < T0(17) + 2.3 ? 0.12 : t < T0(18) ? 1 : 1 - prog(t, T0(18) - 0.2, 0.9);
    rain.visible = rainK > 0.01;
    if (rain.visible) {
      const n = Math.floor(NR * rainK); rain.count = n;
      for (let i = 0; i < n; i++) { const [x, ph, z] = rainP[i]; D0.position.set(x, 60 - (((t * 32 + ph * 60) % 60) + 60) % 60, z); D0.rotation.set(0.12, 0, 0); D0.scale.set(1, 1, 1); D0.updateMatrix(); rain.setMatrixAt(i, D0.matrix); }
      rain.instanceMatrix.needsUpdate = true;
    }
    clouds.forEach((c, n) => { c.visible = storm > 0.02 && !(t >= T0(16) && t < T0(17)); c.position.set(c.userData.x + t * 3, c.userData.y + (1 - storm) * 60, c.userData.z); });
    const pk = prog(t, T0(12) + 0.4, D(12), ease.out) * (1 - prog(t, T0(13), 1.0));
    puddle.visible = pk > 0.01; puddle.scale.set(Math.max(0.01, 46 * pk), Math.max(0.01, 34 * pk), 1);

    // S13 terrace rises under the hall
    ter.visible = terK > 0.005; ter.scale.y = Math.max(0.005, terK);
    const dimOn = t >= T0(13) + 0.6 && t < T0(14);
    dimRod.visible = dimOn; dimCaps.forEach(c => (c.visible = dimOn)); if (dimOn) kit.growRod(dimRod, terK);
    dimCaps[1].position.y = 7.75 * terK;
    vis(lbl8, t, T0(13) + 1.6, T0(14)); if (lbl8.visible) pop(lbl8, t, T0(13) + 1.6);

    // people
    workers.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(13); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -55 + ((((x0 + 55) + t * (n % 2 ? 1.6 : -1.3)) % 110) + 110) % 110; p.position.y = q > 0.05 ? Math.abs(Math.sin(t * 14 + n)) * 0.3 : 0; });
    tourists.forEach((p, n) => { p.visible = t >= T0(14); const z0 = p.userData.z0 ?? (p.userData.z0 = p.position.z); p.position.z = 52 + ((((z0 - 52) + t * (n % 2 ? 1.2 : -1.0)) % 133) + 133) % 133; p.position.y = q > 0.05 ? Math.abs(Math.sin(t * 14 + n)) * 0.3 : 0; });

    // S15-S17 dragon spouts
    const spoutAll = t >= T0(15) + 0.3 && t < T0(17) ? prog(t, T0(15) + 0.3, 0.6) : t >= T0(17) + 2.3 && t < T0(18) ? 1 : 0;
    const gusSpout = t >= T0(17) + 2.3 && t < T0(18) + 0.5 ? 1.4 : 0;
    jets.visible = (spoutAll > 0 || gusSpout > 0) && ter.visible;
    if (jets.visible) {
      dragons.forEach((g, i) => {
        const k = i === gusIdx ? Math.max(gusSpout, spoutAll) : spoutAll;
        for (let j = 0; j < NJ; j++) {
          if (k <= 0) { jets.setMatrixAt(i * NJ + j, ZERO); continue; }
          const s = ((t * 1.5 + (i * 0.37) % 1 + j / NJ) % 1), reach = (i === gusIdx ? 3.6 : 2.6) * k;
          D0.position.set(g.x + g.nx * (1.1 + s * reach), g.y - 0.1 - s * s * th * 0.95, g.z + g.nz * (1.1 + s * reach));
          D0.rotation.set(0, g.r, 0); D0.scale.setScalar(Math.min(1, k) * (1 - s * 0.3)); D0.updateMatrix(); jets.setMatrixAt(i * NJ + j, D0.matrix);
        }
      });
      jets.instanceMatrix.needsUpdate = true;
    }
    lbl1142.position.x = lerp(-46, -2, clamp((t - T0(14)) / (T0(16) - T0(14)))) + 3;
    vis(lbl1142, t, t1142 - 0.05, T0(16)); if (lbl1142.visible) pop(lbl1142, t, t1142 - 0.05);

    // S16 courtyard runoff + river
    const runOn = t >= T0(16) && t < T0(17);
    streaks.visible = runOn; rivS.visible = runOn;
    if (runOn) {
      streakP.forEach(([x, ph], i) => { const z = 50 + ((t * 16 + ph * 140) % 140); D0.position.set(x, 0.1, z); D0.rotation.set(0, 0, 0); D0.scale.set(1, 1, 1); D0.updateMatrix(); streaks.setMatrixAt(i, D0.matrix); });
      streaks.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < NRV; i++) { const [p, a] = alongRiver(((t * 0.09 + i / NRV) % 1)); D0.position.copy(p).setY(0.2); D0.rotation.set(0, a, 0); D0.updateMatrix(); rivS.setMatrixAt(i, D0.matrix); }
      rivS.instanceMatrix.needsUpdate = true;
    }
    vis(lblSouth, t, T0(16) + 0.4, T0(17)); if (lblSouth.visible) pop(lblSouth, t, T0(16) + 0.4);
    vis(lblMoat, t, T0(16) + 2.4, T0(17)); if (lblMoat.visible) pop(lblMoat, t, T0(16) + 2.4);

    // finale paint job: red columns, blue-green beams, golden roof, guardians, walls
    const paint = prog(t, T0(18) + 0.2, 1.4);
    colM.color.lerpColors(cBase.col, cBase.colF, paint); wallTanM.color.lerpColors(cBase.col, cBase.colF, paint);
    beamM.color.lerpColors(cBase.beam, cBase.beamF, paint);
    roofM.color.lerpColors(cBase.roof, cBase.roofF, paint); ribM.color.lerpColors(cBase.rib, cBase.ribF, paint);
    const wk = prog(t, T0(18) + 0.3, 1.0, ease.out);
    walls.visible = wk > 0.01; walls.scale.set(1, Math.max(0.01, wk), 1);
    figs.forEach((f, i) => {
      const t0 = T0(18) + 0.6 + f.k * 0.12; const k = t < t0 ? 0 : prog(t, t0, 0.35, ease.back);
      if (k <= 0) { figMesh.setMatrixAt(i, ZERO); return; }
      D0.position.copy(f.p); D0.rotation.set(0, 0, 0); D0.scale.setScalar(k * f.s); D0.updateMatrix(); figMesh.setMatrixAt(i, D0.matrix);
    });
    figMesh.instanceMatrix.needsUpdate = true;
    const fc = roofPoint(roofO, -0.5, 0.12, 0.5).add(V3(0, HALL.roofY + TER.h, 0));
    lblFig.position.set(fc.x + 2, fc.y + 3.2, fc.z + 1);
    vis(lblFig, t, t10 - 0.1, t200 - 0.4); if (lblFig.visible) pop(lblFig, t, t10 - 0.1);
    vis(lbl200, t, t200, T0(19)); if (lbl200.visible) pop(lbl200, t, t200);

    // titles
    vis(title, t, T0(19) + 0.6, T0(20)); if (title.visible) pop(title, t, T0(19) + 0.6);
    vis(sub, t, T0(19) + 1.1, T0(20)); if (sub.visible) pop(sub, t, T0(19) + 1.1);

    // Gus: fly-by (S2), nap + blast (S17), ridge (S20)
    let gOn = false;
    if (t >= T0(2) - 0.2 && t < T0(3) + 1.0) {
      gOn = true; const k = prog(t, T0(2) - 0.2, D(2) + 1.2, ease.linear);
      gus.position.set(lerp(-30, 34, k), 12 + Math.sin(k * 6) * 1.2, lerp(26, 14, k)); gus.rotation.set(0, 0.2, 0); gus.userData.flap(t, true);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17), 1.0, ease.out), blast = t - (T0(17) + 2.35);
      if (blast < 0) {
        gus.position.set(gD.x + lerp(-6, 0, k), gD.y + 0.3 + lerp(6, 0, k) + TER.h * 0, gD.z + 0.35 + lerp(5, 0, k));
        gus.rotation.set(0, -Math.PI / 2 + 0.5, 0); gus.userData.flap(t, k < 0.98);
        if (k >= 0.98) gus.position.y += Math.sin(t * 3) * 0.04;
      } else {
        gus.position.set(gD.x + blast * 1.6, gD.y + 0.3 + blast * 5.5 - 4.9 * blast * blast * 0.8, gD.z + 0.35 + blast * 3.2);
        gus.rotation.set(blast * 7, -Math.PI / 2 + 0.5, blast * 3); gus.userData.flap(t, true);
      }
    } else if (t >= T0(20) - 0.2) {
      gOn = true; const k = prog(t, T0(20) - 0.2, 1.3, ease.out);
      gus.position.set(lerp(18, -10, k), TER.h + ridgeY + 0.4 + lerp(10, 0, k), lerp(14, 0, k)); gus.rotation.set(0, -Math.PI / 2 + 0.2 + (k > 0.98 ? Math.sin(t * 2.5) * 0.25 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn; gus.scale.setScalar(t >= T0(20) - 0.2 ? 1.6 : 1.0);
    zzz.position.set(gD.x + 0.5, gD.y + 2.1, gD.z + 0.8); vis(zzz, t, T0(17) + 1.1, T0(17) + 2.35); if (zzz.visible) pop(zzz, t, T0(17) + 1.1);
    brr.position.set(gD.x + 2.2, gD.y + 3.4, gD.z + 2.2); vis(brr, t, T0(17) + 2.8, T0(18)); if (brr.visible) pop(brr, t, T0(17) + 2.8);
    next.position.set(-10 + 0.8, TER.h + ridgeY + 3.4, 0.6); vis(next, t, T0(20) + 1.2, 1e9); if (next.visible) pop(next, t, T0(20) + 1.2);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const H8 = TER.h, gx = gD.x, gy = gD.y, gz = gD.z;
  dir.add({ t0: 0, from: { pos: [-175, 3.5, 415], look: [-130, 5, 372] }, to: { pos: [-55, 10, 416], look: [-5, 14, 330] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-48, 6, 62], look: [0, 5, 0] }, to: { pos: [-26, 13, 42], look: [0, 6, 0] } })
    .add({ t0: T0(2), from: { pos: [36, 5, 38], look: [0, 5, 0] }, to: { pos: [24, 9, 27], look: [0, 4, 0] }, drift: 0.3 })
    .add({ t0: T0(4), from: { pos: [14, 2.5, 20], look: [0, 3, 0] }, to: { pos: [8, 6.5, 15], look: [0, 6, 0] }, drift: 0.4 })
    .add({ t0: T0(5), from: { pos: [hx - 11, 6.5, hz + 13], look: [hx + 1, 10.5, hz] }, to: { pos: [hx - 5, 9.5, hz + 8], look: [hx + 1.5, 11, hz] }, push: 0.06 })
    .add({ t0: T0(6), from: { pos: [hx - 7, 2.6, hz + 9], look: [hx, 1.4, hz] }, to: { pos: [hx - 2.5, 1.8, hz + 5], look: [hx, 1.6, hz] }, push: 0.04, drift: 0.3 })
    .add({ t0: T0(8), from: { pos: [85, 22, 92], look: [0, 18, 0] }, to: { pos: [52, 30, 66], look: [0, 22, 0] } })
    .add({ t0: T0(9), from: { pos: [-40, 8.5, 32], look: [-30, 12, hz] }, to: { pos: [16, 9.5, 31], look: [26, 13, hz] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(11), from: { pos: [12, 6.5, 36], look: [0, 13, hz] }, to: { pos: [-8, 7.5, 33], look: [-4, 13.5, hz] }, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [34, 1.8, 42], look: [10, 3, hz] }, to: { pos: [14, 2.6, 32], look: [0, 4, hz] }, drift: 0.25 })
    .add({ t0: T0(13), from: { pos: [-118, 20, 126], look: [0, 10, 10] }, to: { pos: [-86, 14, 98], look: [-6, 12, 10] } })
    .add({ t0: T0(14), from: { pos: [-62, 3.6, TER.z + 56], look: [-46, 2.6, TER.z + 47] }, to: { pos: [-14, 5.5, TER.z + 58], look: [-2, 4, TER.z + 46] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 120], radius: 200, radius2: 175, height: 150, height2: 125, a0: -0.55, a1: 0.05, lookY: 0 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [gx + 8, gy + 3.4, gz + 11], look: [gx + 0.5, gy + 1.8, gz + 0.8] }, to: { pos: [gx + 5.5, gy + 2.8, gz + 8], look: [gx + 1.2, gy + 2.3, gz + 1.5] }, push: 0, drift: 0.25 })
    .add({ t0: T0(18), from: { pos: [-46, 37, 34], look: [-30, 31, 18] }, to: { pos: [-110, 34, 120], look: [0, 20, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [58, 12, 118], look: [0, 24, 0] }, to: { pos: [26, 26, 80], look: [0, 32, 0] }, drift: 0.3 })
    .add({ t0: T0(20), from: { pos: [-1, H8 + ridgeY + 4, 8], look: [-10, H8 + ridgeY + 1.6, 0] }, to: { pos: [-17, H8 + ridgeY + 3.5, 7], look: [-10, H8 + ridgeY + 1.8, 0] }, push: 0, drift: 0.2 });
  dir.punch([T0(2), collapseTime(), T0(4) + 0.3, T0(6), T0(9), t650, t1142, at(/^eight/i), T0(14), t10, t200, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  function collapseTime() { return T0(3) + 2.0; }

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.3, T0(0) + 2.3, T0(1) + 2.0, T0(4) + 0.3, T0(5) + 2.3, T0(7) + 0.4, T0(8) + 0.5, t650, T0(11) + 0.5, T0(13) + 1.6, t1142, T0(16) + 0.4, T0(16) + 2.4, T0(17) + 1.1, T0(17) + 2.8, t10, t200, T0(19) + 0.6, T0(20) + 1.2].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 2.4, type: 'thud' }, { t: T0(5) + 2.4, type: 'ding' }, { t: T0(7) + 0.7, type: 'thud' }, { t: T1(10) - 0.2, type: 'thud' }, { t: T0(13) + 2.6, type: 'ding' }, { t: T0(17) + 2.35, type: 'whoosh' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity: close shots must not be blocked
  hall.position.y = TER.h; ter.scale.y = 1; scene.updateMatrixWorld(true);
  const occ = []; [hall, ter].forEach(o => o.traverse(x => x.isMesh && !x.isInstancedMesh && occ.push(x)));
  [[[gx + 7, gy + 3.2, gz + 10], [gx, gy + 0.8, gz + 0.5], 'S17'], [[-46, 37, 34], [-30, 31, 18], 'S18'], [[-1, H8 + ridgeY + 4, 8], [-10, H8 + ridgeY + 1.2, 0], 'S20']]
    .forEach(([a, b, n]) => { if (!kit.isClear(occ, a, b, 0.5)) console.error('blocked shot', n); });
  hall.position.y = 0;
  console.error(`forbidden-city: ${dragons.length} dragon spouts, ${lowSets.length + upSets.length} bracket sets, gus spout x=${gusD.x.toFixed(1)}`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
