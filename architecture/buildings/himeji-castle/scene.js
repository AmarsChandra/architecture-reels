// Himeji Castle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): keep at the origin, long side along x (east = +x), south = +z. Stone base 15 m, keep tiers above.
// The maze of walled paths and gates lies south of the keep (+z). Hook road runs along x far to the south.
import { instBoxes, withFollow, hudPlace, aimAt, along, polyLen, stoneTexture, tileTexture, signTexture, fanBaseGeo, fanAt, frustumGeo, triGeo, soldier } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;   // logs Gus's projected box in the final shot (stills only)
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // ---------------- key word times ----------------
  const wQuakes0 = wAt(/quake/i, 0, 1.6), wArmies = wAt(/armies/i, 0, 2.9), wCent = wAt(/centur/i, 0, 3.5);
  const wTall = wAt(/tall/i, 1, 1.5);
  const wQuake2 = wAt(/quake/i, 2, 1.6), wLoose = wAt(/loose/i, 2, 2.4), wStroll = wAt(/stroll/i, 2, 3.3);
  const wStone = wAt(/stone/i, 3, 1.5), w15 = wAt(/15|fifteen/i, 3, 2.4), wFan = wAt(/fan/i, 3, 3.9);
  const wSteep = wAt(/steep/i, 4, 0.9), wRides = wAt(/rides/i, 4, 2.0), wClimbers = wAt(/climbers/i, 4, 3.3);
  const w46 = wAt(/46|forty/i, 5, 1.4), wSways = wAt(/sways/i, 5, 3.1);
  const wPillars = wAt(/pillars/i, 6, 1.8), w25 = wAt(/25|twenty/i, 6, 2.0), wEvery = wAt(/every/i, 6, 3.8);
  const wLock = wAt(/lock/i, 7, 0.5), wFresh = wAt(/fresh/i, 7, 2.1);
  const wBurns = wAt(/burns/i, 8, 0.3), wArrow = wAt(/arrow/i, 8, 1.8), wSiege = wAt(/siege/i, 8, 2.8);
  const wPlaster = wAt(/plaster/i, 9, 1.6), wFire9 = wAt(/fire/i, 9, 2.7);
  const wHeron = wAt(/heron/i, 10, 2.6);
  const wTwists = wAt(/twists/i, 11, 1.6), wBack = wAt(/back/i, 11, 2.3), wLost = wAt(/lost/i, 11, 3.6);
  const w997 = wAt(/997|nine/i, 12, 1.0), wDown = wAt(/down/i, 12, 3.8);
  const wSold = wAt(/sold/i, 13, 1.4), w23 = wAt(/23|twenty/i, 13, 3.1);
  const wBuyer = wAt(/buyer/i, 14, 0.1), wDemol = wAt(/demolition/i, 14, 1.5), wStays = wAt(/stays/i, 14, 3.2);
  const wMakeover = wAt(/makeover/i, 15, 2.0), w75 = wAt(/75|seventy/i, 15, 2.8);
  const wCourt = wAt(/courting/i, 16, 1.8), wFish = wAt(/fish/i, 16, 2.3), wNever = wAt(/never/i, 16, 3.0);
  const wWorld = wAt(/world/i, 17, 0.6);

  // ---------------- palette ----------------
  const C = { wood: 0x6b4529, woodD: 0x4a2f1c, plaster: 0xf4f2ec, roof: 0x5b636e, stone: 0x9a958c, grass: 0x95bf6e, gravel: 0xe3d8c0, paddy: 0x7fb85c, water: 0x7fb7cf };

  // ---------------- ground, hills, fields ----------------
  kit.plane(scene, [3000, 3000], C.grass, [0, -0.02, 0]);
  const yard = new THREE.Mesh(new THREE.CircleGeometry(150, 48), kit.mat(C.gravel)); yard.rotation.x = -Math.PI / 2; yard.position.y = 0.01; yard.receiveShadow = true; scene.add(yard);
  const hillMat = kit.mat(0x7f9f6a, { roughness: 1 }), rH = rng(9);
  for (let k = 0; k < 26; k++) {
    const a = -Math.PI * 0.95 + k * 0.25, R = 520 + rH() * 160, h = 70 + rH() * 90;
    const m = new THREE.Mesh(new THREE.ConeGeometry(110 + rH() * 70, h, 7), hillMat); m.position.set(Math.sin(a) * R, h / 2 - 4, -Math.cos(a) * R * 0.9); m.rotation.y = rH() * 3; scene.add(m);
  }
  // rice paddies along the hook road (z ~ 300) + scattered paddies around
  const RZ = 300;
  const paddies = [], rP = rng(4);
  for (let x = -260; x < 260; x += 14) for (const side of [-1, 1]) for (let r = 0; r < 4; r++) {
    const z = RZ + side * (9 + r * 13);
    paddies.push({ p: [x + rP() * 1.5, 0.08, z], s: [12, 0.16, 11], c: rP() < 0.5 ? 0x86c063 : 0x9ccc6a });
  }
  instBoxes(scene, kit.mat(0xffffff), paddies, false);
  // paddy dykes + fence posts right beside the road (close detail for the hook)
  const posts = []; for (let x = -260; x < 260; x += 3.2) for (const s of [-1, 1]) posts.push({ p: [x, 0.55, RZ + s * 4.6], s: [0.16, 1.1, 0.16] });
  instBoxes(scene, kit.mat(0x7a5634), posts);
  const rails = []; for (const s of [-1, 1]) for (const y of [0.55, 0.95]) rails.push({ p: [0, y, RZ + s * 4.6], s: [520, 0.07, 0.07] });
  instBoxes(scene, kit.mat(0x8a6440), rails, false);
  kit.box(scene, [520, 0.06, 7], 0xcdb995, [0, 0, RZ]);
  // farmhouses along the road
  const rF = rng(31);
  for (let k = 0; k < 18; k++) {
    const x = -240 + k * 28 + rF() * 8, z = RZ + (k % 2 ? 1 : -1) * (62 + rF() * 20);
    kit.box(scene, [8, 3, 6], 0xe6dcc6, [x, 0, z]);
    const rf = new THREE.Mesh(frustumGeo(5, 4, 3, 0.3, 2.6), kit.mat(0x6d665a)); rf.position.set(x, 3, z); rf.castShadow = true; scene.add(rf);
  }
  const rT = rng(5);
  for (let k = 0; k < 120; k++) {
    const a = rT() * Math.PI * 2, R = 60 + rT() * 110; const x = Math.sin(a) * R, z = Math.cos(a) * R;
    if (z > 22 && z < 140 && Math.abs(x) < 52) continue;  // keep the maze clear
    kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.4);
  }

  // ---------------- the modern town (only from "Today") ----------------
  const town = new THREE.Group(); scene.add(town); town.visible = false;
  kit.city(town, [-420, 170, 420, 420], { seed: 12, minH: 6, maxH: 34, cell: 22, fill: 0.75 });
  kit.city(town, [-420, -420, -170, 170], { seed: 13, minH: 6, maxH: 28, cell: 22, fill: 0.7 });
  kit.city(town, [170, -420, 420, 170], { seed: 14, minH: 6, maxH: 28, cell: 22, fill: 0.7 });
  kit.box(town, [900, 0.05, 12], 0x5e6166, [0, 0.03, 160]);
  const cars = []; for (let n = 0; n < 16; n++) cars.push({ c: kit.car(town, [0, 0, 0], style.PALETTE.cars[n % 7]), x0: n * 57, v: n % 2 ? 11 : -9, z: 160 + (n % 2 ? 3 : -3) });
  on(t => { if (!town.visible) return; cars.forEach(c => { const x = -450 + (((c.x0 + c.v * t) % 900) + 900) % 900; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; }); });
  const tourists = []; for (let n = 0; n < 40; n++) tourists.push(kit.person(town, [-30 + (n * 13.7) % 60, 0, 22 + (n * 7.3) % 9]));

  // ---------------- naive tower (S1-S2) ----------------
  const naive = new THREE.Group(); scene.add(naive); naive.visible = false;
  const naiveFloors = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(); g.position.y = i * 4.2; naive.add(g);
    const s = 12 - i * 0.9;
    kit.box(g, [s, 4.0, s], i % 2 ? 0x7a5232 : 0x6b4529, [0, 0, 0]);
    for (let k = -1; k <= 1; k++) for (const f of [1, -1]) kit.box(g, [1.2, 1.4, 0.2], 0x2a1c12, [k * s * 0.3, 1.5, f * (s / 2 + 0.05)]);
    kit.box(g, [s + 1.6, 0.35, s + 1.6], 0x3f3a35, [0, 4.0, 0]);
    naiveFloors.push(g);
  }
  kit.box(naive, [2.2, 2.8, 0.3], 0x2a1c12, [0, 0, 6.05]);   // door
  const naiveWorkers = []; for (let n = 0; n < 12; n++) { const w = soldier(kit, scene, [0, 0, 0], 0x8c7a5a, n, { hat: true }); kit.box(w.userData.body, [0.25, 0.25, 3.2], 0xb08a5a, [0.1, 1.75, 0]); naiveWorkers.push(w); }
  const strollers = []; for (let n = 0; n < 7; n++) strollers.push(soldier(kit, scene, [0, 0, 0], 0x7a2f2a, n * 1.3, { spear: true }));

  // ---------------- the stone base ----------------
  const BH = 15, BXb = 19, BZb = 17.5, BXt = 13.2, BZt = 11.7;   // fan curve: leans 5.8 m over 15 m, near-vertical at the top
  const stoneTex = stoneTexture();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xffffff, roughness: 0.95, flatShading: true });
  const base = new THREE.Mesh(fanBaseGeo(BXb, BZb, BXt, BZt, BH), stoneMat); base.castShadow = base.receiveShadow = true; scene.add(base);

  // ---------------- the keep: 5 roof tiers on the base ----------------
  const keepG = new THREE.Group(); keepG.position.y = BH; scene.add(keepG);
  const tiers = [{ w: 23, d: 20, h: 6 }, { w: 20, d: 17, h: 6.5 }, { w: 17, d: 14, h: 6 }, { w: 13, d: 11, h: 5.5 }, { w: 10, d: 8, h: 4.2 }];
  let yAcc = 0; tiers.forEach(T => { T.y0 = yAcc; yAcc += T.h; });
  const woodMat = kit.mat(C.wood, { unique: true, roughness: 0.9 });
  const plasterMat = kit.mat(C.plaster, { unique: true, roughness: 0.75 });
  const tileTex = tileTexture();
  const roofMat = new THREE.MeshStandardMaterial({ map: tileTex, color: 0xffffff, roughness: 0.7 });
  const eaveMat = kit.mat(0xf1efe8, { unique: true });
  const winMat = kit.mat(0x2a201a, { unique: true });
  const xrayMats = [woodMat, plasterMat, roofMat, eaveMat, winMat];
  xrayMats.forEach(m => (m.transparent = true));
  const tierG = [], plasterSkins = [], roofTops = [];
  const tri = triGeo();
  tiers.forEach((T, i) => {
    const g = new THREE.Group(); g.position.y = T.y0; keepG.add(g); tierG.push(g);
    kit.box(g, [T.w, T.h, T.d], 0, [0, 0, 0], { material: woodMat });
    const pg = new THREE.BoxGeometry(T.w + 0.08, T.h, T.d + 0.08); pg.translate(0, T.h / 2, 0);
    const skin = new THREE.Mesh(pg, plasterMat); skin.castShadow = skin.receiveShadow = true; skin.scale.y = 0.001; skin.visible = false; g.add(skin); plasterSkins.push(skin);
    // windows on the visible band of each face
    const wy = i === 0 ? T.h * 0.5 : T.h * 0.6;
    const nx = Math.max(2, Math.round(T.w / 3.4)), nz = Math.max(2, Math.round(T.d / 3.4));
    for (let k = 0; k < nx; k++) for (const f of [1, -1]) kit.box(g, [1.1, 1.3, 0.2], 0, [(k - (nx - 1) / 2) * (T.w / nx), wy, f * (T.d / 2 + 0.1)], { material: winMat });
    for (let k = 0; k < nz; k++) for (const f of [1, -1]) kit.box(g, [0.2, 1.3, 1.1], 0, [f * (T.w / 2 + 0.1), wy, (k - (nz - 1) / 2) * (T.d / nz)], { material: winMat });
    // roof over this tier
    const top = i === tiers.length - 1;
    const nxT = top ? { w: 6.4, d: 0.5 } : tiers[i + 1];
    const rh = top ? 3.4 : 2.3;
    const roof = new THREE.Mesh(frustumGeo(T.w / 2 + 1.9, T.d / 2 + 1.9, nxT.w / 2 + 0.1, nxT.d / 2 + 0.1, rh), roofMat);
    roof.position.y = T.h - 0.3; roof.castShadow = roof.receiveShadow = true; g.add(roof);
    kit.box(g, [T.w + 3.8, 0.35, T.d + 3.8], 0, [0, T.h - 0.55, 0], { material: eaveMat });
    roofTops.push({ y: T.y0 + T.h - 0.3, h: rh, bx: T.w / 2 + 1.9, bz: T.d / 2 + 1.9, tx: nxT.w / 2 + 0.1, tz: nxT.d / 2 + 0.1 });
    // triangular gables (chidori-hafu) on the long faces of the lower roofs
    if (i < 3) for (const f of [1, -1]) for (const ox of i === 1 ? [-T.w * 0.25, T.w * 0.25] : [0]) {
      const gb = new THREE.Group(); gb.position.set(ox, T.h + 0.1, f * (T.d / 2 + 0.6)); gb.rotation.y = f > 0 ? 0 : Math.PI; g.add(gb);
      const face = new THREE.Mesh(tri, eaveMat); face.scale.set(2.6, 2.1, 1); gb.add(face);
      for (const s of [1, -1]) { const p = kit.box(gb, [3.2, 0.25, 2.6], 0, [0, 0, 0], { material: roofMat, center: true }); p.position.set(s * 1.25, 1.05, -0.9); p.rotation.z = -s * 0.68; }
    }
    if (top) kit.box(g, [6.6, 0.6, 0.7], 0, [0, T.h - 0.3 + rh - 0.05, 0], { material: roofMat });
  });
  const KEEP_TOP = tiers[4].y0 + tiers[4].h - 0.3 + 3.4 + 0.55;   // local y of the ridge top (~31.5 m)
  const RIDGE_Y = BH + KEEP_TOP;                                  // world (~46.5 m)

  // shachihoko: clay fish on each ridge end, heads outward, tails curling up
  const fishMat = kit.mat(0x4b515b, { roughness: 0.6 });
  const fishes = [];
  for (const s of [1, -1]) {
    const f = new THREE.Group(); f.position.set(s * 2.9, KEEP_TOP - 0.05, 0); f.scale.setScalar(0.62); f.rotation.y = s > 0 ? 0 : Math.PI; keepG.add(f);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), fishMat); head.scale.set(1.2, 0.9, 0.85); head.position.set(0.35, 0.4, 0); f.add(head);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), fishMat); body.scale.set(0.9, 1.5, 0.8); body.position.set(0.05, 1.05, 0); f.add(body);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 6), fishMat); tail.position.set(-0.35, 1.85, 0); tail.rotation.z = 0.9; f.add(tail);
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 4), fishMat); fin.position.set(-0.3, 0.9, 0); fin.rotation.z = 2.2; f.add(fin);
    for (const e of [1, -1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), kit.mat(0xe8d9a0)); eye.position.set(0.68, 0.52, 0.27 * e); f.add(eye); }
    fishes.push(f);
  }

  // ---------------- the two great pillars + floor plates (x-ray) ----------------
  const pillarMat = kit.mat(0x9a6a3c, { unique: true }), newPillarMat = kit.mat(0xd9ad74, { unique: true, emissive: 0x6b4a20, emissiveIntensity: 0.3 });
  const mkPillar = (x, m) => { const g = new THREE.CylinderGeometry(0.5, 0.55, 25, 10); g.translate(0, 12.5, 0); const p = new THREE.Mesh(g, m); p.position.set(x, -3, 0); p.castShadow = true; keepG.add(p); return p; };
  const pE = mkPillar(3.6, pillarMat), pW = mkPillar(-3.6, pillarMat), pWnew = mkPillar(-3.6, newPillarMat);
  const plates = tiers.map(T => { const p = kit.box(keepG, [T.w - 1.2, 0.3, T.d - 1.2], 0x8a6a48, [0, T.y0 + 0.2, 0]); p.visible = false; return p; });
  const beams = []; tiers.forEach(T => { for (const x of [3.6, -3.6]) { const b = kit.box(keepG, [0.5, 0.5, T.d - 1.4], 0xb07a40, [x, T.y0 + 0.6, 0], { unique: true, emissive: 0xff9a30, emissiveIntensity: 0 }); b.visible = false; beams.push(b); } });

  // ---------------- maze of walled paths and gates (south) ----------------
  const maze = new THREE.Group(); scene.add(maze); maze.visible = false;
  const PATH = [[40, 0, 132], [40, 0, 100], [-40, 0, 100], [-40, 0, 75], [30, 0, 75], [30, 0, 55], [-25, 0, 55], [-25, 0, 35], [10, 0, 35], [10, 0, 22]];
  const wallMat = kit.mat(C.plaster, { roughness: 0.8 }), capMat = kit.mat(0x4e5560), plinthMat = new THREE.MeshStandardMaterial({ map: stoneTex, color: 0xffffff, roughness: 0.95 });
  const WALL_H = 3.2, HALF = 4;
  const wallSegs = [];
  for (let i = 1; i < PATH.length; i++) {
    const a = PATH[i - 1], b = PATH[i], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
    for (const s of [1, -1]) {
      const cx = (a[0] + b[0]) / 2 + nx * HALF * s, cz = (a[2] + b[2]) / 2 + nz * HALF * s, len = L + HALF * 2;
      const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = -Math.atan2(dz, dx); maze.add(g);
      kit.box(g, [len, 1.0, 1.4], 0, [0, 0, 0], { material: plinthMat });
      kit.box(g, [len, WALL_H - 1.0, 1.0], 0, [0, 1.0, 0], { material: wallMat });
      kit.box(g, [len + 0.2, 0.35, 1.5], 0, [0, WALL_H, 0], { material: capMat });
      wallSegs.push({ g, i, s, cx, cz, len, ang: Math.atan2(dz, dx) });
    }
  }
  // gatehouses straddling the path a few metres after the corners
  const gates = [];
  [1, 3, 5, 7].forEach(k => {
    const a = PATH[k], b = PATH[k + 1], dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
    const g = new THREE.Group(); g.position.set(a[0] + ux * 9, 0, a[2] + uz * 9); g.rotation.y = -Math.atan2(dz, dx) + Math.PI / 2; maze.add(g);
    for (const s of [1, -1]) kit.box(g, [1.2, 4.2, 1.6], 0x3b2a1e, [s * 3.6, 0, 0]);
    kit.box(g, [9.6, 1.6, 2.2], 0, [0, 4.2, 0], { material: wallMat });
    const r = new THREE.Mesh(frustumGeo(5.6, 2.4, 3.6, 0.3, 1.6), roofMat); r.position.y = 5.8; r.castShadow = true; g.add(r);
    gates.push(g);
  });
  const PLEN = polyLen(PATH);
  const glowMat = kit.mat(0xffd34a, { unique: true, emissive: 0xffb000, emissiveIntensity: 0.9 });
  const glow = []; for (let i = 1; i < PATH.length; i++) { const a = PATH[i - 1], b = PATH[i]; glow.push(kit.rod(scene, [a[0], 0.45, a[2]], [b[0], 0.45, b[2]], 0.55, 0, { material: glowMat })); }
  glow.forEach(g => (g.visible = false));
  const glowStart = glow.map((g, i) => polyLen(PATH.slice(0, i + 1)) / PLEN);
  const invaders = []; for (let n = 0; n < 12; n++) invaders.push(soldier(kit, scene, [0, 0, 0], 0x7a2f2a, n * 0.9, { spear: n % 2 === 0, banner: n % 4 === 1 ? 0xd9b13a : null }));

  // loopholes on the north wall of the first long passage (segment PATH[1]-PATH[2], wall at z = 96, face z = 96.5)
  const LZ = 100 - HALF + 0.52;
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x15110e, side: THREE.DoubleSide });
  const holes = [], barrels = [];
  const circ = new THREE.CircleGeometry(0.28, 14), sq = new THREE.PlaneGeometry(0.5, 0.5);
  for (let k = 0; k < 56; k++) {
    const x = 36 - k * 1.15, kind = k % 3, y = k % 2 ? 1.75 : 2.35;
    const m = new THREE.Mesh(kind === 0 ? tri : kind === 1 ? sq : circ, holeMat);
    if (kind === 0) { m.scale.set(0.32, 0.5, 1); m.position.set(x, y - 0.22, LZ); } else m.position.set(x, y, LZ);
    m.visible = false; maze.add(m); holes.push({ m, x });
    if (k % 3 === 1) {
      const bar = kit.rod(maze, [0, 0, 0], [0, 0, 1.3], 0.06, 0x262626); bar.position.set(x, y, LZ - 0.6);
      bar.userData.down = k % 2 === 1; bar.visible = false; barrels.push({ bar, x, y });
    }
  }

  // ---------------- arrows + flames (S8-S9) ----------------
  const archers = []; for (let n = 0; n < 9; n++) archers.push(soldier(kit, scene, [-14 + n * 3.2, 0, 66 + (n % 2) * 2], 0x7a2f2a, n, { hat: true }));
  const fireMat = new THREE.MeshBasicMaterial({ color: 0xff8a2a }), fireCore = new THREE.MeshBasicMaterial({ color: 0xffe07a });
  const arrows = [], flames = [];
  const tgtList = [[-6, 0], [5, 0], [-2, 1], [7, 1], [-8, 1], [2, 2], [-4, 2], [6, 0], [0, 3], [-3, 0], [4, 1], [1, 2]];
  tgtList.forEach(([x, ti], n) => {
    const T = tiers[ti], tz = T.d / 2 + 0.15, ty = BH + T.y0 + (ti === 0 ? 2.5 : T.h * 0.45);
    const a = new THREE.Group(); scene.add(a);
    kit.box(a, [2.6, 0.12, 0.12], 0x3a2a1a, [0, 0, 0], { center: true });
    const fb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 0), fireMat); fb.position.x = 1.3; a.add(fb);
    const fc = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), fireCore); fc.position.x = 1.5; a.add(fc);
    a.visible = false;
    const src = archers[n % archers.length].position;
    arrows.push({ a, from: [src.x, 1.8, src.z], to: [x, ty, tz], t0: wArrow - 1.0 + n * 0.16, ti });
    const fl = new THREE.Group(); fl.position.set(x, ty - 0.4, tz + 0.1); scene.add(fl); fl.visible = false;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 6), fireMat); c1.position.y = 0.8; fl.add(c1);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 6), fireCore); c2.position.y = 0.55; c2.position.z = 0.15; fl.add(c2);
    flames.push({ fl, ti, n });
  });

  // ---------------- white heron (S10) ----------------
  const heron = new THREE.Group(); scene.add(heron); heron.visible = false;
  { const wm = kit.mat(0xffffff);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10), wm); b.scale.set(1.6, 0.7, 0.7); heron.add(b);
    const n = kit.rod(heron, [0.6, 0.1, 0], [1.5, 0.35, 0], 0.12, 0xffffff); n.castShadow = true;
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), wm); h.position.set(1.6, 0.4, 0); heron.add(h);
    const bk = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.6, 6), kit.mat(0xf2b632)); bk.rotation.z = -Math.PI / 2; bk.position.set(2.0, 0.38, 0); heron.add(bk);
    kit.rod(heron, [-0.6, -0.1, 0.1], [-1.9, -0.2, 0.1], 0.04, 0x2a2a2a); kit.rod(heron, [-0.6, -0.1, -0.1], [-1.9, -0.2, -0.1], 0.04, 0x2a2a2a);
    heron.userData.wings = [1, -1].map(s => { const p = new THREE.Group(); p.position.set(0.1, 0.15, 0.25 * s); heron.add(p); const w = kit.box(p, [1.3, 0.06, 2.6], 0xf7f7f4, [0, 0, 1.3 * s], { center: true }); p.userData.s = s; return p; });
    heron.scale.setScalar(2.2);
  }

  // ---------------- auction (S13-S14) ----------------
  const sale = new THREE.Group(); scene.add(sale); sale.visible = false;
  const SX = 0, SZ = 0; sale.position.set(31, 0, 5); sale.rotation.y = Math.PI / 2;
  kit.box(sale, [0.25, 2.6, 0.25], 0x5a3a22, [SX - 1.3, 0, SZ]); kit.box(sale, [0.25, 2.6, 0.25], 0x5a3a22, [SX + 1.3, 0, SZ]);
  const board = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.7, 0.12), [0, 1, 2, 3].map(() => kit.mat(0xd8c9a8)).concat([new THREE.MeshStandardMaterial({ map: signTexture(['FOR SALE']) }), kit.mat(0xd8c9a8)]));
  board.position.set(SX, 2.4, SZ + 0.15); board.castShadow = true; sale.add(board);
  const coinGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14), coinMat = kit.mat(0xe0b23a, { metalness: 0.4, roughness: 0.4 });
  const coins = []; for (let n = 0; n < 23; n++) { const c = new THREE.Mesh(coinGeo, coinMat); c.castShadow = true; sale.add(c); coins.push(c); }
  kit.box(sale, [1.4, 0.9, 0.9], 0x6b4a2c, [SX + 2.6, 0, SZ + 0.6]);   // little table for the coins
  const buyer = soldier(kit, scene, [0, 0, 0], 0x5b6b4a, 2, { hat: false }); buyer.visible = false;
  const cart = new THREE.Group(); scene.add(cart); cart.visible = false;
  kit.box(cart, [1.8, 0.5, 1.1], 0x7a5634, [0.9, 0.45, 0]); for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 12), kit.mat(0x3a2a1a)); w.rotation.x = Math.PI / 2; w.position.set(1.1, 0.4, s * 0.6); cart.add(w); }
  const costCoins = []; const COST_N = 60; for (let n = 0; n < COST_N; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.22, 16), coinMat); c.castShadow = true; c.visible = false; scene.add(c); costCoins.push(c); }

  // ---------------- scaffold + flying tiles (S15) ----------------
  const scaff = new THREE.Group(); keepG.add(scaff); scaff.visible = false;
  const scafMat = kit.mat(0xb89a6a);
  { const list = [];
    tiers.forEach((T, i) => {
      const hx = T.w / 2 + 2.6, hz = T.d / 2 + 2.6, y0 = T.y0, h = T.h + (i === 4 ? 4 : 0.5);
      for (let x = -hx; x <= hx + 0.01; x += 3) for (const z of [-hz, hz]) list.push({ p: [x, y0 + h / 2, z], s: [0.14, h, 0.14] });
      for (let z = -hz; z <= hz + 0.01; z += 3) for (const x of [-hx, hx]) list.push({ p: [x, y0 + h / 2, z], s: [0.14, h, 0.14] });
      for (let y = y0 + 1.5; y < y0 + h; y += 2) { for (const z of [-hz, hz]) list.push({ p: [0, y, z], s: [hx * 2, 0.12, 0.12] }); for (const x of [-hx, hx]) list.push({ p: [x, y, 0], s: [0.12, 0.12, hz * 2] }); }
    });
    instBoxes(scaff, scafMat, list, false);
  }
  const tileSpots = [];
  roofTops.forEach((R, ri) => {
    for (const face of ['s', 'n', 'e', 'w']) {
      const long = face === 's' || face === 'n';
      const nu = long ? Math.round(R.bx * 2 / 1.6) : Math.round(R.bz * 2 / 1.6), nv = 3;
      for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
        const v = (b + 0.5) / nv, uu = (a + 0.5) / nu * 2 - 1;
        const hx = lerp(R.bx, R.tx, v), hz = lerp(R.bz, R.tz, v), y = R.y + R.h * v + 0.12;
        let p;
        if (face === 's') p = [uu * hx * 0.92, y, hz]; else if (face === 'n') p = [uu * hx * 0.92, y, -hz];
        else if (face === 'e') p = [hx, y, uu * hz * 0.92]; else p = [-hx, y, uu * hz * 0.92];
        tileSpots.push({ p, face, ri, ph: (a * 0.37 + b * 0.21 + ri * 0.5) % 1 });
      }
    }
  });
  const tileMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.18, 0.9), kit.mat(0x6a7380), tileSpots.length);
  tileMesh.frustumCulled = false; tileMesh.castShadow = false; keepG.add(tileMesh); tileMesh.visible = false;
  const _o = new THREE.Object3D();

  // ---------------- Gus ----------------
  const GS = 0.62;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  // longer legs + toes so his feet read clearly when he stands
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const flower = new THREE.Group(); gus.add(flower); flower.position.set(1.05, 1.38, 0); flower.visible = false;
  { const st = kit.rod(flower, [0, 0, 0], [0.32, 0.12, 0], 0.025, 0x3f8a3a); const bl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), kit.mat(0xff6f9a)); bl.position.set(0.36, 0.14, 0); flower.add(bl); }
  // ridge spot for the gag (world): between the centre and the east fish, on the ridge top
  const GR = new THREE.Vector3(1.25, RIDGE_Y - 0.02, 0);
  // final perch: cap of the maze wall on the north side of segment PATH[7]-PATH[8] (z = 31)
  const GF = new THREE.Vector3(-4, WALL_H + 0.175, 35 - HALF + 0.5);

  // ---------------- HUD labels (camera-locked, kept above or below the caption band) ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  H('QUAKES · FIRE · ARMIES', wQuakes0, T0(1), 0.76, 0.8);
  H('QUAKE!', wQuake2, T0(3), 0.74, 1.2, 0, { color: '#ffcf3a' });
  H('15 M', w15, wFan, 0.74, 1.3);
  H('FAN CURVE', wFan, T0(4), 0.74, 1.1);
  H('STEEP TOP', wSteep, T0(5), 0.76, 1.0);
  H('46 M', w46, T0(6), 0.74, 1.4);
  H('25 M PILLARS', w25, T0(7), 0.76, 1.0);
  H('NEW TRUNK', wFresh, T0(8), 0.76, 1.0, 0, { color: '#ffd9a0' });
  H('FIRE!', wArrow, T0(9), 0.74, 1.2, 0, { color: '#ff9a3a' });
  H('FIREPROOF', wFire9, T0(10), 0.74, 1.1);
  H('WHITE HERON', wHeron - 0.6, T0(11), 0.76, 1.1);
  H('THE MAZE', wTwists, T0(12), 0.76, 1.0);
  H('997', w997, T0(13), 0.74, 1.5);
  H('23 YEN', w23, T0(14), 0.74, 1.4, 0, { color: '#ffd24a' });
  H('TEARDOWN COST', wDemol, T0(15), 0.76, 0.9);
  H('75,000 TILES', w75, T0(16), 0.76, 1.0);
  H('WORLD HERITAGE', wWorld, T0(18), 0.76, 1.0);
  const title = H('HIMEJI CASTLE', T0(18) + 0.5, T0(19), 0.75, 1.35);
  const sub = H('Himeji · Japan', T0(18) + 1.0, T0(19), 0.40, 0.75);
  const bGus1 = kit.bubble(scene, 'Coo?', [0, 0, 0], 0.42), bGus2 = kit.bubble(scene, 'Hello?', [0, 0, 0], 0.42);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.32);
  [bGus1, bGus2, bNext].forEach(b => (b.visible = false));

  // ---------------- timeline ----------------
  let curSi = 0;
  const xray = t => (t >= wPillars - 0.6 && t < T0(8) ? Math.min(prog(t, wPillars - 0.6, 0.5), 1 - prog(t, T0(8) - 0.35, 0.3)) : 0);
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    town.visible = si >= 17;
    tourists.forEach((p, n) => { p.position.x = -30 + (((n * 13.7) + t * (0.8 + (n % 3) * 0.3)) % 60); });

    // S0 hook: column marching down the road
    // (handled with the invaders group re-used? no: separate column below)

    // S1-S2 naive tower
    naive.visible = si >= 1 && si <= 2;
    naiveFloors.forEach((g, i) => {
      const k = prog(t, T0(1) + 0.15 + i * 0.32, 0.4, ease.back);
      g.scale.set(1, Math.max(0.01, k), 1);
      const shake = t > wQuake2 ? Math.sin(t * 21 + i * 0.8) * 0.06 * (1 + i * 0.6) * prog(t, wQuake2, 0.4) : 0;
      const fall = prog(t, wLoose, 1.1, ease.in);
      g.position.set(shake * 3 + fall * (i * 1.6) * (i % 2 ? 1 : -0.6), i * 4.2 - fall * i * 2.8, fall * i * 0.9);
      g.rotation.set(fall * 0.25 * (i % 2 ? 1 : -1), 0, shake * 0.6 + fall * 0.35 * i * (i % 2 ? -1 : 1) / 3);
    });
    naiveWorkers.forEach((w, n) => { w.visible = si === 1; const a = n / 12 * Math.PI * 2 + t * 0.5 * (n % 2 ? 1 : -1), r = n % 2 ? 9 : 12; w.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); w.rotation.y = -a + (n % 2 ? 0 : Math.PI); w.userData.walk(t); });
    strollers.forEach((p, n) => { p.visible = si === 2; const k = clamp((t - wLoose + 0.6) / 2.6); p.position.set((n - 3) * 1.6, 0, lerp(34, 12, k) + (n % 2) * 1.5); p.rotation.y = Math.PI / 2; p.userData.walk(t, k < 1, 5); });

    // stone base rises (S3) and stays
    base.visible = si >= 3;
    base.scale.y = si === 3 ? lerp(0.4, 1, prog(t, T0(3) + 0.1, 1.5, ease.out)) : 1;

    // keep tiers (S5 on)
    keepG.visible = si >= 5;
    tierG.forEach((g, i) => { const k = si === 5 ? prog(t, T0(5) + 0.15 + i * 0.42, 0.5, ease.back) : 1; g.scale.set(1, Math.max(0.01, k), 1); });
    fishes.forEach(f => (f.visible = si !== 5 || t > T0(5) + 2.4));
    keepG.rotation.z = si === 5 ? Math.sin((t - wSways) * 3.2) * 0.022 * prog(t, wSways - 0.3, 0.4) : 0;

    // x-ray: pillars + floor plates (S6-S7)
    const xr = xray(t);
    xrayMats.forEach(m => { m.opacity = 1 - 0.85 * xr; m.depthWrite = xr < 0.5; });
    fishes.forEach(f => f.children.forEach(c => (c.visible = xr < 0.5)));
    const pillarsOn = si >= 6 && si <= 7;
    const grow = prog(t, wPillars - 0.2, 1.3, ease.out);
    const swap = prog(t, wFresh - 0.3, 1.4, ease.inOut);
    pE.visible = pillarsOn || xr > 0; pE.scale.y = si === 6 ? Math.max(0.01, grow) : 1;
    pW.visible = pE.visible && swap < 0.5; pW.scale.y = pE.scale.y; pW.position.y = -3 + (si === 7 ? ease.in(clamp(swap * 2)) * 34 : 0);
    pWnew.visible = si === 7 && swap >= 0.5; pWnew.position.y = -3 + (1 - ease.out(clamp(swap * 2 - 1))) * 34;
    plates.forEach((p, i) => { const k = prog(t, wLock - 0.5 + i * 0.12, 0.5, ease.out); p.visible = si === 7 && xr > 0.2; p.position.x = lerp(30 * (i % 2 ? 1 : -1), 0, k); });
    beams.forEach((b, n) => { b.visible = si === 7 && xr > 0.2 && t > wLock + 0.2; b.material.emissiveIntensity = Math.max(0, 1 - Math.abs(t - wLock - 0.5 - (n >> 1) * 0.08) * 2.5); });

    // arrows + flames (S8-S9)
    archers.forEach((a, n) => { a.visible = si === 8; a.rotation.y = Math.PI / 2; a.userData.arms[0].rotation.z = -1.6 + Math.sin(t * 6 + n) * 0.3; });
    arrows.forEach(A => {
      const k = (t - A.t0) / 1.1; A.a.visible = si === 8 && k > 0 && k < 1;
      if (!A.a.visible) return;
      const p = seg(A.from, A.to, k); p[1] += Math.sin(k * Math.PI) * 6;
      const p2 = seg(A.from, A.to, k + 0.02); p2[1] += Math.sin((k + 0.02) * Math.PI) * 6;
      A.a.position.set(...p); A.a.lookAt(new THREE.Vector3(...p2)); A.a.rotateY(-Math.PI / 2);
    });
    flames.forEach((F, n) => {
      const A = arrows[n], lit = t > A.t0 + 1.1;
      const out = si >= 9 ? prog(t, T0(9) + 0.3 + F.ti * 0.55 + 0.25, 0.35) : 0;
      F.fl.visible = (si === 8 || si === 9) && lit && out < 1;
      const fl = 0.8 + Math.sin(t * 17 + n) * 0.2 + Math.sin(t * 29 + n * 2) * 0.1;
      F.fl.scale.set(1 - out, fl * (1 - out) * prog(t, A.t0 + 1.1, 0.3), 1 - out);
    });

    // plaster sweeps up the tiers (S9) and stays white
    plasterSkins.forEach((s, i) => { const k = si < 9 ? 0 : si === 9 ? prog(t, T0(9) + 0.3 + i * 0.55, 0.65, ease.inOut) : 1; s.visible = k > 0.001; s.scale.y = Math.max(0.001, k); });

    // heron (S10)
    heron.visible = si === 10;
    if (heron.visible) {
      const k = (t - T0(10)) / (T1(10) - T0(10));
      heron.position.set(lerp(-34, 30, k), 30 + Math.sin(k * 3) * 2, lerp(36, 30, k));
      heron.rotation.set(0, 0.1, Math.sin(t * 1.5) * 0.15);
      heron.userData.wings.forEach(w => (w.rotation.x = Math.sin(t * 5) * 0.6 * w.userData.s));
    }

    // maze (S11 on)
    maze.visible = si >= 11;
    const gk = si === 11 ? clamp((t - T0(11) - 0.3) / 3.2) : 0;
    glow.forEach((g, i) => { const a = glowStart[i], b = glowStart[i + 1] ?? 1; kit.growRod(g, si === 11 ? clamp((gk - a) / (b - a)) : 0); });
    invaders.forEach((p, n) => {
      p.visible = si === 11;
      if (!p.visible) return;
      const f = clamp(gk * 0.55 - n * 0.012);
      const q = along(PATH, f); p.position.set(q[0] + (n % 2 ? 0.9 : -0.9) * Math.abs(Math.sin(q[3])), 0, q[2] + (n % 2 ? 0.9 : -0.9) * Math.abs(Math.cos(q[3]))); p.rotation.y = -q[3]; p.userData.walk(t, true, 8);
    });
    holes.forEach((h, n) => { h.m.visible = si === 12 && t > T0(12) - 1.0 + n * 0.05; });
    barrels.forEach((b, n) => {
      const k = prog(t, (b.bar.userData.down ? wDown - 0.3 : w997 + 0.3) + n * 0.07, 0.4, ease.out);
      b.bar.visible = si === 12 && k > 0.01;
      b.bar.position.set(b.x, b.y, LZ - 0.6 + k * 0.9);
      b.bar.rotation.set(b.bar.userData.down ? Math.PI / 2 + 0.55 * k : Math.PI / 2, 0, 0);
    });

    // auction + buyer (S13-S14)
    sale.visible = si >= 13 && si <= 14;
    coins.forEach((c, n) => { const ta = w23 + 0.1 + n * 0.035; const k = clamp((t - ta) / 0.35); c.visible = sale.visible && t > ta; c.position.set(SX + 2.3 + (n % 4) * 0.12, 0.93 + Math.floor(n / 4) * 0.07 + (1 - k * k) * 5, SZ + 0.6 + (n % 2) * 0.1); c.rotation.x = (1 - k) * 6; });
    buyer.visible = cart.visible = si === 14;
    if (si === 14) {
      const kIn = clamp((t - T0(14)) / 1.3), kOut = clamp((t - wStays) / 1.4), walking = kIn < 1 || kOut > 0;
      const x = kOut > 0 ? lerp(-5, -24, kOut) : lerp(-20, -5, kIn);
      buyer.position.set(26, 0, x); buyer.rotation.y = kOut > 0 ? Math.PI / 2 : -Math.PI / 2; buyer.userData.walk(t, walking);
      buyer.userData.head.rotation.z = !walking ? 0.5 : 0;
      cart.position.set(26, 0, x + (kOut > 0 ? -0.6 : 0.5)); cart.rotation.y = kOut > 0 ? Math.PI / 2 : -Math.PI / 2;
    }
    costCoins.forEach((c, n) => { const ta = wDemol - 0.1 + n * 0.035; const k = clamp((t - ta) / 0.25); c.visible = si === 14 && t > ta; c.position.set(23.5, 0.11 + n * 0.23 + (1 - k) * 6, -9); c.rotation.y = n; });

    // scaffold + tiles (S15)
    scaff.visible = si === 15 || si === 16; scaff.scale.y = si === 16 ? 1 : Math.max(0.01, prog(t, T0(15) + 0.1, 0.9, ease.out));
    tileMesh.visible = si === 15;
    if (tileMesh.visible) {
      tileSpots.forEach((sp, i) => {
        const wave = Math.max(0, Math.sin((t - T0(15)) * 2.2 - sp.ph * 6.28 - sp.ri * 0.7));
        const lift = wave * wave * 3.5;
        const out = sp.face === 's' ? [0, 0, 1] : sp.face === 'n' ? [0, 0, -1] : sp.face === 'e' ? [1, 0, 0] : [-1, 0, 0];
        _o.position.set(sp.p[0] + out[0] * lift * 0.8, sp.p[1] + lift, sp.p[2] + out[2] * lift * 0.8);
        _o.rotation.set(wave * 1.2 * out[2], (sp.face === 'e' || sp.face === 'w') ? Math.PI / 2 : 0, wave * 1.2 * out[0]); _o.scale.setScalar(1); _o.updateMatrix(); tileMesh.setMatrixAt(i, _o.matrix);
      });
      tileMesh.instanceMatrix.needsUpdate = true;
    }

    // Gus: ridge gag (S16), final perch (S19)
    gus.visible = si === 16 || si === 19; flower.visible = false;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0);
    gusWings.forEach(w => w.scale.set(1, 1, 1));
    if (si === 16) {
      const kL = prog(t, T0(16) - 0.05, 0.7, ease.out);
      gus.position.set(GR.x - (1 - kL) * 3, GR.y + (1 - kL) * 2.5, GR.z + (1 - kL) * 1.5);
      gus.userData.flap(t, kL < 0.97); if (kL >= 0.97) foldWings();
      const bow = t > wCourt - 0.2 && t < wFish + 0.4 ? Math.max(0, Math.sin((t - wCourt + 0.2) * 6)) * 0.45 : 0;
      gus.rotation.z = -bow;
      flower.visible = t > wCourt - 0.2;
      const puff = t > wNever - 0.6 ? 1 + 0.18 * Math.max(0, Math.sin((t - wNever + 0.6) * 4)) : 1;
      gus.scale.set(GS * puff, GS * puff, GS * puff);
      if (t > wNever + 0.3) { gus.rotation.y = Math.sin((t - wNever) * 3) * 0.25; gus.rotation.z = 0.12; }
    } else if (si === 19) {
      const k = prog(t, T0(19) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x - (1 - k) * 2.5, GF.y + Math.sin(k * Math.PI) * 0.12 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z);
      gus.rotation.set(0, -Math.PI / 2 + 1.05 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- hook column (S0) ----------------
  const column = [];
  for (let n = 0; n < 64; n++) {
    const row = n >> 1, file = n % 2;
    const p = soldier(kit, scene, [0, 0, 0], [0x7a2f2a, 0x3d4a6b][(row >> 2) % 2], n * 0.7, { spear: n % 3 !== 0, banner: n % 6 === 3 ? [0xd9b13a, 0xf4f2ec, 0x2e5d8a][(n / 6 | 0) % 3] : null });
    column.push({ p, x0: -40 + row * 2.4, z: RZ - 1.1 + file * 2.2 });
  }
  on(t => { const si = curSi; column.forEach((c, n) => { c.p.visible = si === 0; if (!c.p.visible) return; c.p.position.set(c.x0 - t * 1.6, 0, c.z); c.p.rotation.y = Math.PI; c.p.userData.walk(t, true, 8); }); });

  // ---------------- drifting petals near the camera (S16-S19) ----------------
  const NP = 90, petals = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.045), new THREE.MeshBasicMaterial({ color: 0xffc4d6, side: THREE.DoubleSide, fog: false }), NP);
  petals.frustumCulled = false; scene.add(petals); petals.visible = false;
  const rPe = rng(77), PP = []; for (let i = 0; i < NP; i++) PP.push([rPe(), rPe(), rPe(), 0.5 + rPe()]);
  const _pc = new THREE.Vector3(), wrapP = (v, c, L) => c + ((((v - c) / L + 0.5) % 1 + 1) % 1 - 0.5) * L;
  function updPetals(t, cam) {
    petals.visible = curSi === 16 || curSi === 19; if (!petals.visible) return;
    cam.getWorldDirection(_pc); const sc = curSi === 17 || curSi === 18 ? 6 : 3; _pc.multiplyScalar(sc * (curSi === 17 || curSi === 18 ? 0.9 : 2.6)).add(cam.position);
    PP.forEach((p, i) => {
      const L = sc * 2;
      _o.position.set(wrapP(p[0] * 50 + t * 0.9 * p[3] + Math.sin(t * 2 + i) * 0.2, _pc.x, L), wrapP(p[1] * 40 - t * 0.6 * p[3], _pc.y, L * 0.7), wrapP(p[2] * 60 + t * 0.3, _pc.z, L));
      _o.rotation.set(t * 2 * p[3] + i, t * 1.3 + i, 0); _o.scale.setScalar((sc / 3) * (0.7 + p[3] * 0.5) * 1.6); _o.updateMatrix(); petals.setMatrixAt(i, _o.matrix);
    });
    petals.instanceMatrix.needsUpdate = true;
  }

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    updPetals(t, cam);
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    const g1 = curSi === 16 && t > wCourt - 0.1 && t < wNever, g2 = curSi === 16 && t >= wNever + 0.1;
    kit.popScale(bGus1, g1 ? popK(t, wCourt - 0.1, 0.3) : 0); kit.popScale(bGus2, g2 ? popK(t, wNever + 0.1, 0.3) : 0);
    for (const b of [bGus1, bGus2]) b.position.copy(gus.position).addScaledVector(_r, 0.45).addScaledVector(_u, 0.15);
    kit.popScale(bNext, curSi === 19 && t > T0(19) + 0.5 ? popK(t, T0(19) + 0.5, 0.3) : 0);
    if (curSi === 19) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.5).addScaledVector(_u, 0.05);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bodyPts = [[-1.05, 0.62, 0], [1.1, 1.17, 0], [0, 0.6, 0.46], [0, 0.6, -0.46], [0.68, 1.47, 0]].map(q => new THREE.Vector3(...q).applyMatrix4(gus.matrixWorld).project(cam)); const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // S0 hook: fast low run along the marching column, fence posts whipping past
  dir.follow(0, (t, u) => { const x = -70 + t * 15; const yaw = 0.18 + Math.sin(t * 1.3) * 0.12; return { pos: [x, 1.5 + Math.sin(t * 3.1) * 0.12, RZ + 3.2], look: [x + 8 * Math.cos(yaw), 1.4, RZ + 3.2 - 8 * Math.sin(yaw)] }; });
  // S1-S2 naive tower: orbit in, shaking on the quake
  dir.follow(T0(1), (t, u) => {
    const k = clamp((t - T0(1)) / (T0(3) - T0(1))), a = lerp(1.5, -0.7, k), R = lerp(27, 22, k);
    const sh = t > wQuake2 ? (Math.sin(t * 37) * 0.35 + Math.sin(t * 23) * 0.3) * (1 - prog(t, wStroll, 0.8)) : 0;
    return { pos: [Math.sin(a) * R + sh, lerp(3, 9, k) + sh, Math.cos(a) * R], look: [0, lerp(10, 8, k) + sh * 0.4, 0] };
  });
  // S3 stone base rising: low by the south-east corner, rising
  dir.follow(T0(3), (t, u) => ({ pos: seg([27, 1.2, 30], [28, 9, 30], u), look: seg([4, 6, 6], [0, 10, 0], u) }));
  // S4 close on the fan wall with climbers sliding back
  dir.follow(T0(4), (t, u) => ({ pos: [lerp(31, 26, u) + sh4(t), lerp(2.2, 5, u) + sh4(t), lerp(27, 23, u)], look: [lerp(9, 6, u), 6.5, 14.5] }));
  // S5 keep stacks up: tilt from the base to the top
  dir.follow(T0(5), (t, u) => { const a = lerp(0.75, 0.35, u); return { pos: [Math.sin(a) * 70, lerp(18, 30, u), Math.cos(a) * 70], look: [0, lerp(18, 30, u), 0] }; });
  // S6-S7 x-ray pillars: close orbit
  dir.follow(T0(6), (t, u) => { const k = clamp((t - T0(6)) / (T0(8) - T0(6))); const a = lerp(-0.5, 0.6, k), R = lerp(48, 40, k); return { pos: [Math.sin(a) * R, lerp(24, 38, k), Math.cos(a) * R], look: [0, lerp(25, 32, k), 0] }; });
  // S8 behind the archers, arrows arcing at the brown walls
  dir.follow(T0(8), (t, u) => ({ pos: seg([6, 2.6, 74], [4, 9, 50], u), look: seg([-2, 14, 30], [0, 24, 0], u) }));
  // S9 plaster sweep: rise up the south face
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(22, 12, u), lerp(17, 42, u), lerp(34, 28, u)], look: [0, lerp(18, 40, u), 0] }));
  // S10 orbit the white keep, heron gliding by
  dir.follow(T0(10), (t, u) => { const a = lerp(-0.7, 0.5, u); return { pos: [Math.sin(a) * 62, lerp(26, 32, u), Math.cos(a) * 62], look: [0, 30, 0] }; });
  // S11 maze: high oblique following the glowing path down the switchbacks
  dir.follow(T0(11), (t, u) => { const q = along(PATH, clamp(u * 0.9)); return { pos: [q[0] * 0.5 + 26, lerp(34, 46, u), q[2] + 44], look: [q[0] * 0.5, 0, q[2] - 4] }; });
  // S12 inside the first passage, sliding along the wall of loopholes
  dir.follow(T0(12), (t, u) => ({ pos: [lerp(30, 2, u), 2.3, 102.6], look: [lerp(25, -4, u), 2.0, LZ] }));
  // S13-S14 auction: low in front of the keep, sign in the foreground, then the buyer
  dir.follow(T0(13), (t, u) => { const k = clamp((t - T0(13)) / (T0(15) - T0(13))); return { pos: seg([47, 2.2, 15], [43, 3.2, -1], k), look: seg([20, 11, 2], [20, 7, -5], k) }; });
  // S15 scaffold + flying tiles: orbit
  dir.follow(T0(15), (t, u) => { const a = lerp(0.9, 0.1, u), R = lerp(50, 42, u); return { pos: [Math.sin(a) * R, lerp(34, 42, u), Math.cos(a) * R], look: [0, lerp(34, 38, u), 0] }; });
  // S16 Gus on the ridge, courting the fish: alongside the ridge
  dir.follow(T0(16), (t, u) => { const c = [GR.x + 0.7, GR.y + 0.35, 0], a = lerp(-0.7, 0.4, u), d = lerp(5.6, 4.6, u); const pos = [c[0] + Math.sin(a) * d, RIDGE_Y + lerp(0.2, 0.8, u), Math.cos(a) * d]; return { pos, look: aimAt(pos, c, -0.05, -0.5) }; });
  // S17 rising over the castle grounds and town
  dir.follow(T0(17), (t, u) => ({ pos: seg([55, 6, 158], [100, 85, 175], u), look: seg([0, 24, 10], [0, 10, 30], u) }));
  // S18 golden hero arc
  dir.follow(T0(18), (t, u) => { const a = lerp(0.9, 0.45, u), R = lerp(95, 78, u); return { pos: [Math.sin(a) * R, lerp(10, 18, u), Math.cos(a) * R], look: [0, lerp(27, 29, u), 0] }; });
  // S19 Gus on the wall cap, keep behind, camera gliding in alongside
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(19), (t, u) => {
    const a = lerp(0.7, 0.2, u), d = lerp(4.4, 3.95, u);
    const pos = [gc.x + Math.sin(a) * d, gc.y - 0.3, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.57) };
  });

  // climbers on the south face of the base (S4): climb, lose grip at the steep top, slide back
  const climbers = []; for (let n = 0; n < 4; n++) climbers.push(soldier(kit, scene, [0, 0, 0], 0x7a2f2a, n * 1.7, { hat: true }));
  on(t => {
    climbers.forEach((c, n) => {
      c.visible = curSi === 4; if (!c.visible) return;
      const ph = ((t - T0(4)) * 0.55 + n * 0.27) % 1;
      const y = ph < 0.72 ? lerp(0, 10.5, ph / 0.72) : lerp(10.5, 0, ease.in((ph - 0.72) / 0.28));
      const zs = fanAt(BZb, BZt, BH, y), zs2 = fanAt(BZb, BZt, BH, y + 0.6), slope = Math.atan2(zs - zs2, 0.6);
      c.position.set(3 + n * 3.6, y, zs + 0.35); c.rotation.set(0, -Math.PI / 2, 0); c.rotateZ(-slope);
      c.userData.arms.forEach((a, i) => (a.rotation.z = Math.PI * 0.9 + Math.sin(t * 8 + i * 3 + n) * 0.3 * (ph < 0.72)));
      c.userData.legs.forEach((l, i) => (l.rotation.z = Math.sin(t * 8 + i * 3 + n) * 0.4 * (ph < 0.72)));
    });
  });
  function sh4(t) { return curSi === 4 && t > wRides - 0.2 && t < wRides + 1.4 ? Math.sin(t * 40) * 0.1 : 0; }

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wQuakes0, wQuake2, wLoose, w15, wFan, w46, w25, wFresh, wArrow, wFire9, wHeron, wBack, w997, w23, wDemol, w75, wNever, wWorld, T0(18) + 0.5].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wLoose + 0.9, type: 'thud' }, { t: T0(3) + 1.6, type: 'thud' }, { t: wRides, type: 'thud' }, { t: wLock, type: 'thud' }, { t: wFresh + 1.1, type: 'thud' },
    { t: wCourt - 0.1, type: 'pop' }, { t: wNever + 0.1, type: 'pop' }, { t: T0(19) + 0.5, type: 'pop' }, { t: w23 + 0.2, type: 'ding' }, { t: wFire9, type: 'ding' }, { t: T0(18) + 0.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
