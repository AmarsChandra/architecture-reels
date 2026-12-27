// Jewel Changi Airport — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, rodsGeo, sheet } from './lib.js';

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
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };

  // ---------------- dome geometry ----------------
  const A = 105, B = 78, H = 46, R0 = 0.09, RP = 0.45, FLOOR = -9;
  const f = p => (p >= RP ? Math.pow((1 - p) / (1 - RP), 0.6) : 1 - 0.35 * Math.pow((RP - p) / (RP - R0), 2));
  const dome = (p, th) => new THREE.Vector3(A * p * Math.cos(th), H * f(p), B * p * Math.sin(th));
  const OCY = H * f(R0);                                           // oculus rim height (~30 m)
  const OCX = A * R0, OCZ = B * R0;

  // ---------------- world: Changi ----------------
  kit.plane(scene, [3000, 3000], 0xd9d7cf, [0, 0, 0]);
  kit.plane(scene, [3000, 900], 0x9fc983, [0, 0.02, -700]);
  kit.box(scene, [3000, 0.1, 60], 0x8a8f96, [0, 0.03, -300]);         // taxiway / apron
  for (let x = -1500; x < 1500; x += 20) kit.box(scene, [8, 0.12, 0.6], 0xffd84a, [x, 0.03, -300]);
  // Terminal 1 behind
  const term = new THREE.Group(); scene.add(term);
  kit.box(term, [420, 22, 50], 0xe7e3da, [0, 0, -170]);
  for (let x = -200; x <= 200; x += 25) kit.box(term, [16, 2, 52], 0x9cb3c4, [x, 22, -170]);
  kit.box(term, [440, 2, 60], 0xcfd5da, [0, 22, -170]);
  kit.rod(scene, [250, 0, -220], [250, 70, -220], 4, 0xe7e3da, { shadow: true });
  kit.box(scene, [16, 8, 16], 0x6e8fa8, [250, 66, -220]);
  // planes on the apron
  const plane = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const fus = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 40, 12), kit.mat(0xffffff)); fus.rotation.z = Math.PI / 2; fus.position.y = 5; fus.castShadow = true; g.add(fus);
    kit.box(g, [8, 0.6, 34], 0xf1f1f1, [2, 4, 0]); kit.box(g, [4, 7, 0.6], 0x1d4f91, [-18, 6, 0]); kit.box(g, [3, 0.5, 12], 0xf1f1f1, [-18, 7, 0]);
    return g;
  };
  const planes = [plane(-150, -290, 0), plane(60, -310, Math.PI), plane(-40, -290, 0.1)];
  // roads + car park
  kit.box(scene, [3000, 0.1, 18], 0x5d6168, [0, 0.03, 112]);
  for (let x = -1500; x < 1500; x += 12) kit.box(scene, [5, 0.12, 0.4], 0xffffff, [x, 0.03, 112]);
  const lot = new THREE.Group(); scene.add(lot);
  kit.box(lot, [200, 0.1, 150], 0x6a6f76, [0, 0.04, 0]);
  const rC = rng(5);
  for (let x = -95; x <= 95; x += 3.4) for (let z = -65; z <= 65; z += 13) { if (rC() < 0.25) continue; kit.box(lot, [0.2, 0.12, 5], 0xffffff, [x - 1.7, 0.05, z]); kit.car(lot, [x, 0, z], P.cars[Math.floor(rC() * 7)], Math.PI / 2); }
  const cars = [];
  for (let n = 0; n < 30; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 41, v: d * (15 + (n % 4) * 3), z: 112 + d * 3.5 }); }
  kit.city(scene, [-500, 180, 500, 420], { seed: 41, minH: 10, maxH: 50, cell: 30, fill: 0.55 });
  const rTr = rng(13);
  for (let n = 0; n < 70; n++) { const x = -300 + n * 9 + rTr() * 4; if (Math.abs(x) > 112) kit.tree(scene, [x, 0, 96 + rTr() * 4], 1.6); }

  // ---------------- the shed (S1-S5) ----------------
  const shedMat = kit.mat(0x8fb8d6, { unique: true, roughness: 0.25, metalness: 0.3 });
  const shed = new THREE.Group(); scene.add(shed);
  kit.box(shed, [170, 30, 120], 0, [0, 0, 0], { material: shedMat });
  for (let y = 6; y < 30; y += 6) kit.box(shed, [170.4, 0.8, 120.4], 0xeef0f2, [0, y, 0]);
  const malls = [];
  for (const [x, z] of [[-220, 40], [220, 30], [-200, -60], [210, -70], [0, 230], [-150, 200], [150, 210]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    kit.box(g, [90, 24, 60], 0x9fb7cc, [0, 0, 0]); for (let y = 6; y < 24; y += 6) kit.box(g, [90.4, 0.8, 60.4], 0xeef0f2, [0, y, 0]);
    const s = kit.label(g, 'SALE', [0, 32, 0], 9, { color: '#ff4a2e' }); malls.push({ g, s }); g.visible = false;
  }
  const yawn = kit.bubble(scene, 'Yawn…', [40, 40, 70], 10); yawn.visible = false;

  // ---------------- dome ----------------
  const NRING = 18, NSEC = 72;
  const ringP = u => lerp(1, R0, u);
  const glassGeo = sheet((u, v) => { const p = dome(ringP(u), (v + 1) * Math.PI); return [p.x, p.y, p.z]; }, NRING, NSEC, 0xbfe3f2, 0x9fd0e6);
  const glassMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.38, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false, emissive: 0xffc98a, emissiveIntensity: 0 });
  const glass = new THREE.Mesh(glassGeo, glassMat); scene.add(glass);
  const setGlass = k => { glassGeo.setDrawRange(0, Math.round(k * NRING) * glassGeo.userData.rowTris); glass.visible = k > 0.01; };
  // gridshell rods (sorted around the dome for the draw-on)
  const rods = [];
  for (let i = 0; i <= NRING; i++) for (let j = 0; j < NSEC; j++) {
    const p = ringP(i / NRING), p2 = ringP((i + 1) / NRING), th = j * Math.PI * 2 / NSEC, th2 = (j + 1) * Math.PI * 2 / NSEC;
    rods.push({ th, ab: [dome(p, th), dome(p, th2)] });
    if (i < NRING) { rods.push({ th, ab: [dome(p, th), dome(p2, th)] }); rods.push({ th, ab: [dome(p, th), dome(p2, th2)] }); }
  }
  rods.sort((a, b) => a.th - b.th);
  const gridGeo = rodsGeo(rods.map(r => r.ab), 0.16), PER = gridGeo.index.count / rods.length;
  const gridMat = kit.mat(0xf3f5f6, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0x9fe0ff, emissiveIntensity: 0 });
  const grid = new THREE.Mesh(gridGeo, gridMat); grid.castShadow = true; scene.add(grid);
  const setGrid = k => { gridGeo.setDrawRange(0, Math.round(k * rods.length) * PER); grid.visible = k > 0.002; };
  // ring beam + oculus ring
  const ringBeam = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), kit.mat(0xcfd5da)); ringBeam.rotation.x = Math.PI / 2; ringBeam.scale.set(A, B, A); ringBeam.position.y = 0.8; scene.add(ringBeam);
  const ocRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.1, 8, 48), kit.mat(0xdfe4e8)); ocRing.rotation.x = Math.PI / 2; ocRing.scale.set(OCX, OCZ, OCX); ocRing.position.y = OCY; scene.add(ocRing);
  // tree columns
  const trees14 = [];
  for (let n = 0; n < 14; n++) {
    const th = n * Math.PI * 2 / 14 + 0.1, p = 0.62, base = new THREE.Vector3(A * p * Math.cos(th), 0, B * p * Math.sin(th));
    const top = new THREE.Vector3(base.x, H * f(p) * 0.55, base.z), list = [[base, top]];
    for (const [dp, dth] of [[0.08, 0.1], [0.08, -0.1], [-0.08, 0.08], [-0.08, -0.08]]) list.push([top, dome(p + dp, th + dth)]);
    const m = new THREE.Mesh(rodsGeo(list, 1.0), kit.mat(0xeef1f3, { metalness: 0.3, roughness: 0.4 })); m.castShadow = true; scene.add(m); trees14.push(m);
  }
  // wrong column forest (S6)
  const colMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 }), cols = [];
  for (let x = -80; x <= 80; x += 20) for (let z = -60; z <= 60; z += 20) { const p = Math.hypot(x / A, z / B); if (p < 0.9 && p > 0.15) cols.push({ m: kit.rod(scene, [x, 0, z], [x, H * f(p), z], 0.8, 0, { material: colMat }), k: (x + z + 200) / 400 }); }
  const warns = [[-40, 52, 40], [30, 58, 30], [0, 62, -20]].map(p => { const w = kit.label(scene, '!', p, 10, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });

  // interior: terraced valley (lathe), pool, waterfall
  const prof = [[0.0, FLOOR], [0.16, FLOOR], [0.16, FLOOR + 0.2]];
  for (let k = 0; k < 6; k++) { const r = 0.2 + k * 0.1, y = FLOOR + 3 + k * 3.4; prof.push([r - 0.04, y], [r + 0.04, y]); }
  prof.push([0.82, 12], [0.86, 0.2], [0.9, 0]);
  const lathe = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64); lathe.scale(A, 1, B);
  const valley = new THREE.Mesh(lathe, kit.mat(0x7fbf62, { unique: true })); valley.receiveShadow = true; valley.castShadow = true; scene.add(valley);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.4, 48), kit.mat(0x3fa9d6, { roughness: 0.2 })); pool.scale.set(A * 0.16, 1, B * 0.16); pool.position.y = FLOOR + 0.25; scene.add(pool);
  const forest = [];
  const rF = rng(7);
  for (let k = 0; k < 6; k++) for (let n = 0; n < 16 + k * 3; n++) { const th = (n / (16 + k * 3)) * Math.PI * 2 + rF(), r = 0.2 + k * 0.1 + 0.02; forest.push({ m: kit.tree(scene, [A * r * Math.cos(th), FLOOR + 3 + k * 3.4, B * r * Math.sin(th)], 2.2 + rF() * 1.2), k: k / 6 + rF() * 0.15 }); }
  // waterfall: open cylinder with scrolling stripes
  const wc = document.createElement('canvas'); wc.width = 64; wc.height = 256; const wg = wc.getContext('2d');
  for (let y = 0; y < 256; y += 4) for (let x = 0; x < 64; x += 4) { wg.fillStyle = Math.random() < 0.5 ? '#ffffff' : '#7fc4e6'; wg.fillRect(x, y, 4, 6 + Math.random() * 20); }
  const wTex = new THREE.CanvasTexture(wc); wTex.wrapS = wTex.wrapT = THREE.RepeatWrapping; wTex.repeat.set(10, 2);
  const fallH = OCY - FLOOR;
  const fallGeo = new THREE.CylinderGeometry(1, 1.25, fallH, 40, 1, true); fallGeo.translate(0, -fallH / 2, 0);
  const fallMat = new THREE.MeshStandardMaterial({ color: 0xe8f7ff, map: wTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, emissive: 0xbfe8ff, emissiveIntensity: 0.45, depthWrite: false });
  const fall = new THREE.Mesh(fallGeo, fallMat); fall.scale.set(OCX * 0.95, 1, OCZ * 0.95); fall.position.y = OCY; scene.add(fall);
  const mist = [];
  for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); scene.add(m); mist.push({ m, a: n * 2.4, s: (n % 5) / 5 }); }
  // rain + clouds (S9-S11)
  const rR = rng(19), rain = [];
  for (let n = 0; n < 220; n++) { const m = kit.box(scene, [0.15, 3.2, 0.15], 0xbfe6ff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.8 }); m.castShadow = false; rain.push({ m, x: (rR() - 0.5) * 220, z: (rR() - 0.5) * 170, ph: rR() }); }
  const clouds = [];
  for (let n = 0; n < 9; n++) { const c = new THREE.Mesh(new THREE.SphereGeometry(22, 12, 8), kit.mat(0x9aa3ad)); c.scale.set(1.6, 0.5, 1); c.position.set(-90 + n * 24, 95 + (n % 3) * 6, -30 + (n % 2) * 50); scene.add(c); clouds.push(c); }
  const runoff = [];
  for (let n = 0; n < 90; n++) runoff.push({ m: kit.box(scene, [0.7, 0.5, 0.7], 0x8fd8f5, [0, 0, 0]), th: n * 2.39, ph: (n * 0.37) % 1 });
  // canopy net (S15-S16) on the top terrace, front side
  const NETY = FLOOR + 3 + 5 * 3.4 + 7, netList = [];
  for (let i = 0; i <= 24; i++) netList.push([new THREE.Vector3(-40 + i * 3.33, NETY, 34), new THREE.Vector3(-40 + i * 3.33, NETY, 50)]);
  for (let j = 0; j <= 5; j++) netList.push([new THREE.Vector3(-40, NETY, 34 + j * 3.2), new THREE.Vector3(40, NETY, 34 + j * 3.2)]);
  const net = new THREE.Mesh(rodsGeo(netList, 0.12), kit.mat(0xf2b632)); scene.add(net);
  const netPosts = [[-40, 34], [-40, 50], [40, 34], [40, 50]].map(([x, z]) => kit.rod(scene, [x, NETY - 9, z], [x, NETY + 1, z], 0.4, 0xdddddd));
  const bouncers = [];
  for (let n = 0; n < 9; n++) bouncers.push({ p: kit.person(scene, [-32 + n * 8, NETY, 38 + (n % 3) * 4]), ph: n * 0.7 });
  // skytrain (S17)
  const TRY = 16, track = kit.box(scene, [260, 1.2, 4], 0xdfe2e5, [0, TRY - 1.2, -40]);
  const trPosts = [-100, -60, 60, 100].map(x => kit.box(scene, [1.6, TRY - 1.2, 1.6], 0xd6d2ca, [x, 0, -40]));
  const train = new THREE.Group(); scene.add(train);
  for (let k = 0; k < 2; k++) { kit.box(train, [14, 3.6, 3.4], 0xf3f3f1, [k * 15, TRY, 0]); kit.box(train, [13, 1.2, 3.5], 0x2e5f8a, [k * 15, TRY + 1.6, 0]); }
  const riders = [0, 4, 8, 15, 19].map(x => kit.person(train, [x - 4, TRY + 0.2, 0], 0.8));
  // visitors
  const visitors = [];
  for (let n = 0; n < 40; n++) { const th = n * 0.6, r = 0.2 + (n % 6) * 0.1 + 0.05; visitors.push({ p: kit.person(scene, [A * r * Math.cos(th), FLOOR + 3 + (n % 6) * 3.4, B * r * Math.sin(th)]), th, r, k: n % 6, v: (n % 2 ? 1 : -1) * 0.02 }); }

  // labels
  const dim200 = kit.rod(scene, [-A, 2, B + 8], [A, 2, B + 8], 0.6, 0xffffff); dim200.visible = false;
  const lbl200 = kit.label(scene, '200+ m', [0, 14, B + 8], 16); lbl200.visible = false;
  const lbl14 = kit.label(scene, '14 TREE COLUMNS', [0, H + 22, 0], 11); lbl14.visible = false;
  const lbl9304 = kit.label(scene, '9,304 PANELS', [0, H + 22, 0], 13); lbl9304.visible = false;
  const lblUnique = kit.label(scene, 'ALL DIFFERENT', [0, H + 6, 0], 9, { color: '#7fe0ff' }); lblUnique.visible = false;
  const lbl40 = kit.label(scene, '40 m', [OCX + 18, (OCY + FLOOR) / 2, 0], 12); lbl40.visible = false;
  const dim40 = kit.rod(scene, [OCX + 8, FLOOR, 0], [OCX + 8, OCY, 0], 0.4, 0xffffff); dim40.visible = false;
  const lblTall = kit.label(scene, "WORLD'S TALLEST INDOOR WATERFALL", [0, OCY + 26, 0], 6.5, { color: '#ffd84a' }); lblTall.visible = false;
  const lblFlow = kit.label(scene, '37,850 L / MIN', [0, FLOOR + 21, 0], 5); lblFlow.visible = false;
  const lbl2000 = kit.label(scene, '2,000+ TREES', [0, 30, 20], 9); lbl2000.visible = false;
  const lbl250 = kit.label(scene, '250 m NET', [0, NETY + 12, 42], 6); lbl250.visible = false;
  const title = kit.label(scene, 'JEWEL CHANGI', [0, H + 38, 0], 20); title.visible = false;
  const sub = kit.label(scene, 'Singapore · 2019', [0, H + 18, 0], 10); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const wet = kit.bubble(scene, 'Wet!', [0, 0, 0], 2.6); wet.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); next.visible = false;
  const splash = [];
  for (let n = 0; n < 16; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), kit.mat(0x8fd8f5)); scene.add(d); splash.push(d); d.visible = false; }
  const RIM = new THREE.Vector3(4, NETY + 0.25, 40);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // Gus path (S16): bounce on the net, arc over, drop into the water column
  const gA0 = T0(16) + 0.1, gHit = gA0 + 0.7, gTop = gHit + 1.0, gIn = gTop + 1.2;
  const NETP = new THREE.Vector3(-6, NETY + 0.3, 40);
  const tSpl = gIn + 1.3;
  const gusPos = t => {
    if (t < gHit) { const k = prog(t, gA0, 0.7, ease.in); return new THREE.Vector3(NETP.x - 12 * (1 - k), NETP.y + 14 * (1 - k), NETP.z); }
    if (t < gIn) { const k = prog(t, gHit, gIn - gHit, ease.linear); const x = lerp(NETP.x, 0, k), z = lerp(NETP.z, OCZ * 0.3, k), y = NETP.y + 13 * Math.sin(k * Math.PI * 0.75); return new THREE.Vector3(x, y, z); }
    const k = prog(t, gIn, 1.3, ease.in), p0 = gusPos(gIn - 1e-3); return new THREE.Vector3(p0.x, lerp(p0.y, FLOOR + 1, k), p0.z);
  };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);
    const storm = prog(t, T0(9), 0.5) * (1 - prog(t, T0(11) + 1.5, 1));
    hemi.intensity = (1.5 - 0.5 * prog(t, T0(18) - 0.3, 1.6)) * (1 - 0.35 * storm);

    cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.g.position.set(x, 0, c.z); });
    planes[0].position.x = -300 + ((t * 14) % 600); planes[1].position.x = 300 - ((t * 10) % 600);

    // car park (S0) -> shed (S1) -> dome (S5)
    lot.visible = t < T0(1) + 0.5;
    const drop = prog(t, T0(1) + 0.2, 0.5, ease.in), morph = prog(t, T0(5) + 0.2, 1.2, ease.inOut);
    shed.visible = t >= T0(1) + 0.2 && morph < 0.98;
    shed.position.y = 50 * (1 - drop); shed.rotation.z = t >= T0(4) && t < T0(5) + 0.3 ? Math.sin(t * 30) * 0.02 : 0;
    shed.scale.set(1 - morph * 0.9, 1 - morph * 0.9, 1 - morph * 0.9);
    malls.forEach((m, n) => { const ta = T0(3) + 0.1 + n * 0.15; m.g.visible = t >= ta && t < T0(4) + 0.3; m.g.scale.y = Math.max(0.01, prog(t, ta, 0.5, ease.back)); });
    show(yawn, t, T0(3) + 1.2, T0(4) + 0.3);

    // dome: puff up (S5); glass hidden during S6-S7 x-ray, triangles fill in (S8)
    const domeOn = t >= T0(5) + 0.2;
    const puff = prog(t, T0(5) + 0.2, 1.4, ease.back);
    [glass, grid, ocRing].forEach(o => o.scale.set(1, Math.max(0.01, puff), 1));
    ocRing.scale.set(OCX, OCZ, OCX); ocRing.position.y = OCY * Math.max(0.01, puff); ocRing.visible = domeOn;
    const fill = t < T0(8) ? 1 : prog(t, T0(8) + 0.2, D(8) * 0.8, ease.linear);
    setGlass(!domeOn ? 0 : t >= T0(7) && t < T0(8) ? 0 : fill);
    glassMat.opacity = t >= T0(5) && t < T0(6) ? 0.55 : 0.38;
    setGrid(!domeOn ? 0 : t < T0(7) ? (t < T0(6) ? 1 : 0.0) : t < T0(8) ? prog(t, T0(7) + 0.2, D(7) * 0.85, ease.linear) : 1);
    if (t >= T0(6) && t < T0(7)) setGrid(0);
    gridMat.emissiveIntensity = t >= T0(7) && t < T0(8) ? 0.4 : 0;
    ringBeam.visible = domeOn;
    ringBeam.material.emissive = ringBeam.material.emissive || new THREE.Color();
    trees14.forEach((m, n) => { m.visible = t >= T0(7) + 0.4 + n * 0.12; if (m.visible && t < T0(8)) m.scale.y = prog(t, T0(7) + 0.4 + n * 0.12, 0.4, ease.back); else m.scale.y = 1; });
    if (t < T0(7)) trees14.forEach(m => (m.visible = false));
    cols.forEach(c => kit.growRod(c.m, t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.2 + c.k * 1.5, 0.4, ease.out) : 0));
    warns.forEach((w, n) => show(w, t, T0(6) + 2 + n * 0.4, T0(7)));
    kit.growRod(dim200, t >= T0(5) + 1.2 && t < T0(6) ? prog(t, T0(5) + 1.2, 0.8) : 0);
    show(lbl200, t, at(/^200|hundred/, T0(5)) ?? T0(5) + 2.4, T0(6));
    show(lbl14, t, at(/^14|fourteen/, T0(7)) ?? T0(7) + 3, T0(8));
    show(lbl9304, t, at(/^9/, T0(8)) ?? T0(8) + 1.5, T0(9));
    show(lblUnique, t, T0(8) + 3.6, T0(9));

    // interior visible once the dome exists
    const inside = domeOn;
    valley.visible = pool.visible = inside;
    const forestK = t < T0(14) ? (t >= T0(17) ? 1 : 0) : prog(t, T0(14) + 0.2, D(14) * 0.75, ease.linear);
    forest.forEach(tr => { const on2 = t >= T0(14) ? forestK >= tr.k : false; tr.m.visible = inside && (on2 || t >= T0(15)); if (t >= T0(14) && t < T0(15)) tr.m.scale.setScalar(tr.m.scale.x); });
    visitors.forEach(v => { v.p.visible = inside && t >= T0(13); const th = v.th + v.v * t; v.p.position.set(A * v.r * Math.cos(th), FLOOR + 3 + v.k * 3.4, B * v.r * Math.sin(th)); });

    // rain S9 -> waterfall S11
    const raining = t >= T0(9) && t < T0(11) + 1.5;
    clouds.forEach((c, n) => { c.visible = raining; c.position.x = -90 + n * 24 + Math.sin(t * 0.5 + n) * 6; });
    rain.forEach(r => { r.m.visible = raining; const y = 110 - (((t + r.ph * 3) * 45) % 110); const inOc = r.ph < 0.3; const x = inOc ? r.x * 0.06 : r.x, z = inOc ? r.z * 0.06 : r.z; r.m.position.set(x, inOc ? FLOOR + ((y * 1.2) % (110 - FLOOR)) : Math.max(H * f(Math.min(1, Math.hypot(x / A, z / B))) + 1, y), z); });
    runoff.forEach(d => { const on3 = t >= T0(11) && t < T0(12); d.m.visible = on3; if (on3) { const k = (d.ph + (t - T0(11)) * 0.35) % 1, p = lerp(0.95, R0, k); const q = dome(p, d.th); d.m.position.set(q.x, q.y + 0.6, q.z); } });
    const fallK = t < T0(11) ? 0 : prog(t, T0(11) + D(11) * 0.35, 1.4, ease.in);
    fall.visible = fallK > 0.01; fall.scale.y = Math.max(0.01, fallK);
    wTex.offset.y = -t * 1.6;
    mist.forEach(m => { m.m.visible = fallK > 0.9; const k = ((t * 0.5 + m.s) % 1); m.m.position.set(Math.cos(m.a) * (OCX + 4 * k), FLOOR + 1 + 8 * k, Math.sin(m.a) * (OCZ + 4 * k)); m.m.scale.setScalar(0.6 + 1.4 * k); m.m.material.opacity = 0.5 * (1 - k); });
    kit.growRod(dim40, t >= T0(11) + 3 && t < T0(12) ? prog(t, T0(11) + 3, 1) : 0);
    show(lbl40, t, at(/^40|forty/, T0(11)) ?? T0(11) + 5, T0(12));
    show(lblTall, t, T0(11) + 3.2, T0(12));
    show(lblFlow, t, at(/^37/, T0(12)) ?? T0(12) + 1, T0(13));
    show(lbl2000, t, at(/^2,?000|thousand/, T0(14)) ?? T0(14) + 2.5, T0(15));

    // net + bouncers (S15+)
    const netOn = t >= T0(15) + 0.3;
    net.visible = netOn; netPosts.forEach(p => (p.visible = netOn));
    net.position.y = netOn ? -0.4 * Math.abs(Math.sin(t * 5)) : 0; if (netOn && t < T0(15) + 1) net.scale.set(prog(t, T0(15) + 0.3, 0.6, ease.out), 1, 1); else net.scale.set(1, 1, 1);
    bouncers.forEach(b => { b.p.visible = netOn; b.p.position.y = NETY + Math.abs(Math.sin(t * 3 + b.ph)) * 2.2; });
    show(lbl250, t, at(/^250|fifty/, T0(15)) ?? T0(15) + 2, T0(16));

    // skytrain (S17+)
    const trOn = t >= T0(17);
    track.visible = trOn; trPosts.forEach(p => (p.visible = trOn)); train.visible = trOn;
    train.position.set(-75 + (t - T0(17)) * 24, 0, -40);

    // Gus
    let gOn = false;
    if (t >= gA0 && t < T0(17)) {
      gOn = true; const p = gusPos(Math.min(t, gIn + 1.3)); gus.position.copy(p); gus.rotation.set(0, 0.3, t > gHit ? (t - gHit) * 6 : 0); gus.userData.flap(t, t < gIn);
    } else if (t >= T0(19) - 0.2) { gOn = true; gus.position.copy(RIM); gus.rotation.set(0, Math.PI / 2 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    splash.forEach((d, n) => { const k = (t - tSpl) / 0.8; d.visible = k > 0 && k < 1 && t < T0(17); const a = n * 2.39; d.position.set(Math.cos(a) * 4 * k, FLOOR + 1 + 8 * k - 12 * k * k, OCZ * 0.3 + Math.sin(a) * 4 * k); });
    wet.position.set(0, FLOOR + 6, OCZ * 0.3 + 4); show(wet, t, tSpl + 0.1, T0(17));
    next.position.set(RIM.x + 0.6, RIM.y + 2.6, RIM.z); show(next, t, T0(19) + 0.3, 1e9);

    glassMat.emissiveIntensity = t >= T0(18) ? 0.25 * prog(t, T0(18), 1.5) : 0;
    show(title, t, T0(18) + 0.6, T0(19));
    show(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [-120, 4, 60], look: [-60, 2, 20] }, to: { pos: [-20, 7, 70], look: [20, 3, 10] }, ease: ease.linear, push: 0, drift: 0.2 })
    .add({ t0: T0(1), from: { pos: [140, 25, 190], look: [0, 15, 0] }, to: { pos: [190, 55, 200], look: [0, 18, 0] }, drift: 0.3 })
    .add({ t0: T0(2), from: { pos: [110, 22, 95], look: [40, 18, 40] }, to: { pos: [95, 26, 85], look: [30, 20, 40] }, drift: 0.4 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 330, radius2: 280, height: 60, height2: 110, a0: 0.3, a1: 1.1, lookY: 20 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [-150, 30, 160], look: [0, 18, 0] }, to: { pos: [-130, 40, 150], look: [0, 20, 0] }, push: 0.1 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 220, radius2: 180, height: 50, height2: 85, a0: -0.6, a1: 0.5, lookY: 25 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-60, 8, 95], look: [0, 25, 0] }, to: { pos: [60, 14, 95], look: [0, 30, 0] }, drift: 0.3 })
    .follow(T0(7), (t, u) => { const a = 1.9 - 1.6 * u; return { pos: [Math.sin(a) * 150, lerp(45, 90, u), Math.cos(a) * 130], look: [0, 25, 0] }; })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 70, height2: 55, a0: 0.4, a1: 1.5, lookY: 30 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [-90, 60, 120], look: [0, 40, 0] }, to: { pos: [-40, 75, 70], look: [0, 25, 0] }, drift: 0.3 })
    .add({ t0: T0(10), from: { pos: [20, OCY + 30, 30], look: [0, OCY, 0] }, to: { pos: [14, OCY + 22, 22], look: [0, OCY - 4, 0] }, push: 0 })
    .follow(T0(11), (t, u) => { const k = ease.inOut(u), a = 0.2 + 1.2 * u; return { pos: [Math.sin(a) * lerp(60, 45, k), lerp(OCY + 25, FLOOR + 14, k), Math.cos(a) * lerp(60, 45, k)], look: [0, lerp(OCY, FLOOR + 14, k), 0] }; })
    .add({ t0: T0(12), orbit: { center: [0, FLOOR, 0], radius: 42, radius2: 32, height: 19, height2: 14, a0: -0.4, a1: 1.0, lookY: 9 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [70, 40, 70], look: [0, 10, 0] }, to: { pos: [45, 18, 45], look: [0, 6, 0] }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 70, radius2: 55, height: 26, height2: 18, a0: 2.2, a1: 3.6, lookY: 4 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [-55, NETY + 10, 80], look: [-10, NETY, 42] }, to: { pos: [25, NETY + 6, 72], look: [5, NETY, 42] }, drift: 0.2 })
    .follow(T0(16), (t, u) => { const p = gusPos(Math.min(t, gIn + 1.3)); return { pos: [p.x + 9, Math.max(p.y + 2.5, FLOOR + 6), p.z + 15], look: [p.x, p.y, p.z] }; })
    .add({ t0: T0(17), from: { pos: [-70, TRY + 6, -18], look: [0, TRY, -40] }, to: { pos: [10, TRY + 4, -16], look: [40, TRY, -40] }, drift: 0.2 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 215, radius2: 175, height: 35, height2: 75, a0: -0.7, a1: 0.5, lookY: 40 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [RIM.x, RIM.y, RIM.z], radius: 11, radius2: 7, height: 5, height2: 3, a0: 1.3, a1: 3.2, lookY: 1.5 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(10), T0(13), at(/^200|hundred/, T0(5)), at(/^14|fourteen/, T0(7)), at(/^9/, T0(8)), at(/^40|forty/, T0(11)), at(/^37/, T0(12)), at(/^250|fifty/, T0(15)), tSpl, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.7, type: 'thud' }, { t: tSpl, type: 'thud' }, { t: gHit, type: 'pop' });
  [T0(3) + 1.2, T0(5) + 2.4, T0(6) + 2, T0(7) + 3, T0(8) + 1.5, T0(8) + 3.6, T0(11) + 3.2, T0(12) + 1, T0(14) + 2.5, T0(15) + 2, tSpl + 0.1, T0(18) + 0.6, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + 0.2, type: 'ding' }, { t: T0(17) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
