// Cologne Cathedral — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { WX, TWX, TWZ, TW, NX0, NX1, TRX0, TRX1, TRZ, CX0, CX1, HV, RIDGE, HA, CZ, AZ, STUMP, SHAFT, OCT, TOP, RIVER_X, RIVER_W,
  instBoxes, instSegs, gableGeo, leanGeo, planTexture, planHalf } from './lib.js';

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
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const M = (c, o = {}) => kit.mat(c, { unique: true, ...o });
  const OLD = 0x857d70, NEW = 0xa39c8f, SLATE = 0x56616e, GLASS = 0x2f4a72, IRON = 0x34393f, WOOD = 0x8a6440, TEMP = 0xc7a77a, GOLD = 0xf2c14e;
  const HALF_PI = Math.PI / 2;

  // ---------------- world: west bank, Rhine, east bank ----------------
  kit.water(scene, [3000, 3000], [0, -2.2, 0]);
  const landC = 0xdcd2bd;
  kit.box(scene, [RIVER_X + 1500, 6, 3000], landC, [(RIVER_X - 1500) / 2, -6, 0]);
  const EB = RIVER_X + RIVER_W;
  kit.box(scene, [1500, 6, 3000], landC, [EB + 750, -6, 0]);
  kit.plane(scene, [262, 150], 0xe9e1cf, [-20, 0.03, 0]);          // cathedral precinct paving
  const joints = [];
  for (let x = -150; x < 112; x += 7) joints.push({ p: [x, 0.06, 0], s: [0.15, 0.03, 150] });
  for (let z = -74; z < 76; z += 7) joints.push({ p: [-20, 0.06, z], s: [262, 0.03, 0.15] });
  instBoxes(scene, M(0xd4cab5), joints, false);
  // riverside promenade with trees
  kit.plane(scene, [26, 3000], 0xb9d58f, [RIVER_X - 14, 0.04, 0]);
  const rT = rng(17);
  for (let z = -600; z < 600; z += 14) kit.tree(scene, [RIVER_X - 14 + rT() * 6 - 3, 0, z + rT() * 4], 1.6 + rT() * 0.6);
  for (let z = -600; z < 600; z += 16) kit.tree(scene, [EB + 14 + rT() * 6, 0, z], 1.6 + rT() * 0.5);

  // old-town houses: plaster bodies, tile roofs, window bands. "late" houses pop in while the centuries pass.
  const houseC = [0xeadcc2, 0xdcc6a6, 0xe8d3b0, 0xcdb99b, 0xf1e7d4, 0xd9b8a0, 0xc9cfc6];
  const roofC = [0x9c5a45, 0x7d4a3a, 0x8f6150, 0x5d6670];
  const town = (x0, z0, x1, z1, seed, skip) => {
    const r = rng(seed), out = { early: { B: [], R: [], Wn: [] }, late: { B: [], R: [], Wn: [] } };
    for (let x = x0; x < x1; x += 15) for (let z = z0; z < z1; z += 15) {
      const cx = x + 7.5 + (r() - 0.5) * 2, cz = z + 7.5 + (r() - 0.5) * 2;
      if (skip(cx, cz) || r() > 0.9) continue;
      const late = r() < 0.35, L = late ? out.late : out.early, key = late ? r() : 0;
      const w = 9 + r() * 3.5, d = 10 + r() * 3, h = 7 + r() * 8, rh = 5 + r() * 3, rot = r() < 0.5 ? 0 : HALF_PI;
      L.B.push({ p: [cx, h / 2, cz], s: [w, h, d], r: rot, c: houseC[Math.floor(r() * houseC.length)], y0: key });
      L.R.push({ p: [cx, h, cz], s: [w + 0.6, rh, d + 0.6], r: rot, c: roofC[Math.floor(r() * roofC.length)], y0: key });
      for (let y = 2.6; y < h - 1.5; y += 3.2) L.Wn.push({ p: [cx, y, cz], s: rot ? [d * 0.8, 1.2, w + 0.12] : [w + 0.12, 1.2, d * 0.8], r: rot, y0: key });
    }
    return out;
  };
  const precinct = (x, z) => (x > -160 && x < 120 && Math.abs(z) < 82) || (x > RIVER_X - 30 && x < EB + 25) || (x < -330 && z > 120);
  const T1h = town(-480, -420, RIVER_X - 30, 420, 3, precinct), T2h = town(EB + 25, -420, EB + 330, 420, 4, () => false);
  const houseMats = { B: M(0xffffff), R: M(0xffffff), Wn: M(0x55657a, { roughness: 0.4 }) };
  const gGeo = gableGeo(0.04);
  const mkTown = (L, g) => ['B', 'R', 'Wn'].map(k => instBoxes(g, houseMats[k], L[k], k !== 'Wn', k === 'R' ? gGeo : null));
  const townG = new THREE.Group(); scene.add(townG);
  [T1h.early, T2h.early].forEach(L => mkTown(L, townG));
  const lateMeshes = [T1h.late, T2h.late].flatMap(L => mkTown(L, townG));

  // streets: walkers + carts around the precinct
  const walkers = [];
  for (let n = 0; n < 46; n++) {
    const side = n % 4, v = (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.15);
    walkers.push({ p: kit.person(scene, [0, 0, 0]), side, v, o: n * 23 });
  }
  const carts = [];
  const cartG = (c) => { const g = new THREE.Group(); kit.box(g, [3.2, 1.1, 1.8], c, [0, 0.7, 0]); kit.box(g, [3.4, 0.25, 2.0], 0x6b4b30, [0, 0.6, 0]);
    for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 10), kit.mat(0x3b2a1c)); w.rotation.x = HALF_PI; w.position.set(0, 0.6, s * 1.05); g.add(w); }
    const horse = kit.box(g, [2.2, 1.3, 0.8], 0x6e4a2f, [2.9, 1.0, 0]); kit.box(g, [0.9, 1.1, 0.6], 0x6e4a2f, [4.1, 1.8, 0]);
    scene.add(g); return g; };
  for (let n = 0; n < 10; n++) carts.push({ g: cartG([0xb08a5a, 0x9c7a4a, 0x8a6a4a][n % 3]), z: n % 2 ? 78 : -78, v: (n % 2 ? 1 : -1) * (4 + (n % 3)), o: n * 60 });
  on(t => {
    walkers.forEach((w, n) => {
      const u = (((w.o + w.v * t) % 260) + 260) % 260;
      const px = w.side < 2 ? -150 + u : (w.side === 2 ? -148 : 108), pz = w.side < 2 ? (w.side ? 72 : -72) : -74 + (u / 260) * 148;
      w.p.position.set(px, Math.abs(Math.sin(t * 7 + n)) * 0.1, pz + (n % 3) * 1.2);
    });
    carts.forEach(c => { const x = -260 + (((c.o + c.v * t) % 520) + 520) % 520; c.g.position.set(x, 0, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
  });
  // Rhine barges
  const boats = [];
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6, 1.8, 22], [0x6b4b30, 0x3f4b5a, 0x7a5a3a][n % 3], [0, -2.4, 0]);
    kit.box(g, [4.6, 1.4, 6], 0xf1e7d4, [0, -0.6, -6]);
    const mast = kit.box(g, [0.4, 12, 0.4], 0x5a4030, [0, -0.6, 2]);
    const sail = kit.box(g, [0.15, 8, 6], 0xf4ecd8, [0, 2.5, 2.5]); sail.castShadow = false;
    const wake = kit.box(g, [3.6, 0.05, 14], 0xe8f4fa, [0, -2.15, 17]); wake.castShadow = false;
    boats.push({ g, x: RIVER_X + 40 + (n * 41) % (RIVER_W - 80), v: (n % 2 ? 1 : -1) * (5 + (n % 3) * 1.5), o: n * 150 });
  }
  on(t => boats.forEach(b => { const z = -700 + (((b.o + b.v * t) % 1400) + 1400) % 1400; b.g.position.set(b.x, 0, z); b.g.rotation.y = b.v > 0 ? Math.PI : 0; }));

  // Hohenzollern-style rail bridge (finale only)
  const bridge = new THREE.Group(); scene.add(bridge); bridge.visible = false;
  const BZ = -175, span = (RIVER_W + 20) / 3;
  kit.box(bridge, [RIVER_W + 40, 1.6, 22], 0x6f7780, [RIVER_X + RIVER_W / 2, 8, BZ]);
  for (let k = 1; k < 3; k++) kit.box(bridge, [8, 12, 24], 0xb5a68c, [RIVER_X - 10 + k * span, -2, BZ]);
  const archSegs = [];
  for (let k = 0; k < 3; k++) for (const dz of [-9, 0, 9]) {
    const xa = RIVER_X - 10 + k * span, pts = [];
    for (let i = 0; i <= 14; i++) { const u = i / 14; pts.push(V3(xa + u * span, 9.6 + Math.sin(u * Math.PI) * 26, BZ + dz)); }
    for (let i = 0; i < 14; i++) archSegs.push({ a: pts[i], b: pts[i + 1], w: 1.2 });
    for (let i = 1; i < 14; i++) archSegs.push({ a: V3(pts[i].x, 9.6, BZ + dz), b: pts[i], w: 0.35 });
  }
  instSegs(bridge, M(0x5f7f8f, { metalness: 0.3 }), archSegs);
  const train = new THREE.Group(); bridge.add(train);
  for (let k = 0; k < 6; k++) { kit.box(train, [20, 3.6, 3.2], k === 0 ? 0xe8402f : 0xf2f2f2, [k * 21.5, 9, BZ - 4]); kit.box(train, [20.2, 0.8, 3.3], 0x3a5680, [k * 21.5, 11, BZ - 4]); }
  on(t => { train.position.x = RIVER_X - 140 + ((t * 22) % 700); });

  // ---------------- cathedral parts ----------------
  // generic Gothic vessel along x ('x') or z ('z'). Pushes into lists L = {stone, glass, roof, lean, cone, segs}
  const vessel = (L, { axis = 'x', u0, u1, c = 0, cz = CZ, az = AZ, ends = false, hv = HV, ridge = RIDGE, bay0, skip = () => false }) => {
    const Pp = (u, y, v) => (axis === 'x' ? [u, y, c + v] : [c + v, y, u]);
    const r = axis === 'x' ? 0 : HALF_PI, len = u1 - u0, um = (u0 + u1) / 2;
    for (const s of [1, -1]) {
      L.stone.push({ p: Pp(um, hv / 2, s * cz), s: [len, hv, 1.6], r });
      L.stone.push({ p: Pp(um, hv + 0.6, s * cz), s: [len, 1.2, 2.4], r });           // parapet
      if (az > cz + 1) {
        L.stone.push({ p: Pp(um, HA / 2, s * az), s: [len, HA, 1.2], r });
        L.lean.push({ p: Pp(um, HA, s * (cz + az) / 2), s: [len, 8, az - cz], r: r + (s > 0 ? Math.PI : 0) });
      }
      for (let u = (bay0 ?? u0 + 4); u < u1 - 1; u += 8) {
        if (skip(u)) continue;
        L.glass.push({ p: Pp(u, 31.5, s * cz), s: [4.2, 15, 1.9], r });                  // clerestory
        L.cone.push({ p: Pp(u - 4, hv + 3.2, s * cz), s: [1, 1, 1] });                  // wall pinnacles
        if (az > cz + 1) {
          L.glass.push({ p: Pp(u, 9.5, s * az), s: [4.2, 10, 1.5], r });                 // aisle window
          const pz = s * (az + 3.2);
          L.stone.push({ p: Pp(u - 4, 15, pz), s: [2.4, 30, 3.2], r });                  // buttress pier
          L.cone.push({ p: Pp(u - 4, 33.5, pz), s: [1.25, 1.4, 1.25] });                 // pier pinnacle
          for (const [y0, y1] of [[29, 38], [20, 29]]) {
            const A = Pp(u - 4, y0, pz), B = Pp(u - 4, y1, s * (cz + 0.9));
            L.segs.push({ a: V3(...A), b: V3(...B), w: 1.1, h: 1.5 });
          }
        }
      }
    }
    L.roof.push({ p: Pp(um, hv + 1.2, 0), s: [len + 1, ridge - hv - 1.2, 2 * cz + 2.4], r });
    if (ends) for (const e of [u0, u1]) {
      L.stone.push({ p: Pp(e, hv / 2, 0), s: [1.6, hv, 2 * cz + 1.6], r });
      L.glass.push({ p: Pp(e, 24, 0), s: [1.9, 24, 9], r });
      L.gable.push({ p: Pp(e, hv + 1.2, 0), s: [1.6, ridge - hv - 1.2, 2 * cz + 2.4], r });
      L.glass.push({ p: Pp(e, 50, 0), s: [1.9, 5, 3], r });
      if (az > cz + 1) for (const s of [1, -1]) L.stone.push({ p: Pp(e, HA / 2, s * (cz + az) / 2), s: [1.2, HA, az - cz], r });
    }
  };
  const lists = () => ({ stone: [], glass: [], roof: [], lean: [], cone: [], segs: [], gable: [] });
  const coneGeo = new THREE.ConeGeometry(0.9, 5.5, 4); coneGeo.translate(0, 2.75, 0);
  const leanG = leanGeo();
  const glassM = M(GLASS, { roughness: 0.25, metalness: 0.2 }), roofM = M(SLATE, { roughness: 0.6 });
  const make = (L, g, stoneM) => {
    const ms = [instBoxes(g, stoneM, L.stone), instBoxes(g, glassM, L.glass, false), instBoxes(g, roofM, L.roof, true, gGeo),
      instBoxes(g, roofM, L.lean, true, leanG), instBoxes(g, stoneM, L.cone, true, coneGeo), instSegs(g, stoneM, L.segs), instBoxes(g, stoneM, L.gable, true, gGeo)];
    return ms;
  };
  const oldM = M(OLD), newM = M(NEW);

  // CHOIR (medieval, finished first)
  const choir = new THREE.Group(); scene.add(choir);
  {
    const L = lists();
    vessel(L, { u0: CX0, u1: CX1, bay0: CX0 + 4 });
    // apse + ambulatory + chapels + radial buttresses
    const ring = (n, a0, a1) => Array.from({ length: n }, (_, i) => a0 + (a1 - a0) * i / (n - 1));
    for (const a of ring(7, -HALF_PI + 0.25, HALF_PI - 0.25)) {
      const ca = Math.cos(a), sa = Math.sin(a);
      L.glass.push({ p: [CX1 + ca * (CZ + 0.9), 31.5, sa * (CZ + 0.9)], s: [0.8, 15, 3], r: -a });
      const pr = AZ + 5, px = CX1 + ca * pr, pz = sa * pr;
      L.stone.push({ p: [px, 15, pz], s: [3.2, 30, 2.4], r: -a });
      L.cone.push({ p: [px, 33.5, pz], s: [1.25, 1.4, 1.25] });
      for (const [y0, y1] of [[29, 38], [20, 29]]) L.segs.push({ a: V3(px, y0, pz), b: V3(CX1 + ca * (CZ + 0.9), y1, sa * (CZ + 0.9)), w: 1.1, h: 1.5 });
      L.cone.push({ p: [CX1 + ca * CZ, HV + 3.2, sa * CZ], s: [1, 1, 1] });
    }
    make(L, choir, oldM);
    const apse = new THREE.Mesh(new THREE.CylinderGeometry(CZ + 0.8, CZ + 0.8, HV, 10), oldM); apse.position.set(CX1, HV / 2, 0); apse.castShadow = apse.receiveShadow = true; choir.add(apse);
    const apseRoof = new THREE.Mesh(new THREE.ConeGeometry(CZ + 2, RIDGE - HV, 10), roofM); apseRoof.position.set(CX1, HV + (RIDGE - HV) / 2 + 0.6, 0); apseRoof.castShadow = true; choir.add(apseRoof);
    const amb = new THREE.Mesh(new THREE.CylinderGeometry(AZ, AZ, HA, 16, 1, false, 0, Math.PI), oldM); amb.position.set(CX1, HA / 2, 0); amb.castShadow = amb.receiveShadow = true; choir.add(amb);
    const ambRoof = new THREE.Mesh(new THREE.CylinderGeometry(CZ + 1, AZ + 1.2, 8, 16, 1, false, 0, Math.PI), roofM); ambRoof.position.set(CX1, HA + 4, 0); ambRoof.castShadow = true; choir.add(ambRoof);
    for (const a of ring(7, -HALF_PI + 0.3, HALF_PI - 0.3)) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 15, 8), oldM); c.position.set(CX1 + Math.cos(a) * (AZ + 1.5), 7.5, Math.sin(a) * (AZ + 1.5)); c.castShadow = true; choir.add(c);
      const cr = new THREE.Mesh(new THREE.ConeGeometry(5, 5, 8), roofM); cr.position.set(c.position.x, 17.5, c.position.z); choir.add(cr);
      const gw = kit.box(choir, [1.2, 7, 2], 0, [c.position.x + Math.cos(a) * 4.2, 4, c.position.z + Math.sin(a) * 4.2], { material: glassM }); gw.rotation.y = -a;
    }
  }
  // temporary west wall that seals the finished choir
  const tempWall = new THREE.Group(); scene.add(tempWall);
  kit.box(tempWall, [1.4, HV, 2 * CZ + 1], TEMP, [CX0 - 0.8, 0, 0]);
  for (const s of [1, -1]) kit.box(tempWall, [1.4, HA, AZ - CZ], TEMP, [CX0 - 0.8, 0, s * (CZ + AZ) / 2]);
  for (let z = -AZ + 2; z < AZ; z += 4) kit.box(tempWall, [1.8, HV - 2, 0.5], 0x8a6a48, [CX0 - 0.9, 0, z]);
  kit.box(tempWall, [1.8, 0.8, 2 * AZ], 0x8a6a48, [CX0 - 0.9, HA - 1, 0]);
  const g1322 = kit.box(tempWall, [1.9, 5, 3.6], 0x5a4030, [CX0 - 1, 0, 0]);
  // medieval nave: walls to ~13 m under a provisional roof
  const naveLow = new THREE.Group(); scene.add(naveLow);
  {
    const LH = 13, Ls = [], Lr = [];
    for (const s of [1, -1]) {
      Ls.push({ p: [(NX0 + CX0) / 2, LH / 2, s * AZ], s: [CX0 - NX0, LH, 1.2] });
      Ls.push({ p: [(NX0 + CX0) / 2, LH / 2, s * CZ], s: [CX0 - NX0, LH, 1.4] });
      for (let x = NX0 + 4; x < CX0; x += 8) Ls.push({ p: [x - 4, LH / 2, s * (AZ + 3.2)], s: [2.4, LH, 3.2] });
      Ls.push({ p: [(TRX0 + TRX1) / 2, LH / 2, s * TRZ], s: [TRX1 - TRX0, LH, 1.2] });
      Ls.push({ p: [TRX0, LH / 2, s * (AZ + TRZ) / 2], s: [1.2, LH, TRZ - AZ] }, { p: [TRX1, LH / 2, s * (AZ + TRZ) / 2], s: [1.2, LH, TRZ - AZ] });
    }
    Lr.push({ p: [(NX0 + CX0) / 2, LH, 0], s: [CX0 - NX0 + 1, 3, 2 * AZ + 2] }, { p: [(TRX0 + TRX1) / 2, LH, 0], s: [TRX1 - TRX0 + 1, 3, 2 * TRZ + 2] });
    instBoxes(naveLow, oldM, Ls); instBoxes(naveLow, M(0x8f6e4e), Lr, true, gableGeo(0.3));
  }
  // 19th-century nave, transept, west centre bay, crossing turret
  const naveFull = new THREE.Group(); scene.add(naveFull);
  {
    const L = lists();
    vessel(L, { u0: NX0, u1: CX0, bay0: NX0 + 4, skip: u => u - 4 > TRX0 - 3 && u - 4 < TRX1 + 3 });
    vessel(L, { axis: 'z', u0: -TRZ, u1: TRZ, c: (TRX0 + TRX1) / 2, cz: CZ, az: 15, ends: true, bay0: -TRZ + 4, skip: u => Math.abs(u - 4) < AZ + 4 || Math.abs(u) < AZ + 4 });
    // west centre bay between the towers
    L.stone.push({ p: [(WX + NX0) / 2, 22.5, 0], s: [NX0 - WX, 45, 16] });
    L.gable.push({ p: [WX + 1, 45, 0], s: [2, 16, 16] });
    L.glass.push({ p: [WX - 0.2, 28, 0], s: [1.2, 18, 8] });
    L.glass.push({ p: [WX - 0.2, 6, 0], s: [1.2, 12, 6] });
    make(L, naveFull, newM);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(2.6, 26, 8), M(0x6e7a86, { metalness: 0.3 })); fl.position.set((TRX0 + TRX1) / 2, RIDGE + 13, 0); fl.castShadow = true; naveFull.add(fl);
  }

  // TOWERS: storeys of 8 m, octagon, openwork spire. Revealed by height.
  const spireGlowM = M(NEW);
  const mkTower = (z, oldBelow) => {
    const g = new THREE.Group(); scene.add(g);
    const Lo = [], Ln = [], Lg = [], Lc = [], seg = [];
    const push = (it) => ((it.y0 ?? it.p[1]) < oldBelow ? Lo : Ln).push(it);
    const hw = TW / 2;
    for (let k = 0; k < SHAFT / 8; k++) {
      const y = k * 8, y0 = y;
      const shrink = k >= 9 ? 1.2 : 0;
      push({ p: [TWX, y + 4, z], s: [TW - 4 - shrink, 8, TW - 4 - shrink], y0 });
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        push({ p: [TWX + sx * (hw - 1.8 - shrink / 2), y + 4, z + sz * (hw - 1.8 - shrink / 2)], s: [3.6, 8, 3.6], y0 });
        if (k >= 3) Lc.push({ p: [TWX + sx * (hw - 1.8 - shrink / 2), y + 8, z + sz * (hw - 1.8 - shrink / 2)], s: [0.8, 0.6, 0.8], y0: y + 7.9 });
      }
      if (k % 2 === 1) push({ p: [TWX, y + 7.7, z], s: [TW + 0.6 - shrink, 0.6, TW + 0.6 - shrink], y0 });
      const wins = k < 2 ? [0] : [-3, 3];
      const wh = k >= 6 ? 7 : 5;
      for (const d of wins) for (const [fx, fz, r] of [[0, 1, 0], [0, -1, 0], [1, 0, HALF_PI], [-1, 0, HALF_PI]]) {
        const off = hw - 2 - shrink / 2 + 0.25;
        Lg.push({ p: [TWX + fx * off + (fx ? 0 : d), y + 4, z + fz * off + (fz ? 0 : d)], s: [k < 2 ? 5 : 2.6, k < 2 ? 7 : wh, 0.6], r, y0 });
      }
    }
    // octagon belfry
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + Math.PI / 8, ca = Math.cos(a), sa = Math.sin(a);
      Ln.push({ p: [TWX + ca * 6.6, SHAFT + 8, z + sa * 6.6], s: [1.8, 16, 1.8], y0: SHAFT });
      Lc.push({ p: [TWX + ca * 7.4, SHAFT + 16, z + sa * 7.4], s: [1, 1, 1], y0: SHAFT + 15.9 });
      const b = i * Math.PI / 4, cb = Math.cos(b), sb = Math.sin(b);
      Lg.push({ p: [TWX + cb * 5.6, SHAFT + 7, z + sb * 5.6], s: [3.6, 12, 0.5], r: -(b + HALF_PI), y0: SHAFT });
      Ln.push({ p: [TWX + cb * 6.1, OCT, z + sb * 6.1], s: [4.6, 5, 0.8], r: -(b + HALF_PI), y0: OCT - 0.1, gable: true });
    }
    push({ p: [TWX, SHAFT + 0.4, z], s: [TW - 2, 0.8, TW - 2], y0: SHAFT });
    // openwork spire: 8 ribs, rings every 5 m, X tracery, crockets
    const R = y => 7 * (1 - (y - OCT) / 40), lv = [];
    for (let y = OCT; y <= OCT + 40 + 0.01; y += 5) lv.push(y);
    const cpt = (i, y) => { const a = i * Math.PI / 4; return V3(TWX + Math.cos(a) * R(y), y, z + Math.sin(a) * R(y)); };
    for (let j = 0; j < lv.length - 1; j++) for (let i = 0; i < 8; i++) {
      const a0 = cpt(i, lv[j]), a1 = cpt(i, lv[j + 1]), b0 = cpt((i + 1) % 8, lv[j]), b1 = cpt((i + 1) % 8, lv[j + 1]);
      seg.push({ a: a0, b: a1, w: 1.0 }, { a: b0, b: a0, w: 0.55 });
      if (j < lv.length - 2) seg.push({ a: a0, b: b1, w: 0.3 }, { a: b0, b: a1, w: 0.3 });
      const mid = a0.clone().lerp(a1, 0.5), out = mid.clone().sub(V3(TWX, mid.y, z)).normalize().multiplyScalar(0.7);
      Lc.push({ p: [mid.x + out.x, mid.y - 0.6, mid.z + out.z], s: [0.5, 0.35, 0.5], y0: mid.y });
    }
    // finial (Kreuzblume)
    Ln.push({ p: [TWX, 152 + 2.5, z], s: [1.3, 5, 1.3], y0: 152 }, { p: [TWX, 154.2, z], s: [4.2, 1.1, 1.1], y0: 152.1 }, { p: [TWX, 154.2, z], s: [1.1, 1.1, 4.2], y0: 152.1 });
    const lnBox = Ln.filter(o => !o.gable), lnGab = Ln.filter(o => o.gable);
    const ms = [instBoxes(g, oldM, Lo), instBoxes(g, newM, lnBox), instBoxes(g, newM, lnGab, true, gGeo), instBoxes(g, glassM, Lg, false),
      instBoxes(g, newM, Lc, true, coneGeo), instSegs(g, spireGlowM, seg)];
    g.userData.h = -1;
    g.userData.setH = h => { if (Math.abs(h - g.userData.h) < 1e-3) return; g.userData.h = h; ms.forEach(m => m.userData.reveal(h)); };
    return g;
  };
  const towerS = mkTower(TWZ, STUMP), towerN = mkTower(-TWZ, 6);

  // ghost of the full design (S1–S3)
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xbfe3ff, transparent: true, opacity: 0.3, depthWrite: false, emissive: 0x6fa8dc, emissiveIntensity: 0.25 });
  const ghost = new THREE.Group(); scene.add(ghost);
  towerS.userData.setH(999); towerN.userData.setH(999);
  for (const src of [choir, naveFull, towerS, towerN]) {
    const c = src.clone(true); c.traverse(o => { if (o.isMesh) { o.material = ghostM; o.castShadow = false; o.receiveShadow = false; } }); ghost.add(c);
  }
  ghost.children.forEach(c => (c.visible = true));

  // foundations outline + stone piles + workers (S0)
  const found = new THREE.Group(); scene.add(found);
  {
    const F = [];
    const rect = (x0, x1, z0, z1) => { F.push({ p: [(x0 + x1) / 2, 0.5, z0], s: [x1 - x0, 1, 1.4] }, { p: [(x0 + x1) / 2, 0.5, z1], s: [x1 - x0, 1, 1.4] }, { p: [x0, 0.5, (z0 + z1) / 2], s: [1.4, 1, z1 - z0] }, { p: [x1, 0.5, (z0 + z1) / 2], s: [1.4, 1, z1 - z0] }); };
    rect(WX, CX1, -AZ, AZ); rect(TRX0, TRX1, -TRZ, TRZ); rect(WX, WX + TW, TWZ - 9, TWZ + 9); rect(WX, WX + TW, -TWZ - 9, -TWZ + 9);
    for (let x = NX0 + 4; x < CX1; x += 8) for (const s of [1, -1]) F.push({ p: [x - 4, 0.6, s * CZ], s: [2.4, 1.2, 2.4] });
    instBoxes(found, M(0xa59c8a), F);
    const piles = [], r = rng(31);
    for (let k = 0; k < 70; k++) { const cx = -40 + r() * 100, cz = (r() < 0.5 ? 1 : -1) * (30 + r() * 30); piles.push({ p: [cx, 0.5 + (k % 3) * 1.0, cz], s: [2.2, 1, 1.4], r: r() * 3 }); }
    instBoxes(found, M(0xb8ae98), piles);
  }
  const workers = kit.crowd(scene, 60, [-60, -55, 70, 55], 0, 21);
  const workerBase = workers.map(p => p.position.clone());
  workers.forEach((p, n) => { if (n % 3 === 0) kit.box(p, [0.9, 0.5, 0.6], 0xb8ae98, [0, 1.95, 0]); });

  // scaffolding: whole site (ghost era) and 19th-century works
  const scafM = M(0x9a7650);
  const scaffold = (x0, x1, z0, z1, h, step = 6) => {
    const S = [];
    for (let x = x0; x <= x1; x += step) for (const z of [z0, z1]) S.push({ p: [x, h / 2, z], s: [0.35, h, 0.35] });
    for (let z = z0; z <= z1; z += step) for (const x of [x0, x1]) S.push({ p: [x, h / 2, z], s: [0.35, h, 0.35] });
    for (let y = 4; y < h; y += 4) { for (const z of [z0, z1]) S.push({ p: [(x0 + x1) / 2, y, z], s: [x1 - x0, 0.3, 0.3] }); for (const x of [x0, x1]) S.push({ p: [x, y, (z0 + z1) / 2], s: [0.3, 0.3, z1 - z0] }); }
    return S;
  };
  const scafA = new THREE.Group(); scene.add(scafA);
  instBoxes(scafA, scafM, [...scaffold(WX - 3, CX1 + 4, -AZ - 6, AZ + 6, 40, 8), ...scaffold(TWX - 12, TWX + 12, TWZ - 12, TWZ + 12, 72), ...scaffold(TWX - 12, TWX + 12, -TWZ - 12, -TWZ + 12, 72)]);
  const scafB = new THREE.Group(); scene.add(scafB);
  instBoxes(scafB, scafM, [...scaffold(NX0, TRX1, -AZ - 6, AZ + 6, 46, 8), ...scaffold(TWX - 12, TWX + 12, -TWZ - 12, -TWZ + 12, 60)]);

  // medieval wooden crane on the south tower stump
  const crane = new THREE.Group(); scene.add(crane);
  const craneBody = new THREE.Group(); crane.add(craneBody);
  const woodM = M(0x6b4a2e), woodL = M(0x8a6440);
  kit.box(craneBody, [7, 0.8, 7], 0, [0, 0, 0], { material: woodL });
  kit.box(craneBody, [4.6, 7, 4.6], 0, [0, 0.8, 0], { material: woodM });
  const chRoof = kit.box(craneBody, [5.2, 2.6, 5.2], 0, [0, 7.8, 0], { material: M(0x5d4632) }); chRoof.geometry = gGeo; chRoof.scale.set(5.6, 3, 5.6); chRoof.position.y = 7.8;
  const wheel = new THREE.Group(); wheel.position.set(0, 4.2, 2.9); craneBody.add(wheel);
  const tor = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.28, 6, 18), woodL); tor.castShadow = true; wheel.add(tor);
  for (let k = 0; k < 4; k++) { const sp = kit.box(wheel, [5.6, 0.25, 0.25], 0, [0, 0, 0], { material: woodL, center: true }); sp.rotation.z = k * Math.PI / 4; }
  const boomTip = V3(-15, 17, 0);
  kit.rod(craneBody, [-1.5, 6, 0], boomTip.toArray(), 0.55, 0, { material: woodM, shadow: true });
  kit.rod(craneBody, [1.5, 8, 0], boomTip.toArray(), 0.25, 0, { material: woodL });
  const nestPlat = kit.box(craneBody, [2.6, 0.4, 2.6], 0, [boomTip.x, boomTip.y, 0], { material: woodL, center: true });
  const nest = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.4, 6, 12), M(0x9b7a4a)); nest.rotation.x = HALF_PI; nest.position.set(boomTip.x, boomTip.y + 0.5, 0); craneBody.add(nest);
  const rope = kit.rod(craneBody, [boomTip.x, boomTip.y - 0.2, 0], [boomTip.x, 4, 0], 0.08, 0x333333);
  const ropeStone = kit.box(craneBody, [1.8, 1.1, 1.2], 0xb8ae98, [boomTip.x, 3, 0]);
  crane.position.set(TWX, STUMP, TWZ); crane.rotation.y = -0.7;
  scene.updateMatrixWorld(true);
  const nestWorld = () => { crane.updateMatrixWorld(true); return nest.getWorldPosition(new THREE.Vector3()); };
  const nw0 = nestWorld();

  // money chest + coins (S3, S5)
  const CH = V3(-95, 0, 36);
  const chest = new THREE.Group(); chest.position.copy(CH); chest.rotation.y = 0.5; scene.add(chest);
  kit.box(chest, [3, 1.8, 2], 0x7a5230, [0, 0, 0]);
  kit.box(chest, [3.1, 0.25, 2.1], 0xc9a24a, [0, 0.9, 0]);
  const lid = new THREE.Group(); lid.position.set(0, 1.8, -1); chest.add(lid);
  kit.box(lid, [3.1, 0.5, 2.1], 0x6b4628, [0, 0, 1.05]);
  const goldPile = kit.box(chest, [2.7, 0.4, 1.7], GOLD, [0, 1.45, 0], { emissive: 0x6b4a00, emissiveIntensity: 0.5 });
  const coinM = M(GOLD, { metalness: 0.6, roughness: 0.3, emissive: 0x7a5a00, emissiveIntensity: 0.5 });
  const NC = 40, coins = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 12), coinM, NC); coins.castShadow = true; coins.frustumCulled = false; scene.add(coins);
  const coinDir = Array.from({ length: NC }, (_, i) => { const r = rng(100 + i); return { a: r() * Math.PI * 2, v: 4 + r() * 5, up: 7 + r() * 5, d: r() * 1.4, sp: r() * 10 }; });
  const doneB = kit.bubble(scene, 'Done yet?', [0, 0, 0], 1.3); doneB.visible = false;
  const asker = kit.person(scene, [CH.x - 2.5, 0, CH.z + 4]);

  // the facade drawing ("Plan F") at a mason's table on the plaza
  const PT = V3(-118, 0, -18);
  kit.box(scene, [3.0, 1.1, 5.0], 0x7a5a3a, [PT.x, 0, PT.z]);
  for (const s of [1, -1]) kit.person(scene, [PT.x + s * 3.2, 0, PT.z + 1.2]);
  const ptex = planTexture(), PW = 1.7, PH = 4;
  const half = [-1, 1].map(s => { const g = new THREE.Group(); scene.add(g); const m = planHalf(ptex, s, PW, PH); g.add(m); return g; });
  // Darmstadt + Paris houses, far west field
  const FX = -470, FZ = 230;
  kit.plane(scene, [220, 160], P.grass, [FX, 0.05, FZ]);
  const rF = rng(44); for (let k = 0; k < 30; k++) kit.tree(scene, [FX - 100 + rF() * 200, 0, FZ - 70 + rF() * 40], 1.4 + rF());
  const houseAt = (x, z, mansard) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [12, 9, 9], mansard ? 0xeadcc2 : 0xf1e7d4, [0, 0, 0]);
    if (!mansard) for (let k = -2; k <= 2; k++) kit.box(g, [0.5, 9, 9.2], 0x6b4a2e, [k * 2.6, 0, 0]);
    for (let k = -1; k <= 1; k++) kit.box(g, [1.6, 2.2, 9.3], 0x55657a, [k * 3.6, 3.2, 0]);
    const rf = kit.box(g, [12.6, 5, 9.6], 0x9c5a45, [0, 9, 0]); rf.geometry = gGeo; rf.scale.set(12.8, mansard ? 4.5 : 6, 9.8); rf.position.y = 9; rf.material = kit.mat(mansard ? 0x5d6670 : 0x9c5a45);
    kit.box(g, [3.2, 3, 0.6], 0x2a2018, [0, 10.2, 4.3]);                 // open attic hatch
    kit.box(g, [1.4, 3, 1], 0xc98d6e, [3.5, 12, 0]);
    return g;
  };
  const hD = houseAt(FX - 34, FZ, false), hP = houseAt(FX + 34, FZ, true);
  houseAt(FX - 58, FZ - 6, true); houseAt(FX + 58, FZ - 4, false); houseAt(FX, FZ - 16, false);
  { const F = []; for (let x = FX - 80; x < FX + 80; x += 2.5) for (const z of [FZ + 9, FZ + 30]) F.push({ p: [x, 0.6, z], s: [0.25, 1.2, 0.25] }, { p: [x + 1.25, 0.9, z], s: [2.5, 0.18, 0.12] });
    instBoxes(scene, M(0x8a6440), F); const rr = rng(77); for (let k = 0; k < 26; k++) kit.tree(scene, [FX - 75 + rr() * 150, 0, FZ + 33 + rr() * 14], 1.1 + rr() * 0.8); }
  const fieldWalk = []; for (let n = 0; n < 16; n++) fieldWalk.push({ p: kit.person(scene, [0, 0, 0]), z: FZ + 11 + (n % 4) * 4.5, v: (n % 2 ? 1 : -1) * (1.3 + (n % 3) * 0.3), o: n * 17 });
  on(t => fieldWalk.forEach((w, n) => w.p.position.set(FX - 75 + (((w.o + w.v * t) % 150) + 150) % 150, Math.abs(Math.sin(t * 7 + n)) * 0.1, w.z)));
  const pplF = kit.crowd(scene, 14, [FX - 60, FZ - 22, FX + 60, FZ - 10], 0, 9);
  const lblD = kit.label(scene, 'DARMSTADT · 1814', [FX - 34, 19.6, FZ], 2.2); lblD.visible = false;
  const lblP = kit.label(scene, 'PARIS', [FX + 34, 19.6, FZ], 2.2); lblP.visible = false;
  const PLAN = V3(FX, 0, FZ + 18);
  const viewers = [kit.person(scene, [PLAN.x - 2.3, 0, PLAN.z + 1.2]), kit.person(scene, [PLAN.x + 2.4, 0, PLAN.z + 0.8])];
  const dimLine = kit.rod(scene, [PLAN.x + 1.4, 0, PLAN.z + 0.1], [PLAN.x + 1.4, PH, PLAN.z + 0.1], 0.05, 0xff6b3d);
  const lbl4 = kit.label(scene, '4 m', [PLAN.x + 1.9, PH + 0.75, PLAN.z], 0.95, { color: '#ffd54a' }); lbl4.visible = false;

  // hauling by hand (S14) + steam engine (S15–S16)
  const HP = V3(-50, 0, 42);
  const hStone = kit.box(scene, [2.2, 1.2, 1.5], 0xb8ae98, [HP.x, 0, HP.z]);
  const tripod = [[-1.6, -1.2], [1.6, -1.2], [0, 1.6]].map(([dx, dz]) => kit.rod(scene, [HP.x + dx, 0, HP.z + dz], [HP.x, 7.5, HP.z], 0.15, 0x6b4a2e, { shadow: true }));
  const hRope1 = kit.rod(scene, [HP.x, 1.2, HP.z], [HP.x, 7.4, HP.z], 0.06, 0x333333);
  const pullers = [0, 1, 2, 3, 4].map(k => kit.person(scene, [HP.x + 3 + k * 1.3, 0, HP.z + 2.5]));
  const hRope2 = kit.rod(scene, [HP.x, 7.4, HP.z], [HP.x + 8.6, 1.1, HP.z + 2.5], 0.06, 0x333333);
  const heave = kit.bubble(scene, 'Heave!', [HP.x + 5, 4.2, HP.z + 2.5], 1.1); heave.visible = false;
  const EN = V3(-36, 0, 34);
  const engine = new THREE.Group(); engine.position.copy(EN); scene.add(engine);
  {
    const boil = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 6, 14), M(0x2f5a4a, { metalness: 0.3 })); boil.rotation.z = HALF_PI; boil.position.y = 2; boil.castShadow = true; engine.add(boil);
    for (const x of [-2, 0, 2]) { const b = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.1, 6, 16), M(0xc9a24a, { metalness: 0.6 })); b.rotation.y = HALF_PI; b.position.set(x, 2, 0); engine.add(b); }
    kit.box(engine, [6.4, 0.5, 3.4], 0x4a4038, [0, 0, 0]);
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 6, 10), M(0x2a2a2a)); ch.position.set(2.3, 5.5, 0); ch.castShadow = true; engine.add(ch);
    kit.box(engine, [1.6, 2.4, 2.2], 0x3a3f45, [-3.6, 0, 0]);
  }
  const fly = new THREE.Group(); fly.position.set(-1, 2.4, 2.1); engine.add(fly);
  { const ft = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.22, 6, 20), M(IRON, { metalness: 0.5 })); ft.castShadow = true; fly.add(ft);
    for (let k = 0; k < 3; k++) { const sp = kit.box(fly, [4.2, 0.18, 0.18], 0, [0, 0, 0], { material: M(IRON), center: true }); sp.rotation.z = k * Math.PI / 3; } }
  const puffM = Array.from({ length: 10 }, () => new THREE.MeshStandardMaterial({ color: 0xf4f4f4, transparent: true, opacity: 0.8, depthWrite: false, roughness: 1 }));
  const puffs = puffM.map(m => { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), m); s.position.copy(EN).add(V3(2.3, 8.5, 0)); scene.add(s); return s; });
  const PUL = V3(-50, STUMP + 4, TWZ + TW / 2 + 3);     // hoist pulley on the tower scaffold
  const hoistRope = kit.rod(scene, [PUL.x, 0, PUL.z], PUL.toArray(), 0.08, 0x333333);
  const driveRope = kit.rod(scene, EN.clone().add(V3(-3.6, 2, 0)).toArray(), PUL.toArray(), 0.08, 0x333333);
  const hoistStones = [0, 1, 2].map(() => kit.box(scene, [1.8, 1.1, 1.3], 0xb8ae98, [0, 0, 0], { center: true }));
  // iron roof trusses (x-ray during S16)
  const truss = [];
  for (let x = NX0 + 2; x <= CX1; x += 4) {
    const k = x;
    const A = V3(x, HV + 1.2, -CZ - 1), B = V3(x, HV + 1.2, CZ + 1), Cc = V3(x, RIDGE - 0.6, 0);
    truss.push({ a: A, b: Cc, w: 0.45, k }, { a: B, b: Cc, w: 0.45, k }, { a: A, b: B, w: 0.35, k }, { a: V3(x, HV + 1.2, 0), b: Cc, w: 0.3, k });
    truss.push({ a: V3(x, HV + 1.2, -CZ / 2), b: Cc.clone().lerp(A, 0.5), w: 0.22, k }, { a: V3(x, HV + 1.2, CZ / 2), b: Cc.clone().lerp(B, 0.5), w: 0.22, k });
    if (x + 4 <= CX1) for (const f of [0.33, 0.66]) for (const s of [-1, 1]) { const p = Cc.clone().lerp(s < 0 ? A : B, f); truss.push({ a: p, b: p.clone().add(V3(4, 0, 0)), w: 0.2, k: k + 2 }); }
  }
  for (let z = -TRZ + 2; z <= TRZ - 2; z += 4) {
    if (Math.abs(z) < CZ + 2) continue;
    const xc = (TRX0 + TRX1) / 2, A = V3(xc - CZ - 1, HV + 1.2, z), B = V3(xc + CZ + 1, HV + 1.2, z), Cc = V3(xc, RIDGE - 0.6, z);
    truss.push({ a: A, b: Cc, w: 0.45, k: xc + Math.abs(z) * 0.3 }, { a: B, b: Cc, w: 0.45, k: xc + Math.abs(z) * 0.3 }, { a: A, b: B, w: 0.35, k: xc + Math.abs(z) * 0.3 });
  }
  const trussMesh = instSegs(scene, M(0x8e3b2a, { metalness: 0.4, roughness: 0.5, emissive: 0x401008, emissiveIntensity: 0.4 }), truss);

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const nestB = kit.bubble(scene, 'My nest!', [0, 0, 0], 1.5); nestB.visible = false;

  // fireworks (S19)
  const NF = 160, fw = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.0, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), NF);
  const fwCols = [0xffd54a, 0xff6b3d, 0x8fd3ff, 0xff9ad5];
  const fwDir = Array.from({ length: NF }, (_, i) => { const r = rng(500 + i); const th = r() * Math.PI * 2, ph = Math.acos(2 * r() - 1); return V3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)); });
  for (let i = 0; i < NF; i++) fw.setColorAt(i, new THREE.Color(fwCols[Math.floor(i / 40)]));
  fw.visible = false; fw.frustumCulled = false; scene.add(fw);
  const fwBursts = [[TWX - 30, 150, 60], [TWX + 40, 170, -40], [TWX - 10, 185, 10], [TWX + 60, 140, 50]];

  // ---------------- HUD labels (screen-anchored, kept out of the caption band) ----------------
  const HUD_D = 10;
  const hudH = HUD_D * Math.tan(THREE.MathUtils.degToRad(25));   // half frame height at HUD_D for fov 50
  const mkHud = (text, frac, opts) => {
    const s = kit.label(scene, text, [0, 0, 0], 2 * hudH * frac, opts);
    const maxW = 2 * hudH * 0.84;
    if (s.scale.x > maxW) { s.scale.multiplyScalar(maxW / s.scale.x); }
    s.userData.baseScale = s.scale.clone(); s.visible = false; return s;
  };
  const huds = [];
  const hud = (text, a, b, ny, frac = 0.13, opts = { color: '#ffd54a' }) => { const s = mkHud(text, frac, opts); huds.push({ s, a, b, ny }); return s; };
  hud('1248', 1.0, T0(1), 0.62, 0.15);
  hud('1322', at(/1322/, T0(4), T0(4) + 3.5), T1(4) + 0.1, 0.62, 0.15);
  hud('WORK STOPS', T0(6) + 2.0, T1(6) + 0.1, 0.62, 0.11, { color: '#ffffff' });
  [['1600', 0.3], ['1700', 1.5], ['1800', 2.7]].forEach(([y, d]) => hud(y, T0(7) + d, T0(7) + d + 1.2, 0.62, 0.14, { color: '#ffffff' }));
  hud('1842', at(/1842/, T0(13), T0(13) + 0.6), T1(13) + 0.1, 0.62, 0.15);
  hud('STEAM ENGINE', T0(16) + 0.15, T0(16) + 1.9, 0.62, 0.1, { color: '#ffffff' });
  hud('IRON ROOF', T0(16) + 2.0, T1(16) + 0.1, 0.62, 0.11, { color: '#ffffff' });
  hud('157 m', at(/157/, T0(18), T0(18) + 3), T1(18) + 0.1, 0.62, 0.15);
  hud('632 YEARS', at(/632/, T0(19), T0(19) + 2.5), T1(19) + 0.1, 0.64, 0.14);
  hud("WORLD'S TALLEST", at(/tallest/, T0(19), T0(19) + 4), T1(19) + 0.1, -0.66, 0.1, { color: '#ffffff' });
  const titleS = hud('COLOGNE CATHEDRAL', T0(20) + 0.5, T0(21) + 0.2, 0.66, 0.12, { color: '#ffffff' });
  hud('Cologne · 1248–1880', T0(20) + 1.0, T0(21) + 0.2, -0.68, 0.075, { color: '#ffe2b8' });
  const placeHuds = (t) => {
    camera.updateMatrixWorld();
    const f = new THREE.Vector3(); camera.getWorldDirection(f);
    const r = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const hh = HUD_D * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), k = hh / hudH;
    for (const h of huds) {
      vis(h.s, t, h.a, h.b); if (!h.s.visible) continue;
      h.s.position.copy(camera.position).addScaledVector(f, HUD_D).addScaledVector(u, h.ny * hh);
      const kk = t < h.a ? 0 : prog(t, h.a, 0.4, ease.back);
      h.s.scale.copy(h.s.userData.baseScale).multiplyScalar(Math.max(0.001, kk) * k);
    }
  };

  // ---------------- timeline ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120 + sun.userData.dx, sun.position.y, z + 140); };
  sun.userData.dx = 0;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3();
  on(t => {
    const gold = prog(t, T0(20) - 0.2, 1.6);
    setGolden(gold);
    const away = t >= T0(10) && t < T0(13);
    focusSun(away ? FX : -20, away ? FZ : 0);

    // S0 foundations + workers
    found.visible = t < T0(4) + 0.5;
    workers.forEach((p, n) => {
      const b = workerBase[n]; p.visible = t < T0(4) || (t >= T0(13) && t < T0(17));
      p.position.set(b.x + Math.sin(t * 0.7 + n) * 3, Math.abs(Math.sin(t * 7 + n)) * 0.12, b.z + Math.cos(t * 0.6 + n * 1.3) * 2.5);
      p.rotation.y = t * 0.5 + n;
    });

    // S1–S3 ghost + scaffolds
    const gUp = prog(t, T0(1) + 0.05, 1.4, ease.out), gFade = prog(t, T0(3) + 1.6, 1.6);
    ghost.visible = t >= T0(1) && t < T0(4);
    ghost.scale.y = Math.max(0.001, gUp);
    ghostM.opacity = 0.3 * (1 - gFade);
    scafA.visible = t >= T0(1) + 0.3 && t < T0(3) + 2.4;
    scafA.scale.y = Math.max(0.001, prog(t, T0(1) + 0.3, 1.2, ease.out) * (1 - prog(t, T0(3) + 1.6, 0.8)));

    // S3/S5 chest + coins
    chest.visible = t >= T0(3) - 0.05 && t < T0(7);
    asker.visible = chest.visible;
    lid.rotation.x = -1.2 * prog(t, T0(3) + 0.3, 0.4, ease.back);
    const drain = t < T0(5) ? prog(t, T0(3) + 0.5, 3) * 0.5 : 0.5 + 0.5 * prog(t, T0(5) + 0.2, 1.6);
    goldPile.scale.y = Math.max(0.02, 1 - drain); goldPile.position.y = 1.25 + 0.2 * (1 - drain);
    const coinOn = (t >= T0(3) + 0.4 && t < T0(4)) || (t >= T0(5) && t < T0(6) + 1);
    coins.visible = coinOn;
    if (coinOn) {
      const base = t < T0(4) ? T0(3) + 0.4 : T0(5);
      for (let i = 0; i < NC; i++) {
        const c = coinDir[i], tt = ((t - base) * 1.1 + c.d) % 1.6;
        pv.set(CH.x + Math.cos(c.a) * c.v * tt, 1.9 + c.up * tt - 9.8 * tt * tt, CH.z + Math.sin(c.a) * c.v * tt);
        if (pv.y < 0.05) pv.y = -5;
        q.setFromEuler(new THREE.Euler(t * c.sp, t * 3, 0)); sc.setScalar(1);
        coins.setMatrixAt(i, m4.compose(pv, q, sc));
      }
      coins.instanceMatrix.needsUpdate = true;
    }
    doneB.position.set(CH.x - 2.5, 4.4, CH.z + 4);
    vis(doneB, t, T0(3) + 1.6, T0(4)); if (doneB.visible) pop(doneB, t, T0(3) + 1.6);

    // S4 choir rises, temp wall drops in
    choir.visible = t >= T0(4);
    choir.scale.y = Math.max(0.001, prog(t, T0(4) + 0.1, 2.2, ease.out));
    const twIn = prog(t, T0(4) + 2.4, 0.9, ease.out), twOut = prog(t, T0(13) + 0.1, 1.0, ease.in);
    tempWall.visible = t >= T0(4) + 2.4 && twOut < 1;
    tempWall.position.y = (1 - twIn) * 60 - twOut * (HV + 2);

    // S6 nave low + south tower stump + north stub
    naveLow.visible = t >= T0(6) && t < T0(13) + 1.6;
    naveLow.scale.y = Math.max(0.001, prog(t, T0(6) + 0.1, 1.4, ease.out) * (1 - prog(t, T0(13) + 0.6, 1.0)));
    const sH = t < T0(6) ? 0 : STUMP * prog(t, T0(6) + 0.2, 1.8, ease.out);
    const upH = prog(t, T0(18) + 0.2, D(18) - 0.7, ease.inOut);
    towerS.userData.setH(t >= T0(18) ? lerp(STUMP, TOP + 1, upH) : sH);
    const nH = t < T0(6) ? 0 : (t < T0(13) ? 6 * prog(t, T0(6) + 0.2, 1) : lerp(6, STUMP, prog(t, T0(13) + 0.5, 2.6, ease.out)));
    towerN.userData.setH(t >= T0(18) ? lerp(STUMP, TOP + 1, upH) : nH);
    // crane: drops onto the stump, wheel turns, removed in S17
    const cIn = prog(t, T0(6) + 1.8, 0.6, ease.out);
    const remK = prog(t, T0(17) + 1.3, 2.2, ease.inOut);
    crane.visible = t >= T0(6) + 1.8 && remK < 1;
    crane.position.set(TWX + remK * 6, STUMP + (1 - cIn) * 30 - remK * remK * 70 + Math.sin(remK * Math.PI) * 6, TWZ + remK * 28);
    crane.rotation.y = -0.7 + remK * 0.6; crane.rotation.z = remK * 0.25;
    wheel.rotation.z = t * 1.6;
    const swing = t >= T0(7) && t < T0(9) ? Math.sin((t - T0(7)) * 1.2) * 0.25 : 0;
    craneBody.rotation.y = swing;
    ropeStone.position.y = 3 + Math.sin(t * 1.3) * 1.2; kit.growRod(rope, 1);

    // S7 city grows over the centuries
    const grow = t < T0(7) ? 0 : prog(t, T0(7) + 0.2, D(7) - 0.4, ease.linear);
    lateMeshes.forEach(m => m.userData.reveal(grow));

    // S9–S12 the drawing: table -> blown away & torn -> Darmstadt / Paris -> joined, 4 m tall
    half.forEach((g, k) => {
      const s = k ? 1 : -1;
      g.visible = t >= T0(9) && t < T0(13);
      if (!g.visible) return;
      let pos, rx = 0, ry = 0, rz = 0, sc2 = 1.0;
      if (t < T0(10)) {                               // lying on the table, then lifts, tears, flies
        const lift = prog(t, T0(9) + 0.3, 1.6, ease.in), tear = prog(t, T0(9) + 0.9, 0.6);
        pos = V3(PT.x + s * tear * 1.2 + s * lift * 10, 1.16 + lift * 16, PT.z + 2 - lift * 6 * (k ? 1 : 0.4));
        rx = -HALF_PI * (1 - lift * 0.7); rz = s * tear * 0.4 + lift * s * 2 * (t - T0(9)); ry = lift * s;
      } else if (t < T0(11)) {                        // lodged in the attics
        const hx = k ? hP.position.x : hD.position.x, d0 = k ? at(/Paris/, T0(10), T0(10) + 3.6) : T0(10) + 0.2;
        const kk = prog(t, d0, 0.7, ease.back);
        g.visible = t >= d0;
        pos = V3(hx, 9.5 + kk * 1.4, FZ + 4.8); sc2 = 1.45 * kk; ry = 0; rz = s * 0.12;
      } else {                                        // fly together and stand up, full size
        const kk = prog(t, T0(11) + 0.05, 1.0, ease.inOut);
        const hx = k ? hP.position.x : hD.position.x;
        const a = V3(hx, 11.4, FZ + 4.8), b = V3(PLAN.x, 0, PLAN.z);
        pos = a.clone().lerp(b, kk); pos.y += Math.sin(kk * Math.PI) * 8;
        sc2 = lerp(1.45, 1, kk); rz = s * 0.12 * (1 - kk);
        const join = prog(t, T0(11) + 0.9, 0.3, ease.back);
        pos.x += s * 0.6 * (1 - join);
      }
      g.position.copy(pos); g.rotation.set(rx, ry, rz); g.scale.setScalar(Math.max(0.001, sc2));
    });
    vis(lblD, t, T0(10) + 0.4, T0(11)); if (lblD.visible) pop(lblD, t, T0(10) + 0.4);
    const pAt = at(/Paris/, T0(10), T0(10) + 3.6);
    vis(lblP, t, pAt, T0(11)); if (lblP.visible) pop(lblP, t, pAt);
    dimLine.visible = t >= T0(12) + 0.3 && t < T0(13); kit.growRod(dimLine, prog(t, T0(12) + 0.3, 0.8, ease.out));
    const a4 = at(/^four/i, T0(12), T0(12) + 1.4);
    vis(lbl4, t, a4, T0(13)); if (lbl4.visible) pop(lbl4, t, a4);
    viewers.forEach((p, n) => { p.rotation.y = Math.sin(t * 2 + n) * 0.3; p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.06; });
    pplF.forEach((p, n) => { p.position.x += Math.sin(t * 0.9 + n) * 0.03; });

    // S13 restart: full nave rises, scaffold
    naveFull.visible = t >= T0(13) + 0.3;
    naveFull.scale.y = Math.max(0.001, prog(t, T0(13) + 0.3, 2.4, ease.out));
    scafB.visible = t >= T0(13) && t < T0(16) + 1.6;
    scafB.scale.y = Math.max(0.001, prog(t, T0(13), 0.8, ease.out) * (1 - prog(t, T0(16) + 0.8, 0.8)));

    // S14 hauling by hand
    const haul = t >= T0(14) - 0.05 && t < T0(16);
    [hStone, hRope1, hRope2, ...tripod, ...pullers].forEach(o => (o.visible = haul));
    if (haul) {
      const jig = Math.max(0, Math.sin((t - T0(14)) * 3.2)) * 0.5;
      hStone.position.y = jig; hRope1.position.y = 1.2 + jig; hRope1.scale.y = 6.2 - jig;
      pullers.forEach((p, k) => { p.rotation.z = 0.35 + Math.sin(t * 3.2 + k * 0.3) * 0.12; p.position.x = HP.x + 3 + k * 1.3 + Math.sin(t * 3.2) * 0.25; });
    }
    vis(heave, t, T0(14) + 0.8, T0(15)); if (heave.visible) pop(heave, t, T0(14) + 0.8);
    // S15–S16 steam engine
    const eIn = prog(t, T0(15) - 0.1, 0.5, ease.back);
    engine.visible = t >= T0(15) - 0.1 && t < T0(18) + 1.5;
    engine.scale.setScalar(Math.max(0.001, eIn));
    fly.rotation.z = -(t - T0(15)) * 5;
    puffs.forEach((p, k) => {
      const ph = ((t - T0(15)) * 0.9 + k / puffs.length) % 1;
      p.visible = engine.visible && t > T0(15);
      p.position.set(EN.x + 2.3 + ph * 4, EN.y + 8.6 + ph * 12, EN.z - ph * 2);
      p.scale.setScalar(0.6 + ph * 3.2); puffM[k].opacity = 0.85 * (1 - ph);
    });
    const hoistOn = t >= T0(15) && t < T0(17);
    hoistRope.visible = driveRope.visible = hoistOn;
    hoistStones.forEach((b, k) => { b.visible = hoistOn; const ph = ((t - T0(15)) * 0.35 + k / 3) % 1; b.position.set(PUL.x, 1 + ph * (PUL.y - 3), PUL.z); b.rotation.y = ph * 3; });
    // iron trusses: x-ray roof during S16
    const xr = t >= T0(16) + 1.6 && t < T0(17) + 0.2 ? prog(t, T0(16) + 1.6, 0.5) * (1 - prog(t, T0(17) - 0.3, 0.5)) : 0;
    roofM.transparent = xr > 0; roofM.opacity = 1 - 0.85 * xr; roofM.depthWrite = xr < 0.5;
    trussMesh.visible = t >= T0(16) + 1.6;
    trussMesh.userData.reveal(t >= T0(16) + 1.6 ? lerp(NX0, CX1 + 4, prog(t, T0(16) + 1.7, D(16) - 2.0, ease.linear)) : -999);

    // S17 Gus nest gag, S21 Gus on the spire
    let gusOn = false;
    if (t >= T0(17) && t < T0(18)) {
      gusOn = true;
      const lift = prog(t, T0(17) + 1.3, 0.5, ease.out), settleIn = prog(t, T0(17), 0.8, ease.out);
      if (t < T0(17) + 1.3) { gus.position.set(nw0.x, nw0.y + 0.15 + (1 - settleIn) * 6, nw0.z); gus.userData.flap(t, settleIn < 0.98); gus.rotation.y = 1.9 + Math.sin(t * 2) * 0.1; }
      else { gus.position.set(nw0.x, nw0.y + 0.15 + lift * 1.2 + Math.sin(t * 6) * 0.15, nw0.z); gus.userData.flap(t, true); gus.rotation.y = 1.9 + Math.sin(t * 3) * 0.3; }
    } else if (t >= T0(21) - 0.2) {
      gusOn = true;
      const k = prog(t, T0(21) - 0.2, 1.4, ease.out);
      gus.position.set(TWX + lerp(-12, 0, k), 157.1 + lerp(12, 0, k), TWZ + lerp(14, 0, k));
      gus.rotation.y = 0.6 + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    nestB.position.set(nw0.x - 0.4, nw0.y + 3.4, nw0.z);
    vis(nestB, t, T0(17) + 2.4, T0(18)); if (nestB.visible) pop(nestB, t, T0(17) + 2.4);

    // S19 fireworks + bridge for the finale
    bridge.visible = t >= T0(19);
    fw.visible = t >= T0(19) && t < T0(20) + 0.6;
    if (fw.visible) {
      for (let i = 0; i < NF; i++) {
        const b = Math.floor(i / 40), bt = T0(19) + 0.3 + b * 1.1, tt = (t - bt);
        const ok = tt > 0 && tt < 2.2, c = fwBursts[b];
        const rr = 34 * ease.out(clamp(tt / 1.2));
        pv.set(c[0] + fwDir[i].x * rr, c[1] + fwDir[i].y * rr - tt * tt * 2, c[2] + fwDir[i].z * rr);
        sc.setScalar(ok ? Math.max(0.01, 1.4 * (1 - tt / 2.2)) : 0.001);
        fw.setMatrixAt(i, m4.compose(pv, q.identity(), sc));
      }
      fw.instanceMatrix.needsUpdate = true;
    }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [RIVER_X + 70, 24, 150], look: [RIVER_X + 10, 8, 100] }, to: { pos: [-2, 44, 108], look: [-30, 6, 30] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [-210, 70, 215], look: [-15, 45, 0] }, to: { pos: [-135, 40, 110], look: [-61, 38, 17] }, ease: ease.inOut, push: 0.05, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [CH.x - 16, 5, CH.z + 12], look: [CH.x, 2.2, CH.z] }, to: { pos: [CH.x - 8, 3.4, CH.z + 8], look: [CH.x + 1, 2, CH.z] }, drift: 0.35 })
    .add({ t0: T0(4), from: { pos: [-55, 48, 110], look: [40, 18, 0] }, to: { pos: [-12, 24, 64], look: [32, 22, 0] }, drift: 0.3 })
    .add({ t0: T0(5), from: { pos: [CH.x - 9, 3.2, CH.z + 9], look: [CH.x + 2, 2.2, CH.z - 2] }, to: { pos: [CH.x - 34, 10, CH.z + 46], look: [TWX, 30, TWZ] }, ease: ease.inOut, drift: 0.15 })
    .add({ t0: T0(7), orbit: { center: [TWX, STUMP, TWZ], radius: 95, radius2: 30, height: 30, height2: 10, a0: -0.2, a1: 1.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [PT.x + 5, 6, PT.z + 7], look: [PT.x, 1.2, PT.z + 1] }, to: { pos: [PT.x + 18, 9, PT.z + 22], look: [PT.x - 2, 12, PT.z - 4] }, drift: 0.2 })
    .add({ t0: T0(10), from: { pos: [hD.position.x - 14, 9, FZ + 26], look: [hD.position.x + 2, 10.5, FZ] }, to: { pos: [hP.position.x + 12, 9, FZ + 26], look: [hP.position.x - 2, 10.5, FZ] }, ease: k => 0.3 * k + 0.7 * ease.smooth(clamp((k - 0.4) / 0.42)), push: 0.05, drift: 0.3 })
    .add({ t0: T0(11), orbit: { center: [PLAN.x, 0, PLAN.z], radius: 16, radius2: 7, height: 7, height2: 2.2, a0: -0.9, a1: 0.5, lookY: 2.6 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [-40, 22, 130], look: [-20, 22, 0] }, to: { pos: [-45, 50, 98], look: [-20, 30, 0] }, drift: 0.3 })
    .add({ t0: T0(14), from: { pos: [HP.x - 11, 3.6, HP.z + 8], look: [HP.x + 2, 2.4, HP.z - 1] }, to: { pos: [HP.x - 9, 4.2, HP.z + 11], look: [EN.x - 2, 4, EN.z] }, drift: 0.15 })
    .add({ t0: T0(16), from: { pos: [EN.x - 4, 7, EN.z + 18], look: [EN.x - 6, 6, EN.z] }, to: { pos: [-30, 88, 42], look: [-5, 50, 0] }, ease: ease.inOut, drift: 0.15 })
    .add({ t0: T0(17), from: { pos: [nw0.x + 13, nw0.y + 3, nw0.z + 15], look: [nw0.x, nw0.y - 2.5, nw0.z] }, to: { pos: [nw0.x + 7, nw0.y + 2.5, nw0.z + 10], look: [nw0.x, nw0.y - 1.6, nw0.z] }, push: 0, drift: 0.3 })
    .add({ t0: T0(18), from: { pos: [TWX - 40, 40, 75], look: [TWX, 55, TWZ] }, to: { pos: [TWX - 75, 125, 100], look: [TWX, 128, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(19), orbit: { center: [TWX + 10, 0, 0], radius: 165, radius2: 140, height: 110, height2: 85, a0: 1.1, a1: -0.15, lookY: 105 }, push: 0 })
    .add({ t0: T0(20), from: { pos: [RIVER_X + 150, 45, -250], look: [-20, 70, 0] }, to: { pos: [RIVER_X + 40, 70, -170], look: [-30, 80, 0] }, ease: ease.linear, push: 0.1, drift: 0.25 })
    .add({ t0: T0(21), orbit: { center: [TWX, 140, TWZ], radius: 40, radius2: 24, height: 22, height2: 12, a0: 0.9, a1: 2.2, lookY: 11 }, push: 0 });

  dir.punch([T0(2), at(/1248/), at(/1322/), T0(8), at(/1814/), T0(11), at(/^four/i, T0(12)), at(/1842/), T0(15), at(/157/), at(/632/), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of huds) sfx.push({ t: h.a, type: 'pop' });
  sfx.push({ t: T0(4) + 3.2, type: 'thud' }, { t: T0(6) + 2.2, type: 'thud' }, { t: T0(8), type: 'ding' }, { t: T0(11) + 1.0, type: 'ding' },
    { t: T0(15), type: 'ding' }, { t: T0(17) + 2.4, type: 'pop' }, { t: T0(3) + 1.6, type: 'pop' }, { t: T0(14) + 0.8, type: 'pop' }, { t: T0(10) + 0.4, type: 'pop' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: make sure close shots are not blocked
  {
    towerS.userData.setH(STUMP); towerN.userData.setH(STUMP); choir.visible = naveFull.visible = true;
    scene.updateMatrixWorld(true);
    const occ = []; [choir, naveFull, towerS, towerN, townG].forEach(g => g.traverse(o => o.isMesh && occ.push(o)));
    for (const [name, tt] of [['chest', T0(3) + 1], ['haul', T0(14) + 1], ['nest', T0(17) + 1], ['plan', T0(12) + 1]]) {
      dir.apply(tt); const look = new THREE.Vector3(); camera.getWorldDirection(look);
      const tgt = name === 'chest' ? CH : name === 'haul' ? HP : name === 'plan' ? PLAN : nw0;
      if (!kit.isClear(occ, camera.position.toArray(), [tgt.x, tgt.y + 1, tgt.z], 0.5)) console.error(`cologne: shot '${name}' blocked`);
    }
  }

  return { director: dir, update: t => { updaters.forEach(f => f(t)); dir.apply(t); placeHuds(t); }, sfx };
}
