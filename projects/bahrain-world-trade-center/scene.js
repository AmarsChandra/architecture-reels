// Bahrain World Trade Center — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Sea (and the wind) is +z / north. The gap between the two sail towers runs along z.
import { withFollow, palms, GAP, FH, NF, TOPY, YB, HUBZ, ROT_R, planGeo, taperS, rotor, bridge, streaks, zTable, zAt, dhow, windHouse } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const HG = GAP / 2;

  // ---------------- world: Manama waterfront ----------------
  const SEA = 78;                                                             // seawall line (land is z < SEA)
  kit.water(scene, [3000, 3000], [0, -0.8, 0]);
  kit.box(scene, [2400, 1.0, 1400], 0xe6d6b8, [0, -1.0, SEA - 700]);          // sandy land
  kit.box(scene, [2400, 1.8, 1.2], 0xcfc2a8, [0, -1.0, SEA]);                // seawall
  kit.plane(scene, [2400, 12], 0x5d6166, [0, 0.03, 56]);                     // corniche road
  for (let x = -1190; x < 1200; x += 12) kit.box(scene, [5, 0.04, 0.4], 0xf4f2ec, [x, 0.05, 56]);
  kit.plane(scene, [2400, 15], 0xeadfca, [0, 0.02, 69.5]);                   // promenade
  kit.plane(scene, [150, 90], 0xd9cfbd, [0, 0.015, 0]);                       // the plot / plaza
  const pr = rng(31), palmList = [];
  for (let x = -600; x < 600; x += 14) palmList.push([x + pr() * 3, 65 + pr() * 2, 8 + pr() * 4, pr() * 6]);
  for (let x = -60; x <= 60; x += 15) for (const z of [-48, 46]) if (Math.abs(x) > 12) palmList.push([x, z, 7 + pr() * 3, pr() * 6]);
  palms(scene, kit, palmList);
  // flags on the promenade (wind!)
  const flags = [];
  for (let x = -120; x <= 120; x += 24) {
    kit.box(scene, [0.3, 12, 0.3], 0xdedede, [x, 0, 74]);
    const piv = new THREE.Group(); piv.position.set(x, 11, 74); scene.add(piv);
    const f = kit.box(piv, [0.1, 2.6, 4.2], [0xd52b1e, 0xffffff][(x / 24) & 1], [0, -1.3, -2.1]);
    flags.push(piv);
  }
  // podium mall behind the towers + city
  kit.box(scene, [150, 16, 52], 0xe8dcc6, [0, 0, -76]);
  for (let x = -70; x <= 70; x += 10) kit.box(scene, [8, 3, 0.4], 0x7fa9c9, [x, 5, -49.8]);
  const cityL = kit.city(scene, [-700, -560, 700, -130], { seed: 9, minH: 8, maxH: 80, cell: 26, fill: 0.75 });
  kit.city(scene, [-700, -130, -300, 30], { seed: 12, minH: 6, maxH: 40, cell: 24, fill: 0.7 });
  kit.city(scene, [140, -130, 700, 30], { seed: 13, minH: 8, maxH: 60, cell: 24, fill: 0.7 });
  // cars on the corniche
  const cars = [];
  for (let n = 0; n < 34; n++) {
    const dirn = n % 2 ? 1 : -1;
    cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], dirn > 0 ? 0 : Math.PI), z: dirn > 0 ? 59 : 53, v: dirn * (14 + (n % 5) * 1.5), x0: n * 37 });
  }
  on(t => cars.forEach(c => { const L = 900, x = -450 + (((c.x0 + c.v * t) % L) + L) % L; c.c.position.set(x, 0, c.z); }));
  // people on the promenade
  const walkers = [];
  for (let n = 0; n < 70; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: 64 + (n % 7) * 1.6, v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.3), x0: n * 13.7 });
  on(t => walkers.forEach((w, n) => { const L = 360, x = -180 + (((w.x0 + w.v * t) % L) + L) % L; w.p.position.set(x, Math.abs(Math.sin(t * 8 + n)) * 0.08, w.z); }));
  // dhows on the Gulf
  const boats = [];
  for (let n = 0; n < 7; n++) boats.push({ g: dhow(kit, scene, [0x9a6b42, 0x8a5a36, 0xb07a4c][n % 3]), z: 130 + n * 26, v: (n % 2 ? 1 : -1) * (4 + n % 3), x0: n * 120 });
  on(t => boats.forEach((b, n) => { const L = 900, x = -450 + (((b.x0 + b.v * t) % L) + L) % L; b.g.position.set(x, Math.sin(t * 1.5 + n) * 0.25, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.x = Math.sin(t * 1.2 + n) * 0.03; }));
  // construction hoarding round the empty plot (S0)
  const hoard = new THREE.Group(); scene.add(hoard);
  for (let x = -70; x <= 70; x += 10) kit.box(hoard, [9.6, 3, 0.3], x % 20 ? 0xf2b632 : 0xffffff, [x, 0, 44]);

  // ---------------- naive version: two glass boxes ----------------
  const boxMat = kit.mat(0x7fa9c9, { roughness: 0.3, unique: true });
  const boxes = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(sx * (HG + 20), 0, 0); scene.add(g);
    kit.box(g, [40, 36 * FH, 56], 0, [0, 0, 0], { material: boxMat });
    for (let l = 1; l < 36; l++) kit.box(g, [40.4, 0.5, 56.4], 0xf1efe9, [0, l * FH, 0]);
    boxes.push(g); g.visible = false;
  }

  // ---------------- the sail towers: 50 floors each ----------------
  const glassMat = kit.mat(0x7fa9c9, { roughness: 0.28, metalness: 0.1, unique: true, transparent: true });
  const litMat = kit.mat(0x9fbcd2, { roughness: 0.3, unique: true, emissive: 0xffc35a, emissiveIntensity: 0.75 });
  const plateMat = kit.mat(0xf3f1ec, { unique: true });
  const finMat = kit.mat(0xffffff, { unique: true });
  const glassGeo = planGeo(FH - 0.6), plateGeo = planGeo(0.6);
  const finGeo = new THREE.BoxGeometry(1.2, FH, 2.2); finGeo.translate(0, FH / 2, 0);
  const floors = [];          // {g, i, side, glass}
  const towers = [];
  for (const sx of [-1, 1]) {
    const tw = new THREE.Group(); scene.add(tw); towers.push(tw);
    for (let i = 0; i < NF; i++) {
      const g = new THREE.Group(); g.position.set(sx * HG, i * FH, 0); tw.add(g);
      const pl = new THREE.Mesh(plateGeo, plateMat); pl.scale.set(1.025, 1, 1.03); pl.castShadow = pl.receiveShadow = true;
      const gl = new THREE.Mesh(glassGeo, glassMat); gl.position.y = 0.6; gl.castShadow = gl.receiveShadow = true;
      const fin = new THREE.Mesh(finGeo, finMat); fin.position.set(20, 0, 33.2); fin.castShadow = true;     // leading-edge "mast"
      g.add(pl, gl, fin);
      floors.push({ g, i, sx, gl });
    }
  }
  let lastTaper = -1;
  const setTaper = k => {
    if (Math.abs(k - lastTaper) < 1e-4) return; lastTaper = k;
    floors.forEach(f => { const s = taperS(f.i * FH + FH / 2, k); f.g.scale.set(f.sx * s, 1, s); });
  };
  setTaper(0);

  // ---------------- skybridges, bearings, rotors ----------------
  const bridges = [], rotors = [], bearings = [], corbels = [];
  YB.forEach((y, i) => {
    const b = bridge(kit, scene); b.position.set(0, y, 0); bridges.push(b);
    const r = rotor(kit, scene); r.group.position.set(0, y, HUBZ); rotors.push(r);
    for (const sx of [-1, 1]) {
      corbels.push(kit.box(scene, [3.4, 1.6, 3.6], 0xd5d0c6, [sx * (HG - 1.2), y - 4.4, 0]));
      const pad = kit.box(scene, [2.0, 0.9, 3.0], 0x1f1f22, [sx * (HG - 1.7), y - 2.8, 0], { unique: true, roughness: 0.95 });
      bearings.push({ pad, i, sx });
    }
  });
  const powerMat = kit.mat(0xffd04a, { unique: true, emissive: 0xffb300, emissiveIntensity: 1.2 });
  const powerRods = [];
  YB.forEach(y => { for (const sx of [-1, 1]) powerRods.push(kit.rod(scene, [0, y + 2.1, 0.8], [sx * (HG + 4), y + 2.1, 0.8], 0.35, 0, { material: powerMat })); });
  const dimRod = kit.rod(scene, [-ROT_R, YB[1] + ROT_R + 1.6, HUBZ + 2], [ROT_R, YB[1] + ROT_R + 1.6, HUBZ + 2], 0.25, 0, { material: kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 }) });
  dimRod.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(1, 0, 0)); dimRod.position.set(-ROT_R, YB[1] + ROT_R + 1.6, HUBZ + 2);

  // ---------------- wind ----------------
  const NS = 320, sr = rng(77);
  const ws = streaks(scene, NS);
  const lanes = Array.from({ length: NS }, () => ({ x0: (sr() * 2 - 1) * 110, y: 6 + Math.pow(sr(), 1.3) * 150, ph: sr(), len: 9 + sr() * 9 }));
  const bump = z => Math.exp(-Math.pow(z / 42, 2));
  // box mode: lanes over a box get pushed sideways around it; sail mode: lanes funnel into the gap and speed up
  const xBox = (x0, z) => { const a = Math.abs(x0); if (a < HG - 4) return x0 * (1 - 0.3 * bump(z)); const s = Math.sign(x0); const out = a < HG + 44 ? HG + 46 + (a - HG) * 0.25 : a + 8; return s * lerp(a, out, Math.exp(-Math.pow(z / 55, 2))); };
  const xSail = (x0, z) => { const a = Math.abs(x0), s = Math.sign(x0); if (a < 80) return x0 * (1 - 0.86 * bump(z)) ; return s * (a + 18 * bump(z)); };
  const tabBox = zTable(300, -240, 26, z => 1), tabSail = zTable(300, -240, 26, z => 1 + 2.2 * bump(z));
  const o3 = new THREE.Object3D();
  const placeStreaks = (t, mode, fade) => {
    const tab = mode === 'box' ? tabBox : tabSail, fx = mode === 'box' ? xBox : xSail;
    lanes.forEach((L, i) => {
      if (mode === 'sail' && Math.abs(L.x0) < 80 && L.y > 200) { o3.scale.set(0.001, 0.001, 0.001); o3.updateMatrix(); ws.setMatrixAt(i, o3.matrix); return; }
      const tau = ((L.ph * tab.T + t) % tab.T + tab.T) % tab.T, z = zAt(tab, tau), z2 = z - 1;
      const x = fx(L.x0, z), x2 = fx(L.x0, z2);
      const sp = mode === 'box' ? 1 : (Math.abs(L.x0) < 80 ? 1 + 2.2 * bump(z) : 1);
      const endF = clamp((300 - z) / 40) * clamp((z + 240) / 40) * fade;
      o3.position.set(x, L.y, z); o3.lookAt(x2, L.y, z2);
      o3.scale.set(endF > 0.01 ? 1 : 0.001, endF > 0.01 ? 1 : 0.001, Math.max(0.001, L.len * sp * endF)); o3.updateMatrix(); ws.setMatrixAt(i, o3.matrix);
    });
    ws.instanceMatrix.needsUpdate = true;
  };
  // wind into the old house
  const HX = -210, HZ = 16;
  const house = windHouse(kit, scene); house.position.set(HX, 0, HZ);
  palms(scene, kit, [[HX - 14, HZ + 12, 7, 0.3], [HX + 18, HZ + 16, 8, 1.1], [HX + 22, HZ - 6, 6.5, 2.0], [HX - 16, HZ - 10, 7.5, 2.7], [HX + 4, HZ + 24, 6, 0.9], [HX + 26, HZ + 8, 7, 1.7]]);
  const hsN = 60, hs = streaks(scene, hsN, 0xffffff);
  const hPath = u => {  // in from the sea, down the shaft, out through the rooms
    if (u < 0.6) { const k = u / 0.6; return V3(HX + 4 + (1 - k) * 2, 16 + (1 - k) * 2, HZ - 2 + (1 - k) * 70); }
    if (u < 0.8) { const k = (u - 0.6) / 0.2; return V3(HX + 4, 16 - k * 13, HZ - 2); }
    const k = (u - 0.8) / 0.2; return V3(HX + 4 + k * 8, 2.5, HZ - 2 + k * 9);
  };
  const houseFolk = [kit.person(scene, [HX + 9, 0, HZ + 4]), kit.person(scene, [HX + 10.5, 0, HZ + 6]), kit.person(scene, [HX + 8, 0, HZ + 7.5])];
  const ahh = kit.bubble(scene, 'Ahh!', [HX + 9.5, 2.8, HZ + 6], 2.4); ahh.visible = false;

  // wind-speed arrows (S10-S12)
  const arrows = [];
  const arrowMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.35 });
  YB.forEach((y, i) => {
    const g = new THREE.Group(); g.position.set(-66 - [14, 26, 42][i] * 0.3, y, 46); g.rotation.y = -Math.PI / 2; scene.add(g);
    const L = [14, 26, 42][i];
    const shaft = kit.box(g, [3, 3, L], 0, [0, 0, -L / 2], { material: arrowMat, center: true });
    const head = new THREE.Mesh(new THREE.ConeGeometry(4.6, 8, 10), arrowMat); head.rotation.x = -Math.PI / 2; head.position.z = -L - 3.9; g.add(head);
    g.userData.L = L; arrows.push(g); g.visible = false;
  });

  // ---------------- office x-ray props (floor 12, right tower) ----------------
  const OF = 12, OY = OF * FH + 0.6, OX = HG + 6, OZ = 3;
  const office = new THREE.Group(); office.position.set(OX, OY, OZ); scene.add(office);
  const desk = new THREE.Group(); office.add(desk);
  kit.box(desk, [3.2, 0.12, 1.4], 0xc8a27a, [0, 0.95, 0]);
  for (const [dx, dz] of [[-1.4, -0.55], [1.4, -0.55], [-1.4, 0.55], [1.4, 0.55]]) kit.box(desk, [0.1, 0.95, 0.1], 0x555b61, [dx, 0, dz]);
  const mon = kit.box(desk, [1.3, 0.8, 0.08], 0x22272c, [0.3, 1.15, -0.45]);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.24, 10), kit.mat(0xe8402f)); mug.position.set(-0.8, 1.13, 0.1); desk.add(mug);
  const worker = kit.person(office, [0, 0, 1.3]); worker.rotation.y = Math.PI;
  const extra = [];
  for (const [dx, dz, c] of [[4.5, -5, 0x4f8fd6], [8, 2, 0x6cc3a0], [5, 7, 0xf2c14e], [9.5, -3, 0xe86a5c], [2, -9, 0x9b7fd1], [7.5, 9, 0xe86a5c]]) {
    const g = new THREE.Group(); g.position.set(dx, 0, dz); g.rotation.y = (dx * 7 + dz) % 3; office.add(g);
    kit.box(g, [2.6, 0.12, 1.3], 0xc8a27a, [0, 0.95, 0]);
    for (const [ex, ez] of [[-1.1, -0.5], [1.1, -0.5], [-1.1, 0.5], [1.1, 0.5]]) kit.box(g, [0.1, 0.95, 0.1], 0x555b61, [ex, 0, ez]);
    kit.box(g, [1.1, 0.7, 0.08], 0x22272c, [0.2, 1.1, -0.4]);
    const m = kit.box(g, [0.22, 0.26, 0.22], c, [-0.7, 1.01, 0.1]);
    const p = kit.person(g, [0, 0, 1.2]); p.rotation.y = Math.PI;
    extra.push({ g, m, p });
  }
  const bzz = kit.bubble(scene, 'Bzzzz!', [OX - 0.3, OY + 2.2, OZ + 1.4], 1.3); bzz.visible = false;
  office.visible = false; bzz.visible = false;
  const lblBear = kit.label(scene, 'RUBBER BEARINGS', [HG - 2.6, YB[0] - 7.8, 1.2], 1.3); lblBear.visible = false;

  // ---------------- labels ----------------
  const lblH = kit.label(scene, '50 FLOORS · 240 m', [0, TOPY + 22, 0], 22); lblH.visible = false;
  const lbl29 = kit.label(scene, '29 m', [0, YB[1] + ROT_R + 6, HUBZ + 2], 5); lbl29.visible = false;
  const lblMWh = kit.label(scene, '1,300 MWh / year', [0, TOPY + 64, 0], 24); lblMWh.visible = false;
  const lbl15 = kit.label(scene, 'up to 15% of the power', [0, TOPY + 20, 0], 18); lbl15.visible = false;
  const title = kit.label(scene, 'BAHRAIN WORLD TRADE CENTER', [0, TOPY + 44, 0], 20); title.visible = false;
  const sub = kit.label(scene, 'Manama · 2008', [0, TOPY - 45, 0], 13); sub.visible = false;

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const zzz = kit.bubble(scene, 'Zzz…', [0, 0, 0], 2.4); zzz.visible = false;
  const whoa = kit.bubble(scene, 'Whoa…', [0, 0, 0], 2.4); whoa.visible = false;
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); nextB.visible = false;
  const gusSeat = new THREE.Object3D(); gusSeat.position.set(0, 8.5, 0.9); rotors[0].blades[0].add(gusSeat);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b, dur) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, dur); };
  // rotor angular speed (rad/s) for rotor i at time t; angle = integral (pure function of t)
  const tOn = i => T0(9) + 1.2 + i * 0.45;
  const omega = (i, t) => {
    if (t < tOn(i)) return 0;
    let w = 1.3 * prog(t, tOn(i), 1.2);
    const uneven = prog(t, T0(10) + 0.6, 1.2) * (1 - prog(t, T0(12) + 1.8, 2.2));
    w = lerp(w, [0.35, 1.1, 4.2][i], uneven);
    if (i === 0) w = lerp(w, 0.75, prog(t, T0(15) - 0.3, 0.6) * (1 - prog(t, T1(15) - 0.2, 0.5)));
    return w;
  };
  const angle = (i, t) => { let a = 0; const dt = 1 / 60; for (let s = tOn(i); s < t; s += dt) a += omega(i, s) * Math.min(dt, t - s); return a; };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(17) - 0.2, 1.4));
    flags.forEach((f, n) => { f.rotation.y = Math.sin(t * 9 + n) * 0.35 + (t > T0(3) ? 0.2 : 0); f.rotation.x = Math.sin(t * 13 + n * 2) * 0.06; });
    hoard.visible = t < T0(1) + 0.4;

    // S1-S4: glass boxes slam up, then sink
    boxes.forEach((g, n) => {
      const up = prog(t, T0(1) + 0.3 + n * 0.35, 1.0, ease.back), down = prog(t, T0(4) + 0.05, 0.75, ease.in);
      g.visible = t >= T0(1) && t < T0(5); g.scale.y = Math.max(0.001, up); g.position.y = -down * 190;
    });

    // S6: towers grow floor by floor; S12: taper
    const grow0 = T0(6) + 0.2, growD = 4.0;
    floors.forEach(f => {
      const ta = grow0 + (f.i / NF) * growD;
      f.g.visible = t >= ta;
      if (f.g.visible && t < ta + 0.3) f.g.position.y = f.i * FH + (1 - prog(t, ta, 0.3, ease.out)) * 6; else f.g.position.y = f.i * FH;
    });
    setTaper(prog(t, T0(12) + 0.4, 2.6, ease.inOut));

    // wind streaks
    const boxWind = t >= T0(3) && t < T0(5), sailWind = (t >= T0(7) && t < T0(13)) || (t >= T0(16) && t < T0(17));
    ws.visible = boxWind || sailWind;
    if (boxWind) placeStreaks(t, 'box', prog(t, T0(3), 0.4));
    else if (sailWind) placeStreaks(t, 'sail', 1);
    // house wind (S5)
    hs.visible = t >= T0(5) - 0.05 && t < T0(6);
    if (hs.visible) {
      for (let k = 0; k < hsN; k++) {
        const u = ((k / hsN + (t - T0(5)) * 0.22) % 1 + 1) % 1, p = hPath(u), q = hPath(Math.min(0.999, u + 0.01));
        o3.position.copy(p).add(V3(((k * 7) % 5 - 2) * 0.5, ((k * 3) % 4 - 1.5) * 0.4, 0)); o3.lookAt(q.x + o3.position.x - p.x, q.y + o3.position.y - p.y, q.z + o3.position.z - p.z);
        o3.scale.set(0.5, 0.5, 2.6); o3.updateMatrix(); hs.setMatrixAt(k, o3.matrix);
      }
      hs.instanceMatrix.needsUpdate = true;
    }
    houseFolk.forEach((p, n) => (p.rotation.y = Math.sin(t * 2 + n) * 0.4));
    showPop(ahh, t, T0(5) + 2.0, T0(6));

    // S9: bridges slide in, rotors pop on, spin
    bridges.forEach((b, i) => {
      const k = prog(t, T0(9) + 0.2 + i * 0.35, 0.8, ease.out);
      b.visible = k > 0.001; b.scale.x = Math.max(0.001, k);
      const shake = t >= T0(13) && t < T0(14) + 2.4 ? Math.sin(t * 47 + i) * 0.22 * (1 - prog(t, T0(14) + 0.8, 1.4)) : 0;
      b.position.y = YB[i] + shake;
    });
    corbels.forEach((c, n) => (c.visible = t >= T0(9)));
    bearings.forEach(({ pad, i }) => { pad.visible = t >= T0(9); const sq = t >= T0(14) && t < T0(15) ? 1 - 0.28 * Math.abs(Math.sin(t * 47 + i)) * (1 - prog(t, T0(14) + 1.6, 1.6)) : 1; pad.scale.y = sq; });
    rotors.forEach((r, i) => {
      const k = prog(t, T0(9) + 0.7 + i * 0.45, 0.5, ease.back);
      r.group.visible = t >= T0(9) + 0.7 + i * 0.45; kit.popScale(r.group, k);
      r.spin.rotation.z = -angle(i, t);
      r.group.position.y = bridges[i].position.y;
    });
    dimRod.visible = false;
    { const tt = at(/^29/, T0(9), T0(9) + 3.3) - 0.1; dimRod.visible = t >= tt && t < T0(10); if (dimRod.visible) dimRod.scale.y = 2 * ROT_R * prog(t, tt, 0.4, ease.out) + 0.001; showPop(lbl29, t, tt + 0.2, T0(10)); }

    // S10-S12 arrows
    arrows.forEach((g, i) => { g.visible = t >= T0(10) + 0.4 + i * 0.3 && t < T0(13); if (g.visible) { const k = prog(t, T0(10) + 0.4 + i * 0.3, 0.5, ease.back); g.scale.set(1, 1, Math.max(0.01, k)); g.position.x = -66 - g.userData.L * 0.3 + Math.sin(t * 6 + i) * 1.6; } });

    // S13-S14 x-ray office + bearings
    const xr = t >= T0(13) && t < T0(15) ? prog(t, T0(13), 0.35) * (1 - prog(t, T0(15) - 0.3, 0.3)) : 0;
    glassMat.opacity = 1 - 0.78 * xr; glassMat.depthWrite = xr < 0.5;
    office.visible = t >= T0(13) && t < T0(14);
    if (office.visible) { const j = Math.sin(t * 47) * 0.04; desk.position.set(j, Math.abs(j) * 0.6, 0); mug.position.x = -0.8 + Math.sin(t * 31) * 0.06; mug.rotation.z = Math.sin(t * 23) * 0.12; extra.forEach((e, n) => { e.g.position.y = Math.abs(Math.sin(t * 47 + n)) * 0.05; e.m.rotation.z = Math.sin(t * 29 + n) * 0.15; e.p.rotation.z = Math.sin(t * 37 + n) * 0.05; }); worker.rotation.z = Math.sin(t * 40) * 0.05; }
    showPop(bzz, t, T0(13) + 1.6, T0(14));
    showPop(lblBear, t, T0(14) + 0.8, T0(15));

    // S15 Gus rides a blade; S18 Gus on the top bridge
    let gOn = false;
    const tLand = T0(15) + 1.3;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; scene.updateMatrixWorld(true);
      const seat = gusSeat.getWorldPosition(V3(0, 0, 0));
      if (t < tLand) { const k = prog(t, T0(15), 1.3, ease.out); gus.position.copy(V3(seat.x + 26, seat.y + 18, seat.z + 22).lerp(seat, k)); gus.rotation.set(0, -2.2, 0); gus.userData.flap(t, true); }
      else { gus.position.copy(seat); gus.rotation.set(0, -Math.PI / 2, -angle(0, t) + angle(0, tLand)); gus.userData.flap(t, false); }
      zzz.position.set(seat.x + 1, seat.y + 2.6, seat.z + 1); whoa.position.copy(zzz.position);
    } else if (t >= T0(17) + 1.0) {
      gOn = true; const top = V3(0.6, YB[2] + 1.6 + 0.0, -1.8);
      const k = prog(t, T0(17) + 1.0, 1.8, ease.out);
      gus.position.set(top.x + lerp(-30, 0, k), top.y + 0.6 + lerp(25, 0, k), top.z + lerp(-28, 0, k)); gus.rotation.set(0, Math.PI / 2 + 0.3 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
      nextB.position.set(top.x + 0.8, top.y + 4.2, top.z + 0.4);
    }
    gus.visible = gOn;
    showPop(zzz, t, tLand + 0.3, T0(15) + 3.1); showPop(whoa, t, T0(15) + 3.1, T0(16));
    showPop(nextB, t, T0(18) + 0.4, 1e9);

    // S16 finale: power to the floors
    const pw = prog(t, T0(16) + 0.6, 1.2, ease.out);
    powerRods.forEach(r => kit.growRod(r, t >= T0(16) + 0.6 ? pw : 0));
    powerMat.emissiveIntensity = 0.9 + 0.6 * Math.sin(t * 8);
    const wave = t >= T0(16) + 1.2 ? (t - (T0(16) + 1.2)) * 14 : -1;
    floors.forEach(f => { f.gl.material = wave >= 0 && Math.abs(f.i - 25) < wave * 0.5 + 0.5 && (f.i * 7 + (f.sx > 0 ? 3 : 0)) % 9 < 7 ? litMat : glassMat; });
    const tM = at(/^1,?300/, T0(16), T0(16) + 2.7), t15 = at(/^15/, T0(16), T0(16) + 5.3);
    showPop(lblMWh, t, tM, T0(17)); showPop(lbl15, t, t15, T0(17));
    showPop(lblH, t, at(/^50/, T0(6), T0(6) + 2.4), T0(7));
    showPop(title, t, T0(17) + 0.6, T0(18) + 0.1); showPop(sub, t, T0(17) + 1.1, T0(18) + 0.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const H1 = YB[0], H2 = YB[1], H3 = YB[2];
  dir.follow(0, (t, u) => ({ pos: [lerp(-230, -60, u), 2.6 + u * 1.5, 62.4], look: [lerp(-190, -10, u), 3 + u * 9, lerp(52, 20, u)] }))                                     // S0 corniche fly-in
    .add({ t0: T0(1), from: { pos: [95, 4, 92], look: [30, 30, 0] }, to: { pos: [150, 60, 170], look: [0, 70, 0] }, drift: 0.25 })                                         // S1 boxes slam up
    .add({ t0: T0(2), from: { pos: [12, 120, 62], look: [HG + 4, 110, 20] }, to: { pos: [8, 100, 46], look: [HG + 2, 98, 18] }, push: 0.1, drift: 0.2 })                 // S2 blank glass, close
    .add({ t0: T0(3), from: { pos: [-150, 160, 250], look: [0, 40, 10] }, to: { pos: [90, 170, 260], look: [0, 40, 0] }, drift: 0.15 })                                    // S3-S4 wind slides past, boxes sink
    .add({ t0: T0(5), orbit: { center: [HX + 2, 0, HZ], radius: 30, radius2: 21, height: 15, height2: 6, a0: 1.75, a1: 0.15, lookY: 8 }, push: 0 })                            // S5 old wind tower
    .follow(T0(6), (t, u) => { const k = ease.cruise(u); const a = 0.6 - u * 0.9; return { pos: [Math.sin(a) * lerp(120, 290, k), lerp(20, 150, k), 40 + Math.cos(a) * lerp(120, 290, k)], look: [0, lerp(30, 140, k), 0] }; })   // S6 grow
    .add({ t0: T0(7), orbit: { center: [0, 0, 20], radius: 170, radius2: 140, height: 290, height2: 250, a0: 0.5, a1: -0.4, lookY: 40 }, push: 0 })                       // S7 funnel from above
    .follow(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(0, -10, k), lerp(6, H2 - 6, k), lerp(90, 92, k)], look: [lerp(0, 0, k), lerp(70, H2 + 4, k), lerp(-40, 0, k)] }; })   // S8-S9 fly up the gap
    .add({ t0: T0(10), from: { pos: [-95, 75, 205], look: [-12, 100, 10] }, to: { pos: [-80, 145, 180], look: [-12, 132, 10] }, drift: 0.08 })                             // S10 wind grows with height
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 150, radius2: 230, height: 230, height2: 140, a0: -0.9, a1: 0.55, lookY: 130 }, push: 0 })                   // S11-S12 taper
    .follow(T0(13), (t, u) => { const k = ease.cruise(u), j = t > T0(13) + 0.6 ? 0.13 : 0; return { pos: [lerp(-12, 12, k) + Math.sin(t * 53) * j, OY + lerp(3.2, 1.5, k) + Math.sin(t * 61) * j, lerp(30, 8.5, k)], look: [OX - 0.5, OY + 1.1, OZ] }; })                                                    // S13 office x-ray
    .add({ t0: T0(14), from: { pos: [-2, H1 - 13, 21], look: [HG - 2, H1 - 3.2, 0] }, to: { pos: [7, H1 - 7, 9], look: [HG - 2, H1 - 3.4, 0] }, push: 0.04, drift: 0.4 })   // S14 bearings
    .follow(T0(15), (t, u) => { const g = gus.position; const tgt = V3(g.x, g.y, g.z).lerp(V3(0, H1, HUBZ), 0.35); return { pos: [tgt.x + 6 - u * 10, tgt.y + 4, tgt.z + 24], look: tgt.toArray() }; })   // S15 Gus
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); const a = -0.5 + u * 0.6; const r = lerp(60, 360, k); return { pos: [Math.sin(a) * r, lerp(H1 + 6, 200, k), HUBZ + Math.cos(a) * r], look: [0, lerp(H1, 175, k), 0] }; })   // S16 finale
    .follow(T0(17), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(95, -85, k), lerp(5, 11, k), 79], look: [lerp(10, -5, k), lerp(150, 175, k), 0] }; })                    // S17 golden hero
    .follow(T0(18), (t, u) => { const a = Math.PI - 0.15 + u * 0.5, r = lerp(70, 11, ease.out(Math.min(1, u * 1.25))); return { pos: [Math.sin(a) * r, H3 + 5 + r * 0.25, -1.8 + Math.cos(a) * r], look: [0.6, H3 + 3, -1.8] }; });   // S18 Gus on top
  dir.punch([T0(2), T0(4), T0(8), T0(11), at(/^50/, T0(6)), at(/^240/, T0(6)), at(/^29/, T0(9)), at(/^1,?300/, T0(16)), at(/^15/, T0(16)), T0(15) + 3.1, T0(17) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // visibility checks for the close shots (logged, not fatal)
  const occ = []; towers.forEach(tw => tw.traverse(x => x.isMesh && occ.push(x))); bridges.forEach(b => b.traverse(x => x.isMesh && occ.push(x)));
  const check = (name, tt, target) => { const keep = floors.map(f => f.g.visible); floors.forEach(f => (f.g.visible = true)); bridges.forEach(b => (b.visible = true)); dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); floors.forEach((f, n) => (f.g.visible = keep[n])); };
  check('bearing', T0(14) + 0.5, [HG - 1.7, H1 - 2.8, 0]); check('bearing', T1(14) - 0.2, [HG - 1.7, H1 - 2.8, 0]);
  check('gus top', T1(18) - 0.1, [0.6, H3 + 2.5, -1.8]);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.0, type: 'thud' }, { t: T0(1) + 1.35, type: 'thud' }, { t: T0(4) + 0.6, type: 'thud' }, { t: T0(12) + 3.0, type: 'ding' }, { t: T0(14) + 2.4, type: 'ding' });
  [T0(5) + 2.0, at(/^50/, T0(6)), at(/^29/, T0(9)), T0(9) + 0.7, T0(13) + 1.6, T0(14) + 0.8, tLandG(), T0(15) + 3.1, at(/^1,?300/, T0(16)), at(/^15/, T0(16)), T0(17) + 0.6, T0(18) + 0.4]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  function tLandG() { return T0(15) + 1.3; }

  console.error(`bwtc: ${floors.length} floors, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
