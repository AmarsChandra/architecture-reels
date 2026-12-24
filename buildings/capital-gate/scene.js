// Capital Gate — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, palm, sheet } from './lib.js';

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
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- tower geometry ----------------
  const FH = 160 / 35, NL = 35, TOP = NL * FH, RX = 12, RZ = 16;
  const TAN = Math.tan(18 * Math.PI / 180), Y0 = 22;
  // west (-x) offset of the tower axis at height y (smooth start, then a straight 18° lean)
  const xoff = y => { if (y <= Y0) return 0; const d = y - Y0; return -TAN * (d < 24 ? d * d / 48 : d - 12); };
  const xe = y => xoff(y) + RX;                                   // east face x
  const Y19 = 19 * FH, TOPX = xoff(TOP);

  // ---------------- world: ADNEC, Abu Dhabi ----------------
  const SAND = 0xe8d9bb;
  // ground with an 80x80 hole around the tower (soil quadrants fill it)
  kit.plane(scene, [3000, 1460], SAND, [0, 0, 40 + 730]);
  kit.plane(scene, [3000, 1460], SAND, [0, 0, -40 - 730]);
  kit.plane(scene, [1460, 80], SAND, [-40 - 730, 0, 0]);
  kit.plane(scene, [1460, 80], SAND, [40 + 730, 0, 0]);
  const quads = [], CUT = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const q = new THREE.Group(); scene.add(q);
    kit.box(q, [40, 34, 40], 0xb38a5e, [sx * 20, -34, sz * 20]);
    kit.box(q, [40, 0.2, 40], P.concrete, [sx * 20, -0.1, sz * 20]);
    quads.push(q); if (sx > 0 && sz > 0) CUT.push(q);
  }
  kit.water(scene, [3000, 600], [0, -0.5, -620]);
  kit.city(scene, [-520, -300, 520, -160], { seed: 11, minH: 20, maxH: 110, cell: 30, fill: 0.7 });
  kit.city(scene, [-520, 160, -140, 500], { seed: 12, minH: 10, maxH: 50, cell: 30, fill: 0.6 });
  kit.city(scene, [140, 200, 520, 500], { seed: 13, minH: 10, maxH: 45, cell: 30, fill: 0.6 });
  // roads
  kit.box(scene, [1200, 0.1, 14], 0x5d6168, [0, 0, 58]);
  for (let x = -600; x < 600; x += 12) kit.box(scene, [5, 0.12, 0.5], 0xffffff, [x, 0, 58]);
  kit.box(scene, [14, 0.1, 400], 0x5d6168, [-75, 0, 260]);
  // exhibition halls (white sheds with arched roofs) to the east
  const halls = new THREE.Group(); scene.add(halls);
  for (let n = 0; n < 6; n++) {
    const x = 120 + n * 34;
    kit.box(halls, [30, 12, 70], 0xf1efe9, [x, 0, -10]);
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 70, 20, 1, false, 0, Math.PI), kit.mat(0xdfe5ea));
    roof.rotation.set(Math.PI / 2, 0, Math.PI / 2); roof.position.set(x, 12, -10); roof.scale.set(1, 1, 0.35); roof.castShadow = roof.receiveShadow = true; halls.add(roof);
    kit.box(halls, [8, 6, 1], 0x6e8fa8, [x, 0, 25.2]);
    for (const dx of [-11, 11]) { kit.rod(halls, [x + dx, 0, 29], [x + dx, 11, 29], 0.12, 0xdddddd); kit.box(halls, [0.1, 5, 2.4], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][(n + (dx > 0)) % 4], [x + dx, 5.5, 30.2]); }
  }
  kit.box(scene, [210, 0.15, 24], 0xd3ccbf, [205, 0, 37]);           // forecourt
  const crowdHall = [];
  for (let n = 0; n < 44; n++) crowdHall.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 11.3, z: 30 + (n % 6) * 1.4, v: (n % 2 ? 1 : -1) * (1 + (n % 3) * 0.3) });
  // grandstand east of the tower (the splash later sweeps over it)
  for (let k = 0; k < 6; k++) kit.box(scene, [8, 2 + k * 1.6, 44], 0xcfd3d6, [44 + k * 7, 0, 0]);
  // palms
  const rP = rng(4), palms = [];
  for (let n = 0; n < 40; n++) { const x = -260 + n * 13 + rP() * 4, z = 48 + rP() * 2; if (Math.abs(x) > 45) palms.push(palm(kit, scene, [x, 0, z], 1.3, n)); }
  for (let n = 0; n < 12; n++) palms.push(palm(kit, scene, [100 + n * 18, 0, 45], 1.2, n + 50));
  // cars
  const cars = [];
  for (let n = 0; n < 26; n++) { const dirn = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], dirn > 0 ? 0 : Math.PI), x0: n * 47, v: dirn * (14 + (n % 4) * 3), z: 58 + dirn * 3.2 }); }
  // client at the hall entrance
  const client = kit.person(scene, [100, 0, 31], 1.05);
  const cBub = kit.bubble(scene, 'Make it iconic!', [100, 2.3, 31], 1.1); cBub.visible = false;
  const clientCrowd = kit.crowd(scene, 10, [104, 27, 124, 34], 0, 17);

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const ellGeo = (h, s) => { const g = new THREE.CylinderGeometry(1, 1, h, 36); g.translate(0, h / 2, 0); g.scale(RX * s, 1, RZ * s); return g; };
  const slabGeo = ellGeo(0.7, 1), glassGeo = ellGeo(FH - 0.7, 0.975);
  const slabMat = kit.mat(0xf3f1ec, { unique: true, roughness: 0.6 });
  const floors = [], glassMats = [];
  for (let f = 0; f < NL; f++) {
    const g = new THREE.Group(); tower.add(g);
    const gm = kit.mat(0x7fa8c8, { unique: true, roughness: 0.2, metalness: 0.3, emissive: 0xff9a40, emissiveIntensity: 0 }); glassMats.push(gm);
    const s = new THREE.Mesh(slabGeo, slabMat), gl = new THREE.Mesh(glassGeo, gm); gl.position.y = 0.7;
    s.castShadow = s.receiveShadow = gl.castShadow = gl.receiveShadow = true; g.add(s, gl);
    floors.push(g);
  }
  const roof = new THREE.Mesh(ellGeo(1, 0.92), slabMat); roof.position.y = FH; floors[NL - 1].add(roof);
  // concrete core (pivots at its base)
  const coreMat = kit.mat(0xb9b4aa, { unique: true, emissive: 0xff5533, emissiveIntensity: 0 });
  const coreSegGeo = new THREE.CylinderGeometry(5, 5, FH + 0.05, 20); coreSegGeo.translate(0, FH / 2, 0);
  const coreSegs = [];
  for (let f = 0; f < NL; f++) { const m = new THREE.Mesh(coreSegGeo, coreMat); m.castShadow = true; tower.add(m); coreSegs.push(m); }
  const core = { set visible(v) { coreSegs.forEach(m => (m.visible = v)); } };
  core.visible = false;
  // external diagrid (diamonds), built for the final lean
  const dgMat = kit.mat(0xe9edf0, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0x9fd8ff, emissiveIntensity: 0 });
  const diag = [], ND = 16;
  const dp = (a, y) => [xoff(y) + Math.cos(a) * RX * 1.02, y, Math.sin(a) * RZ * 1.02];
  for (let j = 0; j < NL / 2; j++) for (let k = 0; k < ND; k++) {
    const y0 = j * 2 * FH, y1 = Math.min(TOP, (j + 1) * 2 * FH), a0 = (k + (j % 2) * 0.5) * Math.PI * 2 / ND, a1 = a0 + Math.PI / ND;
    diag.push({ y: y0, m: kit.rod(tower, dp(a0, y0), dp(a1, y1), 0.28, 0, { material: dgMat }) });
    diag.push({ y: y0, m: kit.rod(tower, dp(a0 + Math.PI * 2 / ND, y0), dp(a1, y1), 0.28, 0, { material: dgMat }) });
  }
  diag.forEach(d => (d.m.visible = false));

  // pool deck on the east side at floor 19 + the splash
  const DX0 = xe(Y19) - 3, DX1 = xe(Y19) + 15;
  const deck = new THREE.Group(); scene.add(deck);
  kit.box(deck, [DX1 - DX0, 1.2, 18], 0xf3f1ec, [(DX0 + DX1) / 2, Y19 - 1.2, 0]);
  const poolX = DX0 + 11;
  const poolWater = kit.box(deck, [9, 0.5, 11], 0x39b6e6, [poolX, Y19, 0], { roughness: 0.2 });
  kit.box(deck, [10, 0.4, 0.5], 0xffffff, [poolX, Y19, 5.75]); kit.box(deck, [10, 0.4, 0.5], 0xffffff, [poolX, Y19, -5.75]);
  const swimmers = [[-2, -2], [1.5, 2.5], [2.5, -1], [-1, 3]].map(([dx, dz]) => kit.person(deck, [poolX + dx, Y19 - 0.8, dz], 1));
  const loungers = [-6, -2, 2, 6].map(z => kit.box(deck, [1.6, 0.4, 0.7], 0xffffff, [DX0 + 3, Y19, z]));
  const splashFn = (u, v) => {
    const x = DX1 + 72 * u, y = (Y19 - 1.2) * Math.pow(1 - u, 1.25) + 9 * Math.sin(Math.PI * u) * (1 - v * v);
    const w = 9 + 24 * u; return [x - 6 * v * v * u, y, v * w];
  };
  const splashGeo = sheet(splashFn, 48, 14, 0xf4f7fa, 0xd9e0e8);
  const splash = new THREE.Mesh(splashGeo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, metalness: 0.2, roughness: 0.45 }));
  splash.castShadow = splash.receiveShadow = true; scene.add(splash);
  const setSplash = k => { splashGeo.setDrawRange(0, Math.round(k * splashGeo.userData.NU) * splashGeo.userData.rowTris); splash.visible = k > 0.01; };

  // decoy towers (S3)
  const decoys = [];
  for (let n = 0; n < 8; n++) {
    const [dx, dz] = [[-90, -60], [80, -70], [-150, 10], [140, 20], [-40, -140], [60, -150], [-200, -80], [190, -60]][n], g = new THREE.Group(); g.position.set(dx, 0, dz); scene.add(g);
    kit.box(g, [22, 130 + (n % 3) * 15, 22], 0x8fb0c8, [0, 0, 0]);
    for (let y = 5; y < 130; y += 6) kit.box(g, [22.3, 0.8, 22.3], 0xeef0f2, [0, y, 0]);
    decoys.push(g); g.visible = false;
  }
  const yawn = kit.bubble(scene, 'Yawn…', [-60, 140, 60], 14); yawn.visible = false;

  // Pisa model (S5)
  const pisa = new THREE.Group(); pisa.position.set(62, 0, 0); scene.add(pisa);
  const pisaT = new THREE.Group(); pisa.add(pisaT); pisaT.rotation.z = 4 * Math.PI / 180;
  for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 2.6, 18), kit.mat(0xf7f1e3)); c.position.y = 1.3 + k * 2.8; c.castShadow = true; pisaT.add(c); const r = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.3, 18), kit.mat(0xe4dcc8)); r.position.y = 2.75 + k * 2.8; pisaT.add(r); }
  pisa.visible = false;
  const lblPisa = kit.label(scene, 'PISA', [62, 66, 0], 11); lblPisa.visible = false;
  const lbl18 = kit.label(scene, '18°', [TOPX - 10, TOP + 16, 0], 20); lbl18.visible = false;
  const lbl4x = kit.label(scene, '4× THE LEAN', [62, 90, 0], 11, { color: '#ffd84a' }); lbl4x.visible = false;
  const plumb = kit.rod(scene, [RX + 2, 0, RZ + 1], [RX + 2, TOP, RZ + 1], 0.35, 0xffffff); plumb.visible = false;

  // labels + overlays
  const dim160 = kit.rod(scene, [RX + 10, 0, 6], [RX + 10, TOP, 6], 0.5, 0xffffff); dim160.visible = false;
  const lbl160 = kit.label(scene, '160 m', [RX + 26, TOP * 0.55, 6], 16); lbl160.visible = false;
  const warns = [[-20, 120, 18], [-38, 150, 18], [-8, 90, 18]].map(p => { const w = kit.label(scene, '!', p, 14, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });
  const lbl490 = kit.label(scene, '490 PILES', [10, -3, 16], 3.4); lbl490.visible = false;
  const lbl30 = kit.label(scene, '30 m DEEP', [14, -24, 14], 3); lbl30.visible = false;
  const arrows = [];
  for (let n = 0; n < 6; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 10), kit.mat(0xff5a3c)); c.rotation.x = Math.PI; scene.add(c); arrows.push(c); c.visible = false; }
  const lblCore = kit.label(scene, 'CORE', [0, 0, 0], 9); lblCore.visible = false;
  const lblWrong = kit.label(scene, 'LEAN THE CORE BACK', [20, TOP + 14, 0], 9, { color: '#ffd84a' }); lblWrong.visible = false;
  const lblConc = kit.label(scene, '15,000 m³ CONCRETE', [6, 30, 8], 5); lblConc.visible = false;
  const lblSteel = kit.label(scene, '10,000 t STEEL', [6, 20, 8], 5); lblSteel.visible = false;
  const lblDiag = kit.label(scene, 'DIAGRID', [TOPX + 20, TOP + 12, 10], 10); lblDiag.visible = false;
  const lbl30h = kit.label(scene, '−30% HEAT', [70, 54, 0], 10, { color: '#ffd84a' }); lbl30h.visible = false;
  const lblSplash = kit.label(scene, 'THE SPLASH', [70, 34, 0], 7); lblSplash.visible = false;
  const lblHotel = kit.label(scene, 'HOTEL', [TOPX + 6, 128, 22], 9); lblHotel.visible = false;
  const lblPool = kit.label(scene, 'POOL · FLOOR 19', [poolX, Y19 + 8, 0], 3.6); lblPool.visible = false;
  const lblRec = kit.label(scene, 'GUINNESS RECORD', [TOPX + 5, TOP + 42, 0], 12, { color: '#ffd84a' }); lblRec.visible = false;
  const lblFar = kit.label(scene, 'FARTHEST LEANING', [TOPX + 5, TOP + 18, 0], 10); lblFar.visible = false;
  const title = kit.label(scene, 'CAPITAL GATE', [TOPX + 5, TOP + 40, 0], 18); title.visible = false;
  const sub = kit.label(scene, 'Abu Dhabi · 2011', [TOPX + 5, TOP + 18, 0], 9); sub.visible = false;

  // piles (S7): grow downward from the ground under the tower
  const piles = [], rPl = rng(3);
  for (let x = -14; x <= 14; x += 3.5) for (let z = -18; z <= 18; z += 3.5) { if ((x * x) / 225 + (z * z) / 400 > 1) continue; const d = (Math.round(x + z) % 2 ? 20 : 30); piles.push({ m: kit.rod(scene, [x, -0.3, z], [x, -d, z], 0.7, 0x8e959c), k: rPl() }); }
  piles.forEach(p => (p.m.visible = false));

  // concrete trucks (S11)
  const trucks = [];
  for (let n = 0; n < 3; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3, 3, 2.6], 0xf2b632, [3.2, 0, 0]); kit.box(g, [8, 1, 2.6], 0x555b61, [0, 0.6, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.1, 5.5, 12), kit.mat(0xf3f3f1)); drum.rotation.z = Math.PI / 2 - 0.2; drum.position.set(-1, 3.1, 0); drum.castShadow = true; g.add(drum);
    const chute = kit.rod(g, [-3.8, 3, 0], [-7, 1, 0], 0.3, 0x777777);
    trucks.push({ g, drum, x: [22, 24, 20][n], z: [10, -4, 22][n], ry: [0.4, -0.2, 0.9][n] }); g.visible = false;
  }

  // sun + heat (S13-S14)
  const sunBall = new THREE.Mesh(new THREE.SphereGeometry(22, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffe066, fog: false })); sunBall.position.set(160, 260, -260); scene.add(sunBall); sunBall.visible = false;
  const rH = rng(8), heat = [];
  for (let n = 0; n < 30; n++) { const m = kit.box(scene, [0.5, 10, 0.5], 0xff8a3c, [0, 0, 0], { unique: true, transparent: true, opacity: 0.7 }); m.castShadow = false; heat.push({ m, x: -30 + rH() * 70, z: 18 + rH() * 20, y0: rH() * 120, ph: rH() * 6 }); m.visible = false; }
  const rays = [];
  for (let n = 0; n < 7; n++) { const r = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.4, 0xffe066, { unique: true, emissive: 0xffc400, emissiveIntensity: 0.8 }); rays.push(r); r.visible = false; }
  const hotGuy = kit.person(scene, [24, 0, 44], 1.1);
  const hotBub = kit.bubble(scene, 'So hot!', [24, 2.6, 44], 1.6); hotBub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const wheee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 3.2); wheee.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  const drops = [];
  for (let n = 0; n < 18; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), kit.mat(0x8fd8f5)); scene.add(d); drops.push(d); d.visible = false; }
  const rCrown = rng(2);
  const badge = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 1.4, 32), kit.mat(0xffcc33, { metalness: 0.6, roughness: 0.3, emissive: 0xffaa00, emissiveIntensity: 0.25 })); badge.rotation.x = Math.PI / 2; scene.add(badge); badge.visible = false;

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // Gus path (S17): land on the roof, slide down the east face, drop into the pool
  const tG0 = T0(17) + 0.1, tLand = tG0 + 1.0, tSlide = tLand + 0.5, tFall = tSlide + 1.9, tSplash = tFall + 0.5;
  const roofP = new THREE.Vector3(TOPX + 4, TOP + 1, 0);
  const faceP = y => new THREE.Vector3(xe(y) + 0.8 + (xe(y - 1) - xe(y)) * 0, y, 0);
  const gusPos = t => {
    if (t < tLand) { const k = prog(t, tG0, 1.0, ease.out); return new THREE.Vector3(lerp(roofP.x - 40, roofP.x, k), lerp(TOP + 40, roofP.y, k), lerp(-30, 0, k)); }
    if (t < tSlide) { const k = prog(t, tLand, 0.5, ease.in); return new THREE.Vector3(lerp(roofP.x, xe(TOP) + 0.6, k), TOP + 1, 0); }
    if (t < tFall) { const k = prog(t, tSlide, 1.9, ease.in); const y = lerp(TOP, Y19 + 6, k); return faceP(y); }
    const k = prog(t, tFall, 0.5, ease.linear); const p0 = faceP(Y19 + 6);
    return new THREE.Vector3(lerp(p0.x, poolX, k), lerp(p0.y, Y19 + 0.2, k) + Math.sin(k * Math.PI) * 4, 0);
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // ambient
    cars.forEach(c => { const x = -400 + (((c.x0 + c.v * t) % 800) + 800) % 800; c.g.position.set(x, 0, c.z); });
    crowdHall.forEach(w => { const x = 100 + (((w.x0 + w.v * t) % 210) + 210) % 210; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    palms.forEach((p, n) => (p.userData.crown.rotation.z = Math.sin(t * 1.3 + n) * 0.05));
    clientCrowd.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08));

    // S0 client
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.5, T0(1));

    // tower build (S1) and rebuild (S10); hover (S4); lean (S5)
    const hov = prog(t, T0(4), 0.4) * (1 - prog(t, T0(5) + 0.3, 0.6));
    const lean = prog(t, T0(5) + 0.2, D(5) * 0.6, ease.inOut);
    const reb = t >= T0(10) && t < T0(11);
    floors.forEach((g, f) => {
      let td = T0(1) + 0.15 + f * 0.075; if (reb) td = T0(10) + 0.3 + f * (D(10) * 0.75 / NL);
      const dk = prog(t, td, 0.3, ease.in);
      g.visible = t >= td;
      const y = f * FH * (1 + 0.05 * hov);
      g.position.set(xoff(f * FH) * lean, y + 30 * (1 - dk), 0);
    });
    tower.visible = t >= T0(1);
    // wobble S6 and core bending S8
    let wob = 0; if (t >= T0(6) && t < T0(7)) wob = 0.02 * prog(t, T0(6), 0.5) * Math.sin((t - T0(6)) * 5) + 0.012 * prog(t, T0(6), D(6));
    tower.rotation.z = wob;

    // x-ray S8..S11
    const xr = prog(t, T0(8), 0.4) * (1 - prog(t, T0(12) - 0.3, 0.4));
    const xray = xr > 0.01;
    setT(slabMat, xray); slabMat.opacity = 1 - 0.6 * xr; slabMat.depthWrite = xr < 0.5;
    const hotK = prog(t, T0(13) + 0.3, 1) * (1 - prog(t, T0(14) + 1.5, 1.5));
    const hotel = t >= T0(16) + 0.4 && t < T0(19) + 0.5 ? prog(t, T0(16) + 0.4, 1) : 0;
    glassMats.forEach((m, f) => {
      setT(m, xray); m.opacity = 1 - 0.82 * xr; m.depthWrite = xr < 0.5;
      m.emissive.setHex(hotK > 0 ? 0xff7a30 : 0xffc46b);
      m.emissiveIntensity = Math.max(0.55 * hotK, f >= 18 && f <= 33 ? 0.28 * hotel : 0) + (t >= T0(19) ? 0.18 * prog(t, T0(19), 1.5) : 0);
    });
    core.visible = t >= T0(8) && t < T0(12);
    const bend = t >= T0(8) && t < T0(9) ? 0.05 * prog(t, T0(8) + 0.8, 2.2) : t >= T0(9) && t < T0(10) ? 0.05 * (1 - prog(t, T0(9), 0.4, ease.back)) : 0;
    const pre = reb ? -0.06 * (1 - prog(t, T0(10) + 0.3, D(10) * 0.8, ease.inOut)) : 0;
    coreSegs.forEach((m, f) => m.position.set(xoff(f * FH) * lean - (bend + pre) * f * FH, f * FH, 0));
    coreMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? 0.35 * prog(t, T0(8) + 0.8, 2) : 0;
    lblCore.position.set(xoff(TOP * 0.6) - 2, TOP * 0.6, 22); show(lblCore, t, T0(8) + 0.5, T0(9));
    { const h = lerp(15, 150, prog(t, T0(10) + 0.3, D(10) * 0.85, ease.inOut)); lblWrong.position.set(xoff(h) + 4, h + 14, 8); } show(lblWrong, t, T0(10) + 0.6, T0(11));
    arrows.forEach((c, n) => { const x = lerp(-10, TOPX, n / 5), y = TOP + 6 - (((t - T0(8)) * 40 + n * 17) % 40); c.position.set(x, y, 20); c.visible = t >= T0(8) + 0.4 && t < T0(9); });

    // S1 dimension
    kit.growRod(dim160, t >= T0(1) + 1.5 && t < T0(2) ? prog(t, T0(1) + 1.5, 2) : 0);
    show(lbl160, t, at(/^160|sixty/, T0(1)) ?? T0(1) + 2.8, T0(2));
    // S3 decoys
    decoys.forEach((g, n) => { const ta = T0(3) + 0.1 + n * 0.18; g.visible = t >= ta && t < T0(4) + 0.3; g.scale.y = Math.max(0.01, prog(t, ta, 0.5, ease.back)); });
    show(yawn, t, T0(3) + 1.6, T0(4));
    // S5 lean + Pisa
    pisa.visible = t >= T0(5) + 1.2 && t < T0(6); if (pisa.visible) pisa.scale.setScalar(2.4 * prog(t, T0(5) + 1.2, 0.5, ease.back));
    show(lbl18, t, at(/^18|eighteen/, T0(5)) ?? T0(5) + 0.9, T0(6));
    show(lblPisa, t, T0(5) + 1.8, T0(6));
    show(lbl4x, t, at(/^four|^4/, T0(5)) ?? T0(5) + 2.5, T0(6));
    // S6 warnings
    warns.forEach((w, n) => show(w, t, T0(6) + 0.6 + n * 0.4, T0(7)));

    // S7 cut-away + piles
    const cutOn = t >= T0(7) && t < T0(8);
    CUT.forEach(q => (q.visible = !cutOn));
    piles.forEach(p => kit.growRod(p.m, cutOn ? prog(t, T0(7) + 0.3 + p.k * D(7) * 0.5, 0.5, ease.out) : 0));
    show(lbl490, t, at(/^490|ninety/, T0(7)) ?? T0(7) + 2, T0(8));
    show(lbl30, t, at(/^30|thirty/, T0(7)) ?? T0(7) + 3, T0(8));

    // S11 trucks pour
    trucks.forEach((tr, n) => { tr.g.visible = t >= T0(11) && t < T0(12); tr.g.position.set(tr.x, 0, tr.z); tr.g.rotation.y = tr.ry; tr.drum.rotation.x = t * 3; });
    show(lblConc, t, at(/^15|fifteen/, T0(11)) ?? T0(11) + 1, T0(12));
    show(lblSteel, t, at(/^10|ten$/, T0(11) + 1.2) ?? T0(11) + 3, T0(12));
    if (t >= T0(11) && t < T0(12)) coreMat.emissiveIntensity = 0.12 + 0.1 * Math.sin(t * 8);

    // S12 diagrid
    diag.forEach(d => kit.growRod(d.m, t < T0(12) ? 0 : prog(t, T0(12) + 0.2 + (d.y / TOP) * D(12) * 0.6, 0.4)));
    dgMat.emissiveIntensity = t >= T0(12) && t < T0(13) ? 0.4 : 0;
    show(lblDiag, t, T0(12) + 2.2, T0(13));

    // S13 sun + heat
    sunBall.visible = t >= T0(13) && t < T0(15);
    heat.forEach(h => { h.m.visible = t >= T0(13) + 0.3 && t < T0(14) + 1.5; h.m.position.set(h.x + Math.sin(t * 4 + h.ph) * 1.2, (h.y0 + t * 18) % 120, h.z); });
    hotGuy.rotation.y = Math.sin(t * 9) * 0.4;
    show(hotBub, t, T0(13) + 1, T0(14));

    // S14 splash grows; rays bounce
    setSplash(t < T0(14) ? 0 : prog(t, T0(14) + 0.2, D(14) * 0.55, ease.out));
    deck.visible = t >= T0(14);
    rays.forEach((r, n) => {
      const ta = T0(14) + 2.2 + n * 0.15, k = prog(t, ta, 0.4);
      const u = 0.2 + n * 0.1, p = splashFn(u, 0);
      const from = [p[0] + 40, p[1] + 90, p[2] - 30 + n * 4];
      r.visible = t >= ta && t < T0(15);
      if (r.visible) { r.position.set(...from); const B = new THREE.Vector3(...p), A = new THREE.Vector3(...from), dv = B.clone().sub(A); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dv.clone().normalize()); r.scale.y = dv.length() * k; }
    });
    show(lbl30h, t, at(/^30|thirty/, T0(14)) ?? T0(14) + 3.5, T0(15));
    show(lblSplash, t, T0(14) + 1.2, T0(15));

    // S16 pool + hotel
    const poolOn = t >= T0(16) + 1.2;
    poolWater.visible = poolOn; swimmers.forEach((s, n) => { s.visible = poolOn; s.position.y = Y19 - 0.9 + Math.sin(t * 3 + n) * 0.15; });
    show(lblHotel, t, T0(16) + 0.6, T0(17));
    show(lblPool, t, T0(16) + 2.0, T0(17));

    // S17 Gus
    let gOn = false;
    if (t >= tG0 && t < T0(18)) {
      gOn = true; const p = gusPos(Math.min(t, tSplash)); gus.position.copy(p);
      if (t < tLand) { gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, true); }
      else if (t < tFall) { gus.rotation.set(0, 0, t > tSlide ? -1.25 : -0.25); gus.userData.flap(t, false); }
      else if (t < tSplash) { gus.rotation.set(0, 0, -0.6); gus.userData.flap(t, true); }
      else { gus.position.set(poolX, Y19 - 0.1 + Math.sin(t * 4) * 0.1, 0); gus.rotation.set(0, Math.PI * 0.75, 0); gus.userData.flap(t, false); }
    } else if (t >= T0(20) - 0.2) {
      gOn = true; gus.position.set(DX0 + 5.5, Y19, 3); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.25, 0); gus.userData.flap(t, false);
    }
    gus.visible = gOn;
    wheee.position.set(gus.position.x + 1, gus.position.y + 2.6, 0); show(wheee, t, tSlide + 0.1, tFall + 0.2);
    drops.forEach((d, n) => { const k = (t - tSplash) / 0.9; d.visible = k > 0 && k < 1 && t < T0(18); const a = n * 2.39; d.position.set(poolX + Math.cos(a) * 3 * k, Y19 + 0.4 + 6 * k - 9 * k * k, Math.sin(a) * 3 * k); });
    next.position.set(DX0 + 6.5, Y19 + 2.4, 3); show(next, t, T0(20) + 0.3, 1e9);

    // S18 record, S19 title
    badge.visible = false; if (false) if (badge.visible) { badge.position.set(TOPX - 36, TOP - 6, 10); badge.rotation.z = t * 2; kit.popScale(badge, prog(t, T0(18) + 0.3, 0.5, ease.back)); }
    show(lblRec, t, T0(18) + 0.6, T0(19));
    show(lblFar, t, at(/^farthest/, T0(18)) ?? T0(18) + 1.5, T0(19));
    show(title, t, T0(19) + 0.6, T0(20));
    show(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const MID = new THREE.Vector3(xoff(80), 80, 0);
  const up = (t, a, b, d) => lerp(a, b, prog(t, T0(d) + 0.1, D(d) * 0.8, ease.inOut));
  dir.add({ t0: 0, orbit: { center: [100, 0, 31], radius: 11, radius2: 7, height: 3.2, height2: 2.4, a0: -1.5, a1: 0.35, lookY: 2.4 }, ease: ease.linear, push: 0, drift: 0 })
    .follow(T0(1), (t, u) => { const h = lerp(10, 120, prog(t, T0(1), 3.2, ease.out)), a = 0.1 + 1.3 * u, r = lerp(60, 110, u); return { pos: [Math.sin(a) * r, h * 0.6 + 8, Math.cos(a) * r], look: [0, h * 0.7, 0] }; })
    .add({ t0: T0(2), from: { pos: [40, 112, 52], look: [0, 125, 0] }, to: { pos: [24, 136, 34], look: [0, 132, 0] }, push: 0.1, drift: 0.5 })
    .add({ t0: T0(3), orbit: { center: [0, 0, -30], radius: 170, radius2: 120, height: 45, height2: 95, a0: -0.2, a1: 1.3, lookY: 80 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [-110, 40, 165], look: [5, 64, 0] }, to: { pos: [70, 75, 160], look: [5, 76, 0] }, drift: 0.2 })
    .add({ t0: T0(6), from: { pos: [-115, 6, 75], look: [-35, 100, 0] }, to: { pos: [-55, 25, 22], look: [-35, 125, 0] }, drift: 0.6 })
    .add({ t0: T0(7), from: { pos: [38, -2, 40], look: [0, -14, 0] }, to: { pos: [14, -22, 26], look: [0, -14, -4] }, push: 0, drift: 0.9 })
    .follow(T0(8), (t, u) => { const h = lerp(30, 150, ease.inOut(u)), a = 0.2 + 0.8 * u; return { pos: [xoff(h) + Math.sin(a) * 62, h, Math.cos(a) * 62], look: [xoff(h + 10), h + 6, 0] }; })
    .follow(T0(10), (t, u) => { const h = lerp(15, 150, prog(t, T0(10) + 0.3, D(10) * 0.85, ease.inOut)), a = -0.4 + 1.1 * u; return { pos: [xoff(h) + Math.sin(a) * 58, h + 8, Math.cos(a) * 58], look: [xoff(h), h, 0] }; })
    .add({ t0: T0(11), orbit: { center: [6, 0, 8], radius: 50, radius2: 38, height: 6, height2: 12, a0: 0.1, a1: 2.0, lookY: 15 }, push: 0 })
    .follow(T0(12), (t, u) => { const h = lerp(20, TOP, prog(t, T0(12) + 0.2, D(12) * 0.75, ease.inOut)), a = 0.0 + u * 1.6; return { pos: [xoff(h) + Math.sin(a) * 62, h + 12, Math.cos(a) * 62], look: [xoff(h), h - 4, 0] }; })
    .add({ t0: T0(13), from: { pos: [-50, 12, 105], look: [10, 100, -40] }, to: { pos: [-75, 40, 70], look: [30, 130, -80] }, drift: 0.5 })
    .add({ t0: T0(14), orbit: { center: [40, 0, 0], radius: 120, radius2: 90, height: 30, height2: 70, a0: 1.9, a1: 0.7, lookY: 45 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [45, 55, 35], look: [0, 80, 0] }, to: { pos: [38, 98, 32], look: [0, 104, 0] }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [poolX - 2, Y19, 0], radius: 42, radius2: 26, height: 22, height2: 10, a0: 0.2, a1: 1.7, lookY: 4 }, push: 0 })
    .follow(T0(17), (t, u) => {
      const p = gusPos(Math.min(t, tSplash));
      if (t < tSlide) return { pos: [p.x + 16, p.y + 6, 20], look: [p.x, p.y, p.z] };
      if (t < tFall + 0.5) return { pos: [p.x + 22, p.y + 4, 18], look: [p.x, p.y - 1, 0] };
      const k = prog(t, tFall + 0.5, 1.2, ease.out); return { pos: [lerp(p.x + 22, poolX + 14, k), lerp(p.y + 4, Y19 + 8, k), lerp(18, 14, k)], look: [poolX, Y19, 0] };
    })
    .add({ t0: T0(18), orbit: { center: [TOPX + 5, 0, 0], radius: 72, radius2: 58, height: 125, height2: 150, a0: -0.2, a1: 1.6, lookY: 170 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [-15, 0, 0], radius: 165, radius2: 125, height: 25, height2: 80, a0: -0.8, a1: 1.0, lookY: 130 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(20), orbit: { center: [DX0 + 5.5, Y19, 3], radius: 10, radius2: 6.5, height: 5, height2: 3, a0: 0.2, a1: 2.8, lookY: 1.5 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(9), T0(15), at(/^160|sixty/, T0(1)), at(/^18|eighteen/, T0(5)), at(/^490|ninety/, T0(7)), at(/^15|fifteen/, T0(11)), at(/^30|thirty/, T0(14)), tSplash, at(/^farthest/, T0(18)), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let f = 0; f < NL; f += 5) sfx.push({ t: T0(1) + 0.45 + f * 0.075, type: 'thud' });
  [0.5, T0(3) + 1.6, T0(5) + 0.9, T0(6) + 0.6, T0(8) + 0.5, T0(10) + 0.6, T0(12) + 2.2, T0(13) + 1, T0(14) + 1.2, T0(16) + 0.6, T0(16) + 2, tSlide + 0.1, T0(18) + 0.6, T0(19) + 0.6, T0(20) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 6; n++) sfx.push({ t: T0(7) + 0.5 + n * 0.5, type: 'thud' });
  sfx.push({ t: tSplash, type: 'thud' }, { t: T0(9) + 0.2, type: 'ding' }, { t: T0(18) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
