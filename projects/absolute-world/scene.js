// Absolute World (Mississauga) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, rotXZ, chord, ellPt } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: Mississauga City Centre ----------------
  const RX = 48, RZ = 54;                                   // Hurontario St (x = RX, runs along z), Burnhamthorpe Rd (z = RZ, along x)
  kit.plane(scene, [3000, 3000], 0xd9d2bf, [0, -0.05, 0]);
  kit.plane(scene, [16, 3000], 0x6b6e73, [RX, 0.02, 0]);
  kit.plane(scene, [3000, 16], 0x6b6e73, [0, 0.03, RZ]);
  for (const s of [-1, 1]) { kit.plane(scene, [0.4, 3000], 0xf2f2ea, [RX + s * 0.4, 0.05, 0]); kit.plane(scene, [3000, 0.4], 0xf2f2ea, [0, 0.06, RZ + s * 0.4]); }
  kit.plane(scene, [80, 70], 0xcfc8b8, [-20, 0.04, -10]);    // plaza
  const trees = [];
  for (let z = -600; z < 600; z += 14) if (Math.abs(z - RZ) > 14) for (const s of [-1, 1]) trees.push(kit.tree(scene, [RX + s * 11, 0, z], 1.4));
  for (let x = -600; x < 600; x += 14) if (Math.abs(x - RX) > 14) for (const s of [-1, 1]) trees.push(kit.tree(scene, [x, 0, RZ + s * 11], 1.4));

  // identical glass boxes downtown
  const boxes = [], boxMats = [];
  const rB = rng(17);
  for (let gx = -230; gx <= 230; gx += 46) for (let gz = -230; gz <= 230; gz += 46) {
    if (Math.hypot(gx, gz) < 80 || Math.hypot(gx + 50, gz + 35) < 55) continue;
    if (Math.abs(gx - RX) < 26 || Math.abs(gz - RZ) < 26) continue;
    if (gx > 0 && gz > 0 && Math.hypot(gx, gz) < 150) continue;   // keep the plaza side open for cameras
    if (rB() > 0.8) continue;
    const g = new THREE.Group(); g.position.set(gx, 0, gz); scene.add(g);
    const h = rB() > 0.5 ? 66 : 54;
    const m = kit.mat(0x86a9c4, { unique: true, roughness: 0.3, metalness: 0.2, emissive: 0x4fc3ff, emissiveIntensity: 0 });
    kit.box(g, [22, h, 22], 0, [0, 0, 0], { material: m });
    for (let y = 4; y < h; y += 4) kit.box(g, [22.3, 0.5, 22.3], 0xeef1f4, [0, y, 0]);
    boxes.push({ g, h, d: Math.hypot(gx, gz) }); boxMats.push(m);
  }
  boxes.sort((a, b) => a.d - b.d);

  // suburb houses (instanced) outside downtown
  {
    const rH = rng(29), pts = [];
    for (let x = -700; x <= 700; x += 13) for (let z = -700; z <= 700; z += 15) {
      if (Math.max(Math.abs(x), Math.abs(z)) < 255) continue;
      if (Math.abs(x - RX) < 14 || Math.abs(z - RZ) < 14) continue;
      if (rH() > 0.86) continue;
      pts.push([x + rH() * 2, z + rH() * 2, rH()]);
    }
    const bodyG = new THREE.BoxGeometry(8, 4, 9); bodyG.translate(0, 2, 0);
    const roofG = new THREE.CylinderGeometry(4.9, 4.9, 9.4, 3, 1); roofG.rotateX(Math.PI / 2); roofG.rotateZ(Math.PI / 2); roofG.scale(1.05, 0.55, 1); roofG.translate(0, 4 + 1.3, 0);
    const bodies = new THREE.InstancedMesh(bodyG, kit.mat(0xffffff), pts.length), roofs = new THREE.InstancedMesh(roofG, kit.mat(0xffffff), pts.length);
    const M = new THREE.Matrix4(), col = new THREE.Color(), walls = [0xf1e6d2, 0xe6d6bd, 0xd9dfe3, 0xf3efe7, 0xe8cfb8], rc = [0x8a5a48, 0x5d6168, 0x9b6b4f, 0x6e4e44];
    pts.forEach(([x, z, r], i) => {
      M.makeRotationY(r > 0.5 ? 0 : Math.PI / 2); M.setPosition(x, 0, z);
      bodies.setMatrixAt(i, M); roofs.setMatrixAt(i, M);
      bodies.setColorAt(i, col.set(walls[Math.floor(r * 97) % walls.length])); roofs.setColorAt(i, col.set(rc[Math.floor(r * 53) % rc.length]));
    });
    bodies.castShadow = roofs.castShadow = true; bodies.receiveShadow = roofs.receiveShadow = true;
    scene.add(bodies, roofs);
  }

  // traffic + pedestrians
  const cars = [];
  for (let n = 0; n < 60; n++) {
    const ns = n % 2 === 0, dirn = n % 4 < 2 ? 1 : -1;
    const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ c, ns, dirn, lane: dirn * (2.2 + (n % 3 === 0 ? 3.4 : 0)), x0: n * 41, v: 13 + (n % 5) * 2.5 });
  }
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), ns: n % 2 === 0, off: (n % 4 < 2 ? -1 : 1) * (8.5 + (n % 3) * 0.6), x0: n * 19, v: (n % 3 ? 1 : -1) * (1.3 + (n % 4) * 0.3) });
  const plaza = [];
  for (let n = 0; n < 40; n++) { const a = n * 2.39, r = 26 + (n % 6) * 3; plaza.push({ p: kit.person(scene, [0, 0, 0]), a, r, v: (n % 2 ? 1 : -1) * 0.06 }); }

  const fans = [[40, 47], [38.5, 49], [42.5, 48.5], [39, 45.5], [43.5, 46], [37, 47.3], [41.5, 50.5], [36, 44.5], [44.5, 50]].map(([x, z]) => kit.person(scene, [x, 0, z]));
  // ---------------- site marker (hook) ----------------
  const pin = new THREE.Mesh(new THREE.ConeGeometry(3.2, 8, 16), kit.mat(0xff5a3c, { emissive: 0xff5a3c, emissiveIntensity: 0.3 })); pin.rotation.x = Math.PI; scene.add(pin);
  const ring = new THREE.Mesh(new THREE.RingGeometry(14, 16, 48), kit.mat(0xff5a3c, { emissive: 0xff5a3c, emissiveIntensity: 0.4 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; scene.add(ring);
  const lblSite = kit.label(scene, 'LANDMARK HERE', [0, 27, 0], 10); lblSite.visible = false;

  // ---------------- tower A: naive box + real twisting ovals ----------------
  const FH = 3, NA = 56, TOPA = NA * FH, NB = 50, TOPB = NB * FH;
  const AA = 17, BA = 12, BAL = 2.6;                         // glass semi-axes + balcony depth
  const BPOS = new THREE.Vector3(-50, 0, -35), AB = 15.5, BB = 11;
  // rotation per floor: 1..8 deg profile, summing to 209 deg at the top
  const dA = [0]; for (let f = 1; f < NA; f++) dA.push(1 + 7 * Math.pow(Math.sin(Math.PI * f / (NA - 1)), 4));
  const sumA = dA.reduce((a, b) => a + b, 0), rotA = []; { let c = 0; for (let f = 0; f < NA; f++) { c += dA[f] * 209 / sumA; rotA.push(c * Math.PI / 180); } }
  const rotB = f => f * 4 * Math.PI / 180;

  const cylG = new THREE.CylinderGeometry(1, 1, 1, 48); cylG.translate(0, 0.5, 0);
  const slabMat = kit.mat(0xf6f4ef, { unique: true, roughness: 0.6 });
  const glassMat = kit.mat(0x5f86a6, { unique: true, roughness: 0.2, metalness: 0.3, emissive: 0xffb45a, emissiveIntensity: 0 });
  const mk = (geo, m, parent, sc, y) => { const o = new THREE.Mesh(geo, m); o.scale.set(...sc); o.position.y = y; o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

  // naive box tower
  const naive = new THREE.Group(); scene.add(naive);
  const nGlass = kit.mat(0x7f9db6, { unique: true, roughness: 0.3, metalness: 0.2 });
  const nFloors = [];
  for (let f = 0; f < NA; f++) {
    const g = new THREE.Group(); g.position.y = f * FH; naive.add(g);
    kit.box(g, [34.6, 0.45, 24.6], 0, [0, 0, 0], { material: slabMat });
    kit.box(g, [34, 2.55, 24], 0, [0, 0.45, 0], { material: nGlass });
    nFloors.push(g);
  }
  const mullMat = kit.mat(0xdfe4e8, { unique: true, emissive: 0xff3b2a, emissiveIntensity: 0 });
  const mulls = [];
  for (let x = -16; x <= 16; x += 4) for (const s of [-1, 1]) mulls.push({ m: kit.box(naive, [0.55, TOPA, 0.55], 0, [x, 0, s * 12.35], { material: mullMat }), n: [0, s] });
  for (let z = -10; z <= 10; z += 5) for (const s of [-1, 1]) mulls.push({ m: kit.box(naive, [0.55, TOPA, 0.55], 0, [s * 17.35, 0, z], { material: mullMat }), n: [s, 0] });
  mulls.forEach(o => (o.base = o.m.position.clone()));

  // real tower A: one group per floor (rotated)
  const towerA = new THREE.Group(); scene.add(towerA);
  const floorsA = [];
  for (let f = 0; f < NA; f++) {
    const g = new THREE.Group(); g.position.y = f * FH; towerA.add(g);
    mk(cylG, slabMat, g, [AA + BAL, 0.45, BA + BAL], 0);
    mk(cylG, glassMat, g, [AA, 2.55, BA], 0.45);
    floorsA.push(g);
  }
  const roofA = mk(cylG, slabMat, floorsA[NA - 1], [AA * 0.85, 1.2, BA * 0.85], FH);
  // people on balconies (front side)
  const balPeople = [];
  const rP = rng(41);
  for (let n = 0; n < 36; n++) { const f = 4 + Math.floor(rP() * 40), phi = rP() * Math.PI * 2; const p = kit.person(floorsA[f], [Math.cos(phi) * (AA + 1.3), 0.45, Math.sin(phi) * (BA + 1.3)]); balPeople.push({ p, ph: rP() * 6 }); }

  // tower B (sister)
  const towerB = new THREE.Group(); towerB.position.copy(BPOS); scene.add(towerB);
  const floorsB = [];
  for (let f = 0; f < NB; f++) {
    const g = new THREE.Group(); g.position.y = f * FH; g.rotation.y = rotB(f); towerB.add(g);
    mk(cylG, slabMat, g, [AB + BAL, 0.45, BB + BAL], 0);
    mk(cylG, glassMat, g, [AB, 2.55, BB], 0.45);
    floorsB.push(g);
  }
  mk(cylG, slabMat, floorsB[NB - 1], [AB * 0.85, 1.2, BB * 0.85], FH);

  // bearing walls (S9 straight + red, S11 stretch/shrink to each floor's chord)
  const WALLS = [{ p0: [0, -6], d: [1, 0] }, { p0: [0, 0], d: [1, 0] }, { p0: [0, 6], d: [1, 0] }, { p0: [-9, 0], d: [0, 1] }, { p0: [9, 0], d: [0, 1] }];
  const L0 = WALLS.map(w => chord(w.p0, w.d, 0, AA - 0.5, BA - 0.5));
  const wallFloors = [];
  for (let f = 0; f < NA; f++) {
    const m = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.35 });
    const segs = WALLS.map((w, k) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m); o.castShadow = true; scene.add(o);
      const fit = chord(w.p0, w.d, rotA[f], AA - 0.5, BA - 0.5) || { c: w.p0, len: 0.1 };
      return { o, w, k, fit };
    });
    wallFloors.push({ m, segs, f });
  }
  const setWall = (s, f, k) => { // k: 0 = straight full-length, 1 = fitted chord
    const st = L0[s.k], c = [lerp(st.c[0], s.fit.c[0], k), lerp(st.c[1], s.fit.c[1], k)], len = lerp(st.len, s.fit.len, k);
    s.o.position.set(c[0], f * FH + 0.45 + 1.27, c[1]);
    s.o.scale.set(s.w.d[0] ? len : 0.9, 2.55, s.w.d[0] ? 0.9 : len);
  };
  const warnSpots = [];
  for (const f of [14, 27, 40, 50]) { const s = wallFloors[f].segs[1]; const st = L0[1]; warnSpots.push([st.c[0] + st.len / 2 + 3, f * FH + 4, st.c[1] + 2]); }
  const warns = warnSpots.map(p => { const w = kit.label(scene, '!', p, 7, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });

  // crane (S1)
  const cr = kit.crane(scene, [34, -30], 190, 46);

  // sun + rays (S12-S13)
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), kit.mat(0xffe08a, { emissive: 0xffc23a, emissiveIntensity: 1.2 })); scene.add(sunBall);
  const U = [Math.SQRT1_2, Math.SQRT1_2];                         // facade facing the camera (+x +z)
  const rAt = (a, b, th) => { const [dx, dz] = rotXZ(U[0], U[1], -th); return 1 / Math.sqrt((dx / a) ** 2 + (dz / b) ** 2); };
  const RAYF = [18, 20, 22, 24, 26, 28, 30];
  const SUM = new THREE.Vector3(0.25, 0.92, 0.3).normalize(), WIN = new THREE.Vector3(0.62, 0.36, 0.7).normalize();
  const rays = [];
  const dashG = new THREE.CylinderGeometry(0.22, 0.22, 1, 6); dashG.rotateX(Math.PI / 2);
  const sumRayM = kit.mat(0xffd23a, { emissive: 0xffb000, emissiveIntensity: 0.9 }), winRayM = kit.mat(0xff9d4a, { emissive: 0xff7a1a, emissiveIntensity: 0.9 });
  RAYF.forEach((f, n) => {
    for (const kind of ['sum', 'win']) {
      const th = rotA[f];
      let end;
      if (kind === 'sum') { const r = rAt(AA + BAL, BA + BAL, th) - 0.8; end = new THREE.Vector3(U[0] * r, f * FH + 0.46, U[1] * r); }
      else { const r = rAt(AA, BA, th) - 1.5; end = new THREE.Vector3(U[0] * r, f * FH + 1.6, U[1] * r); }
      const dv = kind === 'sum' ? SUM : WIN, start = end.clone().addScaledVector(dv, 45);
      const dashes = [];
      for (let k = 0; k < 4; k++) { const d = new THREE.Mesh(dashG, kind === 'sum' ? sumRayM : winRayM); d.scale.z = 4; scene.add(d); dashes.push(d); }
      rays.push({ kind, start, end, dashes, ph: n * 0.37 });
    }
  });
  const lblHot = kit.label(scene, 'SUMMER SUN', [0, 0, 0], 4.5, { color: '#ffd84a' }); lblHot.visible = false;
  const lblShade = kit.label(scene, 'SHADE', [0, 0, 0], 4.5, { color: '#9dff8a' }); lblShade.visible = false;
  const lblWin = kit.label(scene, 'WINTER SUN IN', [0, 0, 0], 4.5, { color: '#ffb46b' }); lblWin.visible = false;

  // 300 rival towers (S17)
  const NR = 300, rivals = [];
  {
    const rR = rng(77), g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(g, kit.mat(0xffffff), NR); im.castShadow = true;
    const col = new THREE.Color(), cs = [0xa9b3bd, 0x8fa4b8, 0xc4c9ce, 0x9aa9b5];
    for (let i = 0; i < NR; i++) { const a = rR() * Math.PI * 2, r = 85 + rR() * 170; rivals.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, w: 7 + rR() * 6, h: 30 + rR() * 60, d: r, ph: rR() }); im.setColorAt(i, col.set(cs[i % 4])); }
    scene.add(im); rivals.im = im;
  }
  const M4 = new THREE.Matrix4();

  // labels
  const lbl56 = kit.label(scene, '56 FLOORS', [-36, 110, 10], 11); lbl56.visible = false;
  const bubSame = kit.bubble(scene, 'Same old box…', [14, TOPA - 30, 14], 14); bubSame.visible = false;
  const lblDeg = kit.label(scene, '1°-8° PER FLOOR', [-40, 70, 20], 10, { color: '#ffd84a' }); lblDeg.visible = false;
  const lbl209 = kit.label(scene, '209°', [0, TOPA + 16, 0], 22); lbl209.visible = false;
  const bubMM = kit.bubble(scene, 'Hello, Marilyn!', [0, 0, 0], 2.2); bubMM.visible = false;
  const lblEvery = kit.label(scene, 'EVERY FLOOR DIFFERENT', [0, 0, 0], 9, { color: '#ffd84a' }); lblEvery.visible = false;
  const lblLoad = kit.label(scene, 'LOAD CHECKED', [0, 0, 0], 7, { color: '#9dff8a' }); lblLoad.visible = false;
  const lbl50 = kit.label(scene, '50 FLOORS', [BPOS.x - 34, 95, BPOS.z + 20], 13); lbl50.visible = false;
  const lbl300 = kit.label(scene, '300+ TOWERS', [0, TOPA + 8, 0], 26); lbl300.visible = false;
  const lblBest = kit.label(scene, "WORLD'S BEST", [0, TOPA + 30, 0], 26, { color: '#ffd84a' }); lblBest.visible = false;
  const lblBest2 = kit.label(scene, 'NEW SKYSCRAPER', [0, TOPA - 2, 0], 17); lblBest2.visible = false;
  const title = kit.label(scene, 'ABSOLUTE WORLD', [-20, TOPA + 40, -10], 22); title.visible = false;
  const sub = kit.label(scene, 'Mississauga · 2012', [-20, TOPA + 20, -10], 11); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const GF = 15, GRA = AA + BAL * 0.55, GRB = BA + BAL * 0.55, G0 = -0.2;
  const gusAt = t => { const phi = G0 + 1.05 * (t - T0(16)); const { p, tg } = ellPt(GRA, GRB, rotA[GF], phi); return { p: new THREE.Vector3(p[0], GF * FH + 0.45, p[1]), tg, phi }; };
  const gusCam = t => { const phi = G0 + 1.05 * (t - T0(16)) - 0.42; const { p } = ellPt(GRA + 15, GRB + 15, rotA[GF], phi); return [p[0], GF * FH + 3.6, p[1]]; };
  const bubCorner = kit.bubble(scene, 'Corner?', [0, 0, 0], 1.9); bubCorner.visible = false;
  const bubStill = kit.bubble(scene, 'Still no corner…', [0, 0, 0], 1.9); bubStill.visible = false;
  const thTop = rotA[NA - 1], aIn = Math.atan2(-Math.cos(thTop), Math.sin(thTop));
  const roofP = new THREE.Vector3(...(() => { const [x, z] = rotXZ(AA * 0.85 - 1.3, 0, thTop); return [x, TOPA + 1.2, z]; })());
  const bubNext = kit.bubble(scene, 'Next?', [roofP.x + 0.8, roofP.y + 2.8, roofP.z], 1.8); bubNext.visible = false;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const t56 = at(/^56/) ?? T0(1) + 3, t50 = at(/^50/, T0(15)) ?? T0(15) + 1.5, t300 = at(/^300/) ?? T0(17) + 2, t209 = at(/^209/) ?? T0(7) + 5;
  const tOne = at(/^one/, T0(7)) ?? T0(7) + 2, tWin = at(/^win$/, T0(17)) ?? T0(17) + 3.3, tLow = at(/^low/, T0(13)) ?? T0(13) + 4;
  const tMM = at(/Monroe/i) ?? T0(8) + 3;

  // floor timings
  const tDropA = f => T0(1) + 0.15 + f * (3.0 / NA);
  const tMorph = f => T0(5) + 0.25 + (f / NA) * D(5) * 0.75;
  const tFix = f => T0(11) + 0.2 + (f / NA) * D(11) * 0.7;
  const tRiseB = f => T0(15) + 0.1 + (f / NB) * D(15) * 0.6;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // ambient traffic + people
    cars.forEach(o => {
      const s = -600 + (((o.x0 + o.v * t * o.dirn) % 1200) + 1200) % 1200;
      if (o.ns) { o.c.position.set(RX + o.lane, 0, s); o.c.rotation.y = o.dirn > 0 ? -Math.PI / 2 : Math.PI / 2; }
      else { o.c.position.set(s, 0, RZ - o.lane); o.c.rotation.y = o.dirn > 0 ? 0 : Math.PI; }
    });
    walkers.forEach(w => { const s = -300 + (((w.x0 + w.v * t) % 600) + 600) % 600, b = Math.abs(Math.sin(t * 8 + w.x0)) * 0.1; if (w.ns) w.p.position.set(RX + w.off, b, s); else w.p.position.set(s, b, RZ + w.off); });
    plaza.forEach(pp => { const a = pp.a + pp.v * t; pp.p.position.set(-6 + Math.cos(a) * pp.r, Math.abs(Math.sin(t * 8 + pp.a)) * 0.1, 8 + Math.sin(a) * pp.r * 0.8); });
    balPeople.forEach(b => (b.p.rotation.y = t * 0.8 + b.ph));

    // S0 hook: glass boxes rise, site pin
    boxes.forEach((b, n) => { const k = prog(t, 0.3 + n * 0.05, 0.6, ease.back); b.g.scale.y = Math.max(0.01, k); });
    const siteOn = t < T0(1) + 0.5;
    pin.visible = ring.visible = siteOn;
    pin.position.set(0, 14 + Math.abs(Math.sin(t * 5)) * 4, 0); pin.rotation.y = t * 2;
    ring.scale.setScalar(1 + 0.15 * Math.sin(t * 6));
    show(lblSite, t, 3.4, T0(1));
    boxMats.forEach((m, n) => { const tf = T0(3) + 0.4 + (n % 12) * 0.16; m.emissiveIntensity = t >= T0(3) && t < T0(4) ? 0.55 * Math.max(0, Math.sin(clamp((t - tf) / 0.5) * Math.PI)) + 0.12 * (t > tf) : 0; });

    // naive tower: stack (S1), glow (S2-S3), mullions fly (S4), morph away (S5)
    nFloors.forEach((g, f) => { const td = tDropA(f), k = prog(t, td, 0.25, ease.in); g.visible = t >= td && t < tMorph(f); g.position.y = f * FH + 10 * (1 - k); });
    naive.visible = t >= T0(1) && t < T0(6);
    const mullOn = t >= tDropA(NA - 1) + 0.2;
    mullMat.emissiveIntensity = t >= T0(2) && t < T0(4) ? 0.55 + 0.35 * Math.sin(t * 9) : 0;
    mulls.forEach((o, n) => {
      const tf = T0(4) + 0.15 + (n % 14) * 0.07, k = prog(t, tf, 0.9, ease.in);
      o.m.visible = mullOn && k < 0.999;
      o.m.position.set(o.base.x + o.n[0] * 70 * k, o.base.y + 40 * k, o.base.z + o.n[1] * 70 * k);
      o.m.rotation.set(o.n[1] * k * 1.2, 0, -o.n[0] * k * 1.2);
    });
    cr.group.visible = t >= T0(1) && t < T0(2);
    { const ft = clamp((t - T0(1)) / 3.2) * NA; cr.aim(10, Math.min(TOPA, ft * FH + 10), -4); }
    show(lbl56, t, t56, T0(2));
    show(bubSame, t, T0(3) + 1.1, T0(4));

    // tower A: ovals appear (S5), twist (S7)
    const tw = prog(t, T0(7) + 0.15, D(7) * 0.82, ease.inOut);
    towerA.visible = t >= T0(5);
    floorsA.forEach((g, f) => {
      const tm = tMorph(f), k = t < tm ? 0 : prog(t, tm, 0.35, ease.back);
      g.visible = t >= tm; g.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k));
      g.rotation.y = rotA[f] * tw;
    });
    roofA.visible = true;
    show(lblDeg, t, tOne, T0(8));
    show(lbl209, t, t209, T0(8));
    show(bubMM, t, tMM - 0.2, T0(9));
    bubMM.position.set(40, 4.3, 47);

    // x-ray walls (S9-S11)
    const xr = prog(t, T0(9), 0.4) * (1 - prog(t, T0(12) - 0.3, 0.3));
    const xray = xr > 0.01;
    glassMat.transparent = xray; glassMat.opacity = 1 - 0.85 * xr; glassMat.depthWrite = xr < 0.5;
    slabMat.transparent = xray && t < T0(12); slabMat.opacity = 1 - 0.45 * xr;
    wallFloors.forEach(({ m, segs, f }) => {
      const k = t < T0(11) ? 0 : prog(t, tFix(f), 0.6, ease.inOut);
      const vis = t >= T0(9) + 0.2 + (f / NA) * 1.2 && t < T0(12);
      segs.forEach(s => { s.o.visible = vis; if (vis) setWall(s, f, k); });
      const c = new THREE.Color(0xe8402f).lerp(new THREE.Color(0xb8b2a6), k);
      m.color.copy(c); m.emissive.set(k > 0.5 ? 0x5cff6a : 0xe8402f); m.emissiveIntensity = k > 0.5 ? 0.25 + 0.6 * (1 - prog(t, tFix(f) + 0.4, 1.2)) : 0.35;
    });
    warns.forEach((w, n) => show(w, t, T0(9) + 1.6 + n * 0.45, T0(10)));
    lblEvery.position.set(0, 150, 0); show(lblEvery, t, T0(9) + 3.0, T0(10));
    lblLoad.position.set(0, Math.min(TOPA, (t - T0(11)) / (D(11) * 0.7) * TOPA) + 12, 0); show(lblLoad, t, at(/^check/, T0(11)) ?? T0(11) + 4.5, T0(12));

    // sun (S12-S13)
    const sunOn = t >= T0(12) && t < T0(14);
    sunBall.visible = sunOn;
    const winter = t >= tLow - 0.3;
    const sunDir = winter ? WIN : SUM;
    sunBall.position.set(sunDir.x * 140, 75 + sunDir.y * 140, sunDir.z * 140);
    rays.forEach(r => {
      const onR = sunOn && (r.kind === 'sum' ? !winter : winter);
      const ta = r.kind === 'sum' ? T0(12) + 0.2 : tLow - 0.3;
      r.dashes.forEach((d, k) => {
        d.visible = onR && t >= ta;
        if (!d.visible) return;
        const u = ((t - ta) * 0.9 + k / 4 + r.ph) % 1;
        d.position.copy(r.start).lerp(r.end, u); d.lookAt(r.end);
        d.scale.z = Math.min(4, 45 * (1 - u) + 0.1);
      });
    });
    glassMat.emissiveIntensity = winter && sunOn ? 0.35 * prog(t, tLow, 0.6) : 0;
    const rf = RAYF[3], la = rAt(AA + BAL, BA + BAL, rotA[rf]);
    lblHot.position.set(U[0] * la + 10, rf * FH + 18, U[1] * la + 10); show(lblHot, t, T0(12) + 0.5, T0(13) + 1.6);
    lblShade.position.set(U[0] * la + 10, rf * FH + 10, U[1] * la + 10); show(lblShade, t, at(/^sunshade/, T0(13)) ?? T0(13) + 1.1, tLow - 0.3);
    lblWin.position.set(U[0] * la + 10, rf * FH + 12, U[1] * la + 10); show(lblWin, t, tLow, T0(14));

    // tower B rises (S15)
    towerB.visible = t >= T0(15);
    floorsB.forEach((g, f) => { const tr = tRiseB(f), k = prog(t, tr, 0.3, ease.out); g.visible = t >= tr; g.position.y = f * FH + 14 * (1 - k); g.rotation.y = rotB(f) * prog(t, tr, 1.4, ease.out); });
    show(lbl50, t, t50, T0(16));

    // S16 Gus on the balcony
    const gusWalk = t >= T0(16) && t < T0(17);
    if (gusWalk) {
      const { p, tg } = gusAt(t);
      gus.position.copy(p); gus.position.y += Math.abs(Math.sin(t * 14)) * 0.12;
      gus.rotation.set(0, Math.atan2(-tg[1], tg[0]), Math.sin(t * 14) * 0.08); gus.userData.flap(t, false);
      bubCorner.position.set(p.x, p.y + 2.2, p.z); bubStill.position.set(p.x, p.y + 2.2, p.z);
    }
    show(bubCorner, t, T0(16) + 1.5, T0(16) + 3.2);
    show(bubStill, t, T0(16) + 3.3, T0(17));
    if (!gusWalk) {
      bubCorner.visible = bubStill.visible = false;
      if (t >= T0(19) - 0.3) {
        const k = prog(t, T0(19) - 0.3, 0.9, ease.out);
        gus.position.set(roofP.x + lerp(-20, 0, k), roofP.y + lerp(14, 0, k), roofP.z + lerp(10, 0, k));
        gus.rotation.set(0, Math.atan2(Math.sin(thTop), Math.cos(thTop)) + 0.6 + Math.sin(t * 2.5) * 0.5 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      }
    }
    gus.visible = gusWalk || t >= T0(19) - 0.3;
    show(bubNext, t, T0(19) + 0.9, 1e9);

    // S17 rivals rise and sink (downtown boxes step aside)
    const hideCity = t >= t300 - 0.7 && t < T0(18);
    boxes.forEach(b => (b.g.visible = !hideCity));
    fans.forEach((p, n) => (p.rotation.y = Math.sin(t * 3 + n) * 0.6));
    const rOn = t >= t300 - 0.6 && t < T0(18);
    rivals.im.visible = rOn;
    if (rOn) rivals.forEach((r, i) => {
      const up = prog(t, t300 - 0.6 + r.ph * 0.6, 0.45, ease.back), dn = prog(t, tWin - 0.2 + (r.d - 85) / 170 * 0.8, 0.6, ease.in);
      const h = Math.max(0.01, r.h * up * (1 - dn));
      M4.makeScale(r.w, h, r.w); M4.setPosition(r.x, 0, r.z); rivals.im.setMatrixAt(i, M4);
    });
    if (rOn) rivals.im.instanceMatrix.needsUpdate = true;
    show(lbl300, t, t300, tWin);
    show(lblBest, t, tWin + 0.1, T0(18));
    show(lblBest2, t, tWin + 0.5, T0(18));

    // S18 title
    show(title, t, T0(18) + 0.6, T0(19));
    show(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const midA = f => f * FH;
  const fixH = t => clamp((t - T0(11) - 0.2) / (D(11) * 0.7)) * TOPA;
  const morphH = t => clamp((t - T0(5) - 0.25) / (D(5) * 0.75)) * TOPA;
  dir.follow(0, (t, u) => {
      const k = ease.inOut(u), s = ease.linear(u);
      return { pos: [lerp(RX + 22, 70, k), lerp(16, 52, k), lerp(330, 135, s)], look: [lerp(RX - 6, 0, k), lerp(4, 24, k), lerp(230, 0, k)] };
    })
    .add({ t0: T0(1), from: { pos: [72, 18, 92], look: [0, 22, 0] }, to: { pos: [110, 95, 140], look: [0, 95, 0] }, drift: 0.18 })
    .add({ t0: T0(2), from: { pos: [36, 112, 34], look: [0, 118, 0] }, to: { pos: [27, 117, 25], look: [0, 120, 0] }, push: 0.06 })
    .add({ t0: T0(3), from: { pos: [150, 70, 190], look: [-10, 70, 0] }, to: { pos: [175, 105, 120], look: [-10, 95, 0] }, drift: 0.2 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 82, radius2: 96, height: 60, height2: 110, a0: 0.4, a1: 1.15, lookY: 85 }, push: 0 })
    .follow(T0(5), (t, u) => { const h = Math.max(10, morphH(t)), a = 0.5 + 0.9 * u; return { pos: [Math.sin(a) * 66, h + 14, Math.cos(a) * 66], look: [0, h - 6, 0] }; })
    .add({ t0: T0(6), from: { pos: [34, 52, 30], look: [0, 55, 0] }, to: { pos: [28, 60, 25], look: [0, 60, 0] }, drift: 0.35, push: 0.05 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 75, radius2: 175, height: 25, height2: 105, a0: 0.5, a1: 1.9, lookY: 100 }, push: 0, ease: ease.linear })
    .add({ t0: T0(8), from: { pos: [56, 1.7, 65], look: [0, 26, 0] }, to: { pos: [53, 2.4, 61], look: [0, 38, 0] }, drift: 0.08, push: 0 })
    .add({ t0: T0(9), from: { pos: [92, 55, 78], look: [0, 70, 0] }, to: { pos: [66, 125, 56], look: [0, 120, 0] }, drift: 0.22 })
    .follow(T0(10), (t, u) => {
      if (t < T0(11)) { const k = prog(t, T0(10), D(10)); return { pos: [lerp(30, 34, k), lerp(12, 14, k), lerp(26, 30, k)], look: [0, 5, 0] }; }
      const h = Math.max(8, fixH(t)), a = 0.7 + 0.8 * u; return { pos: [Math.sin(a) * lerp(38, 62, u), h + 12, Math.cos(a) * lerp(38, 62, u)], look: [0, h - 4, 0] };
    })
    .add({ t0: T0(12), from: { pos: [66, 58, 70], look: [0, 72, 0] }, to: { pos: [38, 78, 40], look: [5, 74, 5] }, drift: 0.45 })
    .add({ t0: T0(14), orbit: { center: [-25, 0, -17], radius: 175, radius2: 140, height: 40, height2: 110, a0: -1.0, a1: -0.25, lookY: 80 }, push: 0 })
    .follow(T0(16), t => { const g = gusAt(t); return { pos: gusCam(t), look: [g.p.x, g.p.y + 0.8, g.p.z] }; })
    .add({ t0: T0(17), orbit: { center: [-20, 0, -15], radius: 280, radius2: 230, height: 120, height2: 170, a0: 0.5, a1: 1.3, lookY: 95 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [120, 12, 160], look: [-20, 90, -10] }, to: { pos: [95, 150, 130], look: [-20, 175, -10] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(19), orbit: { center: [roofP.x, roofP.y, roofP.z], radius: 13, radius2: 8, height: 6.5, height2: 3.2, a0: aIn - 1.0, a1: aIn + 1.0, lookY: 1.0 }, ease: ease.linear, push: 0, drift: 0 });

  // visibility checks (final geometry)
  floorsA.forEach((g, f) => { g.rotation.y = rotA[f]; g.scale.set(1, 1, 1); g.visible = true; }); scene.updateMatrixWorld(true);
  const occ = []; [towerA, towerB].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  let blocked = 0;
  for (let k = 0; k <= 10; k++) { const t = T0(16) + k * D(16) / 10, g = gusAt(t); if (!kit.isClear(occ, gusCam(t), [g.p.x, g.p.y + 0.8, g.p.z], 1)) blocked++; }
  for (let k = 0; k <= 4; k++) { const a = lerp(aIn - 1, aIn + 1, k / 4), r = lerp(13, 8, k / 4); if (!kit.isClear(occ, [roofP.x + Math.sin(a) * r, roofP.y + lerp(6.5, 3.2, k / 4), roofP.z + Math.cos(a) * r], [roofP.x, roofP.y + 1, roofP.z], 1)) blocked++; }
  console.error(`absolute-world: blocked samples = ${blocked}`);

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(6), T0(10), T0(14), t56, t209, tOne, t50, t300, tWin, tMM, T0(16) + 3.3, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let k = 0; k < 8; k++) sfx.push({ t: tDropA(k * 7) + 0.25, type: 'thud' });
  [3.4, t56, T0(3) + 1.1, tOne, t209, tMM - 0.2, T0(9) + 3.0, T0(12) + 0.5, tLow, t50, T0(16) + 1.5, T0(16) + 3.3, t300, tWin + 0.1, T0(18) + 0.6, T0(19) + 0.9].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: (at(/^check/, T0(11)) ?? T0(11) + 4.5), type: 'ding' }, { t: tWin + 0.1, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
