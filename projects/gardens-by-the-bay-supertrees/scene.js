// Gardens by the Bay Supertrees — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, rodsGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: Marina Bay ----------------
  kit.plane(scene, [3000, 1500], 0xa6cf86, [0, 0, 530]);
  kit.plane(scene, [3000, 1000], P.ground, [0, 0, -920]);
  kit.water(scene, [3000, 1200], [0, -0.4, -820]);
  kit.box(scene, [3000, 1.4, 3], 0xbdb6aa, [0, -1, -220]);
  const paths = [[0, 0, 400, 8, 0.3], [0, 0, 400, 8, -0.9], [0, 0, 400, 8, 1.4]];
  for (const [x, z, l, w, ry] of paths) { const m = kit.box(scene, [l, 0.1, w], 0xe9e0cc, [x, 0.02, z]); m.rotation.y = ry; }
  kit.city(scene, [-600, -700, 600, -420], { seed: 51, minH: 40, maxH: 200, cell: 40, fill: 0.7 });
  // three towers with a ship on top across the garden (context)
  for (const x of [150, 185, 220]) kit.box(scene, [22, 190, 40], 0xd5d9dd, [x, 0, -170]);
  kit.box(scene, [130, 6, 36], 0xbfc6cc, [195, 190, -170]);
  kit.box(scene, [60, 3, 30], 0x9dc3d8, [195, 196, -170]);
  // boats on the bay
  const boats = [];
  for (let n = 0; n < 8; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [10, 2, 3.5], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]); kit.box(g, [4, 2, 3], 0xf3f3f1, [-1, 1.4, 0]); boats.push({ g, z: -250 - (n % 4) * 45, v: (n % 2 ? 1 : -1) * (6 + n), x0: n * 120 }); }
  // garden trees + visitors
  const rG = rng(3);
  for (let n = 0; n < 420; n++) { const x = (rG() - 0.5) * 460, z = (rG() - 0.5) * 420 - 10; if (Math.hypot(x, z) > 70 && z > -215 && !(x < 20 && x > -200 && z < -50 && z > -210)) kit.tree(scene, [x, 0, z], 1.4 + rG() * 1.4); }
  for (let n = 0; n < 160; n++) { const x = (rG() - 0.5) * 420, z = (rG() - 0.5) * 380; if (Math.hypot(x, z) > 72 && z > -45) kit.box(scene, [3 + rG() * 5, 0.6 + rG() * 0.6, 2 + rG() * 3], [0xd85fa0, 0xf2c14e, 0xe86a5c, 0xb07fd1, 0x7fc35f][n % 5], [x, 0, z]); }
  for (let n = 0; n < 60; n++) { const a = n * 0.9, r = 90 + (n % 5) * 25; const x = Math.cos(a) * r, z = Math.sin(a) * r * 0.9 + 10; if (z > -60) kit.rod(scene, [x, 0, z], [x, 5, z], 0.12, 0x555b61); }
  const prom = [];
  for (let n = 0; n < 70; n++) prom.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 9.1, z: -213 + (n % 5) * 1.6, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.4) });
  for (let x = -300; x < 300; x += 9) kit.tree(scene, [x, 0, -204], 1.5);
  kit.box(scene, [3000, 0.1, 12], 0xe9e0cc, [0, 0.03, -211]);
  const walkers = [];
  for (let n = 0; n < 110; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), a: n * 0.61, r: 20 + (n % 7) * 9, v: (n % 2 ? 1 : -1) * 0.03 });

  // ---------------- conservatories, AC, boiler ----------------
  const domeMat = new THREE.MeshStandardMaterial({ color: 0xbfe3f2, transparent: true, opacity: 0.55, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const domes = [];
  for (const [x, z, sx, sz, h, ry] of [[-150, -130, 75, 45, 38, 0.3], [-60, -165, 55, 40, 52, -0.2]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const sp = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); sp.scale.set(sx, h, sz); g.add(sp);
    const ribs = [];
    for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9, pts = []; for (let j = 0; j <= 8; j++) { const b = j / 8 * Math.PI / 2; pts.push(V(Math.cos(a) * Math.cos(b) * sx, Math.sin(b) * h, Math.sin(a) * Math.cos(b) * sz)); } for (let j = 0; j < 8; j++) ribs.push([pts[j], pts[j + 1]]); }
    for (const b of [0.35, 0.8]) for (let k = 0; k < 36; k++) { const a0 = k * Math.PI / 18, a1 = (k + 1) * Math.PI / 18; ribs.push([V(Math.cos(a0) * Math.cos(b) * sx, Math.sin(b) * h, Math.sin(a0) * Math.cos(b) * sz), V(Math.cos(a1) * Math.cos(b) * sx, Math.sin(b) * h, Math.sin(a1) * Math.cos(b) * sz)]); }
    const rm = new THREE.Mesh(rodsGeo(ribs, 0.35), kit.mat(0xeef1f3)); rm.castShadow = true; g.add(rm);
    domes.push(g);
  }
  const ac = new THREE.Group(); ac.position.set(-105, 0, -85); scene.add(ac);
  kit.box(ac, [24, 12, 16], 0x9aa1a8, [0, 0, 0]);
  const fans = [-6, 6].map(x => { const f = new THREE.Group(); f.position.set(x, 12.2, 0); ac.add(f); for (let k = 0; k < 3; k++) { const b = kit.box(f, [9, 0.3, 1.6], 0x555b61, [0, 0, 0], { center: true }); b.rotation.y = k * Math.PI / 3; } return f; });
  const barrels = [];
  for (let row = 0; row < 6; row++) for (let n = 0; n < 6 - row; n++) for (let d = 0; d < 2; d++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.6, 12), kit.mat([0xd9473b, 0x3a6fb0, 0xe6b33c][(row + n) % 3])); b.position.set(-80 + (n - (5 - row) / 2) * 3, 1.8 + row * 3.6, -60 + d * 3); b.castShadow = true; scene.add(b); barrels.push({ m: b, k: (row * 6 + n) / 21 }); b.visible = false; }
  const lblFuel = kit.label(scene, 'FUEL BILL', [-80, 30, -60], 7, { color: '#ff4a2e' }); lblFuel.visible = false;
  const boiler = new THREE.Group(); boiler.position.set(-30, 0, -95); scene.add(boiler);
  kit.box(boiler, [30, 14, 18], 0xd8d2c6, [0, 0, 0]);
  const glowMat = kit.mat(0xff7a2a, { unique: true, emissive: 0xff5a1a, emissiveIntensity: 0 });
  kit.box(boiler, [8, 6, 0.4], 0, [0, 1, 9.1], { material: glowMat });
  const trucks = [];
  for (let n = 0; n < 3; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [3, 3, 2.6], 0x4f8fd6, [3.5, 0, 0]); kit.box(g, [7, 1, 2.6], 0x555b61, [0, 0.6, 0]); for (let k = 0; k < 5; k++) kit.tree(g, [-2.5 + k * 1.2, 1.4, (k % 2) * 0.6 - 0.3], 0.55); trucks.push(g); g.visible = false; }
  const lbl72 = kit.label(scene, '7.2 MW', [-30, 26, -95], 9); lbl72.visible = false;
  const pipes = [[-30, -95, -140, -125], [-30, -95, -62, -158]].map(([x0, z0, x1, z1]) => kit.rod(scene, [x0, 3, z0], [x1, 3, z1], 1.0, 0, { material: kit.mat(0xff9a40, { unique: true, emissive: 0xff7a20, emissiveIntensity: 0.6 }) }));
  const drops = [];
  for (let n = 0; n < 30; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), kit.mat(0x6fc3ea)); scene.add(d); drops.push({ d, n }); d.visible = false; }
  const lblDry = kit.label(scene, 'WASTE HEAT DRIES THE AIR', [-95, 62, -130], 6.5, { color: '#ffd84a' }); lblDry.visible = false;

  // ---------------- supertrees ----------------
  const TREES = [[0, 0, 50], [-55, 15, 42], [58, -12, 42], [-25, -30, 30], [25, 30, 28], [-30, 40, 26], [30, -40, 32], [-72, -25, 27], [78, 25, 29], [5, 55, 25], [-5, -60, 31], [40, 8, 26],
    [-115, -40, 30], [-125, 15, 25], [112, -50, 28], [122, 40, 25], [-60, 92, 27], [70, 88, 26]];
  const CHIMNEY = [0, 1, 2, 3, 6, 7], SOLAR = [0, 3, 4, 6, 8, 10, 12];
  const PLANT_COLS = [0x5fa84a, 0x8cc63f, 0xd85fa0, 0xf2c14e, 0x3f8f5a];
  const plantGeo = new THREE.IcosahedronGeometry(1.3, 0);
  const plantsIM = PLANT_COLS.map(c => ({ c, list: [] }));
  const st = TREES.map(([x, z, h], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const H0 = h * 0.8, rB = 1.8 + h * 0.02, rT = 2.6 + h * 0.03;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(rB * 0.85, rB, H0, 16), kit.mat(0xb9b4aa)); core.position.y = H0 / 2; core.castShadow = true; g.add(core);
    const smokeTop = H0;
    // trellis: helical lattice around the trunk
    const tl = [], NS = 10, NL = 12;
    const tp = (j, k) => { const y = (j / NL) * H0, r = lerp(rB + 0.8, rT + 1.2, Math.pow(j / NL, 1.6)), a = (k / NS) * Math.PI * 2 + j * 0.31; return V(Math.cos(a) * r, y, Math.sin(a) * r); };
    for (let j = 0; j < NL; j++) for (let k = 0; k < NS; k++) { tl.push({ y: j, ab: [tp(j, k), tp(j + 1, k + 0.5)] }); tl.push({ y: j, ab: [tp(j, k + 0.5), tp(j + 1, k)] }); }
    tl.sort((a, b) => a.y - b.y);
    const tg = rodsGeo(tl.map(q => q.ab), 0.18);
    const trellis = new THREE.Mesh(tg, kit.mat(0x6e4a7e)); trellis.castShadow = true; g.add(trellis);
    trellis.userData = { geo: tg, per: tg.index.count / tl.length, n: tl.length };
    // canopy: funnel of curved branches + rings
    const cR = h * 0.27, cH = h * 0.2, cl = [];
    const cp = (a, u) => V(Math.cos(a) * lerp(rT + 0.8, cR, Math.pow(u, 0.7)), H0 + cH * u, Math.sin(a) * lerp(rT + 0.8, cR, Math.pow(u, 0.7)));
    for (let k = 0; k < 18; k++) { const a = k * Math.PI / 9; for (let j = 0; j < 4; j++) cl.push([cp(a, j / 4), cp(a, (j + 1) / 4)]); }
    for (const u of [0.35, 0.7, 1]) for (let k = 0; k < 36; k++) cl.push([cp(k * Math.PI / 18, u), cp((k + 1) * Math.PI / 18, u)]);
    const cMat = kit.mat(0x7b4c8c, { unique: true, emissive: 0xff40c0, emissiveIntensity: 0 });
    const canopy = new THREE.Mesh(rodsGeo(cl, 0.32), cMat); canopy.castShadow = true; g.add(canopy);
    // plants on the trellis (instanced later)
    const rP = rng(100 + i);
    for (let n = 0; n < 70; n++) { const u = rP(), a = rP() * Math.PI * 2, r = lerp(rB + 1.1, rT + 1.5, Math.pow(u, 1.6)); plantsIM[n % PLANT_COLS.length].list.push({ p: V(x + Math.cos(a) * r, u * H0 * 0.98 + 0.5, z + Math.sin(a) * r), s: 0.8 + rP() * 0.9, k: u }); }
    // solar panels
    const solar = new THREE.Group(); solar.position.y = H0 + cH; g.add(solar);
    if (SOLAR.includes(i)) for (let k = 0; k < 8; k++) { const piv = new THREE.Group(); piv.rotation.y = k * Math.PI / 4; solar.add(piv); const pn = kit.box(piv, [cR * 0.55, 0.3, cR * 0.35], 0x1f3c66, [cR * 0.45, 0.3, 0], { center: true, metalness: 0.5, roughness: 0.3 }); pn.rotation.z = 0.25; }
    solar.visible = false;
    return { g, core, trellis, canopy, cMat, solar, h, H0, cR, cH, x, z, i };
  });
  // build instanced plants sorted by height (so .count reveals bottom-up)
  const ims = plantsIM.map(({ c, list }) => {
    list.sort((a, b) => a.k - b.k);
    const im = new THREE.InstancedMesh(plantGeo, kit.mat(c), list.length); im.castShadow = true;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    list.forEach((it, n) => { m.compose(it.p, q, V(it.s, it.s, it.s)); im.setMatrixAt(n, m); });
    im.count = 0; scene.add(im); return { im, list };
  });
  // smoke (S7-S8)
  const smoke = [];
  for (let n = 0; n < 48; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.4, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8b8f94, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(m); smoke.push({ m, tr: st[CHIMNEY[n % CHIMNEY.length]], ph: (n * 0.37) % 1 }); m.visible = false; }
  const yuckP = kit.person(scene, [20, 0, 62], 1.1);
  const yuck = kit.bubble(scene, 'Yuck!', [20, 2.4, 62], 1.8); yuck.visible = false;

  // skyway between trees 1 and 2, curving around the big tree, 22 m up
  const SKY = 22, A1 = st[1], A2 = st[2];
  const curve = new THREE.CatmullRomCurve3([V(A1.x + 4, SKY, A1.z), V(-28, SKY, 20), V(0, SKY, 14), V(30, SKY, 6), V(A2.x - 4, SKY, A2.z)]);
  const NSK = 60, skyPts = curve.getSpacedPoints(NSK);
  const skyway = new THREE.Group(); scene.add(skyway);
  const segs = [];
  for (let n = 0; n < NSK; n++) {
    const a = skyPts[n], b = skyPts[n + 1], mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const sg = new THREE.Group(); sg.position.copy(mid); sg.lookAt(b); skyway.add(sg);
    kit.box(sg, [2.6, 0.4, len + 0.05], 0xeef0f2, [0, -0.2, 0], { center: true });
    kit.box(sg, [0.12, 1.1, len + 0.05], 0xcfd5da, [1.3, 0.55, 0], { center: true }); kit.box(sg, [0.12, 1.1, len + 0.05], 0xcfd5da, [-1.3, 0.55, 0], { center: true });
    segs.push(sg);
  }
  const skyWalkers = [];
  for (let n = 0; n < 10; n++) skyWalkers.push({ p: kit.person(scene, [0, 0, 0], 0.95), u0: n / 10, v: (n % 2 ? 1 : -1) * 0.02 });

  // labels
  const lbl25 = kit.label(scene, '25 m', [st[9].x, st[9].h + 8, st[9].z], 8); lbl25.visible = false;
  const lbl50 = kit.label(scene, '50 m', [0, 50 + 12, 0], 11); lbl50.visible = false;
  const lbl18 = kit.label(scene, '18 SUPERTREES', [0, 78, 0], 11); lbl18.visible = false;
  const lblCore = kit.label(scene, 'CONCRETE CORE', [0, 0, 0], 4); lblCore.visible = false;
  const lblSteel = kit.label(scene, 'STEEL TRELLIS', [0, 0, 0], 4); lblSteel.visible = false;
  const lbl200 = kit.label(scene, '200+ PLANT SPECIES', [0, 0, 0], 5); lbl200.visible = false;
  const lbl7 = kit.label(scene, '7 SOLAR TREES', [0, 74, 0], 10, { color: '#ffd84a' }); lbl7.visible = false;
  const lbl128 = kit.label(scene, '128 m SKYWAY', [0, SKY + 20, 14], 7); lbl128.visible = false;
  const lbl22 = kit.label(scene, '22 m UP', [0, SKY + 6, 14], 5); lbl22.visible = false;
  const dim22 = kit.rod(scene, [6, 0, 16], [6, SKY, 16], 0.25, 0xffffff); dim22.visible = false;
  const title = kit.label(scene, 'SUPERTREES', [0, 92, 0], 18); title.visible = false;
  const sub = kit.label(scene, 'Gardens by the Bay · Singapore', [0, 74, 0], 8); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const noVac = kit.bubble(scene, 'No vacancy?!', [0, 0, 0], 2.6); noVac.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  const T = st[0], GN = V(T.x + T.cR * 0.92, T.H0 + T.cH + 0.4, T.z + 1);
  const skyMid = skyPts[Math.floor(NSK * 0.55)], GS = V(skyMid.x, SKY + 1.1, skyMid.z);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // night (S17): swap the sky for a dark colour, restore before golden hour
  const nightCol = new THREE.Color('#1b2340'), dayFog = scene.fog.color.clone();
  let savedBg = null;
  const SHOWC = [0xff40c0, 0x40c0ff, 0xffd040, 0x60ff90, 0xb060ff];

  // ---------------- timeline ----------------
  on(t => {
    const night = prog(t, T0(17), 0.6) * (1 - prog(t, T0(18) - 0.2, 0.4));
    if (night > 0.001) {
      if (!savedBg) { savedBg = scene.background; dayFog.copy(scene.fog.color); }
      scene.background = new THREE.Color('#cfe4f6').lerp(nightCol, night);
      scene.fog.color.copy(dayFog).lerp(nightCol, night);
      sun.intensity = 2.6 * (1 - 0.85 * night); hemi.intensity = 1.5 * (1 - 0.75 * night);
    } else {
      if (savedBg) { scene.background = savedBg; savedBg = null; scene.fog.color.copy(dayFog); sun.intensity = 2.6; hemi.intensity = 1.5; }
      setGolden(prog(t, T0(18) - 0.3, 1.6));
    }
    sun.target.position.set(0, 0, 0);

    boats.forEach(b => { const x = -500 + (((b.x0 + b.v * t) % 1000) + 1000) % 1000; b.g.position.set(x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    prom.forEach(w => { const x = -200 + (((w.x0 + w.v * t) % 400) + 400) % 400; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    walkers.forEach(w => { const a = w.a + w.v * t; w.p.position.set(Math.cos(a) * w.r, Math.abs(Math.sin(t * 8 + w.a)) * 0.1, Math.sin(a) * w.r * 0.8 + 8); });

    // S1 domes + AC; S3 barrels
    domes.forEach((g, n) => { const k = prog(t, T0(1) + 0.3 + n * 0.5, 0.6, ease.back); g.visible = t >= T0(1) + 0.3 + n * 0.5; g.scale.setScalar(Math.max(0.01, k)); });
    ac.visible = t >= T0(1) + 1.6 && t < T0(5); kit.popScale(ac, prog(t, T0(1) + 1.6, 0.5, ease.back));
    if (ac.visible) ac.position.set(-105 + (t < T0(3) ? Math.sin(t * 40) * 0.4 : 0), 0, -85);
    fans.forEach(f => (f.rotation.y = t * 14));
    barrels.forEach(b => { const ta = T0(3) + 0.2 + b.k * 2; b.m.visible = t >= ta && t < T0(4) + 0.4; if (b.m.visible) b.m.scale.setScalar(prog(t, ta, 0.3, ease.back)); });
    show(lblFuel, t, T0(3) + 1.8, T0(4) + 0.4);

    // S4-S6 trucks, boiler, pipes
    trucks.forEach((g, n) => { const ta = T0(4) + n * 0.8; g.visible = t >= ta && t < T0(7); const k = prog(t, ta, 2.4, ease.out); g.position.set(lerp(80, -18, k), 0, -80 + n * 4); g.rotation.y = Math.PI; });
    glowMat.emissiveIntensity = t >= T0(5) + 1 ? 0.6 + 0.3 * Math.sin(t * 9) : 0;
    show(lbl72, t, at(/^7\.2|^seven/, T0(5)) ?? T0(5) + 2.5, T0(6));
    pipes.forEach(p => kit.growRod(p, t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.3, 1.2) : 0));
    drops.forEach(({ d, n }) => { const k = ((t - T0(6)) * 0.6 + n / 30) % 1; d.visible = t >= T0(6) + 1.5 && t < T0(7); const dm = domes[n % 2]; d.position.set(dm.position.x + Math.cos(n) * 20 * (1 - k), 10 + 25 * (1 - k), dm.position.z + Math.sin(n) * 14 * (1 - k)); });
    show(lblDry, t, T0(6) + 1.8, T0(7));

    // S7 chimneys -> S9 dressed -> S10 grove
    st.forEach((s, i) => {
      const isCh = CHIMNEY.includes(i), tr = t >= T0(7) + 0.2 + CHIMNEY.indexOf(i) * 0.25;
      const rise = isCh ? prog(t, T0(7) + 0.2 + CHIMNEY.indexOf(i) * 0.25, 0.6, ease.out) : prog(t, T0(10) + 0.1 + (i - 6) * 0.12, 0.5, ease.back);
      const onT = isCh ? tr : t >= T0(10) + 0.1 + (i - 6) * 0.12;
      s.g.visible = onT; s.g.scale.set(1, Math.max(0.01, rise), 1);
      const dressK = isCh ? prog(t, T0(9) + 0.2 + CHIMNEY.indexOf(i) * 0.15, 0.7, ease.back) : 1;
      s.canopy.visible = !isCh || t >= T0(9) + 0.2;
      s.canopy.scale.set(Math.max(0.01, dressK), 1, Math.max(0.01, dressK));
      const wob = isCh && t >= T0(8) && t < T0(9) ? Math.sin(t * 30 + i) * 0.03 : 0; s.g.rotation.z = wob;
      // trellis (S11)
      const tk = t < T0(11) ? 0 : prog(t, T0(11) + 0.3, D(11) * 0.7, ease.linear);
      s.trellis.userData.geo.setDrawRange(0, Math.round(tk * s.trellis.userData.n) * s.trellis.userData.per); s.trellis.visible = tk > 0.01;
      // solar (S13)
      const sk = prog(t, T0(13) + 0.3 + SOLAR.indexOf(i) * 0.2, 0.5, ease.back);
      s.solar.visible = SOLAR.includes(i) && t >= T0(13) + 0.3 + SOLAR.indexOf(i) * 0.2; if (s.solar.visible) s.solar.scale.setScalar(Math.max(0.01, sk));
      // lights: night show and golden glow
      if (night > 0.01) { const beat = Math.floor((t - T0(17)) * 2.2); s.cMat.emissive.setHex(SHOWC[(beat + i) % SHOWC.length]); s.cMat.emissiveIntensity = night * (0.7 + 0.6 * Math.abs(Math.sin(t * 4.4 + i))); }
      else s.cMat.emissiveIntensity = t >= T0(18) ? 0.15 * prog(t, T0(18), 1.5) : 0;
    });
    smoke.forEach(sm => { const on2 = t >= T0(7) + 0.8 && t < T0(9) + 0.3 && sm.tr.g.visible; sm.m.visible = on2; if (on2) { const k = (sm.ph + (t - T0(7)) * 0.4) % 1; sm.m.position.set(sm.tr.x + k * 8, sm.tr.H0 + 1 + k * 26, sm.tr.z + Math.sin(k * 6 + sm.ph * 9) * 2); sm.m.scale.setScalar(0.6 + 2 * k); sm.m.material.opacity = 0.65 * (1 - k); } });
    yuckP.rotation.y = Math.sin(t * 3) * 0.4; show(yuck, t, T0(7) + 2, T0(8) + 0.5);
    show(lbl25, t, at(/^25|twenty/, T0(10)) ?? T0(10) + 1.2, T0(11));
    show(lbl50, t, at(/^50|fifty/, T0(10)) ?? T0(10) + 2, T0(11));
    show(lbl18, t, T0(10) + 0.3, T0(11));
    // S11 labels on the hero tree (tree 3, near the camera)
    const h3 = st[3];
    lblCore.position.set(h3.x + 5, 10, h3.z + 6); show(lblCore, t, T0(11) + 0.8, T0(12));
    lblSteel.position.set(h3.x + 5, 18, h3.z + 6); show(lblSteel, t, T0(11) + 2, T0(12));
    // S12 plants
    const pk = t < T0(12) ? 0 : prog(t, T0(12) + 0.2, D(12) * 0.8, ease.linear);
    ims.forEach(({ im, list }) => { let n = 0; while (n < list.length && list[n].k <= pk) n++; im.count = n; });
    lbl200.position.set(h3.x + 5, 22, h3.z + 6); show(lbl200, t, at(/^200|hundred/, T0(12)) ?? T0(12) + 1.5, T0(13));
    show(lbl7, t, T0(13) + 0.6, T0(14));

    // S15 skyway
    const sk2 = t < T0(15) ? 0 : prog(t, T0(15) + 0.2, D(15) * 0.6, ease.out);
    segs.forEach((sg, n) => (sg.visible = n / NSK < sk2));
    skyWalkers.forEach(w => { const u = ((w.u0 + w.v * t) % 1 + 1) % 1; w.p.visible = sk2 >= 1 && t >= T0(15) + 2.5; const p = curve.getPointAt(u); w.p.position.set(p.x, SKY, p.z); });
    show(lbl128, t, at(/^128|hundred/, T0(15)) ?? T0(15) + 2, T0(16));
    kit.growRod(dim22, t >= T0(15) + 3 && t < T0(16) ? prog(t, T0(15) + 3, 0.6) : 0);
    show(lbl22, t, at(/^22|twenty/, T0(15) + 2) ?? T0(15) + 4, T0(16));

    // S16 Gus on the canopy; S19 on the skyway
    let gOn = false;
    if (t >= T0(16) + 0.1 && t < T0(17)) {
      gOn = true; const k = prog(t, T0(16) + 0.1, 1.2, ease.out);
      gus.position.set(GN.x + 25 * (1 - k), GN.y + 12 * (1 - k), GN.z + 15 * (1 - k)); gus.rotation.set(0, Math.PI + 0.4 + (k > 0.98 ? Math.sin(t * 6) * 0.4 : 0), 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19) - 0.2) { gOn = true; gus.position.copy(GS); gus.rotation.set(0, Math.sin(t * 2) * 0.3 + 1.2, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    noVac.position.set(GN.x + 0.5, GN.y + 2.8, GN.z); show(noVac, t, T0(16) + 1.8, T0(17));
    next.position.set(GS.x + 0.5, GS.y + 2.6, GS.z); show(next, t, T0(19) + 0.3, 1e9);

    show(title, t, T0(18) + 0.6, T0(19));
    show(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [110, 3, -208], look: [60, 4, -222] }, to: { pos: [10, 5, -207], look: [-50, 8, -190] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(1), orbit: { center: [-105, 0, -140], radius: 105, radius2: 80, height: 14, height2: 34, a0: 0.2, a1: 1.3, lookY: 18 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-75, 6, -62], look: [-105, 9, -85] }, to: { pos: [-90, 18, -60], look: [-105, 10, -85] }, push: 0.15, drift: 0.9 })
    .add({ t0: T0(3), orbit: { center: [-80, 0, -60], radius: 34, radius2: 26, height: 6, height2: 18, a0: 0.0, a1: 1.4, lookY: 10 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [60, 4, -62], look: [40, 3, -78] }, to: { pos: [20, 6, -66], look: [0, 4, -80] }, drift: 0.5 })
    .add({ t0: T0(5), orbit: { center: [-30, 0, -95], radius: 46, radius2: 34, height: 8, height2: 18, a0: 0.9, a1: -0.7, lookY: 8 }, push: 0 })
    .follow(T0(6), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-20, -125, k), lerp(8, 26, k), lerp(-92, -80, k)], look: [lerp(-60, -150, k), lerp(5, 20, k), lerp(-120, -135, k)] }; })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 90, radius2: 62, height: 10, height2: 34, a0: 0.0, a1: 1.4, lookY: 28 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [40, 35, 60], look: [0, 40, 0] }, to: { pos: [26, 52, 42], look: [0, 46, 0] }, drift: 0.4 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 170, radius2: 135, height: 30, height2: 60, a0: -0.6, a1: 0.5, lookY: 26 }, push: 0 })
    .follow(T0(11), (t, u) => { const s = st[3], a = 0.6 + 1.4 * u, y = lerp(3, 28, ease.inOut(u)); return { pos: [s.x + Math.sin(a) * 25, y + 3, s.z + Math.cos(a) * 25], look: [s.x, y, s.z] }; })
    .follow(T0(12), (t, u) => { const s = st[3], a = 2.0 + 1.2 * u, y = lerp(5, 30, ease.inOut(u)); return { pos: [s.x + Math.sin(a) * 24, y + 4, s.z + Math.cos(a) * 24], look: [s.x, y, s.z] }; })
    .add({ t0: T0(13), from: { pos: [60, 80, 90], look: [0, 35, 0] }, to: { pos: [20, 95, 60], look: [0, 38, 0] }, drift: 0.4 })
    .follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [st[1].x + 10, lerp(5, SKY + 4, k), st[1].z + 12], look: [st[1].x, lerp(10, SKY + 6, k), st[1].z] }; })
    .add({ t0: T0(15), from: { pos: [45, 36, 95], look: [0, SKY + 2, 12] }, to: { pos: [-35, 30, 80], look: [0, SKY + 2, 10] }, drift: 0.1 })
    .follow(T0(16), (t, u) => { const k = prog(t, T0(16) + 0.1, 1.4, ease.out), a = 0.5 + 0.8 * u; return { pos: [GN.x + Math.sin(a) * lerp(30, 10, k), GN.y + lerp(10, 4, k), GN.z + Math.cos(a) * lerp(30, 10, k)], look: [GN.x, GN.y + 1, GN.z] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 110, radius2: 85, height: 14, height2: 30, a0: 0.3, a1: 1.2, lookY: 32 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 150, radius2: 120, height: 20, height2: 40, a0: -0.5, a1: 0.5, lookY: 52 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [GS.x, GS.y, GS.z], radius: 10, radius2: 6.5, height: 4, height2: 2.5, a0: 0.4, a1: 2.4, lookY: 1.4 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(8), T0(14), at(/^7\.2|^seven/, T0(5)), at(/^50|fifty/, T0(10)), at(/^200|hundred/, T0(12)), at(/^128|hundred/, T0(15)), T0(16) + 1.8, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.7, T0(1) + 1.2].forEach(t => sfx.push({ t, type: 'thud' }));
  CHIMNEY.forEach((c, n) => sfx.push({ t: T0(7) + 0.5 + n * 0.25, type: 'thud' }));
  [T0(1) + 1.7, T0(3) + 1.8, T0(5) + 2.5, T0(6) + 1.8, T0(7) + 2, T0(10) + 0.3, T0(11) + 0.8, T0(11) + 2, T0(12) + 1.5, T0(13) + 0.6, T0(15) + 2, T0(16) + 1.8, T0(18) + 0.6, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(9) + 0.3, type: 'ding' }, { t: T0(17) + 0.3, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
