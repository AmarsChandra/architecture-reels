// Garabit Viaduct — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (1 unit = 1 m): the Truyère gorge runs along z, river at x ~ 0 (y = 0). Plateaus at y = 120 for |x| > 250.
// The railway runs along x at z = 0, track level YT = 121.6. Viaduct from x = -282 to 283: lattice piers on the
// slopes, a 165 m two-rib crescent arch (springings at x = ±82.5, y = 50; crown top at y = 112) under the middle.
// The arch is built as two cantilevered halves (pivot groups at the springings) held back by cables, closed by a
// key piece. Gus's lasso gag happens on temporary platforms at the two half-arch tips.
import { withFollow, placeHud, avoidBand, checkLabels, terrain, inst, beams } from './lib.js';
const LABELCHECK = false;

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const WD = words || [];
  const at = (re, after = 0, fb = null) => { const w = WD.find(w => w.s >= after - 0.05 && re.test(w.w)); return w && w.s < after + 8 ? w.s : fb; };
  const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const boxG = new THREE.BoxGeometry(1, 1, 1);
  const YT = 121.6;                                       // track level (top of ballast / deck floor)
  const SPX = 82.5, SPY = 50, RISE = 52, DEPTH = 10;      // arch springings and shape
  const yb = x => SPY + RISE * (1 - (x / SPX) ** 2);      // bottom chord
  const yt = x => SPY + (RISE + DEPTH) * (1 - (x / SPX) ** 2); // top chord (crescent: depth 0 at the hinges)
  const wz = x => 3.2 + 6.8 * (x / SPX) ** 2;             // rib half-spacing (wider at the springings)
  const PAN = 6.875;                                      // 24 panels across the span
  const GAP = PAN;                                        // the halves stop at |x| = GAP until the key piece

  // ---------------- terrain ----------------
  const nz = (x, z) => Math.sin(x * 0.043 + z * 0.021) * 0.8 + Math.sin(x * 0.017 - z * 0.037) * 1.1 + Math.sin(x * 0.091 + z * 0.067) * 0.4;
  const meander = z => 14 * Math.sin(z * 0.0062) * smooth(60, 220, Math.abs(z));
  function H0(x, z) {
    const a = Math.abs(x - meander(z));
    if (a < 14) return -1.5;
    const k = clamp((a - 14) / 236);
    let y = 120 * Math.pow(k, 0.71) + nz(x, z) * 9 * k * (1 - k) * 2;
    if (a > 250) y = 120 + 3 * Math.sin(x * 0.011 + z * 0.013) * smooth(262, 330, a) + 2 * Math.sin(z * 0.02 - x * 0.007) * smooth(262, 330, a);
    // flat corridor for the line on the plateau, and pads under the arch springings and piers
    if (Math.abs(z) < 11 && a > 246) y = lerp(y, 120, 1 - smooth(7, 11, Math.abs(z)));
    if (Math.abs(Math.abs(x) - SPX) < 12 && Math.abs(z) < 16) y = lerp(y, SPY - 1, (1 - smooth(6, 12, Math.abs(Math.abs(x) - SPX))) * (1 - smooth(11, 16, Math.abs(z))));
    return y;
  }
  const TX0 = -720, TZ0 = -720, TX1 = 720, TZ1 = 720, RES = 6;
  const GW = Math.round((TX1 - TX0) / RES) + 1, GH = Math.round((TZ1 - TZ0) / RES) + 1, grid = new Float32Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) grid[j * GW + i] = H0(TX0 + i * RES, TZ0 + j * RES);
  function H(x, z) {
    const fx = clamp((x - TX0) / RES, 0, GW - 1.001), fz = clamp((z - TZ0) / RES, 0, GH - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j;
    const g = (ii, jj) => grid[jj * GW + ii];
    return lerp(lerp(g(i, j), g(i + 1, j), a), lerp(g(i, j + 1), g(i + 1, j + 1), a), b);
  }
  const colorFn = (c, y, sl, x, z) => {
    if (y < 1) c.set(0x8f8676);
    else if (sl > 1.5) c.set((Math.floor(x / 11) + Math.floor(z / 9)) % 3 ? 0x8d877c : 0x9e978a);
    else if (sl > 0.8) c.set((Math.floor(x / 9) + Math.floor(z / 7)) % 3 ? 0x6b8f4e : 0x8a8a74);
    else if (y > 115) { const q = (Math.floor(x / 37) + Math.floor(z / 29)) % 3; c.set(q === 0 ? 0xa8cf7c : q === 1 ? 0x93c46e : 0xc5cf88); }
    else c.set((Math.floor(x / 17) + Math.floor(z / 13)) % 2 ? 0x7db55f : 0x6f9a52);
  };
  terrain(scene, [TX0, TZ0, TX1, TZ1], RES, H, colorFn);
  // river (later the reservoir lake): one big plane, the terrain hides all of it except the channel
  const waterM = kit.mat(0x5fa8cc, { unique: true, roughness: 0.25, metalness: 0.1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(1440, 1440), waterM); water.rotation.x = -Math.PI / 2; water.position.y = 0.2; water.receiveShadow = true; scene.add(water);
  // river ripples (moving foam dashes) for motion in low shots
  const foamM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.7 });
  const foamList = []; const rFo = rng(3); for (let i = 0; i < 160; i++) foamList.push({ x: (rFo() - 0.5) * 20, z: -500 + rFo() * 1000, l: 2 + rFo() * 5 });
  const foam = new THREE.InstancedMesh(boxG, foamM, foamList.length); foam.castShadow = false; foam.frustumCulled = false; scene.add(foam);
  const _fo = new THREE.Object3D();
  on(t => { foam.visible = water.position.y < 2; if (!foam.visible) return; foamList.forEach((f, i) => { const z = ((f.z + 500 - t * 6) % 1000 + 1000) % 1000 - 500; _fo.position.set(f.x + meander(z), 0.35, z); _fo.scale.set(0.35, 0.08, f.l); _fo.updateMatrix(); foam.setMatrixAt(i, _fo.matrix); }); foam.instanceMatrix.needsUpdate = true; });

  // ---------------- materials ----------------
  const ironM = kit.mat(0xb0412f, { unique: true, roughness: 0.6, metalness: 0.25 });
  const ironDk = kit.mat(0x8e3326, { unique: true, roughness: 0.6, metalness: 0.25 });
  const stoneM = kit.mat(0xc9bfae), railM = kit.mat(0x9aa1a8, { metalness: 0.5, roughness: 0.4 }), sleeperM = kit.mat(0x6b5a4a), bedM = kit.mat(0xa89b86);
  const glowM = kit.mat(0xff8a2f, { unique: true, emissive: 0xff6a1a, emissiveIntensity: 0.9 });

  // ---------------- track on the plateaus ----------------
  function straightTrack(x0, x1, bed = true) {
    const g = new THREE.Group(); scene.add(g); const L = x1 - x0, mx = (x0 + x1) / 2;
    if (bed) { kit.box(g, [L, 2.2, 5.6], 0, [mx, YT - 2.2, 0], { material: bedM }); }
    for (const z of [-0.72, 0.72]) kit.box(g, [L, 0.14, 0.12], 0, [mx, YT + 0.15, z], { material: railM });
    const sl = []; for (let x = x0 + 0.5; x < x1; x += 1) sl.push({ p: [x, YT + 0.07, 0], s: [0.28, 0.14, 2.3] });
    inst(g, sleeperM, sl, boxG);
    return g;
  }
  straightTrack(-720, -282); straightTrack(283, 720);
  const deckTrack = straightTrack(-282, 283, false); deckTrack.visible = false;
  // fence posts along the left plateau line (hook motion)
  const postList = []; for (let x = -715; x < -262; x += 3.2) postList.push({ p: [x, 119.6, 5.2], s: [0.22, 1.7, 0.22] }, { p: [x + 1.6, 119.6, -5.2], s: [0.22, 1.7, 0.22] });
  inst(scene, kit.mat(0x7a5a3a), postList, boxG);
  const wireList = []; for (let x = -715; x < -262; x += 3.2) for (const hy of [0.8, 1.25]) wireList.push({ p: [x + 1.6, 119.6 + hy, 5.2], s: [3.25, 0.05, 0.05] });
  inst(scene, kit.mat(0x5a4a3a), wireList, boxG, false);
  // buffer stop at the cliff edge (before the viaduct exists)
  const bufferStop = new THREE.Group(); scene.add(bufferStop); bufferStop.position.set(-266, YT, 0);
  kit.box(bufferStop, [1.2, 1.6, 3.4], 0x3c4148, [0, 0, 0]); kit.box(bufferStop, [0.5, 0.6, 3.6], 0xd8452f, [0.7, 0.8, 0]);

  // ---------------- trains (from semmering-railway, trimmed) ----------------
  const LOCO = 9.5, WAG = 7, TGAP = 0.9;
  const wheelGeo = new THREE.CylinderGeometry(1, 1, 0.16, 14), puffGeo = new THREE.IcosahedronGeometry(1, 0);
  function makeTrain(nW, color = 0x2b2f36, accent = 0xc23b2e, scale = 1) {
    const cars = [];
    const bodyM = kit.mat(color, { metalness: 0.2, roughness: 0.5 }), accM = kit.mat(accent), blackM = kit.mat(0x1d1f23), brassM = kit.mat(0xd9a441, { metalness: 0.5, roughness: 0.4 });
    { const g = new THREE.Group(); scene.add(g); const wheels = [];
      kit.box(g, [LOCO, 0.6, 2.4], 0, [0, 0.75, 0], { material: blackM });
      const boiler = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 6.2, 14), bodyM); boiler.rotation.z = Math.PI / 2; boiler.position.set(0.9, 2.25, 0); boiler.castShadow = true; g.add(boiler);
      const sb = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.9, 14), blackM); sb.rotation.z = Math.PI / 2; sb.position.set(4.0, 2.25, 0); g.add(sb);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 1.8, 10), blackM); ch.position.set(3.8, 3.9, 0); g.add(ch);
      const chT = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.45, 0.5, 10), blackM); chT.position.set(3.8, 4.8, 0); g.add(chT);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), brassM); dome.position.set(1.2, 3.35, 0); g.add(dome);
      kit.box(g, [2.6, 3.0, 2.5], 0, [-2.9, 1.0, 0], { material: bodyM });
      kit.box(g, [2.9, 0.3, 2.8], 0, [-2.9, 4.0, 0], { material: blackM });
      for (const z of [-1.27, 1.27]) kit.box(g, [1.0, 0.9, 0.05], 0x9fc3dc, [-2.7, 2.9, z]);
      kit.box(g, [0.25, 0.5, 2.6], 0, [4.6, 0.9, 0], { material: accM });
      kit.box(g, [0.3, 0.5, 0.5], 0xfff2c0, [4.55, 2.4, 0], { emissive: 0xfff2c0, emissiveIntensity: 1 });
      kit.box(g, [6.6, 0.18, 2.7], 0, [0.6, 1.2, 0], { material: accM });
      for (const [x, r] of [[2.6, 0.55], [0.6, 0.95], [-1.4, 0.95]]) for (const z of [-1.08, 1.08]) {
        const wg = new THREE.Group(); wg.position.set(x, r + 0.05, z); g.add(wg);
        const w = new THREE.Mesh(wheelGeo, accM); w.rotation.x = Math.PI / 2; w.scale.set(r, 1, r); wg.add(w);
        const sp = new THREE.Mesh(boxG, blackM); sp.scale.set(r * 1.7, 0.16, 0.2); sp.position.z = Math.sign(z) * 0.1; wg.add(sp);
        wheels.push({ wg, r });
      }
      const rod = kit.box(g, [2.3, 0.14, 0.12], 0x9aa1a8, [0, 0, 0], { center: true }); rod.position.set(-0.4, 0.8, 1.22);
      const puffs = []; for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(puffGeo, kit.mat(0xf2f2f2, { unique: true, transparent: true, opacity: 0.8 })); m.castShadow = false; g.add(m); puffs.push(m); }
      g.scale.setScalar(scale); cars.push({ g, wheels, len: LOCO * scale, rod, puffs, loco: true });
    }
    const wagM = [kit.mat(0x8a5a3c), kit.mat(0x2e5a8c), kit.mat(0x7d8a5a)];
    for (let i = 0; i < nW; i++) { const g = new THREE.Group(); scene.add(g); const wheels = [];
      kit.box(g, [WAG, 0.4, 2.3], 0, [0, 0.8, 0], { material: blackM });
      kit.box(g, [WAG - 0.3, 2.2, 2.4], 0, [0, 1.2, 0], { material: wagM[i % 3] });
      for (let k = -2; k <= 2; k++) for (const z of [-1.22, 1.22]) kit.box(g, [0.8, 0.8, 0.05], 0xf2e6c4, [k * 1.25, 2.0, z]);
      kit.box(g, [WAG - 0.1, 0.3, 2.6], 0, [0, 3.4, 0], { material: kit.mat(0x5a5f66) });
      for (const x of [-WAG / 2 + 1.3, WAG / 2 - 1.3]) for (const z of [-1.0, 1.0]) { const wg = new THREE.Group(); wg.position.set(x, 0.55, z); g.add(wg); const w = new THREE.Mesh(wheelGeo, blackM); w.rotation.x = Math.PI / 2; w.scale.set(0.5, 1, 0.5); wg.add(w); wheels.push({ wg, r: 0.5 }); }
      g.scale.setScalar(scale); cars.push({ g, wheels, len: WAG * scale });
    }
    cars.forEach(c => (c.g.visible = false));
    return { cars };
  }
  function placeTrain(tr, fn, u, t) {
    let off = 0;
    tr.cars.forEach((c, i) => {
      const uc = u - off - c.len / 2; off += c.len + TGAP;
      const f = fn(uc + c.len / 2 - 1.2), b = fn(uc - c.len / 2 + 1.2);
      const dx = f.x - b.x, dy = f.y - b.y, dz = f.z - b.z, hl = Math.hypot(dx, dz) || 1e-3;
      c.g.position.set((f.x + b.x) / 2, (f.y + b.y) / 2 + 0.2, (f.z + b.z) / 2);
      c.g.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, hl), 'YZX');
      c.g.visible = true;
      c.wheels.forEach(w => (w.wg.rotation.z = -uc / w.r));
      if (c.rod) { const a = -uc / 0.95; c.rod.position.set(-0.4 + Math.cos(a) * 0.45, 0.95 + Math.sin(a) * 0.45, 1.22); }
      if (c.puffs) c.puffs.forEach((m, k) => { const a = ((t * 1.6 + k / c.puffs.length) % 1); m.position.set(3.8 - a * 7, 5.2 + a * 3.2, Math.sin(k * 2.1) * 0.6 * a); m.scale.setScalar(0.5 + a * 1.8); m.material.opacity = 0.85 * (1 - a); });
    });
  }
  const hideTrain = tr => tr.cars.forEach(c => (c.g.visible = false));
  const trainA = makeTrain(3);
  const trainZ = makeTrain(2, 0x2b2f36, 0x2e6fc2, 0.9);   // the train on the naive zigzag
  const lineFn = u => ({ x: u, y: YT, z: 0 });

  // ---------------- naive zigzag route (S1-S2) ----------------
  const ZZ = [[-300, 0], [-250, 0], [-225, -70], [-190, 60], [-150, -70], [-112, 55], [-72, -60], [-40, 30], [-20, 0], [20, 0], [40, -30], [72, 60], [112, -55], [150, 70], [190, -60], [225, 70], [250, 0], [300, 0]];
  const zzCurve = new THREE.CatmullRomCurve3(ZZ.map(([x, z]) => V3(x, 0, z)), false, 'centripetal');
  const ZL = zzCurve.getLength(), ZN = Math.ceil(ZL / 3), zzPts = zzCurve.getSpacedPoints(ZN);
  const ZP = u => { const f = clamp(u / ZL) * ZN, i = Math.min(ZN - 1, Math.floor(f)), k = f - i; const a = zzPts[i], b = zzPts[i + 1]; const x = lerp(a.x, b.x, k), z = lerp(a.z, b.z, k); return { x, y: Math.max(H(x, z), 3) + 0.6, z }; };
  const zzList = []; for (let u = 0; u < ZL - 3; u += 3) { const a = ZP(u), b = ZP(u + 3); const dx = b.x - a.x, dz = b.z - a.z, dy = b.y - a.y, hl = Math.hypot(dx, dz); zzList.push({ p: [(a.x + b.x) / 2, (a.y + b.y) / 2 + 0.2, (a.z + b.z) / 2], s: [hl + 0.4, 1.0, 5], r: Math.atan2(-dz, dx), rz: Math.atan2(dy, hl) }); }
  const zz = inst(scene, glowM, zzList, boxG, false); zz.visible = false; zz.frustumCulled = false; const zzN = zzList.length;
  // low bridge over the river on the zigzag
  const lowBr = kit.box(scene, [44, 1.2, 6], 0x8a8f96, [0, 2.6, 0]); lowBr.visible = false;
  // tunnel portals on the zigzag
  const portals = []; const darkM = new THREE.MeshBasicMaterial({ color: 0x141416 });
  for (const u of [0.17, 0.33, 0.67, 0.84]) {
    const s = u * ZL, p = ZP(s), q = ZP(s + 2); const g = new THREE.Group(); g.position.set(p.x, p.y - 0.5, p.z); g.rotation.y = Math.atan2(-(q.z - p.z), q.x - p.x) + Math.PI / 2; scene.add(g);
    kit.box(g, [11, 9, 2], 0, [0, 0, 0], { material: stoneM }); const hole = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2.4, 16, 1, false, 0, Math.PI), darkM); hole.rotation.x = Math.PI / 2; hole.rotation.z = Math.PI / 2; hole.position.set(0, 4.2, 0); g.add(hole); kit.box(g, [6.4, 4.2, 2.4], 0, [0, 0, 0], { material: darkM });
    g.visible = false; portals.push(g);
  }

  // ---------------- piers ----------------
  const PIERS = [-211, -168, -125, -SPX, SPX, 125, 168, 211];
  const DECKB = 116;                                        // underside of the deck girder
  const pierMeshes = [];
  PIERS.forEach((x, pi) => {
    const yb0 = Math.abs(x) === SPX ? SPY + 1 : H(x, 0) - 0.5, hb = DECKB - yb0;
    const bx0 = 2.0 + 0.045 * hb, bz0 = 3.2 + 0.085 * hb, bx1 = 1.8, bz1 = 3.0;
    const n = Math.max(2, Math.round(hb / 7)), L = [];
    const lv = i => { const k = i / n; return { y: lerp(yb0, DECKB, k), hx: lerp(bx0, bx1, k), hz: lerp(bz0, bz1, k) }; };
    for (let i = 0; i < n; i++) {
      const A = lv(i), B = lv(i + 1);
      const C = (l, sx, sz) => [x + sx * l.hx, l.y, sz * l.hz];
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) L.push({ a: C(A, sx, sz), b: C(B, sx, sz), w: 0.55, key: A.y });
      const faces = [[[1, 1], [1, -1]], [[-1, 1], [-1, -1]], [[1, 1], [-1, 1]], [[1, -1], [-1, -1]]];
      for (const [[ax, az], [bx, bz]] of faces) {
        L.push({ a: C(B, ax, az), b: C(B, bx, bz), w: 0.32, key: B.y });
        L.push({ a: C(A, ax, az), b: C(B, bx, bz), w: 0.2, key: A.y + 0.5 });
        L.push({ a: C(A, bx, bz), b: C(B, ax, az), w: 0.2, key: A.y + 0.5 });
      }
    }
    const g = new THREE.Group(); scene.add(g);
    const m = beams(g, pi % 2 ? ironM : ironDk, L);
    const plinth = kit.box(g, [2 * bx0 + 2.4, 5, 2 * bz0 + 2.4], 0, [x, yb0 - 4, 0], { material: stoneM });
    pierMeshes.push({ g, m, x, yb0, hb, plinth });
  });
  // masonry abutments at both ends
  for (const x of [-276, 277]) kit.box(scene, [14, 12, 8], 0, [x, 109.6, 0], { material: stoneM });

  // ---------------- deck girder ----------------
  function deckBeams(x0, x1, step = 5.2) {
    const L = [], h0 = DECKB, h1 = YT - 0.1;
    for (let x = x0; x < x1 - 0.1; x += step) {
      const xa = x, xb = Math.min(x1, x + step);
      for (const z of [-2.6, 2.6]) {
        L.push({ a: [xa, h0, z], b: [xb, h0, z], w: 0.5, key: xa });
        L.push({ a: [xa, h1, z], b: [xb, h1, z], w: 0.5, key: xa });
        L.push({ a: [xa, h0, z], b: [xa, h1, z], w: 0.3, key: xa });
        L.push({ a: [xa, h0, z], b: [xb, h1, z], w: 0.22, key: xa });
        L.push({ a: [xa, h1, z], b: [xb, h0, z], w: 0.22, key: xa });
        L.push({ a: [xa, YT + 0.1, z * 1.18], b: [xa, YT + 1.25, z * 1.18], w: 0.12, key: xa });          // parapet posts
        L.push({ a: [xa, YT + 1.25, z * 1.18], b: [xb, YT + 1.25, z * 1.18], w: 0.12, key: xa });        // hand rail
      }
      L.push({ a: [xa, h0, -2.6], b: [xa, h0, 2.6], w: 0.3, key: xa });
      L.push({ a: [xa, h0, -2.6], b: [xb, h0, 2.6], w: 0.16, key: xa });
    }
    L.push({ a: [x1, h0, -2.6], b: [x1, h1, -2.6], w: 0.3, key: x1 }, { a: [x1, h0, 2.6], b: [x1, h1, 2.6], w: 0.3, key: x1 });
    return L;
  }
  function deckPart(x0, x1, reverse) {
    const g = new THREE.Group(); scene.add(g);
    const L = deckBeams(x0, x1); if (reverse) L.forEach(o => (o.key = -o.key));
    const m = beams(g, ironM, L);
    const floor = kit.box(g, [x1 - x0, 0.35, 5.4], 0, [(x0 + x1) / 2, YT - 0.35, 0], { material: kit.mat(0x6d6258) });
    g.userData.m = m; g.userData.floor = floor; g.userData.x0 = x0; g.userData.x1 = x1; g.userData.rev = reverse;
    g.userData.grow = k => { m.userData.grow(k); const L2 = (x1 - x0) * clamp(k); floor.visible = k > 0.01; floor.scale.x = Math.max(0.001, clamp(k)); floor.position.x = reverse ? x1 - L2 / 2 : x0 + L2 / 2; };
    return g;
  }
  const deckL = deckPart(-282, -SPX, false), deckR = deckPart(SPX, 283, true), deckC = deckPart(-SPX, SPX, false);
  // short posts between the arch top chord and the deck (part of the central deck)
  { const L = []; for (let x = -SPX + PAN; x < SPX - 0.1; x += PAN) for (const s of [1, -1]) { const y0 = yt(x); if (DECKB - y0 > 0.8) L.push({ a: [x, y0, s * Math.min(wz(x), 2.6)], b: [x, DECKB, s * 2.6], w: 0.4, key: x }); }
    deckC.userData.posts = beams(deckC, ironDk, L); }

  // ---------------- the arch: two cantilevered halves + key piece ----------------
  function archBeams(xa, xb) {   // panels between nodes in [xa, xb]
    const L = [];
    const node = (x, top, s) => [x, top ? yt(x) : yb(x), s * wz(x)];
    for (let x = xa; x < xb - 0.01; x += PAN) {
      const x2 = x + PAN, key = SPX - Math.max(Math.abs(x), Math.abs(x2)) < 0 ? 0 : Math.min(SPX - Math.abs(x), SPX - Math.abs(x2));
      for (const s of [1, -1]) {
        L.push({ a: node(x, 1, s), b: node(x2, 1, s), w: 0.9, key });
        L.push({ a: node(x, 0, s), b: node(x2, 0, s), w: 0.9, key });
        L.push({ a: node(x2, 0, s), b: node(x2, 1, s), w: 0.4, key: key + 0.1 });
        L.push({ a: node(x, 0, s), b: node(x2, 1, s), w: 0.3, key: key + 0.1 });
        L.push({ a: node(x, 1, s), b: node(x2, 0, s), w: 0.3, key: key + 0.1 });
      }
      L.push({ a: node(x2, 1, 1), b: node(x2, 1, -1), w: 0.35, key: key + 0.2 });
      L.push({ a: node(x2, 0, 1), b: node(x2, 0, -1), w: 0.35, key: key + 0.2 });
      L.push({ a: node(x, 1, 1), b: node(x2, 1, -1), w: 0.22, key: key + 0.2 });
      L.push({ a: node(x, 1, -1), b: node(x2, 1, 1), w: 0.22, key: key + 0.2 });
      L.push({ a: node(x, 0, 1), b: node(x2, 0, -1), w: 0.22, key: key + 0.2 });
    }
    return L;
  }
  const pivL = new THREE.Group(), pivR = new THREE.Group(); scene.add(pivL, pivR);
  pivL.position.set(-SPX, SPY, 0); pivR.position.set(SPX, SPY, 0);
  const toLocal = (L, px) => L.map(o => ({ ...o, a: [o.a[0] - px, o.a[1] - SPY, o.a[2]], b: [o.b[0] - px, o.b[1] - SPY, o.b[2]] }));
  const halfL = beams(pivL, ironM, toLocal(archBeams(-SPX, -GAP), -SPX));
  const halfR = beams(pivR, ironM, toLocal(archBeams(GAP, SPX).map(o => o), SPX));
  // the right half's beams were generated left-to-right, so its key (distance from springing) is already right
  const keyPiece = new THREE.Group(); scene.add(keyPiece);
  beams(keyPiece, ironDk, archBeams(-GAP, GAP).map(o => ({ ...o, a: [o.a[0], o.a[1], o.a[2]], b: [o.b[0], o.b[1], o.b[2]] })));
  keyPiece.visible = false;
  // hinge shoes at the springings
  for (const s of [-1, 1]) for (const zz2 of [1, -1]) kit.box(scene, [4, 3, 3], 0, [s * (SPX + 0.5), SPY - 2.5, zz2 * wz(SPX)], { material: stoneM });
  // solid-plate demo panel on the left half (S13 wobble), and the glowing outline (S6)
  const plateM = kit.mat(0x8c939b, { unique: true, transparent: true, opacity: 0.95, metalness: 0.3 });
  const plate = new THREE.Group(); scene.add(plate);
  { const pos = []; for (let x = -SPX; x < -PAN - 0.01; x += PAN / 2) { const x2 = x + PAN / 2; pos.push(x, yb(x), 0, x2, yb(x2), 0, x2, yt(x2), 0, x, yb(x), 0, x2, yt(x2), 0, x, yt(x), 0); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    plateM.side = THREE.DoubleSide; const m = new THREE.Mesh(geo, plateM); plate.add(m); }
  plate.visible = false;
  const outline = []; { const L = []; for (let x = -SPX; x < SPX - 0.01; x += 2.5) { const x2 = x + 2.5; L.push({ p: [(x + x2) / 2, (yt(x) + yt(x2)) / 2 + 0.6, wz(x) + 1.5], s: [Math.hypot(2.5, yt(x2) - yt(x)) + 0.3, 1.6, 1.6], rz: Math.atan2(yt(x2) - yt(x), 2.5) }); }
    outline.push(inst(scene, glowM, L, boxG, false)); outline[0].visible = false; outline[0].frustumCulled = false; outline[0].userData.n = L.length; }
  // span dimension line + height bar
  const whiteGlow = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 });
  const spanRod = kit.rod(scene, [-SPX, SPY + 2, 26], [SPX, SPY + 2, 26], 0.9, 0, { material: whiteGlow }); spanRod.visible = false;
  const tickL = kit.box(scene, [0.9, 8, 0.9], 0, [-SPX, SPY - 2, 26], { material: whiteGlow }), tickR = kit.box(scene, [0.9, 8, 0.9], 0, [SPX, SPY - 2, 26], { material: whiteGlow }); tickL.visible = tickR.visible = false;
  const hBar = kit.rod(scene, [-SPX + 9, SPY - 8, 14], [-SPX + 9, YT, 14], 0.7, 0, { material: kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }) }); hBar.visible = false;
  const dropBar = kit.rod(scene, [-26, 0.5, 30], [-26, YT, 30], 0.8, 0, { material: kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.6 }) }); dropBar.visible = false;
  // glowing straight line across (S3)
  const lineBox = kit.box(scene, [565, 1.4, 1.4], 0, [0.5, YT + 1, 0], { material: glowM, center: true }); lineBox.castShadow = false; lineBox.visible = false;

  // ---------------- ghost scaffolding (S7) ----------------
  const ghostM = kit.mat(0xd8c9a8, { unique: true, transparent: true, opacity: 0.75 });
  const ghost = []; { const L = []; for (let y = 1; y < 104; y += 6) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) ghost.push({ y, sx, sz, kind: 0 }); for (let y = 1; y < 104; y += 6) for (const sz of [1, -1]) ghost.push({ y, sx: 0, sz, kind: 1 }); }
  const ghostMesh = new THREE.InstancedMesh(boxG, ghostM, ghost.length); ghostMesh.castShadow = true; ghostMesh.frustumCulled = false; scene.add(ghostMesh); ghostMesh.visible = false;
  const _go = new THREE.Object3D();
  function placeGhost(kGrow, kFall, t) {
    ghost.forEach((g, i) => {
      const vis = g.y < kGrow * 104; const r = Math.sin(i * 12.9898) * 43758.5453 % 1;
      const fall = Math.max(0, kFall - (g.y / 104) * 0.3) ** 2 * 160;
      if (g.kind === 0) { _go.position.set(g.sx * 7, g.y + 3 - fall, g.sz * 7); _go.scale.set(0.7, 6.2, 0.7); }
      else { _go.position.set(0, g.y + 6 - fall, g.sz * 7); _go.scale.set(14.6, 0.5, 0.5); }
      _go.rotation.set(fall * 0.02 * r, 0, fall * 0.03 * (r - 0.5));
      if (!vis) _go.scale.set(0.001, 0.001, 0.001);
      _go.updateMatrix(); ghostMesh.setMatrixAt(i, _go.matrix);
    });
    ghostMesh.instanceMatrix.needsUpdate = true;
  }

  // ---------------- cables (S9) ----------------
  const cableM = kit.mat(0x2a2d31, { metalness: 0.4 });
  const cables = [];
  for (const s of [-1, 1]) for (const zs of [1, -1]) {
    const top = [s * SPX, YT + 9, zs * 2.6], tip = [s * GAP, yt(GAP) + 0.4, zs * wz(GAP)], back = [s * 150, YT + 0.4, zs * 2.6];
    cables.push({ m: kit.rod(scene, top, tip, 0.22, 0, { material: cableM }), s, kind: 0 });
    cables.push({ m: kit.rod(scene, top, back, 0.22, 0, { material: cableM }), s, kind: 1 });
  }
  const masts = [-1, 1].map(s => { const g = new THREE.Group(); scene.add(g); for (const zs of [1, -1]) kit.box(g, [0.7, 9, 0.7], 0, [s * SPX, YT, zs * 2.6], { material: ironDk }); kit.box(g, [0.7, 0.7, 5.9], 0, [s * SPX, YT + 8.6, 0], { material: ironDk }); g.visible = false; return g; });
  cables.forEach(c => (c.m.visible = false));

  // ---------------- tip platforms, workers, winch (S8-S12) ----------------
  const plankM = kit.mat(0xb08a5a);
  const platY = yt(GAP) + 0.5;
  const platL = kit.box(scene, [5.5, 0.3, 8.4], 0, [-GAP - 2.4, platY - 0.3, 0], { material: plankM }), platR = kit.box(scene, [5.5, 0.3, 8.4], 0, [GAP + 2.4, platY - 0.3, 0], { material: plankM });
  platL.visible = platR.visible = false;
  const hardHat = kit.mat(0xf2b632);
  const mkWorker = (x, z, ry) => { const p = kit.person(scene, [x, platY, z], 1.0); const hat = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hardHat); hat.position.y = 1.62; p.add(hat); p.rotation.y = ry; p.visible = false; return p; };
  const workers = [mkWorker(-GAP - 3.6, -2.6, 0), mkWorker(-GAP - 1.8, -3.4, 0.4), mkWorker(GAP + 3.4, -2.8, Math.PI)];
  const winchMan = mkWorker(GAP + 2.8, 1.6, Math.PI);
  const winch = new THREE.Group(); scene.add(winch); winch.position.set(GAP + 4.4, platY, 1.6);
  kit.box(winch, [1.2, 1.0, 1.6], 0x3c4148, [0, 0, 0]);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.2, 12), kit.mat(0x7a5a3a)); drum.rotation.x = Math.PI / 2; drum.position.set(0, 1.35, 0); winch.add(drum);
  const crank = new THREE.Group(); crank.position.set(0, 1.35, 0.75); winch.add(crank); kit.box(crank, [0.12, 0.9, 0.12], 0xd9d9d9, [0, 0, 0]); kit.box(crank, [0.12, 0.12, 0.5], 0xd9d9d9, [0, 0.85, 0.2]);
  winch.visible = false;
  const bollard = kit.box(scene, [0.35, 1.0, 0.35], 0x3c4148, [GAP + 0.7, platY, 1.6]); bollard.visible = false;

  // ---------------- Gus + lasso ----------------
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const ropeM = kit.mat(0xe8d4a0);
  const rope = kit.rod(scene, [0, 0, 0], [1, 0, 0], 0.06, 0, { material: ropeM }); rope.visible = false;
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 20), ropeM); scene.add(loop); loop.visible = false;
  const setRope = (a, b) => { rope.position.copy(a); const d = b.clone().sub(a); rope.scale.y = Math.max(0.01, d.length()); rope.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); rope.visible = true; };
  const gusHome = V3(-GAP - 0.9, platY, 1.6), gusLand = V3(GAP + 1.6, platY, 1.6);

  // ---------------- wind streaks (S13-S14) ----------------
  const windM = kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xffffff, emissiveIntensity: 0.4 });
  const windList = []; const rW = rng(17); for (let i = 0; i < 70; i++) windList.push({ x: -80 + rW() * 75, y: 60 + rW() * 60, z0: rW() * 240, l: 6 + rW() * 10, v: 55 + rW() * 30 });
  const wind = new THREE.InstancedMesh(boxG, windM, windList.length); wind.castShadow = false; wind.frustumCulled = false; scene.add(wind); wind.visible = false;
  const _wo = new THREE.Object3D();

  // ---------------- context: villages, trees, road, cars, people, cows ----------------
  const occupied = [];
  const houseM = [kit.mat(0xece4d4), kit.mat(0xdcd0bb), kit.mat(0xe8dcc0)], roofM = [kit.mat(0x5d6168), kit.mat(0x6b6f75)], winM = kit.mat(0x4a5a68);
  function village(cx, cz, n, seed) {
    const r = rng(seed); let c = 0;
    for (let i = 0; i < 400 && c < n; i++) {
      const x = cx + (r() - 0.5) * 110, z = cz + (r() - 0.5) * 110;
      if (Math.abs(z) < 14) continue; if (Math.abs(x) < 262) continue;
      if (occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < 13)) continue;
      occupied.push([x, z, 8]); c++;
      const g = new THREE.Group(); g.position.set(x, H(x, z) - 0.3, z); g.rotation.y = (r() - 0.5) * 0.6; scene.add(g);
      const w = 7 + r() * 4, d = 8 + r() * 4, hh = 5 + r() * 4;
      kit.box(g, [w, hh, d], 0, [0, 0, 0], { material: houseM[i % 3] });
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.66, 4.2, 4, 1), roofM[i % 2]); roof.rotation.y = Math.PI / 4; roof.scale.set(1, 1, d / w); roof.position.y = hh + 2.1; roof.castShadow = true; g.add(roof);
      for (const xx of [-w / 4, w / 4]) kit.box(g, [1.2, 1.3, d + 0.1], 0, [xx, hh * 0.55, 0], { material: winM });
    }
  }
  village(-380, -70, 16, 5); village(-360, 80, 10, 6); village(380, 60, 16, 7); village(400, -90, 9, 8);
  // station at the left end
  { const g = new THREE.Group(); g.position.set(-340, 120, -12); scene.add(g); kit.box(g, [26, 6, 8], 0xefe1c4, [0, 0, 0]); const rf = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 15, 3.4, 4), roofM[0]); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.42); rf.position.y = 7.7; g.add(rf); for (let k = -3; k <= 3; k++) kit.box(g, [1.3, 2.2, 8.1], 0, [k * 3.4, 2.6, 0], { material: winM }); kit.box(g, [40, 0.8, 4], 0xbdb3a2, [0, 0, 6]); occupied.push([-340, -12, 22]); }
  const platformCrowd = []; for (let i = 0; i < 12; i++) { const p = kit.person(scene, [-356 + i * 2.6, 120.8, -5.6 + (i % 2) * 0.8]); platformCrowd.push(p); }
  on(t => platformCrowd.forEach((p, i) => { p.position.y = 120.8 + Math.abs(Math.sin(t * 5 + i)) * 0.15; p.rotation.y = Math.sin(t * 2 + i) * 0.6; }));
  // road on the right plateau with cars
  const roadM = kit.mat(0x6d6f73), roadX = z => 330 + Math.sin(z * 0.008) * 20;
  for (let z = -700; z < 700; z += 10) { const x = roadX(z); const m = kit.box(scene, [7, 0.3, 10.6], 0, [x, H(x, z) + 0.05, z], { material: roadM }); m.castShadow = false; }
  const cars = []; for (let i = 0; i < 10; i++) cars.push({ c: kit.car(scene, [0, 0, 0], style.PALETTE.cars[i % 7], 0), z0: -680 + i * 136, v: i % 2 ? 12 : -10, lane: i % 2 ? 1.6 : -1.6 });
  on(t => cars.forEach(o => { const z = -680 + (((o.z0 + 680) + o.v * t) % 1360 + 1360) % 1360; const x = roadX(z) + o.lane; o.c.position.set(x, H(x, z) + 0.25, z); o.c.rotation.y = o.v > 0 ? -Math.PI / 2 : Math.PI / 2; }));
  // cows on the pastures
  const cows = []; const rC = rng(21);
  for (let i = 0; i < 24; i++) { const x = (i % 2 ? 1 : -1) * (290 + rC() * 180), z = 30 + rC() * 160 * (rC() > 0.5 ? 1 : -1); if (Math.abs(z) < 16) continue; const g = new THREE.Group(); g.position.set(x, H(x, z), z); g.rotation.y = rC() * 6; scene.add(g); const c = i % 3 ? 0xf3efe6 : 0x8a5a3c; kit.box(g, [2.2, 1.1, 1.0], c, [0, 0.7, 0]); kit.box(g, [0.7, 0.7, 0.7], c, [1.3, 1.3, 0]); for (const [dx, dz] of [[0.8, 0.35], [0.8, -0.35], [-0.8, 0.35], [-0.8, -0.35]]) kit.box(g, [0.2, 0.7, 0.2], 0x5a4a3a, [dx, 0, dz]); cows.push({ g, ph: rC() * 6 }); }
  on(t => cows.forEach(o => { o.g.children[1].rotation.z = Math.sin(t * 2 + o.ph) * 0.2; }));
  // trees: conifers on the slopes, broadleaf on the plateaus
  const coneG = new THREE.ConeGeometry(1, 1, 7); coneG.translate(0, 0.5, 0);
  const trunkG = new THREE.CylinderGeometry(0.25, 0.3, 1, 5); trunkG.translate(0, 0.5, 0);
  const treeList = [], trunkList = []; const rT = rng(31);
  for (let i = 0; i < 20000 && treeList.length < 3600; i++) {
    const x = -700 + rT() * 1400, z = -700 + rT() * 1400, a = Math.abs(x - meander(z));
    const y = H(x, z); if (y < 4) continue;
    const sl = Math.abs(H(x + 2, z) - H(x - 2, z)) / 4 + Math.abs(H(x, z + 2) - H(x, z - 2)) / 4; if (sl > 1.6) continue;
    if (Math.abs(z) < 26 && Math.abs(x) < 300) continue;                 // keep the bridge corridor clear
    if (Math.abs(z) < 9) continue;
    if (a > 262 && rT() > 0.22) continue;                                // pastures: sparse
    if (Math.abs(x - roadX(z)) < 7) continue;
    if (occupied.some(o => Math.hypot(o[0] - x, o[1] - z) < o[2] + 3)) continue;
    const hgt = 8 + rT() * 9, wd = 2.3 + rT() * 1.6;
    treeList.push({ p: [x, y + 1.5, z], s: [wd, hgt, wd], c: rT() > 0.5 ? 0x3f7a45 : 0x4e8a4c });
    trunkList.push({ p: [x, y - 0.5, z], s: [1, 2.2, 1] });
  }
  inst(scene, kit.mat(0xffffff), treeList, coneG); inst(scene, kit.mat(0x7a5a3a), trunkList, trunkG);
  // a few separate trees near the arch springing that bend in the wind (S13)
  const windTrees = []; for (let i = 0; i < 10; i++) { const x = -SPX - 14 - (i % 5) * 7, z = 28 + Math.floor(i / 5) * 9 + (i % 2) * 3; const g = new THREE.Group(); g.position.set(x, H(x, z), z); scene.add(g); const piv = new THREE.Group(); g.add(piv); const c = new THREE.Mesh(coneG, kit.mat(0x3f7a45)); c.scale.set(3, 13, 3); c.position.y = 1.5; c.castShadow = true; piv.add(c); const tr = new THREE.Mesh(trunkG, kit.mat(0x7a5a3a)); tr.scale.set(1, 2.2, 1); piv.add(tr); windTrees.push({ piv, i }); }
  // birds circling in the gorge (life + motion in wide shots)
  const birds = []; for (let i = 0; i < 8; i++) { const b = new THREE.Group(); scene.add(b); for (const s of [1, -1]) { const w = kit.box(b, [1.6, 0.08, 0.5], 0x3a3d42, [s * 0.8, 0, 0], { center: true }); w.castShadow = false; } birds.push({ b, ph: i * 0.8, r: 40 + i * 9, y: 70 + (i % 4) * 9 }); }
  on(t => birds.forEach(o => { const a = t * 0.35 + o.ph; o.b.position.set(Math.cos(a) * o.r, o.y + Math.sin(t * 0.7 + o.ph) * 4, 60 + Math.sin(a) * o.r * 0.6); o.b.rotation.y = -a; o.b.children.forEach((w, k) => (w.rotation.z = (k ? -1 : 1) * Math.sin(t * 9 + o.ph) * 0.5)); }));
  // opening-day crowd on the left plateau near the abutment (S17-S19)
  const openCrowd = []; const rO = rng(41); for (let i = 0; i < 30; i++) { const x = -300 - rO() * 40, z = (rO() > 0.5 ? 1 : -1) * (7 + rO() * 10); openCrowd.push({ p: kit.person(scene, [x, H(x, z), z]), x, z, ph: rO() * 6 }); }
  on(t => openCrowd.forEach(o => { o.p.visible = t >= T0(17); o.p.position.y = H(o.x, o.z) + (t >= T0(17) ? Math.abs(Math.sin(t * 7 + o.ph)) * 0.35 : 0); }));
  // pennants on the deck rail for the finale
  const flagM = [kit.mat(0xf2c14e), kit.mat(0x4f8fd6), kit.mat(0xffffff)];
  const pennants = []; for (let x = -270; x < 270; x += 12) { const f = kit.box(scene, [1.2, 0.8, 0.05], 0, [x, YT + 1.8, 3.1], { material: flagM[Math.abs(Math.round(x / 12)) % 3] }); f.visible = false; pennants.push(f); }

  // ---------------- labels ----------------
  const lab = (txt, h = 1, opts = {}) => { const s = kit.label(scene, txt, [0, 0, 0], h, opts); s.visible = false; return s; };
  const HUD = [];
  const hud = (txt, t0, t1, sx, sy, frac, opts) => { const s = lab(txt, 1, opts); s.name = txt; HUD.push({ s, t0, t1, sx, sy, frac }); return s; };
  const t122 = at(/^(122|hundred)/i, T0(0), T0(0) + 3.4), t565 = at(/^565/, T0(3), T0(3) + 3.0), t80 = at(/^80/, T0(4), T0(4) + 3.2);
  const t165 = at(/^165/, T0(6), T0(6) + 3.2), tDet = at(/^detour/i, T0(2), T0(2) + 1.6), tTun = at(/^tunnels/i, T0(2), T0(2) + 2.8);
  const tScaf = at(/^scaffolding/i, T0(7), T0(7) + 2.3), t1884 = at(/^1884/, T0(12), T0(12) + 1.2), tKey = at(/^key/i, T0(12), T0(12) + 3.0);
  const t3000 = at(/^3/, T0(15), T0(15) + 1.2), tLong = at(/^longest/i, T0(15), T0(15) + 2.6), tParis = at(/^Paris/i, T0(16), T0(16) + 2.6);
  const t1885 = at(/^1885/, T0(17), T0(17) + 2.6), tLake = at(/^lake/i, T0(17), T0(17) + 4.8), tBudge = at(/^budge/i, T0(11), T0(11) + 0.8);
  const tCrank = at(/^cranks/i, T0(11), T0(11) + 1.7), tFish = at(/^fish/i, T0(11), T0(11) + 3.6), tLasso = at(/^lass/i, T0(10), T0(10) + 3.4);
  const tLat = at(/^lattice/i, T0(14), T0(14) + 1.8);
  hud('122 m drop', t122 ?? T0(0) + 2.2, T0(1), 0, 1.05, 0.11);
  hud('detour', tDet ?? T0(2) + 1.1, T0(3), 0, 1.1, 0.09, { color: '#ffb0a0' });
  hud('+ ramps + tunnels', tTun ?? T0(2) + 2.2, T0(3), 0, 0.82, 0.075, { color: '#ffe6b8' });
  hud('565 m', t565 ?? T0(3) + 2.2, T0(4), 0, 1.05, 0.11);
  hud('≈ 80 m piers', t80 ?? T0(4) + 2.6, T0(5), 0, 1.05, 0.095);
  hud('165 m arch', t165 ?? T0(6) + 2.4, T0(7), 0, 1.05, 0.105);
  hud('NO SCAFFOLDING', tScaf ?? T0(7) + 1.8, T0(8), 0, 1.05, 0.09, { color: '#ffb0a0' });
  hud('cantilever', T0(8) + 0.5, T0(9), 0, 1.08, 0.09);
  hud('held by cables', T0(9) + 1.0, T0(10), 0, 1.08, 0.09);
  hud('April 1884', t1884 ?? T0(12) + 0.6, T0(13), 0, 1.08, 0.1);
  hud('WIND', T0(13) + 0.8, T0(14), 0, 1.08, 0.1, { color: '#cfe8ff' });
  hud('open lattice', tLat ?? T0(14) + 1.3, T0(15), 0, 1.08, 0.095);
  hud('3,000+ t of iron', t3000 ?? T0(15) + 0.6, T0(16), 0, 1.1, 0.09);
  hud('longest arch · 1884', tLong ?? T0(15) + 2.2, T0(16), 0, 0.84, 0.075, { color: '#ffe6b8' });
  hud('same engineers', T0(16) + 1.0, T0(17), 0, 1.1, 0.09);
  hud('→ Paris iron tower', tParis ?? T0(16) + 2.4, T0(17), 0, 0.84, 0.075, { color: '#ffe6b8' });
  hud('first trains 1885', t1885 ?? T0(17) + 2.0, T0(18), 0, 1.08, 0.09, { color: '#fff1c4' });
  hud('GARABIT VIADUCT', T0(18) + 0.1, T0(19), 0, 1.1, 0.105);
  hud('Truyère gorge · France', T0(18) + 0.6, T0(19), 0, 0.84, 0.07, { color: '#fff1c4' });
  const warn = lab('!', 10, { color: '#ffd23a', stroke: '#3a2a10' }); warn.name = 'warn';
  const bHeave = kit.bubble(scene, 'Heave!', [0, 0, 0], 1); bHeave.visible = false; bHeave.name = 'heave';
  const bFish = kit.bubble(scene, 'Big catch!', [0, 0, 0], 1); bFish.visible = false; bFish.name = 'fish';
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1); bNext.visible = false; bNext.name = 'next';

  // ---------------- timeline ----------------
  const halfGrow = t => t < T0(8) ? 0 : prog(t, T0(8) + 0.2, D(8) - 0.5, ease.inOut);
  const sag = t => (t >= T0(8) && t < T0(9) + 0.6) ? (t < T0(9) ? 0.035 * smooth(T0(8) + 0.8, T0(9), t) : 0.035 * (1 - prog(t, T0(9) + 0.15, 0.45, ease.back))) : 0;
  const keyY = t => { const t0 = (tKey ?? T0(12) + 2.2) - 0.9; return 26 * (1 - prog(t, t0, 0.9, ease.in)); };
  const lakeY = t => t < T0(17) ? 0.2 : lerp(0.2, 22, prog(t, T0(17) + 0.6, 3.6, ease.inOut));
  const uHook = t => -420 + 34 * t;                                         // train front on the plateau (S0)
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.6));
    water.position.y = lakeY(t);
    // zigzag
    zz.visible = t >= T0(1) && t < T0(3); zz.count = Math.round(zzN * prog(t, T0(1) + 0.1, D(1) * 0.85, ease.inOut));
    lowBr.visible = zz.visible && zz.count > zzN * 0.48;
    portals.forEach((p, i) => { const k = t < T0(2) ? 0 : prog(t, (tTun ?? T0(2) + 2) - 0.6 + i * 0.18, 0.4, ease.back); p.visible = k > 0.001 && t < T0(3); p.scale.setScalar(Math.max(0.001, k)); });
    bufferStop.visible = t < T0(3);
    // straight line
    lineBox.visible = t >= T0(3) && t < T0(4) + 0.4; if (lineBox.visible) { const k = prog(t, T0(3) + 0.3, 1.6, ease.out); lineBox.scale.x = Math.max(0.001, k); lineBox.position.x = -282 + 282.5 * k; glowM.emissiveIntensity = 0.9 + 0.5 * Math.abs(Math.sin(t * 6)); }
    // piers + approach decks
    pierMeshes.forEach((p, i) => { const order = Math.abs(p.x) === SPX ? 0.55 : Math.abs(p.x) === 125 ? 0.35 : Math.abs(p.x) === 168 ? 0.18 : 0; const k = t < T0(4) ? 0 : prog(t, T0(4) + 0.15 + order * 2.2, 1.3, ease.out); p.m.userData.grow(k); p.plinth.visible = k > 0; });
    const kd = t < T0(4) ? 0 : prog(t, T0(4) + 0.6, 2.6, ease.inOut); deckL.userData.grow(kd); deckR.userData.grow(kd);
    hBar.visible = t >= T0(4) + 1.6 && t < T0(5); if (hBar.visible) kit.growRod(hBar, prog(t, T0(4) + 1.6, 1.0, ease.out));
    dropBar.visible = t >= T0(0) + 1.8 && t < T0(1); if (dropBar.visible) kit.growRod(dropBar, prog(t, T0(0) + 1.8, 1.4, ease.out));
    // warning in S5
    warn.visible = t >= T0(5) + 1.2 && t < T0(6); if (warn.visible) { warn.position.set(0, 40, 0); kit.popScale(warn, prog(t, T0(5) + 1.2, 0.4, ease.back)); }
    // outline + span line
    const oOn = t >= T0(6) && t < T0(8); outline[0].visible = oOn; if (oOn) outline[0].count = Math.round(outline[0].userData.n * prog(t, T0(6) + 0.2, 1.6, ease.inOut));
    spanRod.visible = t >= T0(6) + 1.6 && t < T0(7); if (spanRod.visible) { const k = prog(t, T0(6) + 1.6, 0.9, ease.out); spanRod.scale.y = Math.max(0.01, spanRod.userData.len * k); }
    tickL.visible = tickR.visible = spanRod.visible;
    // scaffolding ghost
    ghostMesh.visible = t >= T0(7) && t < T0(8); if (ghostMesh.visible) placeGhost(prog(t, T0(7) + 0.1, 1.4, ease.out), clamp((t - ((tScaf ?? T0(7) + 1.8) + 0.1)) / 1.3), t);
    // halves
    const hg = t < T0(12) ? halfGrow(t) : 1;
    halfL.userData.grow(hg); halfR.userData.grow(hg);
    pivL.rotation.z = -sag(t); pivR.rotation.z = sag(t);
    const kk = keyY(t); keyPiece.visible = t >= (tKey ?? T0(12) + 2.2) - 0.9 && t >= T0(12); keyPiece.position.y = kk;
    if (t >= T0(13)) { keyPiece.visible = true; keyPiece.position.y = 0; }
    deckC.userData.grow(t < T0(13) ? 0 : 1); deckC.userData.posts.visible = t >= T0(13); deckTrack.visible = t >= T0(13);
    // cables + masts during construction
    const cOn = t >= T0(9) && t < T0(13);
    masts.forEach(m => (m.visible = t >= T0(9) - 0.2 && t < T0(13)));
    cables.forEach((c, i) => { c.m.visible = cOn; if (cOn) kit.growRod(c.m, prog(t, T0(9) + 0.1 + (c.kind ? 0 : 0.35) + (c.s > 0 ? 0.15 : 0), 0.55, ease.out)); });
    // platforms + workers (construction phase)
    const pOn = t >= T0(9) + 0.6 && t < T0(13);
    platL.visible = platR.visible = pOn; workers.forEach((w, i) => { w.visible = pOn; w.position.y = platY + Math.abs(Math.sin(t * 4 + i)) * 0.1; w.rotation.y = (i < 2 ? 0 : Math.PI) + Math.sin(t * 2.5 + i) * 0.5; });
    winch.visible = t >= T0(10) && t < T0(13); bollard.visible = winch.visible; winchMan.visible = winch.visible;
    crank.rotation.z = (t >= (tCrank ?? T0(11) + 1.2) && t < T0(12)) ? -(t - (tCrank ?? T0(11) + 1.2)) * 9 : 0;
    drum.rotation.y = crank.rotation.z;
    // plate demo (S13): a solid web panel on the left half shakes in the wind, then fades in S14
    plate.visible = t >= T0(13) + 0.6 && t < T0(14) + 1.2;
    if (plate.visible) { const k = prog(t, T0(13) + 0.6, 0.4, ease.back); plate.position.set(0, 0, wz(-40) + 0.6 + Math.sin(t * 13) * 0.6 * (t < T0(14) ? 1 : 0)); plate.scale.set(1, 1, Math.max(0.01, k)); plate.rotation.x = Math.sin(t * 11) * 0.02 * (t < T0(14) ? 1 : 0); plateM.opacity = t < T0(14) ? 0.92 : 0.92 * (1 - prog(t, T0(14) + 0.1, 1.0, ease.inOut)); }
    // wind streaks
    wind.visible = t >= T0(13) + 0.3 && t < T0(15);
    if (wind.visible) { windList.forEach((w, i) => { const z = 160 - ((w.z0 + (t - T0(13)) * w.v) % 240); const block = t < T0(14) && plate.visible && Math.abs(w.x + 40) < 36 && z < wz(-40) + 1.5; const zz2 = block ? Math.max(z, wz(-40) + 1.5) : z; _wo.position.set(w.x, w.y, zz2); _wo.scale.set(0.18, 0.18, block ? 0.6 : w.l); _wo.updateMatrix(); wind.setMatrixAt(i, _wo.matrix); }); wind.instanceMatrix.needsUpdate = true; }
    windTrees.forEach(o => { o.piv.rotation.x = (t >= T0(13) && t < T0(15)) ? -0.18 - Math.sin(t * 6 + o.i) * 0.08 : Math.sin(t * 1.3 + o.i) * 0.02; });
    pennants.forEach((f, i) => { f.visible = t >= T0(17); f.rotation.y = Math.sin(t * 6 + i) * 0.4; });
    // trains
    hideTrain(trainA); hideTrain(trainZ);
    if (t < T0(1)) placeTrain(trainA, lineFn, Math.min(uHook(t), -268), t);
    else if (t >= T0(2) && t < T0(3)) placeTrain(trainZ, ZP, 40 + (t - T0(2)) * 9, t);
    else if (t >= T0(17) && t < T0(19)) placeTrain(trainA, lineFn, -150 + (t - T0(17)) * 12, t);
  });

  // Gus gag (S10-S11) and ending (S19)
  const _g = new THREE.Vector3();
  on(t => {
    let gOn = false; loop.visible = false; rope.visible = false;
    gus.children.forEach(c => { if (!c.userData.side) return; const w = c.children[0]; w.scale.z = 1; w.position.z = 0.42 * c.userData.side; });
    if (t >= T0(10) && t < T0(12)) {
      gOn = true; gus.scale.setScalar(1.5);
      const tThrow = (tLasso ?? T0(10) + 2.6) - 0.5, tCatch = tThrow + 0.7;
      const tDrag = (tCrank ?? T0(11) + 1.2) + 0.5, tLand = Math.min(T0(12) - 0.9, tDrag + 1.6);
      const target = V3(GAP + 0.7, platY + 0.9, 1.6);
      if (t < tDrag) {
        gus.position.copy(gusHome); gus.rotation.set(0, 0, 0);
        const head = gus.localToWorld(V3(0.6, 1.3, 0));
        if (t < tThrow) { // spin the loop overhead
          loop.visible = true; const a = t * 9; loop.position.set(gusHome.x + Math.cos(a) * 0.5, platY + 3.0, gusHome.z + Math.sin(a) * 0.5); loop.rotation.set(Math.PI / 2 + 0.3 * Math.sin(a), 0, 0);
          setRope(head, loop.position.clone());
          gus.rotation.y = Math.sin(t * 9) * 0.25; gus.userData.flap(t, false);
          gus.children.forEach(c => { if (c.userData.side === 1) c.rotation.x = 1.2 + Math.sin(t * 9) * 0.5; });
        } else if (t < tCatch) { // loop flies to the far bollard
          const k = (t - tThrow) / (tCatch - tThrow); loop.visible = true;
          const p = V3(lerp(gusHome.x, target.x, k), lerp(platY + 3.0, target.y, k) + Math.sin(k * Math.PI) * 4, lerp(gusHome.z, target.z, k)); loop.position.copy(p); loop.rotation.set(Math.PI / 2, 0, k * 6);
          setRope(head, p); gus.userData.flap(t, false);
        } else { // heave: leans back, rope taut, feet scrabbling
          loop.visible = true; loop.position.copy(target).add(V3(0, -0.3, 0)); loop.rotation.set(Math.PI / 2, 0, 0);
          const lean = 0.35 + Math.sin(t * 14) * 0.08; gus.rotation.set(0, 0, lean); gus.position.x = gusHome.x - 0.15 - Math.abs(Math.sin(t * 7)) * 0.15;
          setRope(gus.localToWorld(V3(0.9, 1.15, 0)), loop.position.clone());
          gus.userData.flap(t, t > T0(11));
        }
      } else { // reeled in like a fish
        const k = clamp((t - tDrag) / (tLand - tDrag)), ke = ease.inOut(k);
        const x = lerp(gusHome.x, gusLand.x, ke), y = k < 1 ? platY + 0.2 - Math.sin(k * Math.PI) * 2.6 + (k < 0.12 ? 0.8 * Math.sin(k / 0.12 * Math.PI) : 0) : platY;
        gus.position.set(x, y, gusHome.z);
        gus.rotation.set(0, 0, k < 1 ? -0.5 + Math.sin(t * 10) * 0.25 : Math.sin(t * 5) * 0.06);
        gus.userData.flap(t, k < 1);
        if (k >= 1) { const sq = 1 + 0.2 * Math.sin(clamp((t - tLand) / 0.4) * Math.PI); gus.scale.set(1.5 * sq, 1.5 / sq, 1.5); }
        setRope(gus.localToWorld(V3(0.9, 1.15, 0)), winch.localToWorld(V3(0, 1.35, 0)));
        if (k >= 1) rope.visible = false;
      }
    } else if (t >= T0(19)) {
      gOn = true; gus.scale.setScalar(1.8);
      const p = endSeat(), k = prog(t, T0(19) - 0.05, 0.6, ease.out);
      gus.position.copy(V3(p.x - 3, p.y + 3.5, p.z + 3).lerp(p, k));
      const cp = V3(...endCam(t).pos); const face = Math.atan2(-(cp.z - p.z), cp.x - p.x);
      gus.rotation.set(0, face + 0.5 + Math.sin(t * 3.2) * 0.1 * (k > 0.98), 0);
      gus.userData.flap(t, k < 0.98);
      gus.children.forEach(c => { if (!c.userData.side) return; const w = c.children[0], f = k >= 0.98; if (f) c.rotation.x = 1.25 * c.userData.side; w.scale.z = f ? 0.62 : 1; w.position.z = (f ? 0.27 : 0.42) * c.userData.side; });
    }
    gus.visible = gOn;
  });
  // Gus's seat on the outer hand rail of the deck, over the arch (end shot)
  function endSeat() { return V3(-36, YT + 1.32, 3.07); }

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const clampCam = (p, m = 2.5) => { p[1] = Math.max(p[1], H(p[0], p[2]) + m); return p; };
  // S0 hook: low beside the steam train, fence posts flashing past, then fly out over the cliff edge and dive into the gorge
  dir.follow(0, (t, u) => {
    const k1 = smooth(0.5, 0.7, u), k2 = smooth(0.68, 1, u), camX = -400 + 22 * t;
    const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
    const fx = Math.min(uHook(t), -268), ang = lerp(-1.0, 2.2, Math.min(1, u / 0.44)), R = lerp(6.5, 9, u);
    const beside = [fx - 4.5 + Math.cos(ang) * R, YT + lerp(1.6, 3.2, u), Math.sin(ang) * R], edge = [-236, YT + 16, 9], dive = [-30, 36, 30];
    const pos = L3(L3(beside, edge, k1), dive, k2);
    const look = L3(L3([fx - 3, YT + 2.4, 0], [-60, 50, 0], k1), [40, 18, -10], k2);
    return { pos: clampCam(pos, 3), look };
  });
  // S1-S2: high three-quarter view of the gorge, zigzag grows; then follow the little train on the zigzag
  dir.follow(T0(1), (t, u) => {
    if (t < T0(2)) { const k = (t - T0(1)) / D(1); return { pos: [lerp(-260, -200, k), lerp(230, 205, k), lerp(240, 215, k)], look: [lerp(-80, -20, k), 40, lerp(0, -10, k)] }; }
    const c = trainZ.cars[0].g.position, k = (t - T0(2)) / D(2);
    return { pos: clampCam([c.x - 22 + 6 * k, c.y + lerp(12, 16, k), c.z + 26 - 4 * k], 4), look: [c.x + 4, c.y + 1, c.z] };
  });
  // S3: fly along the glowing line across the gorge at plateau level
  dir.follow(T0(3), (t, u) => ({ pos: [lerp(-300, -60, u), YT + lerp(8, 14, u), lerp(16, 30, u)], look: [lerp(-200, 60, u), YT - lerp(6, 16, u), 0] }));
  // S4: low on the left slope, rise up beside the tall pier as the piers grow
  dir.follow(T0(4), (t, u) => ({ pos: clampCam([-SPX + lerp(-30, -18, u), lerp(58, 118, u), lerp(38, 30, u)], 3), look: [-SPX + lerp(-6, 10, u), lerp(70, 112, u), 0] }));
  // S5: drop straight down the empty middle to the river
  dir.follow(T0(5), (t, u) => ({ pos: [lerp(8, 2, u), lerp(128, 14, ease.inOut(u)), lerp(22, 40, u)], look: [0, lerp(80, 2, ease.inOut(u)), lerp(-10, -20, u)] }));
  // S6: downstream view, the arch outline sweeps across
  dir.add({ t0: T0(6), from: { pos: [-46, 60, 176], look: [0, 80, 0] }, to: { pos: [44, 72, 160], look: [0, 84, 0] }, push: 0.12, drift: 0.14, fov: 62 });
  // S7: from the river, looking up at the ghost scaffolding, which collapses
  dir.follow(T0(7), (t, u) => ({ pos: [lerp(-16, 14, u), lerp(6, 20, u), lerp(44, 38, u)], look: [0, lerp(40, 70, u), 0] }));
  // S8-S9: the left half grows toward the camera, then cables snap taut
  dir.follow(T0(8), (t, u) => {
    if (t < T0(9)) { const k = (t - T0(8)) / D(8); return { pos: [lerp(-62, -34, k), lerp(86, 100, k), lerp(34, 28, k)], look: [lerp(-60, -20, k), lerp(80, 104, k), 0] }; }
    const k = (t - T0(9)) / D(9); return { pos: [lerp(-14, 4, k), lerp(112, 126, k), lerp(26, 34, k)], look: [lerp(-30, -10, k), lerp(114, 112, k), 0] };
  });
  // S10: Gus with the lasso on the left tip
  dir.follow(T0(10), (t, u) => { const k = smooth(0.45, 0.85, u); return { pos: [lerp(-6.5, -3.4, k) + u * 0.8, platY + lerp(1.9, 2.8, k), lerp(8.0, 15.5, k)], look: [lerp(-7.6, -2.2, k), platY + lerp(1.5, 1.2, k), lerp(1.4, 0.8, k)], fov: 64 }; });
  dir.shots.find(s => s.t0 === T0(10)).fov = 64;
  // S11: wider side view, follows Gus across the gap
  dir.follow(T0(11), (t, u) => { const gx = gus.position.x; return { pos: [gx + lerp(3.5, 1.5, u), platY + lerp(1.4, 2.0, u), lerp(11, 10, u)], look: [gx + lerp(3.2, 1.2, u), platY + 0.4, 0.8] }; });
  // S12: close on the crown, key piece drops in
  dir.follow(T0(12), (t, u) => ({ pos: [lerp(-16, 10, u), lerp(124, 118, u), lerp(22, 20, u)], look: [0, lerp(112, 109, u), 0] }));
  // S13-S14: wind down the gorge at the solid plate, then close on the open lattice
  dir.follow(T0(13), (t, u) => {
    if (t < T0(14)) { const k = (t - T0(13)) / D(13); return { pos: [lerp(-62, -46, k), lerp(78, 86, k), lerp(78, 64, k)], look: [lerp(-46, -40, k), lerp(84, 90, k), 0] }; }
    const k = (t - T0(14)) / D(14); return { pos: [lerp(-56, -30, k), lerp(86, 96, k), lerp(20, 17, k)], look: [lerp(-44, -24, k), lerp(90, 100, k), 0] };
  });
  // S15: sweep along the finished arch, under the deck
  dir.follow(T0(15), (t, u) => ({ pos: [lerp(-70, 60, u), lerp(96, 104, u), lerp(-22, -26, u)], look: [lerp(-40, 80, u), lerp(100, 96, u), 0] }));
  // S16: rise up a pier's lattice (close detail)
  dir.follow(T0(16), (t, u) => ({ pos: clampCam([125 + lerp(-12, -9, u), lerp(80, 122, u), lerp(14, 11, u)], 3), look: [125, lerp(88, 126, u), 0] }));
  // S17-S18: golden: the train crosses, the lake rises; then the hero rise past the arch with the title
  dir.follow(T0(17), (t, u) => {
    if (t < T0(18)) { const k = (t - T0(17)) / D(17), c = trainA.cars[0].g.position; return { pos: [c.x - 30 + 8 * k, YT + lerp(10, 6, k), lerp(42, 30, k)], look: [c.x + 6, YT - 4, 0] }; }
    const k = (t - T0(18)) / D(18); return { pos: [lerp(-40, 30, k), lerp(70, 104, k), lerp(150, 130, k)], look: [0, lerp(80, 96, k), 0] };
  });
  // S19: Gus on the deck rail, camera glides alongside at a steady distance (no push-in)
  dir.follow(T0(19), (t, u) => endCam(t));
  function endCam(t) { const u = clamp((t - T0(19)) / (END - T0(19))); const p = endSeat(), d = 10, a = lerp(-0.45, 0.2, u); return { pos: [p.x + Math.sin(a) * d, p.y + 1.0, p.z + Math.cos(a) * d], look: [p.x, p.y + 4.3, p.z] }; }

  // punches
  dir.punch([t122, T0(1) + 0.4, tDet, t565, t80, T0(5) + 0.3, t165, tScaf, T0(9) + 0.4, tLasso, tFish, t1884, tKey, T0(13) + 0.3, tLat, t3000, tLong, tParis, t1885, T0(18) + 0.2].filter(x => x != null).map(t => ({ t, amount: 8 })));

  // HUD + overlays after the camera is placed
  const _v = new THREE.Vector3();
  dir.post.push((t, cam) => {
    HUD.forEach(h => { const k = h.t0 != null && t >= h.t0 && t < h.t1 ? prog(t, h.t0, 0.45, ease.back) : 0; placeHud(h.s, cam, h.sx, h.sy, h.frac, k); });
    const tH = (tLasso ?? T0(10) + 2.6) + 0.4;
    if (t >= tH && t < T0(11)) { _v.copy(gus.position).add(V3(0, 2.2, 0)).project(cam); placeHud(bHeave, cam, clamp(_v.x + 0.05, -0.7, 0.4), clamp(_v.y * 1.78 + 0.25, 0.5, 1.1), 0.075, prog(t, tH, 0.4, ease.back)); } else bHeave.visible = false;
    const tF = (tFish ?? T0(11) + 3.4) - 0.1;
    if (t >= tF && t < T0(12)) { _v.copy(winchMan.position).add(V3(0, 2.0, 0)).project(cam); placeHud(bFish, cam, clamp(_v.x - 0.2, -0.7, 0.3), clamp(_v.y * 1.78 + 0.3, 0.5, 1.1), 0.075, prog(t, tF, 0.4, ease.back)); } else bFish.visible = false;
    if (t >= T0(19) + 0.6) { _v.copy(gus.position).add(V3(0, 1.5 * gus.scale.y, 0)).project(cam); placeHud(bNext, cam, clamp(_v.x + 0.18, -0.6, 0.45), Math.min(_v.y * 1.78 - 0.05, -0.36), 0.075, prog(t, T0(19) + 0.6, 0.4, ease.back)); } else bNext.visible = false;
    avoidBand(cam, warn, 0.40, 0.60);
  });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  HUD.forEach(h => h.t0 != null && h.t0 < END && sfx.push({ t: h.t0, type: 'pop' }));
  pierMeshes.forEach((p, i) => sfx.push({ t: T0(4) + 0.3 + (i % 4) * 0.5, type: 'thud' }));
  sfx.push({ t: T0(5) + 1.2, type: 'ding' }, { t: (tKey ?? T0(12) + 2.2), type: 'thud' }, { t: T0(9) + 0.6, type: 'thud' }, { t: (tScaf ?? T0(7) + 1.8) + 0.4, type: 'thud' },
    { t: (tLasso ?? T0(10) + 2.6) + 0.4, type: 'pop' }, { t: (tFish ?? T0(11) + 3.4) - 0.1, type: 'pop' }, { t: T0(19) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const update = t => updaters.forEach(f => f(t));
  // framing check: is the look target visible from each shot's mid-point? (logs only)
  { const meshes = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.visible) meshes.push(o); });
    dir.shots.forEach((s, i) => { const t1 = dir.shots[i + 1] ? dir.shots[i + 1].t0 : END, tm = (s.t0 + t1) / 2; update(tm); const r = s.fn ? s.fn(tm, 0.5) : null; if (r && !kit.isClear(meshes, r.pos, r.look, 2)) console.error(`garabit: shot ${i} at ${tm.toFixed(1)} may be blocked`); }); }
  if (LABELCHECK) checkLabels(scene, camera, update, dir, 0, END, 0.25);
  console.error(`garabit: trees ${treeList.length}, H(82.5)=${H(SPX, 0).toFixed(1)}, H(125)=${H(125, 0).toFixed(1)}, H(211)=${H(211, 0).toFixed(1)}`);
  return { director: dir, update, sfx };
}
