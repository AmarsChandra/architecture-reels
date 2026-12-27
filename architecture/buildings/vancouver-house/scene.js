// Vancouver House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Everything is laid out in the "bridge frame": local x = s (along the Granville Bridge), local z (positive = away
// from the bridge). W(s, y, z) converts to world coordinates for the camera and labels.
import { withFollow, plateGeo, inset, TH, W, L, instBoxes, downtown, deckPath, alongPath, chandelier, trianglePavilion } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wv = (s, y, z) => new THREE.Vector3(...W(s, y, z));

  // ---------------- world: north end of the Granville Bridge, False Creek ----------------
  const F = new THREE.Group(); F.rotation.y = TH; scene.add(F);          // bridge frame
  const SHORE = -150, FAR = -440;
  kit.plane(F, [800, 1400], P.ground, [SHORE + 400, 0, 0]);
  kit.water(F, [SHORE - FAR, 1400], [(SHORE + FAR) / 2, -0.8, 0]);
  kit.plane(F, [700, 1400], 0xdcd3bf, [FAR - 350, 0, 0]);
  kit.box(F, [2.5, 2.4, 1400], 0xbdb6aa, [SHORE + 1, -2.2, 0]);
  kit.box(F, [2.5, 2.4, 1400], 0xbdb6aa, [FAR - 1, -2.2, 0]);
  kit.plane(F, [180, 110], P.concrete, [0, 0.03, -5]);                      // plaza around the site
  for (const z of [-56, 52]) kit.plane(F, [800, 9], 0x9a9893, [SHORE + 400, 0.05, z]);   // streets
  kit.plane(F, [12, 400], 0x9a9893, [95, 0.05, 0]);

  // main bridge deck (flat over the creek, then down to grade), piers, rails, lamp posts
  const BZ = -40, BW = 20, BY = 18;
  const deckY = s => (s <= 120 ? BY : Math.max(0.3, BY - (s - 120) * (BY / 210)));
  deckPath(F, kit, [[-700, BZ, BY], [120, BZ, BY], [330, BZ, 0.3]], BW, 0xcfcac0, 2);
  kit.box(F, [820, 0.12, 0.4], 0xffffff, [-290, BY + 0.02, BZ]);
  const bridgeMeshes = [];
  for (let s = -660; s <= 100; s += 40) {
    const y0 = s < SHORE ? -1 : 0;
    for (const dz of [-6, 6]) bridgeMeshes.push(kit.box(F, [2.6, BY - 2 - y0, 2.6], 0xbab4a8, [s, y0, BZ + dz]));
    bridgeMeshes.push(kit.box(F, [3, 2, BW - 2], 0xbab4a8, [s, BY - 4, BZ]));
  }
  for (const dz of [-BW / 2 + 0.3, BW / 2 - 0.3]) kit.box(F, [820, 1.1, 0.3], 0x7d858c, [-290, BY, BZ + dz]);
  const poles = [];
  for (let s = -420; s <= 110; s += 26) for (const dz of [-BW / 2 + 0.6, BW / 2 - 0.6]) {
    poles.push(kit.rod(F, [s, BY, BZ + dz], [s, BY + 7, BZ + dz], 0.14, 0x5f666d));
    kit.box(F, [0.5, 0.25, 2.2], 0x5f666d, [s, BY + 7, BZ + dz - Math.sign(dz) * 0.9]);
  }

  // the Howe Street ramp on the far side of the site
  const RAMP = [[-310, -34, BY], [-250, -20, BY], [-190, 6, BY], [-135, 26, 17.5], [-80, 32, 15], [-20, 33, 10.5], [40, 33, 6], [110, 32, 0.6], [200, 32, 0.3]];
  const rampMeshes = deckPath(F, kit, RAMP, 11, 0xcfcac0, 1.6);
  for (let u = 0.02; u < 0.86; u += 0.045) { const { p } = alongPath(RAMP, u); if (p[2] > 3) rampMeshes.push(kit.box(F, [2, p[2] - 1.6 - (p[0] < SHORE ? -1 : 0), 2], 0xbab4a8, [p[0], p[0] < SHORE ? -1 : 0, p[1]])); }
  const rampZ = s => { for (let i = 0; i < RAMP.length - 1; i++) if (s >= RAMP[i][0] && s <= RAMP[i + 1][0]) return lerp(RAMP[i][1], RAMP[i + 1][1], (s - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0])); return null; };

  // downtown (on the world street grid) + south shore
  downtown(scene, kit, rng, {
    x0: -560, z0: -560, x1: 560, z1: 560, cell: 22,
    skip: (s, z) => (s < SHORE + 8 && s > FAR - 8) || Math.abs(z - BZ) < 17 || (s > -110 && s < 110 && z > -70 && z < 62) ||
      (s > -320 && s < 210 && Math.abs(z - (rampZ(s) ?? 999)) < 13) || Math.abs(z - 52) < 7 || Math.abs(z + 56) < 7,
    hFn: (d, r, s, z) => (s > -160 && s < 170 && z > -170 && z < 95 ? 6 + r * 12 : d < 260 ? 12 + Math.pow(r, 2) * 60 : 18 + Math.pow(r, 2) * 120),
  });
  const rT = rng(12);
  for (let i = 0; i < 26; i++) { const s = -85 + i * 7 + rT() * 2; kit.tree(F, [s, 0, 46 + rT() * 2], 1.3 + rT() * 0.5); }
  for (let i = 0; i < 10; i++) kit.tree(F, [70 + rT() * 15, 0, -20 + i * 6], 1.3 + rT() * 0.4);

  // boats on False Creek
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); F.add(g);
    kit.box(g, [8, 1.5, 3], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]); kit.box(g, [3, 1.5, 2.4], 0xffffff, [-0.5, 0.9, 0]);
    const wake = kit.box(g, [12, 0.05, 2.2], 0xe8f4fa, [-9, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, s: -200 - n * 38, z0: n * 160, v: (n % 2 ? 1 : -1) * (6 + n) });
  }

  // traffic on the bridge (4 lanes) and the ramp
  const cars = [];
  const lanes = [[-47.5, 1], [-43.5, 1], [-36.5, -1], [-32.5, -1]];
  lanes.forEach(([z, d], li) => { for (let n = 0; n < 12; n++) cars.push({ g: kit.car(F, [0, 0, 0], P.cars[(n + li * 3) % 7]), z, d, x0: n * 57 + li * 23, v: 15 + li * 1.5 }); });
  const rampCars = [];
  for (let n = 0; n < 9; n++) rampCars.push({ g: kit.car(F, [0, 0, 0], P.cars[(n * 2 + 1) % 7]), u0: n / 9 });

  // people: crowd on the empty lot, walkers round the plaza and under the bridge
  const lotCrowd = kit.crowd(F, 22, [-38, -26, 30, -6], 0, 31);
  const ring = [];
  for (let n = 0; n < 40; n++) ring.push({ p: kit.person(F, [0, 0, 0]), a: n * 0.157 * 4.1, r: 30 + (n % 4) * 2.2, v: (n % 2 ? 1 : -1) * (0.045 + (n % 3) * 0.01) });
  const under = [];
  for (let n = 0; n < 34; n++) under.push({ p: kit.person(F, [0, 0, 0]), z: BZ + [-5, -1.5, 2.5, 5.5][n % 4], x0: n * 17, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3) });

  // ---------------- the tower ----------------
  const FH = 3, NL = 50, TOP = NL * FH, BASEF = 10;            // first 10 floors (30 m) stay triangular
  const A = [-22.2, 0], C = [22.2, 0], Dp = [-6.98, 21.1], B = [6.98, -21.1];
  const TRI = [A, C, Dp], WEDGE = [A, B, C];
  const kF = f => (f < BASEF ? 0 : ease.smooth(clamp((f - BASEF) / 32)));
  const root = new THREE.Group(); root.rotation.y = TH; scene.add(root);
  const tilt = new THREE.Group(); root.add(tilt);
  const mk = (color, o = {}) => kit.mat(color, { unique: true, ...o });
  const slabMat = mk(0xf4f2ec, { roughness: 0.6 }), wslabMat = mk(0xf4f2ec, { roughness: 0.6, emissive: 0xff2a1a, emissiveIntensity: 0 });
  const glassMat = mk(0x86afcf, { roughness: 0.25, metalness: 0.2, emissive: 0xffc96b, emissiveIntensity: 0 });
  const wglassMat = mk(0x86afcf, { roughness: 0.25, metalness: 0.2, emissive: 0xffc96b, emissiveIntensity: 0 });
  const hiMat = mk(0xffa24a, { emissive: 0xff8a2b, emissiveIntensity: 0.6 });
  const triSlab = plateGeo(TRI, 0.55), triGlass = plateGeo(inset(TRI, 0.7), 2.45);
  const wSlab = plateGeo(WEDGE, 0.55), wGlass = plateGeo([[-21.2, 0.4], [6.6, -20.2], [21.2, 0.4]], 2.45);
  const M = (geo, mat, y = 0) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = m.receiveShadow = true; return m; };
  const floors = [];
  for (let f = 0; f < NL; f++) {
    const g = new THREE.Group(); g.position.y = f * FH; tilt.add(g);
    const ts = M(triSlab, slabMat), tg = M(triGlass, glassMat, 0.55); g.add(ts, tg);
    const wp = new THREE.Group(); g.add(wp);
    const ws = M(wSlab, wslabMat), wg = M(wGlass, wglassMat, 0.55); wp.add(ws, wg);
    if (f === NL - 1) { g.add(M(plateGeo(TRI, 0.6), slabMat, 3)); wp.add(M(plateGeo(WEDGE, 0.6), wslabMat, 3)); }
    floors.push({ g, wp, tg, wg, f, k: kF(f) });
  }
  const towerMeshes = []; tilt.traverse(o => o.isMesh && towerMeshes.push(o));

  // slice laser + no-build zone
  const laser = kit.box(root, [52, 1, 0.35], 0, [0, 0, 0], { material: mk(0xff3b2e, { emissive: 0xff2a1a, emissiveIntensity: 1, transparent: true, opacity: 0.85 }) });
  laser.geometry.translate(0, 0.5, 0); laser.position.y = 0; laser.visible = false;
  const zoneMat = mk(0xff3b2e, { transparent: true, opacity: 0.38, emissive: 0xff2a1a, emissiveIntensity: 0.35 }); zoneMat.depthWrite = false;
  const zg = new THREE.BoxGeometry(96, 1, 30); zg.translate(0, 0.5, 15);
  const zone = new THREE.Mesh(zg, zoneMat); zone.position.set(0, 0.02, BZ + BW / 2); root.add(zone); zone.visible = false;
  const zoneEdge = kit.box(root, [96, 0.6, 0.5], 0, [0, 0, 0], { material: mk(0xff3b2e, { emissive: 0xff2a1a, emissiveIntensity: 0.9 }) }); zoneEdge.visible = false;
  const dimAcross = kit.rod(scene, W(40, 1.5, -30), W(40, 1.5, 0), 0.35, 0xffffff); dimAcross.visible = false;
  const dimUp = kit.rod(scene, W(50, 0, -30), W(50, 30, -30), 0.4, 0xffffff); dimUp.visible = false;
  const line30 = kit.box(root, [96, 0.25, 0.25], 0xffffff, [0, 30, -30], { center: true }); line30.visible = false;

  // core on the roof (S5) and full-height core (S13)
  const coreFoot = { s: -3.5, z: 6.5, w: 15, d: 9 };
  const roofCore = kit.box(tilt, [coreFoot.w, 3.2, coreFoot.d], 0x59626c, [coreFoot.s, TOP + 0.6, coreFoot.z]); roofCore.visible = false;
  const roofStripes = [0, 1, 2, 3].map(n => kit.box(tilt, [0.6, 3.25, coreFoot.d + 0.1], 0xf2c14e, [coreFoot.s - 6 + n * 4, TOP + 0.6, coreFoot.z]));
  roofStripes.forEach(m => (m.visible = false));
  const roofGuy = kit.person(tilt, [14, TOP + 0.6, 2.4], 1.1); roofGuy.visible = false;
  const roofGuy2 = kit.person(tilt, [-15.5, TOP + 0.6, 3.5], 1.1); roofGuy2.visible = false;
  const coreMat = mk(0xb9b4aa, { emissive: 0xff8844, emissiveIntensity: 0.25 });
  const cgeo = new THREE.BoxGeometry(coreFoot.w, TOP + 4, coreFoot.d); cgeo.translate(0, (TOP + 4) / 2, 0);
  const core = new THREE.Mesh(cgeo, coreMat); core.position.set(coreFoot.s, 0, coreFoot.z); tilt.add(core); core.visible = false;
  const tendonMat = mk(P.cable, { emissive: P.cable, emissiveIntensity: 0.6 });
  const tendons = [];
  for (let f = 13; f < NL; f += 3) {
    const k = kF(f), y = f * FH + 1.5;
    tendons.push({ f, m: kit.rod(tilt, [coreFoot.s + 7, y, coreFoot.z - 4], [B[0] * 0.95, y, B[1] * k * 0.95], 0.35, 0, { material: tendonMat }) });
    tendons.push({ f, m: kit.rod(tilt, [coreFoot.s - 7, y, coreFoot.z - 4], [-14, y, B[1] * k * 0.5], 0.3, 0, { material: tendonMat }) });
  }
  tendons.forEach(x => (x.m.visible = false));

  // box balconies ("drawers") on every outer face: instanced, slid out floor by floor in S15
  const balc = [], rB = rng(77);
  const cen = pts => [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length];
  for (let f = 1; f < NL; f++) {
    const k = kF(f), Bk = [B[0], B[1] * k];
    const plan = k > 0.05 ? [A, Bk, C, Dp] : TRI, c = cen(plan);
    const edges = [[A, Dp], [Dp, C]]; if (k > 0.05) edges.push([A, Bk], [Bk, C]);
    for (const [p, q] of edges) {
      const ds = q[0] - p[0], dz = q[1] - p[1], len = Math.hypot(ds, dz), ux = ds / len, uz = dz / len;
      let nx = uz, nz = -ux; const mx = (p[0] + q[0]) / 2 - c[0], mz = (p[1] + q[1]) / 2 - c[1]; if (nx * mx + nz * mz < 0) { nx = -nx; nz = -nz; }
      for (let d = 2.2; d < len - 2; d += 3.6) {
        if (rB() < 0.22) continue;
        const depth = 1.3 + Math.floor(rB() * 3) * 0.55;
        balc.push({ f, x: p[0] + ux * d, z: p[1] + uz * d, nx, nz, depth, r: -Math.atan2(uz, ux) });
      }
    }
  }
  const balcMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mk(0xe9e5dc, { roughness: 0.5, metalness: 0.15 }), balc.length);
  balcMesh.castShadow = balcMesh.receiveShadow = true; tilt.add(balcMesh); balcMesh.visible = false;
  const _o = new THREE.Object3D();
  const setBalc = outK => {
    balc.forEach((b, i) => {
      const k = outK(b.f), off = lerp(-b.depth / 2 - 0.3, b.depth / 2 - 0.2, k);
      _o.position.set(b.x + b.nx * off, b.f * FH + 0.55 + 1.15, b.z + b.nz * off); _o.rotation.set(0, b.r, 0); _o.scale.set(3.0, 2.3, b.depth); _o.updateMatrix(); balcMesh.setMatrixAt(i, _o.matrix);
    });
    balcMesh.instanceMatrix.needsUpdate = true;
  };
  const balcPeople = [];
  for (let n = 0; n < 14; n++) { const b = balc[(n * 71 + 13) % balc.length]; const p = kit.person(tilt, [b.x + b.nx * (b.depth - 0.4), b.f * FH + 0.55 + 0.6, b.z + b.nz * (b.depth - 0.4)], 0.9); p.visible = false; balcPeople.push({ p, b }); }

  // three small triangular buildings around/under the bridge
  const pav = [
    trianglePavilion(F, kit, [[-55, -8], [-31, -8], [-49, -27]], 9, 0xe8e4dc),
    trianglePavilion(F, kit, [[-10, -33], [14, -33], [4, -47]], 8, 0xf2c14e),
    trianglePavilion(F, kit, [[31, -6], [58, -6], [52, -27]], 10, 0xe8e4dc),
  ];
  pav.forEach(g => (g.visible = false));
  const pavCrowd = [];
  for (let n = 0; n < 16; n++) pavCrowd.push({ p: kit.person(F, [0, 0, 0]), s0: -70 + (n % 8) * 14, z: -14 - (n % 3) * 5, v: (n % 2 ? 1 : -1) * 1.3 });
  pavCrowd.forEach(x => (x.p.visible = false));

  // the spinning chandelier under the deck + Gus
  const CH = [-40, BY - 2, BZ];
  const chand = chandelier(F, kit, CH);
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gusRide = new THREE.Group(); chand.spin.add(gusRide); gusRide.position.set(2.4, -1.15, 0);
  const wheee = kit.bubble(scene, 'WHEEE!', W(CH[0], CH[1] - 3.5, CH[2] + 3), 1.9); wheee.visible = false; wheee.material.depthTest = false;
  const ROOFG = [-5, TOP + 0.6, 17];
  const gusRoof = kit.pigeon(tilt, 1.6); gusRoof.position.set(...ROOFG); gusRoof.rotation.y = -Math.PI / 2; gusRoof.visible = false;
  const next = kit.bubble(scene, 'Next?', W(ROOFG[0], ROOFG[1] + 2.7, ROOFG[2]), 1.9); next.visible = false; next.material.depthTest = false;

  // labels (world positions)
  const lab = (txt, p, h, o = {}) => { const s = kit.label(scene, txt, W(...p), h, { depthTest: false, ...o }); s.visible = false; return s; };
  const lblNo = lab('NO-BUILD ZONE', [-5, 9, -16], 5.5, { color: '#ffd9d2' });
  const lbl30a = lab('30 m', [40, 6, -15], 6.5);
  const lbl30b = lab('ONLY UP TO 30 m', [14, 35, -22], 4.2);
  const lblCore = lab('ELEVATORS + STAIRS', [-3.5, TOP + 7, 6.5], 3.4);
  const kitchenBub = kit.bubble(scene, 'Kitchen?', W(14, TOP + 3, 2.4), 2.4); kitchenBub.visible = false; kitchenBub.material.depthTest = false;
  const lbl1x = lab('1×', [10, 6, -7], 7, { color: '#ffd84a' });
  const lbl2x = lab('2× AREA', [12, TOP + 9, -22], 8, { color: '#ffd84a' });
  const lblGrow = lab('GROWING, NOT TWISTING', [0, TOP + 18, 0], 9);
  const warns = [20, 32, 44].map(f => lab('!', [B[0] + 2, f * FH, B[1] * kF(f) - 4], 9, { color: '#ff4a2e', stroke: '#ffffff' }));
  const lblOK = lab('STANDS STRAIGHT', [0, TOP + 16, -10], 8, { color: '#9dff8a' });
  const lblCoreT = lab('CONCRETE CORE', [-3.5, 40, 8], 6);
  const lbl3 = lab('3 TRIANGLES', [-12, 20, -22], 5);
  const lbl2020 = lab('2020', [0, 112, -32], 24);
  const title = lab('VANCOUVER HOUSE', [0, TOP + 30, -10], 18);
  const sub = lab('Vancouver · 2020', [0, TOP + 16, -10], 9);
  const arrows = [];
  for (let n = 0; n < 6; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2, 4.5, 10), kit.mat(0xff5a3c)); c.rotation.x = Math.PI; F.add(c); arrows.push(c); c.visible = false; }

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const t30a = at(/^30/, T0(3)) ?? T0(3) + 1.8, t30b = at(/^30/, T0(7)) ?? T0(7) + 1.4;
  const tTwice = at(/^twice/i, T0(9)) ?? T0(9) + 1.3, tThree = at(/^three/i, T0(16)) ?? T0(16) + 2;
  const t2020 = at(/^2020/, T0(18)) ?? T0(18) + 2, tGus = at(/^Gus/, T0(17)) ?? T0(17) + 2.6;
  const tPerch = at(/^perch/i, T0(17)) ?? T0(17) + 4.3;
  const tFly0 = tGus - 0.6, tLand = tGus + 1.1, tSpin = tPerch + 0.35;
  const dropT = f => T0(1) + 0.15 + f * 0.06;
  const growT = f => T0(8) + 0.25 + ((f - BASEF) / (NL - BASEF)) * D(8) * 0.78;
  const S15y = t => lerp(14, TOP - 6, prog(t, T0(14), T1(15) - T0(14) + 0.15, ease.linear));   // camera height for S14-15

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    const gold = prog(t, T0(19), 1.5);

    // ambient
    cars.forEach(c => { const s = -380 + (((c.x0 + c.v * t * c.d) % 680) + 680) % 680; c.g.position.set(s, deckY(s), c.z); c.g.rotation.y = c.d > 0 ? 0 : Math.PI; });
    rampCars.forEach(c => { const { p, a } = alongPath(RAMP, c.u0 + t * 0.034); c.g.position.set(p[0], p[2], p[1]); c.g.rotation.y = a; });
    boats.forEach(b => { const z = -300 + (((b.z0 + b.v * t) % 600) + 600) % 600; b.g.position.set(b.s, Math.sin(t * 2 + b.z0) * 0.15, z); b.g.rotation.y = b.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    lotCrowd.forEach((p, n) => { p.visible = t < T0(3); p.rotation.y = t * 0.8 + n; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.12; });
    ring.forEach(w => { const a = w.a + w.v * t; w.p.position.set(Math.cos(a) * w.r * 1.2, Math.abs(Math.sin(t * 8 + w.a)) * 0.1, 6 + Math.sin(a) * w.r); });
    under.forEach(w => { const s = -140 + (((w.x0 + w.v * t) % 250) + 250) % 250; w.p.position.set(s, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    glassMat.emissiveIntensity = wglassMat.emissiveIntensity = 0.28 * gold;

    // tower floors: naive drop-in (S1), slice (S4), regrow above 30 m (S8)
    const towerOn = t >= T0(1);
    root.visible = towerOn;
    const sliceT = T0(4) + 0.55;
    floors.forEach(fl => {
      const td = dropT(fl.f);
      fl.g.visible = t >= td;
      fl.g.position.y = fl.f * FH + 10 * (1 - prog(t, td, 0.28, ease.out));
      const wp = fl.wp;
      if (t < sliceT) { wp.visible = true; wp.scale.z = 1; wp.position.set(0, 0, 0); }
      else if (t < T0(5)) { const u = prog(t, sliceT + 0.25, D(4) - 0.9, ease.in); wp.visible = true; wp.scale.z = 1; wp.position.set(0, -170 * u, -7 * prog(t, sliceT, 0.5, ease.out)); }
      else if (t < growT(fl.f) || fl.k < 0.01) { wp.visible = false; }
      else { const g = prog(t, growT(fl.f), 0.45, ease.out); wp.visible = true; wp.position.set(0, 0, 0); wp.scale.z = Math.max(0.002, fl.k * g); }
      // S9 highlight bottom vs top
      const hi = t >= T0(9) + 0.3 && t < T0(10) && (fl.f === 1 || fl.f === NL - 1);
      fl.tg.material = hi ? hiMat : glassMat; fl.wg.material = hi ? hiMat : wglassMat;
    });
    wslabMat.emissiveIntensity = t >= T0(3) + 1.2 && t < T0(5) ? 0.45 + 0.25 * Math.sin(t * 12) : 0;
    laser.visible = t >= T0(4) && t < sliceT + 0.6;
    laser.scale.y = Math.max(0.01, (TOP + 8) * prog(t, T0(4), 0.5, ease.out)); laser.material.opacity = 0.9 * (1 - prog(t, sliceT, 0.6));

    // zone: spread from the bridge (S3), rise to 30 m (S7)
    zone.visible = t >= T0(3) && t < T0(9);
    zone.scale.z = Math.max(0.01, prog(t, T0(3) + 0.2, 1.1, ease.out));
    zone.scale.y = lerp(0.8, 30, prog(t, T0(7) + 0.2, 1.2, ease.inOut));
    zoneMat.opacity = 0.38 * (1 - prog(t, T0(8) + D(8) - 0.8, 0.8));
    zoneEdge.visible = zone.visible; zoneEdge.position.set(0, zone.scale.y, BZ + BW / 2 + 30 * zone.scale.z);
    kit.growRod(dimAcross, t >= T0(3) + 1.2 && t < T0(4) ? prog(t, T0(3) + 1.2, 0.5) : 0);
    show(lblNo, t, T0(3) + 0.9, T0(4));
    show(lbl30a, t, t30a, T0(4) + 0.6);
    kit.growRod(dimUp, t >= T0(7) + 0.2 && t < T0(8) + 1 ? prog(t, T0(7) + 0.2, 1.2) : 0);
    line30.visible = t >= T0(7) + 1.2 && t < T0(9);
    show(lbl30b, t, t30b, T0(8) + 0.8);

    // S5 cramped core on the roof
    const s5 = t >= T0(4) + D(4) * 0.5 && t < T0(6) + 0.3;
    roofCore.visible = s5; roofStripes.forEach(m => (m.visible = s5)); roofGuy.visible = roofGuy2.visible = s5;
    if (s5) { roofCore.scale.y = Math.max(0.01, prog(t, T0(5) + 0.2, 0.5, ease.back)); roofStripes.forEach(m => (m.scale.y = roofCore.scale.y)); }
    roofGuy.rotation.y = Math.sin(t * 5) * 0.6;
    show(lblCore, t, T0(5) + 0.7, T0(6));
    show(kitchenBub, t, T0(5) + 2.6, T0(6));

    // S9 labels, S10 label
    show(lbl1x, t, T0(9) + 0.5, T0(10));
    show(lbl2x, t, tTwice, T0(10));
    show(lblGrow, t, T0(10) + 2.4, T0(11));

    // S11 lean toward the bridge, S13 lean back and settle
    let lean = 0;
    if (t >= T0(11) && t < T0(13)) lean = -0.045 * prog(t, T0(11) + 0.6, 1.6, ease.inOut) + 0.006 * Math.sin(t * 7) * prog(t, T0(11) + 0.6, 1);
    if (t >= T0(13) && t < T0(14)) { const a = prog(t, T0(13) + 1.0, 1.6, ease.inOut), b = prog(t, T0(13) + 3.4, 2.2, ease.inOut); lean = lerp(lerp(-0.045, 0.03, a), 0, b); }
    tilt.rotation.x = lean;
    warns.forEach((w, n) => show(w, t, T0(11) + 1.6 + n * 0.35, T0(12)));
    arrows.forEach((c, n) => { c.visible = t >= T0(11) + 0.6 && t < T0(12); const y = 140 - (((t - T0(11)) * 45 + n * 24) % 130); c.position.set(-8 + n * 5, y, -26); });

    // S12-S13 x-ray: core rises, tendons tie the slabs back
    const xr = prog(t, T0(12), 0.4) * (1 - prog(t, T0(14) - 0.3, 0.3));
    const xray = xr > 0.01;
    for (const m of [slabMat, wslabMat, glassMat, wglassMat]) { m.transparent = xray; m.opacity = 1 - 0.72 * xr; m.depthWrite = xr < 0.5; }
    core.visible = t >= T0(12) && t < T0(14);
    core.scale.y = Math.max(0.01, prog(t, T0(12) + 0.1, 1.8, ease.out));
    tendons.forEach(x => kit.growRod(x.m, t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.2 + (x.f / NL) * 2.0, 0.4, ease.out) : 0));
    show(lblCoreT, t, T0(12) + 0.6, T0(13) + 1.5);
    show(lblOK, t, T0(13) + 4.6, T0(14));

    // S14-S15 balconies slide out as the camera passes
    balcMesh.visible = t >= T0(14);
    if (balcMesh.visible) setBalc(f => { if (t >= T1(15) + 0.2) return 1; const camY = S15y(t); return prog(camY, f * FH - 22, 10, ease.out); });
    balcPeople.forEach(({ p, b }) => { p.visible = t >= T0(15) && S15y(t) > b.f * FH - 6; p.rotation.y = t * 1.5 + b.f; });

    // S16 pavilions
    pav.forEach((g, n) => { const ta = tThree - 0.9 + n * 0.45; g.visible = t >= ta; g.scale.set(1, Math.max(0.01, prog(t, ta, 0.55, ease.back)), 1); });
    pavCrowd.forEach(w => { w.p.visible = t >= T0(16); const s = -75 + (((w.s0 + w.v * t) % 150) + 150) % 150; w.p.position.set(s, Math.abs(Math.sin(t * 8 + w.s0)) * 0.1, w.z); });
    show(lbl3, t, tThree, T0(17));

    // S17 Gus + chandelier
    const spinA = t < tSpin ? 0.25 * Math.sin(t * 0.8) : 0.25 * Math.sin(tSpin * 0.8) + Math.min(6, 2.4 * (t - tSpin)) * (t - tSpin) * 0.5 + Math.max(0, t - tSpin - 2.5) * 3;
    chand.spin.rotation.y = spinA;
    if (t >= tFly0 && t < T0(18)) {
      gus.visible = true;
      if (t < tLand) {
        const u = prog(t, tFly0, tLand - tFly0, ease.inOut);
        gusRide.updateWorldMatrix(true, false); const end = new THREE.Vector3().setFromMatrixPosition(gusRide.matrixWorld);
        const start = Wv(CH[0] + 22, CH[1] - 2, CH[2] + 18);
        gus.position.copy(start.clone().lerp(end, u)); gus.position.y += Math.sin(u * Math.PI) * 3;
        gus.rotation.set(0, Math.atan2(-(end.z - start.z), end.x - start.x), 0); gus.userData.flap(t, true);
      } else {
        gusRide.updateWorldMatrix(true, false);
        gus.position.setFromMatrixPosition(gusRide.matrixWorld);
        gus.rotation.set(0, -TH - spinA + Math.PI / 2 + (t > tSpin ? 0.4 : 0), t > tSpin ? Math.sin(t * 13) * 0.2 : 0);
        gus.userData.flap(t, t > tSpin);
      }
    } else gus.visible = false;
    show(wheee, t, tSpin + 0.3, T0(18));

    // S18 2020, S19 title, S20 Gus on the roof
    show(lbl2020, t, t2020, T0(19));
    show(title, t, T0(19) + 0.6, T0(20));
    show(sub, t, T0(19) + 1.1, T0(20));
    gusRoof.visible = t >= T0(19);
    const hop = t >= T0(20) ? Math.abs(Math.sin((t - T0(20)) * 5)) : 0; gusRoof.position.y = ROOFG[1] + hop * 0.6; gusRoof.userData.flap(t, hop > 0.3); gusRoof.rotation.y = -Math.PI / 2 + Math.sin(t * 3.2) * 0.45;
    show(next, t, T0(20) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const mv = (t0, p0, l0, p1, l1, o = {}) => dir.add({ t0, from: { pos: W(...p0), look: W(...l0) }, to: { pos: W(...p1), look: W(...l1) }, ...o });
  const fl = (t0, fn) => dir.follow(t0, (t, u) => { const { pos, look } = fn(t, u); return { pos: W(...pos), look: W(...look) }; });
  const front = t => (BASEF + (NL - BASEF) * prog(t, T0(8) + 0.25, D(8) * 0.78 + 0.45, ease.linear)) * FH;
  const gusW = () => { gusRoof.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(gusRoof.matrixWorld); };

  // S0 hook: race along the bridge rail, lamp posts and oncoming cars, toward the empty wedge of land
  fl(0, (t, u) => { const s = lerp(-240, -62, ease.linear(u)); return { pos: [s, 25.5, -33.5], look: [s + 40, 3 + 2 * u, -12] }; });
  // S1 naive box tower stacks up; camera rises with it
  fl(T0(1), (t, u) => { const h = Math.max(20, TOP * prog(t, T0(1) + 0.15, 3.1, ease.linear)), a = 1.0 + 0.7 * u; return { pos: [Math.sin(a) * 92, h * 0.75 + 12, -Math.cos(a) * 30 + 70], look: [0, h * 0.72, 0] }; });
  // S2-S3 tight on the corner next to the traffic, pull up to see the zone spread
  fl(T0(2), (t, u) => { const k = prog(t, T0(3) + 0.2, D(3) + 0.3, ease.inOut); return { pos: [lerp(32, 85, k) + 6 * u, lerp(23, 78, k), lerp(-27.5, -88, k)], look: [lerp(6, 0, k), lerp(19, 2, k), lerp(-21, -14, k)] }; });
  // S4 slice
  mv(T0(4), [95, 45, -118], [0, 50, -6], [62, 80, -100], [0, 62, 0], { drift: 0.25 });
  // S5 top-down on the cramped roof, S6 dive down the triangle face
  fl(T0(5), (t, u) => {
    if (t < T0(6)) { const k = prog(t, T0(5), D(5), ease.linear), a = 0.3 + 0.9 * k; return { pos: [-3 + Math.sin(a) * 9, TOP + 40 - 12 * k, 6 + Math.cos(a) * -9], look: [-1, TOP, 7] }; }
    const k = prog(t, T0(6), D(6) + 0.12, ease.in); return { pos: [lerp(-2, 10, k), lerp(TOP + 18, 12, k), lerp(-14, -30, k)], look: [0, lerp(TOP - 10, 6, k), 0] };
  });
  // S7 zone rises to 30 m
  mv(T0(7), [98, 22, -12], [0, 18, -14], [78, 44, -32], [0, 32, -12], { drift: 0.2 });
  // S8 the floors reach out over the bridge, camera climbs with the growth front
  fl(T0(8), (t, u) => { const h = front(t), a = 2.05 + 0.9 * u, R = 72; return { pos: [Math.sin(a) * R, h + 14, Math.cos(a) * R], look: [3, h - 4, -9] }; });
  // S9 base vs top
  mv(T0(9), [62, 24, -66], [0, 25, -5], [44, 150, -78], [0, 138, -10], { ease: ease.inOut, drift: 0.15 });
  // S10 worm's-eye orbit at the base: the "twist"
  fl(T0(10), (t, u) => { const a = -1.0 - 1.4 * u, R = 31; return { pos: [-2 + Math.sin(a) * R, 2.2, 6 + Math.cos(a) * R], look: [0, 85, -6] }; });
  // S11 side view of the lean
  mv(T0(11), [118, 46, -8], [0, 82, -10], [96, 66, -20], [0, 92, -12], { drift: 0.18 });
  // S12-S13 x-ray: from the base up the core
  fl(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(40, 74, k), lerp(10, 118, k), lerp(-22, -74, k)], look: [-3, lerp(14, 98, k), lerp(4, -2, k)] }; });
  // S14-S15 fly up the west face as the drawers slide out
  fl(T0(14), (t, u) => { const y = S15y(t), s = lerp(-38, -28, u); return { pos: [s, y, 26 - 4 * u], look: [-12, y + 9, 6] }; });
  // S16 street level among the new triangle buildings
  mv(T0(16), [-86, 16, 4], [-22, 2, -24], [-64, 24, 8], [-10, 3, -30], { drift: 0.3 });
  // S17 chandelier orbit (Gus gag)
  fl(T0(17), (t, u) => { const a = 0.9 + 1.7 * u, R = lerp(13, 8.5, ease.inOut(u)); return { pos: [CH[0] + Math.sin(a) * R, CH[1] - 6, CH[2] + Math.cos(a) * R], look: [CH[0], CH[1] - 3.9, CH[2]] }; });
  // S18 race the traffic over the bridge toward the tower
  fl(T0(18), (t, u) => { const s = lerp(-230, -105, u); return { pos: [s, 23, -41], look: [s + 120, 50 + 25 * u, -10] }; });
  // S19 golden-hour hero shot with the title
  mv(T0(19), [-200, 14, -130], [0, 92, -5], [-176, 34, -122], [0, 98, -5], { ease: ease.inOut, push: 0.2, drift: 0.4 });
  // S20 Gus on the roof (orbit kept moving to the end)
  dir.follow(T0(20), (t, u) => { const g = gusW(), a = TH - 1.3 + 2.6 * u, R = lerp(9, 5.2, u); return { pos: [g.x + Math.sin(a) * R, g.y + lerp(6, 2.2, u), g.z + Math.cos(a) * R], look: [g.x, g.y + 1.3, g.z] }; });

  // visibility checks on the close shots
  floors.forEach(fl2 => { fl2.wp.visible = fl2.k > 0.01; fl2.wp.scale.z = Math.max(0.002, fl2.k); fl2.g.visible = true; fl2.g.position.y = fl2.f * FH; });
  root.visible = true; scene.updateMatrixWorld(true);
  const occ = [...towerMeshes, ...bridgeMeshes, ...rampMeshes];
  const check = (name, fn, t0, t1) => { let bad = 0; for (let k = 0; k <= 10; k++) { const t = lerp(t0, t1, k / 10); const sh = fn(t); if (!kit.isClear(occ, sh.pos, sh.look, 2)) bad++; } console.error(`vh: ${name} blocked samples = ${bad}/11`); };
  const fChand = t => { const u = (t - T0(17)) / D(17), a = 0.9 + 1.7 * u, R = lerp(13, 8.5, ease.inOut(u)); return { pos: W(CH[0] + Math.sin(a) * R, CH[1] - 6.5, CH[2] + Math.cos(a) * R), look: W(CH[0], CH[1] - 4.6, CH[2]) }; };
  check('chandelier', fChand, T0(17), T1(17));
  const fWest = t => { const u = (t - T0(14)) / (T1(15) - T0(14)), y = S15y(t), s = lerp(-38, -28, u); return { pos: W(s, y, 26 - 4 * u), look: W(-12, y + 9, 6) }; };
  check('balconies', fWest, T0(14), T1(15));
  const fGus = t => { const g = new THREE.Vector3(...W(ROOFG[0], ROOFG[1], ROOFG[2])), u = (t - T0(20)) / D(20), a = TH - 1.3 + 2.6 * u, R = lerp(9, 5.2, u); return { pos: [g.x + Math.sin(a) * R, g.y + lerp(5, 3, u), g.z + Math.cos(a) * R], look: [g.x, g.y + 1.2, g.z] }; };
  check('gus roof', fGus, T0(20), T1(20));
  const fHook = t => { const u = t / T0(1), s = lerp(-240, -62, u); return { pos: W(s, 25.5, -33.5), look: W(s + 40, 3 + 2 * u, -12) }; };
  check('hook', fHook, 0, T0(1));

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), t30a, T0(6), t30b, tTwice, T0(12), tThree, tSpin + 0.3, t2020, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let f = 0; f < NL; f += 8) sfx.push({ t: dropT(f) + 0.28, type: 'thud' });
  sfx.push({ t: T0(4) + 0.55, type: 'thud' });
  [T0(3) + 0.9, t30a, T0(5) + 0.7, T0(5) + 2.6, t30b, tTwice, T0(10) + 2.4, T0(11) + 1.6, T0(12) + 0.6, tThree, tSpin + 0.3, t2020, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(13) + 4.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
