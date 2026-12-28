// Persepolis — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, inst, speckTex, polyTex, paveTex, fluteTex, reliefTex, horse, bullCapital } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const hemi = stage.hemi;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pk = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const W = words || [];
  const wt = (re, i, fb = 0.5) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.1 && re.test(w.w)); return w ? w.s : T0(i) + fb; };
  const dm = new THREE.Object3D();
  const TAU = Math.PI * 2;
  const vis = (o, v) => { o.visible = v; };

  // ---------------- materials ----------------
  const texM = (tex, rx, ry, opts = {}) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, ...opts }); };
  const polyT = polyTex([196, 176, 146], 3), polyT2 = polyTex([180, 160, 132], 8);
  const paveT = paveTex([214, 198, 170]);
  const fluteT = fluteTex();
  const stoneM = kit.mat(0xd8c7a6), stoneD = kit.mat(0xb9a584), stoneL = kit.mat(0xe8dcc2);
  const darkStone = kit.mat(0x8a7a62);
  const mudM = kit.mat(0xcfae84);
  const cedarM = kit.mat(0x9a5f34);
  const roofM = kit.mat(0x8c6a4a);
  const shaftM = new THREE.MeshStandardMaterial({ map: (() => { const t = fluteT.clone(); t.needsUpdate = true; t.repeat.set(1, 3); return t; })(), roughness: 0.85 });
  const capMats = { bull: kit.mat(0xd6c4a0), dark: kit.mat(0xa8936f), horn: kit.mat(0x7a6a52) };

  // ---------------- ground + mountain ----------------
  const gTex = speckTex('#d7c39a', ['#a7a067', '#8e8a56', '#c9ad80', '#ecdcb8', '#b59d72'], { n: 700, rmin: 3, rmax: 11, seed: 9 }); gTex.repeat.set(3000 / 14, 3000 / 14);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gTex, roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  const mtnH = (x, z) => {
    if (z > -50) return 0;
    const d = -z - 50;
    let h = Math.min(150, 18 + d * 0.55) * clamp(d / 6) ;
    h += 9 * Math.sin(x * 0.03 + 1) * Math.cos(z * 0.025) + 4 * Math.sin(x * 0.11 + z * 0.07);
    h *= clamp(1 - Math.max(0, Math.abs(x) - 260) / 140);
    return Math.max(0, h);
  };
  {
    const g = new THREE.PlaneGeometry(1000, 460, 140, 70); g.rotateX(-Math.PI / 2); g.translate(0, 0, -50 - 230);
    const p = g.attributes.position, cols = [], c = new THREE.Color(), rock = new THREE.Color(0x9f8a72), rock2 = new THREE.Color(0x8a7864), scrub = new THREE.Color(0xa39a6a);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = mtnH(x, z); p.setY(i, h); const n = (Math.sin(x * 0.4) * Math.cos(z * 0.5) + 1) / 2; c.copy(n > 0.5 ? rock : rock2).lerp(scrub, h < 25 ? 0.4 : 0.1 * n); cols.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g.toNonIndexed(), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }));
    m.geometry.computeVertexNormals(); m.receiveShadow = true; m.castShadow = true; scene.add(m);
  }

  // ---------------- terrace ----------------
  const TH = 14, TX0 = -65, TX1 = 65, TZ0 = -55, TZ1 = 45, TZM = -5;
  const site = new THREE.Group(); scene.add(site);
  const terr = new THREE.Group(); site.add(terr);
  const xrayMats = [];
  const xm = m => { m.transparent = true; xrayMats.push(m); return m; };
  const builtSide = xm(texM(polyT, (TZ1 - TZM) / 8, TH / 8)), builtFront = xm(texM(polyT, (TX1 - TX0) / 8, TH / 8));
  const rockSide = xm(texM(polyT2, (TZM - TZ0) / 10, TH / 10, { color: 0xc9b6a0 }));
  const topM = xm(texM(paveT, (TX1 - TX0) / 6, (TZ1 - TZ0) / 6));
  const builtBox = new THREE.Mesh(new THREE.BoxGeometry(TX1 - TX0, TH, TZ1 - TZM), [builtSide, builtSide, topM, topM, builtFront, builtFront]);
  builtBox.position.set(0, TH / 2, (TZ1 + TZM) / 2); builtBox.castShadow = builtBox.receiveShadow = true; terr.add(builtBox);
  const topM2 = xm(texM(paveT, (TX1 - TX0) / 6, (TZM - TZ0) / 6));
  const rockBox = new THREE.Mesh(new THREE.BoxGeometry(TX1 - TX0, TH, TZM - TZ0), [rockSide, rockSide, topM2, topM2, rockSide, rockSide]);
  rockBox.position.set(0, TH / 2, (TZM + TZ0) / 2); rockBox.castShadow = rockBox.receiveShadow = true; terr.add(rockBox);
  // parapet blocks along the front edge
  { const n = 60, pm = inst(terr, new THREE.BoxGeometry(1.6, 1.0, 0.8).translate(0, 0.5, 0), stoneD, n * 2); let i = 0;
    for (let k = 0; k < n; k++) { const x = TX0 + 1 + k * (TX1 - TX0 - 2) / (n - 1); if (Math.abs(x + 25) < 4) { dm.scale.setScalar(0.001); } else dm.scale.setScalar(1); dm.position.set(x, TH, TZ1 - 0.5); dm.updateMatrix(); pm.setMatrixAt(i++, dm.matrix); }
    for (let k = 0; k < n; k++) { const z = TZ0 + 1 + k * (TZ1 - TZ0 - 2) / (n - 1); dm.scale.setScalar(1); dm.position.set(TX0 + 0.5, TH, z); dm.rotation.y = Math.PI / 2; dm.updateMatrix(); pm.setMatrixAt(i++, dm.matrix); dm.rotation.y = 0; } }

  // ---------------- grand double staircase (front face, centred on SX) ----------------
  const SX = -25, RISE = 0.25, RUN = 0.75, NST = 28;
  const stairG = new THREE.Group(); site.add(stairG);
  const steps = []; // {x, top, z, d}
  for (const s of [-1, 1]) {
    for (let k = 0; k < NST; k++) steps.push({ x: SX + s * (3 + RUN * (k + 0.5)), top: RISE * (k + 1), z: 55.5, d: 7, ord: k, s });
    for (let k = 0; k < NST; k++) steps.push({ x: SX + s * (24 - RUN * (k + 0.5)), top: 7 + RISE * (k + 1), z: 48.5, d: 7, ord: NST + 3 + k, s });
  }
  const stepMesh = inst(stairG, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.85 }), steps.length);
  const setStep = (i, k) => { const st = steps[i]; dm.position.set(st.x, 0, st.z); dm.rotation.set(0, 0, 0); dm.scale.set(RUN + 0.01, Math.max(0.001, st.top * k), st.d); dm.updateMatrix(); stepMesh.setMatrixAt(i, dm.matrix); };
  steps.forEach((_, i) => { setStep(i, 1); stepMesh.setColorAt(i, new THREE.Color(i % 2 ? 0xffffff : 0xdcd2c0)); });
  const landM = texM(polyT, 14 / 8, 7 / 8), landM2 = texM(polyT, 6 / 8, 7 / 8), topLM = texM(polyT, 7 / 8, TH / 8);
  const landings = [-1, 1].map(s => { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 7, 14).translate(0, 3.5, 0), [landM, landM, stoneL, stoneL, landM2, landM2]); m.position.set(SX + s * 27, 0, 52); m.castShadow = m.receiveShadow = true; stairG.add(m); return m; });
  const topLand = (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(6, TH, 7).translate(0, TH / 2, 0), [topLM, topLM, stoneL, stoneL, topLM, topLM]); m.position.set(SX, 0, 48.5); m.castShadow = m.receiveShadow = true; stairG.add(m); return m; })();
  // outer parapet on the lower flights
  const parapet = inst(stairG, new THREE.BoxGeometry(RUN + 0.02, 1.1, 0.5).translate(0, 0.55, 0), stoneD, NST * 2);
  { let i = 0; for (const s of [-1, 1]) for (let k = 0; k < NST; k++) { dm.position.set(SX + s * (3 + RUN * (k + 0.5)), RISE * (k + 1), 58.8); dm.scale.setScalar(1); dm.updateMatrix(); parapet.setMatrixAt(i++, dm.matrix); } }

  // ---------------- wall block demo (S5-S6), right of the stair ----------------
  const blocks = [];
  const blockMs = ['#cbb894', '#bfa985', '#d6c3a0', '#c4ae8a'].map((c, k) => { const t = speckTex(c, ['#a8936f', '#8f7c60', '#e6d8bc', '#b09a78'], { n: 500, rmin: 2, rmax: 7, seed: 40 + k }); t.repeat.set(0.4, 0.4); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }); });
  kit.box(terr, [20.4, TH, 0.4], 0x4a3c30, [38, 0, TZ1 + 0.1]);
  { const r = rng(21); const rows = [3.2, 3.8, 3.4, 3.6]; let y = 0;
    for (const h of rows) { let x = 28; while (x < 48) { const w = Math.min(48 - x, 2.4 + r() * 3); const b = kit.box(terr, [w - 0.2, h - 0.2, 1.0], 0, [x + w / 2, y + 0.1, TZ1 + 0.35], { material: blockMs[Math.floor(r() * 4)] });
      b.userData = { home: b.position.clone(), seed: r() * 10, x0: x, x1: x + w, yTop: y + h }; blocks.push(b); x += w; } y += h; } }
  const clampM = kit.mat(0x5a4a3c, { emissive: 0xff8a2a, emissiveIntensity: 0, unique: true });
  const clamps = [];
  blocks.forEach(b => { if (b.userData.x1 < 47.9 && b.userData.yTop < 13.9) { const g = new THREE.Group(); g.position.set(b.userData.x1, b.userData.yTop - 0.3, TZ1 + 0.9); terr.add(g);
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.42, 0.55, 4, 1).rotateZ(s * Math.PI / 2).rotateX(Math.PI / 4), clampM); m.position.x = s * 0.3; g.add(m); }
    const mid = kit.box(g, [0.25, 0.25, 0.25], 0, [0, -0.12, 0], { material: clampM }); clamps.push(g); } });

  // ---------------- hall platform + Apadana ----------------
  const HX = 18, HZ = -12, PY = 18, HP = 38;
  const hall = new THREE.Group(); site.add(hall);
  const platM = xm(new THREE.MeshStandardMaterial({ color: 0xd2bf9c, roughness: 0.9 }));
  const plat = kit.box(hall, [HP * 2, PY - TH, HP * 2], 0, [HX, TH, HZ], { material: platM });
  // relief panels on the platform front
  const relT = reliefTex();
  const relief = [];
  for (const [x0, x1] of [[HX - HP + 1, HX - 6], [HX + 6, HX + HP - 1]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, PY - TH - 0.4), texM(relT, (x1 - x0) / 11, 1));
    m.position.set((x0 + x1) / 2, (PY + TH) / 2, HZ + HP + 0.03); m.receiveShadow = true; hall.add(m); relief.push(m);
  }
  // hall stair
  for (let k = 0; k < 16; k++) kit.box(hall, [10, (k + 1) * 0.25, 0.4], 0, [HX, TH, HZ + HP + 6 - k * 0.4], { material: stoneL });
  // columns
  const CX = [-17.5, -10.5, -3.5, 3.5, 10.5, 17.5];
  const colPos = [];
  for (const a of CX) for (const b of CX) colPos.push([HX + a, HZ + b, 'in']);
  for (const r of [26, 32]) for (const a of CX) { colPos.push([HX + a, HZ + r, 'front']); colPos.push([HX - r, HZ + a, 'west']); colPos.push([HX + r, HZ + a, 'east']); }
  const COLH = 20, BASEH = 1.2, CAPY = COLH - 1.75;
  const baseGeo = new THREE.CylinderGeometry(0.9, 1.35, BASEH, 16).translate(0, BASEH / 2, 0);
  const shaftGeo = new THREE.CylinderGeometry(0.7, 0.75, 1, 20).translate(0, 0.5, 0);
  const capProto = bullCapital(kit, capMats);
  const cols = colPos.map(([x, z, kind], i) => {
    const g = new THREE.Group(); g.position.set(x, PY, z); hall.add(g);
    const base = new THREE.Mesh(baseGeo, stoneL); base.castShadow = base.receiveShadow = true; g.add(base);
    const shaft = new THREE.Mesh(shaftGeo, shaftM); shaft.position.y = BASEH; shaft.scale.y = CAPY - BASEH; shaft.castShadow = shaft.receiveShadow = true; g.add(shaft);
    const cap = capProto.clone(); cap.position.y = CAPY; g.add(cap);
    cap.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    g.userData = { shaft, cap, kind, i, d: Math.hypot(x - HX, z - (HZ + 40)) };
    return g;
  });
  const STAND = new Set([0, 5, 7, 12, 13, 20, 33, 36, 41, 44, 53, 60, 66]); // 13 left standing in the ruin
  // cedar roof: beams along z over each column line, then a roof slab
  const beams = [];
  const BEAMY = PY + CAPY + 1.28;
  for (const a of CX) beams.push(kit.box(hall, [0.9, 0.9, 32 + 17.5 + 6], 0, [HX + a, BEAMY, HZ + (32 - 17.5) / 2], { material: cedarM }));
  for (const r of [-32, -26, 26, 32]) beams.push(kit.box(hall, [0.9, 0.9, 41], 0, [HX + r, BEAMY, HZ], { material: cedarM }));
  beams.forEach(b => (b.userData.home = b.position.clone()));
  const joists = [];
  for (let k = 0; k < 14; k++) joists.push(kit.box(hall, [72, 0.45, 0.6], 0, [HX, BEAMY + 0.9, HZ - 20 + k * 4], { material: cedarM }));
  const roof = kit.box(hall, [74, 1.0, 60], 0, [HX, BEAMY + 1.35, HZ + 7], { material: roofM });
  // corner towers + back wall (mud brick on stone footings)
  const towers = [];
  for (const [dx, dz] of [[-29, 29], [29, 29], [-29, -26], [29, -26]]) towers.push(kit.box(hall, [8, 12, 8], 0, [HX + dx, PY, HZ + dz], { material: mudM }));
  towers.push(kit.box(hall, [50, 12, 3], 0, [HX, PY, HZ - 27.5], { material: mudM }));
  towers.forEach(t => (t.userData.h = 12));
  // stone test beam (S12)
  const testBeam = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(HX + s * 0.02, PY + CAPY + 0.1, HZ + 32); hall.add(g); kit.box(g, [3.5, 1.0, 1.1], 0, [s * 1.75, 0, 0], { material: stoneD }); return g; });

  // ---------------- other buildings on the terrace ----------------
  const others = new THREE.Group(); site.add(others);
  const simpleCols = []; // {g, stand}
  const simpleCol = (x, z, h, r, stand) => { const g = new THREE.Group(); g.position.set(x, TH, z); others.add(g);
    const b = new THREE.Mesh(baseGeo, stoneL); b.scale.setScalar(r / 0.75); g.add(b);
    const s = new THREE.Mesh(shaftGeo, shaftM); s.scale.set(r / 0.72, h, r / 0.72); s.position.y = BASEH; s.castShadow = true; g.add(s);
    const c = kit.box(g, [r * 4, r * 1.6, r * 2.4], 0, [0, h + BASEH, 0], { material: capMats.dark });
    simpleCols.push({ g, s, c, h, stand }); return g; };
  // gate hall at the stair top
  for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) simpleCol(SX + dx, 30 + dz, 15, 0.55, dx < 0 && dz > 0);
  const gateWalls = [-1, 1].map(s => kit.box(others, [12, 13, 2.5], 0, [SX, TH, 30 + s * 9], { material: stoneM }));
  gateWalls.forEach(w => { const d = kit.box(others, [4, 8, 2.6], 0, [SX, TH, w.position.z], { material: darkStone }); });
  // hundred-column hall (back left)
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) simpleCol(-58 + a * 4.2, -46 + b * 4.2, 10, 0.4, (a * 3 + b) % 13 === 0);
  // door frames of smaller palaces (front right) — these survive in the ruin
  const frames = [];
  for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) {
    const g = new THREE.Group(); g.position.set(40 + a * 6, TH, 8 + b * 10); others.add(g);
    kit.box(g, [1.0, 6, 1.4], 0, [-1.6, 0, 0], { material: darkStone }); kit.box(g, [1.0, 6, 1.4], 0, [1.6, 0, 0], { material: darkStone }); kit.box(g, [4.4, 1.0, 1.6], 0, [0, 6, 0], { material: darkStone });
    frames.push(g);
  }
  const mudWalls = [];
  for (let k = 0; k < 6; k++) mudWalls.push(kit.box(others, [k % 2 ? 22 : 3, 7, k % 2 ? 3 : 18], 0, [-60 + k * 4 + (k % 2) * 10, TH, -8 - (k % 3) * 2], { material: mudM }));

  // ---------------- channels under the terrace (x-ray, S15) ----------------
  const chanM = kit.mat(0x5fb8ff, { emissive: 0x2a90e0, emissiveIntensity: 0.9 });
  const chanLines = [];
  for (const z of [36, 12, -14, -40]) chanLines.push([[TX0 + 4, 12.4, z], [TX1 - 4, 12.4, z]]);
  for (const x of [-52, -22, 8, 38, 58]) chanLines.push([[x, 12.4, TZ0 + 4], [x, 12.4, TZ1 - 4]]);
  for (const [dx, dz] of [[-29, 29], [29, 29], [-29, -26], [29, -26]]) chanLines.push([[HX + dx, 40, HZ + dz], [HX + dx, 12.4, HZ + dz]]);
  chanLines.push([[TX0 + 4, 12.4, 36], [TX0 + 4, 1, 44]]);
  const chans = chanLines.map(([a, b]) => { const r = kit.rod(site, a, b, 0.45, 0, { material: chanM }); r.visible = false; return r; });
  const pulses = Array.from({ length: 40 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), kit.mat(0xd8f2ff, { emissive: 0x7fd0ff, emissiveIntensity: 1 })); m.visible = false; site.add(m); return m; });

  // ---------------- naive palace on bumpy ground (S1-S2) ----------------
  const bumpy = new THREE.Group(); scene.add(bumpy);
  const rockP = [];
  { const r = rng(5); for (let k = 0; k < 320; k++) { const x = lerp(TX0, TX1, r()), z = lerp(TZ0, TZ1, r()); if (Math.abs(x - 5) < 9 && Math.abs(z) < 9) continue; rockP.push([x, z, 1 + Math.pow(r(), 2) * 5 + Math.max(0, (-z - 10) * 0.06), r() * 6]); } }
  const rocks = inst(bumpy, new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0xa8957c, roughness: 0.95, flatShading: true }), rockP.length);
  rockP.forEach(([x, z, s, a], i) => { dm.position.set(x, s * 0.3, z); dm.rotation.set(a, a * 1.3, a * 0.7); dm.scale.set(s * 1.3, s * 0.9, s); dm.updateMatrix(); rocks.setMatrixAt(i, dm.matrix); });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(30, 18, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb8a282, roughness: 1, flatShading: true })); mound.scale.y = 0.22; mound.position.set(-10, -1, -30); bumpy.add(mound);
  const naive = new THREE.Group(); naive.position.set(5, 0, 0); bumpy.add(naive);
  kit.box(naive, [18, 0.8, 18], 0, [0, 0, 0], { material: stoneL });
  const nCols = [];
  for (const a of [-6, 0, 6]) for (const b of [-6, 0, 6]) { const g = new THREE.Group(); g.position.set(a, 0.8, b); naive.add(g); kit.box(g, [1, 8, 1], 0, [0, 0, 0], { material: stoneM }); nCols.push(g); }
  const nRoof = kit.box(naive, [18, 1, 18], 0, [0, 8.8, 0], { material: roofM });

  // ---------------- plain life: people, horses, carts, trees ----------------
  const trees = []; { const r = rng(8); for (let k = 0; k < 120; k++) { const x = lerp(-260, 260, r()), z = lerp(70, 320, r()); if (Math.abs(x - SX) < 16 && z < 170) continue; if (z < 110 && x > -120 && x < 50) continue; trees.push(kit.tree(scene, [x, 0, z], 0.9 + r() * 0.9)); } }
  for (let k = 0; k < 40; k++) { const r = rng(30 + k); const x = k % 2 ? lerp(TX1 + 8, 200, r()) : lerp(-200, TX0 - 8, r()); kit.tree(scene, [x, 0, lerp(-40, 60, r())], 0.8 + r() * 0.6); }
  const path = new THREE.Mesh(new THREE.PlaneGeometry(10, 260), kit.mat(0xe6d6b2, { roughness: 1 })); path.rotation.x = -Math.PI / 2; path.position.set(SX, 0.01, 190); path.receiveShadow = true; scene.add(path);
  const walkers = kit.crowd(scene, 40, [SX - 4.5, 64, SX + 4.5, 200], 0, 41);
  const robeCols = [0xb0342c, 0x2f5f9f, 0xd9a43a, 0x3f8a5a, 0xe9e1cf, 0x7a3f8f];
  walkers.forEach((p, k) => { const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 1.0, 8), kit.mat(robeCols[k % robeCols.length])); robe.position.y = 0.5; p.add(robe); if (k % 3 === 0) kit.box(p, [0.45, 0.35, 0.35], 0xe0b050, [0.25, 1.05, 0.3]); });
  const plainH = [0, 1, 2, 3].map(k => { const h = horse(kit, scene, [0x8a5a3a, 0xe8e0d0, 0x5a3a2a, 0xa07a50][k]); return h; });
  const carts = [0, 1, 2].map(k => { const g = new THREE.Group(); scene.add(g); kit.box(g, [3, 1, 1.8], 0x9a6a3a, [0, 0.8, 0]); for (const s of [1, -1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 10), kit.mat(0x5a4030)); w.rotation.x = Math.PI / 2; w.position.set(0, 0.6, s * 1.0); g.add(w); } kit.box(g, [0.9, 0.9, 0.9], 0xe8e0d0, [2.4, 0.4, 0]); kit.box(g, [2.4, 0.6, 1.6], [0xd9a43a, 0x3f8a5a, 0xb0342c][k], [0, 1.8, 0]); return g; });
  const stairFolk = kit.crowd(scene, 14, [SX - 10, 60, SX + 10, 67], 0, 13);
  stairFolk.forEach((p, k) => { const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.42, 1.0, 8), kit.mat(robeCols[(k + 2) % robeCols.length])); robe.position.y = 0.5; p.add(robe); });
  const topFolk = kit.crowd(scene, 16, [-8, 32, 40, 40], TH, 17);
  // climbers S8
  const climbH = horse(kit, scene, 0xe8e0d0);
  const robed = [0, 1, 2, 3].map(k => { const p = kit.person(scene, [0, 0, 0], 1); const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 1.3, 10), kit.mat(robeCols[k])); robe.position.y = 0.65; p.add(robe); return p; });
  const ruler = kit.person(scene, [0, 0, 0], 1); // scale person at column base (S11)

  // ---------------- rain (S14) ----------------
  const RN = 1400, rain = inst(scene, new THREE.BoxGeometry(0.05, 1.8, 0.05), new THREE.MeshBasicMaterial({ color: 0xdcefff, transparent: true, opacity: 0.75, fog: false }), RN, false);
  rain.castShadow = false; rain.receiveShadow = false; rain.visible = false;
  const rainP = []; { const r = rng(99); for (let k = 0; k < RN; k++) rainP.push([lerp(-30, 30, r()), r() * 40, lerp(-30, 30, r())]); }
  const puddles = []; { const r = rng(61); for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(2 + r() * 3, 18), kit.mat(0x7fb6d6, { roughness: 0.2, metalness: 0.2 })); m.rotation.x = -Math.PI / 2; m.position.set(lerp(-55, 60, r()), TH + 0.05, lerp(30, 42, r())); m.visible = false; site.add(m); puddles.push(m); } }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gusLegs = gus.children.filter(c => c.geometry && c.geometry.parameters && c.geometry.parameters.radiusTop === 0.04);
  gusLegs.forEach(l => { l.userData.y0 = l.position.y; });
  // finale perch: a column stump in the front portico
  const FIN_COL = cols.findIndex(c => c.userData.kind === 'front' && Math.abs(c.position.x - (HX + 3.5)) < 0.1 && Math.abs(c.position.z - (HZ + 32)) < 0.1);
  const STUMP = 1.2;

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    plat: lab('STONE PLATFORM', { color: '#ffe08a' }), lines: lab('NOTHING LINES UP', { color: '#ff9a7a' }),
    pitch: lab('≈ 17 FOOTBALL PITCHES', { color: '#ffe08a' }), cut: lab('CUT FROM ROCK', { color: '#ffc38a' }), built: lab('BUILT UP', { color: '#bfe3ff' }),
    mortar: lab('NO MORTAR', { color: '#ff9a7a' }), clamp: lab('IRON CLAMPS', { color: '#ffe08a' }),
    steps: lab('111 STEPS', { color: '#ffe08a' }), cm: lab('≈ 10 CM EACH'),
    horses: lab('HORSES?'), robes: lab('ROBES?'),
    c72: [12, 24, 36, 48, 60, 72].map(n => lab(`${n} COLUMNS`, { color: n === 72 ? '#ffe08a' : '#ffffff' })),
    m20: lab('≈ 20 M', { color: '#ffe08a' }), crack: lab('STONE BEAM?', { color: '#ff9a7a' }),
    cedar: lab('CEDAR ROOF', { color: '#ffd9a8' }), bulls: lab('DOUBLE-BULL CAPITAL'),
    storm: lab('STORM', { color: '#bfe3ff' }), km2: lab('≈ 2 KM OF CHANNELS', { color: '#bfe3ff' }),
    del: lab('23 DELEGATIONS', { color: '#ffe08a' }), bc: lab('330 BC'),
    title: lab('PERSEPOLIS'), sub: lab('near Shiraz, Iran'),
  };
  const B = { neigh: kit.bubble(scene, 'Neigh!', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb).flat(), ...Object.values(B)].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const platT = wt(/platform/i, 0, 2.9);
  const linesT = wt(/lines/i, 2, 3.0);
  const pitchT = wt(/17|seventeen|pitch/i, 3, 2.8);
  const cutT = wt(/cut/i, 4, 0.5), builtT = wt(/built/i, 4, 2.0);
  const mortarT = wt(/mortar/i, 5, 2.8);
  const clampT = wt(/clamp/i, 6, 3.2);
  const stairT = wt(/staircase/i, 7, 1.4), stepsT = wt(/111|steps/i, 7, 2.6), cmT = wt(/10|ten|centim/i, 7, 4.2);
  const horseT = wt(/horses/i, 8, 1.3), robeT = wt(/robes/i, 8, 3.6);
  const gusT = wt(/gus/i, 9, 0.1), stallT = wt(/stallion/i, 9, 3.0);
  const c72T = wt(/72|seventy/i, 10, 2.6);
  const m20T = wt(/20|twenty/i, 11, 1.0);
  const crackT = wt(/crack/i, 12, 2.0);
  const cedarT = wt(/cedar/i, 13, 1.0), bullT = wt(/bull/i, 13, 2.6);
  const stormT = wt(/storm/i, 14, 1.3);
  const chanT = wt(/kilomet|two/i, 15, 1.3);
  const delT = wt(/23|twenty|delegation/i, 16, 3.2);
  const bcT = wt(/330|BC/i, 17, 1.0);

  // ---------------- update ----------------
  let skyTex = null;
  on(t => {
    const gold = prog(t, T0(18) - 0.3, 1.4);
    if (scene.background && scene.background.isColor && skyTex) scene.background = skyTex;
    setGolden(gold);
    if (scene.background && !scene.background.isColor) skyTex = scene.background;
    sun.target.position.set(0, 0, 10);
    sun.position.set(110 + 100 * gold, 200 - 140 * gold, 150);
    const storm = t >= T0(14) && t < T0(16) ? 1 - 0.45 * prog(t, T0(14), 0.6) : 1;
    sun.intensity = 2.6 * storm; hemi.intensity = (1.5 - 0.5 * gold) * (0.75 + 0.25 * storm);

    // which phase
    const naiveOn = t >= T0(1) && t < T0(3);
    bumpy.visible = naiveOn || (t >= T0(3) && t < T0(3) + 2.5);
    site.visible = !naiveOn;
    const rise = t >= T0(3) && t < T0(4) ? prog(t, T0(3) + 0.2, Math.min(2.2, pitchT - T0(3)), ease.out) : 1;
    site.position.y = -TH * 1.05 * (1 - rise);
    rocks.visible = !(t >= T0(3) && rise > 0.98);
    // naive palace
    const drop = naiveOn ? prog(t, T0(1) + 0.2, 0.9, ease.back) : 1;
    naive.position.y = 22 * (1 - drop) + 1.2;
    const tilt = t >= T0(2) ? prog(t, T0(2) + 0.2, 1.4, ease.back) : 0;
    naive.rotation.set(-0.05 * tilt, 0, 0.11 * tilt);
    nCols.forEach((c, k) => { c.rotation.set(Math.sin(k * 2.1) * 0.12 * tilt, 0, Math.cos(k * 1.7) * 0.14 * tilt); });
    nRoof.position.x = 1.6 * tilt; nRoof.rotation.z = -0.08 * tilt;

    // hall / others visibility (hook shows the finished palace)
    const hallOn = t < T0(1) || t >= T0(10);
    hall.visible = hallOn; others.visible = hallOn;
    stairG.visible = t < T0(1) || t >= T0(7);
    // S4 cutaway tint
    const tint = t >= T0(4) && t < T0(5) ? 0.35 + 0.25 * Math.sin(t * 6) : 0;
    rockSide.emissive.setHex(0xff7a20); rockSide.emissiveIntensity = t >= cutT - 0.2 && t < T0(5) ? tint : 0;
    builtSide.emissive.setHex(0x2a7aff); builtSide.emissiveIntensity = t >= builtT - 0.2 && t < T0(5) ? tint : 0;

    // S5-S6 wall blocks: wobble, then fit + clamp
    blocks.forEach(b => {
      const U = b.userData; b.position.copy(U.home); b.rotation.set(0, 0, 0);
      if (t >= T0(5) && t < T0(6)) { const w = prog(t, T0(5) + 0.4, 1.2); b.position.x += Math.sin(t * 9 + U.seed) * 0.12 * w; b.position.z += (0.3 + 0.3 * Math.sin(U.seed)) * w * (0.6 + 0.4 * Math.sin(t * 7 + U.seed)); b.rotation.z = Math.sin(t * 8 + U.seed * 2) * 0.03 * w; }
      if (t >= T0(6) && t < T0(7)) { const f = prog(t, T0(6) + U.seed * 0.12, 0.7, ease.out); b.position.x += (1 - f) * Math.sin(U.seed * 3) * 4; b.position.z += (1 - f) * 5; b.position.y += (1 - f) * 2; b.rotation.y = (1 - f) * 0.6 * Math.sin(U.seed); }
    });
    clamps.forEach((c, k) => { const s = t >= T0(6) ? pk(t, clampT - 0.4 + k * 0.05, 0.4) : (t < T0(1) ? 1 : 0); c.visible = s > 0.01; c.scale.setScalar(Math.max(0.01, s) * 2.2); });
    clampM.emissiveIntensity = t >= clampT - 0.3 && t < T0(7) ? 0.6 + 0.4 * Math.sin(t * 10) : 0;

    // S7 steps pop in order
    const stepK = i => t < T0(7) || t >= T0(8) ? 1 : prog(t, T0(7) + 0.3 + steps[i].ord * 0.055, 0.25, ease.out);
    steps.forEach((_, i) => setStep(i, stepK(i)));
    stepMesh.instanceMatrix.needsUpdate = true;
    const lk = t < T0(7) || t >= T0(8) ? 1 : prog(t, T0(7) + 0.3 + NST * 0.055, 0.3, ease.out);
    landings.forEach(l => { l.scale.y = Math.max(0.01, lk); });
    topLand.scale.y = Math.max(0.01, t < T0(7) || t >= T0(8) ? 1 : prog(t, T0(7) + 0.3 + (2 * NST + 3) * 0.055, 0.3, ease.out));
    parapet.visible = lk > 0.99;

    // plain life
    walkers.forEach((p, k) => { const v = k % 3 ? 1.3 : -1.1; const z = 64 + ((((k * 11.3 + v * -t) % 136) + 136) % 136); p.position.z = z; p.rotation.y = v > 0 ? Math.PI : 0; p.position.y = Math.abs(Math.sin(t * 6 + k)) * 0.06; });
    plainH.forEach((h, k) => { const z = 70 + ((k * 37 + t * 2.4) % 120); h.position.set(SX + (k % 2 ? 9 : -9), 0, 200 - z); h.rotation.y = Math.PI / 2; h.userData.walk(t + k, true); });
    carts.forEach((c, k) => { const x = -160 + ((k * 90 + t * 3) % 320); c.position.set(x, 0, 95 + k * 14); c.children.forEach(o => { if (o.geometry && o.geometry.type === 'CylinderGeometry') o.rotation.y = t * 3; }); });
    stairFolk.forEach((p, k) => { p.rotation.y = Math.PI + Math.sin(t * 0.8 + k) * 0.6; p.position.y = t >= T0(7) && t < T0(8) ? Math.abs(Math.sin(t * 5 + k)) * 0.15 : 0; });
    topFolk.forEach((p, k) => { p.visible = hallOn; p.position.x = -8 + ((k * 3.1 + t * (k % 2 ? 1.1 : -0.9)) % 48 + 48) % 48; });

    // S8 climbers: horse on lower right flight, robed people on upper right flight
    const climb = t >= T0(8) && t < T0(9);
    climbH.visible = climb || (t >= T0(9) && t < T0(10));
    if (climb) { const f = prog(t, T0(8), D(8), ease.linear); const x = SX + 3 + f * 19; climbH.position.set(x, (x - SX - 3) / RUN * RISE + 0.1, 55.5); climbH.rotation.set(0, 0, 0.32); climbH.userData.walk(t, true, 8); }
    if (t >= T0(9) && t < T0(10)) { const x = SX + 3 + 0.75 * 22.5; climbH.position.set(x, (x - SX - 3) / RUN * RISE + 0.1, 55.5); climbH.rotation.set(0, Math.PI, -0.32); climbH.userData.walk(t, false); climbH.userData.neck.rotation.z = -0.25 + Math.sin(t * 3) * 0.05; }
    robed.forEach((p, k) => { p.visible = climb; if (climb) { const f = clamp((t - T0(8)) / D(8) * 0.8 + k * 0.08); const x = SX + 24 - f * 18 - k * 1.4; p.position.set(x, 7 + (SX + 24 - x) / RUN * RISE, 48.5 + (k % 2 ? 1.2 : -1.2)); p.rotation.y = 0; } });

    // S9 Gus prances up the lower right flight
    let gOn = false;
    gus.scale.setScalar(1.0); gus.rotation.set(0, 0, 0);
    gusLegs.forEach(l => { l.scale.y = 1; l.position.y = l.userData.y0; });
    if (t >= T0(9) && t < T0(10)) {
      gOn = true;
      const st = (t - T0(9) - 0.2) / 0.36, n = Math.max(0, Math.floor(st)), ph = Math.max(0, st - n);
      const k0 = Math.min(1 + n, 18), x = SX + 3 + RUN * (k0 + 0.5 + ease.inOut(ph) * (k0 < 18 ? 1 : 0)), y = RISE * (k0 + 1 + (k0 < 18 ? ph : 0));
      const hop = Math.sin(ph * Math.PI) * 0.55;
      gus.position.set(x - 0.3, y + hop, 55.2);
      gus.rotation.set(0, 0, 0.18 + Math.sin(ph * TAU) * 0.12);
      gusLegs.forEach((l, j) => { const up = (n + j) % 2 === 0 ? Math.sin(ph * Math.PI) : 0; l.scale.y = 1.6; l.position.y = l.userData.y0 + up * 0.35; });
      gus.userData.flap(t, false);
    }

    // S10 columns rise row by row
    cols.forEach(c => {
      const U = c.userData; let s = 1;
      if (t >= T0(10) && t < T0(11)) s = prog(t, T0(10) + 0.15 + U.d / 75 * Math.max(0.5, c72T - T0(10) - 0.2), 0.5, ease.out);
      c.scale.y = Math.max(0.01, s); c.visible = s > 0.01;
      // capitals hidden until S13
      U.cap.visible = !(t >= T0(10) && t < T0(13)) && !(t >= T0(13) && t < cedarT - 0.6);
      const capK = t >= T0(13) && t < T0(14) ? pk(t, cedarT - 0.6 + U.d / 120, 0.45) : 1;
      U.cap.scale.setScalar(Math.max(0.01, capK));
      // ruin (S17+): most columns drop to stumps
      const ruin = t >= T0(17) ? prog(t, T0(17) + 0.5 + (U.i % 9) * 0.12, 1.0, ease.inOut) : 0;
      if (!STAND.has(U.i) && ruin > 0) { U.shaft.scale.y = lerp(CAPY - BASEH, STUMP, ruin); U.cap.visible = ruin < 0.3; U.cap.position.y = lerp(CAPY, BASEH + STUMP, ruin); }
      else { U.shaft.scale.y = CAPY - BASEH; U.cap.position.y = CAPY; }
    });
    const roofOn = t < T0(1) || (t >= T0(13) && t < T0(17) + 0.45);
    const beamK = t >= T0(13) && t < T0(14) ? prog(t, cedarT, 1.2, ease.out) : 1;
    const fade = 0;
    beams.forEach((b, k) => { b.visible = roofOn; b.position.y = b.userData.home.y + 14 * (1 - prog(beamK, k * 0.05, 0.6)) - 30 * fade; });
    joists.forEach(j => { j.visible = roofOn && beamK > 0.7; j.position.y = BEAMY + 0.9 - 30 * fade; });
    roof.visible = roofOn && (t < T0(1) || t >= T0(14)); roof.position.y = BEAMY + 1.35 - 30 * fade;
    towers.forEach(w => { w.visible = !(t >= T0(10) && t < T0(14)); const h = t >= T0(17) ? lerp(w.userData.h, 3, prog(t, T0(17) + 0.4, 1.4)) : w.userData.h; w.scale.y = h / w.userData.h; });
    // others pop in with the hall, ruin later
    simpleCols.forEach((c, k) => { const s = t >= T0(10) && t < T0(11) ? prog(t, T0(10) + 0.3 + (k % 20) * 0.05, 0.5, ease.out) : 1; c.g.scale.y = Math.max(0.01, s);
      const r = t >= T0(17) && !c.stand ? prog(t, T0(17) + 0.6 + (k % 7) * 0.1, 1.0) : 0; c.s.scale.y = lerp(c.h, 0.8, r); c.c.visible = r < 0.3; });
    gateWalls.forEach(w => { w.scale.y = t >= T0(17) ? lerp(1, 0.3, prog(t, T0(17) + 0.5, 1.2)) : 1; });
    mudWalls.forEach(w => { w.scale.y = t >= T0(17) ? lerp(1, 0.15, prog(t, T0(17) + 0.5, 1.2)) : 1; });
    // S12 stone beam cracks
    const tb = t >= T0(12) && t < T0(13);
    testBeam.forEach((g, k) => { g.visible = tb; const s = k ? 1 : -1; const f = tb ? prog(t, crackT + 0.1, 0.9, ease.in) : 0; g.rotation.z = -s * 0.9 * f; g.position.y = PY + CAPY + 0.1 - 7 * f * f; g.position.x = HX + s * (0.02 + 0.5 * f); });

    // S14 rain + puddles, S15 x-ray channels
    rain.visible = t >= T0(14) && t < T0(16);
    puddles.forEach((p, k) => { const s = t >= T0(14) && t < T0(17) ? prog(t, stormT + k * 0.12, 0.8, ease.out) : 0; p.visible = s > 0.01; p.scale.setScalar(Math.max(0.01, s)); });
    const xr = t >= T0(15) && t < T0(16) ? prog(t, T0(15) + 0.1, 0.6) : 0;
    xrayMats.forEach(m => { m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.3; });
    chans.forEach((c, k) => { c.visible = xr > 0; if (xr > 0) kit.growRod(c, prog(t, T0(15) + 0.2 + k * 0.08, 0.8, ease.out)); });
    pulses.forEach((p, k) => { p.visible = xr > 0.5; if (!p.visible) return; const [a, b] = chanLines[k % chanLines.length]; const f = ((t - T0(15)) * 0.45 + k * 0.37) % 1; p.position.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f), lerp(a[2], b[2], f)); });

    // finale Gus on a stump
    if (t >= T0(19)) {
      gOn = true; gus.scale.setScalar(0.52);
      const c = cols[FIN_COL], top = V3(c.position.x, PY + BASEH + STUMP, c.position.z);
      const k = prog(t, T0(19), 0.75, ease.out);
      gus.position.set(top.x + lerp(-2.5, 0, k), top.y + lerp(1.8, 0, k), top.z + lerp(-1.5, 0, k));
      gus.rotation.set(0, FIN_YAW + Math.sin(t * 2.1) * 0.12 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(19) + 1.2 && ((t - T0(19) - 1.2) % 1.4) < 0.45;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
    ruler.visible = t >= T0(11) && t < T0(12);
  });
  { const c = colPos.find(p => p[2] === 'front' && Math.abs(p[0] - (HX - 17.5)) < 0.1 && Math.abs(p[1] - (HZ + 32)) < 0.1); ruler.position.set(c[0] + 1.6, PY, c[1] + 1.2); }

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a * 1.78); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac), pk(t, a)); else o.visible = false; };
  const camXY = (p, cam) => { const v = p.clone().applyMatrix4(cam.matrixWorldInverse), th = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)); return [v.x / (-v.z * th), v.y / (-v.z * th)]; };
  const _fw = new THREE.Vector3();
  const post = (t, cam) => {
    const TOP = 1.05, T2 = 0.63;
    // rain follows the camera
    if (rain.visible) {
      cam.getWorldDirection(_fw); rain.position.copy(cam.position).addScaledVector(_fw, 22); rain.position.y -= 18;
      rainP.forEach(([x, y, z], i) => { dm.position.set(x, 40 - ((y + t * 32) % 40), z); dm.rotation.set(0.12, 0, 0.05); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); });
      rain.instanceMatrix.needsUpdate = true;
    }
    shown(Lb.plat, t, platT - 0.1, T0(1), 0, TOP, 0.1, cam);
    shown(Lb.lines, t, linesT - 0.2, T0(3), 0, TOP, 0.1, cam);
    shown(Lb.pitch, t, pitchT - 0.1, T0(4), 0, TOP, 0.1, cam);
    shown(Lb.cut, t, cutT - 0.1, T0(5), 0, TOP, 0.1, cam);
    shown(Lb.built, t, builtT - 0.1, T0(5), 0, T2, 0.1, cam);
    shown(Lb.mortar, t, mortarT - 0.2, T0(6), 0, TOP, 0.1, cam);
    shown(Lb.clamp, t, clampT - 0.2, T0(7), 0, TOP, 0.1, cam);
    shown(Lb.steps, t, stepsT - 0.1, T0(8), 0, TOP, 0.1, cam);
    shown(Lb.cm, t, cmT - 0.1, T0(8), 0, T2, 0.085, cam);
    shown(Lb.horses, t, horseT - 0.1, T0(9), 0, TOP, 0.1, cam);
    shown(Lb.robes, t, robeT - 0.1, T0(9), 0, T2, 0.1, cam);
    if (t >= T0(9) + 0.9 && t < T0(10)) {
      const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = camXY(hd, cam);
      screenPlace(B.neigh, cam, clamp(hx + 0.08, -0.75, 0.2), clamp(hy + 0.2, 0.35, 1.2), fit(B.neigh, 0.09), pk(t, T0(9) + 0.9));
    } else B.neigh.visible = false;
    const cStep = Math.max(0.3, (c72T - T0(10) - 0.3) / 6);
    Lb.c72.forEach((o, k) => { const a = T0(10) + 0.3 + k * cStep, b = k < 5 ? T0(10) + 0.3 + (k + 1) * cStep : T0(11); shown(o, t, a, b, 0, TOP, 0.1, cam); });
    shown(Lb.m20, t, m20T - 0.1, T0(12), 0, TOP, 0.1, cam);
    shown(Lb.crack, t, T0(12) + 0.3, T0(13), 0, TOP, 0.1, cam);
    shown(Lb.cedar, t, cedarT - 0.1, T0(14), 0, TOP, 0.1, cam);
    shown(Lb.bulls, t, bullT - 0.1, T0(14), 0, T2, 0.085, cam);
    shown(Lb.storm, t, stormT - 0.1, T0(15), 0, TOP, 0.1, cam);
    shown(Lb.km2, t, chanT - 0.1, T0(16), 0, TOP, 0.1, cam);
    shown(Lb.del, t, delT - 0.2, T0(17), 0, TOP, 0.1, cam);
    shown(Lb.bc, t, bcT - 0.1, T0(18), 0, TOP, 0.1, cam);
    shown(Lb.title, t, T0(18) + 0.4, T0(19), 0, 1.22, 0.1, cam);
    shown(Lb.sub, t, T0(18) + 0.9, T0(19), 0, 0.8, 0.075, cam);
    if (t >= T0(19) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      const [hx, hy] = camXY(hd, cam), [bx] = camXY(bk, cam);
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy - 0.12, -0.6), 0.11, pk(t, T0(19) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const orbitF = (cx, cy, cz, r0, r1, h0, h1, a0, a1, ly = 0, e = ease.cruise) => (t, u) => { const k = e(u), a = lerp(a0, a1, k), r = lerp(r0, r1, k); return { pos: [cx + Math.sin(a) * r, cy + lerp(h0, h1, k), cz + Math.cos(a) * r], look: [cx, cy + ly, cz] }; };
  const L3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  // S0 hook: fast sweep along the terrace wall past the stair, climbing to crest over the columns
  dir.follow(0, (t, u) => {
    const k = u, ky = Math.pow(k, 1.5);
    const pos = [lerp(-95, 26, k), lerp(2.2, 31, ky), lerp(76, 56, k)];
    const look = L3([-55, 5, 44], [HX, 27, HZ], ease.inOut(k));
    return { pos, look };
  });
  // S1-S2 orbit the little palace on bumpy ground
  dir.follow(T0(1), orbitF(5, 0, 0, 32, 23, 12, 8, 0.6, -1.3, 4));
  // S3 terrace rises against the mountain
  dir.follow(T0(3), (t, u) => { const k = ease.cruise(u); return { pos: L3([-92, 7, 92], [-66, 24, 80], k), look: L3([-20, 6, 20], [0, 12, 0], k) }; });
  // S4 side view of the cut/built halves
  dir.follow(T0(4), (t, u) => { const k = ease.cruise(u); return { pos: L3([-104, 10, 50], [-98, 20, -30], k), look: L3([-65, 7, 20], [-65, 8, -20], k) }; });
  // S5-S6 close on the fitted blocks
  dir.follow(T0(5), (t, u) => { const k = ease.cruise(u); return { pos: L3([28, 3.5, 62], [46, 11, 57], k), look: L3([36, 6, 45], [38, 8, 45], k) }; });
  // S7 the stair builds itself
  dir.follow(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: L3([SX + 6, 3, 80], [SX + 20, 21, 74], k), look: L3([SX, 4, 54], [SX, 10, 50], k) }; });
  // S8 horse + robed climbers
  dir.follow(T0(8), (t, u) => { const x = climbH.visible ? climbH.position.x : SX + 10, y = (x - SX - 3) / RUN * RISE; return { pos: [x + 3, y + 8.5, 67], look: [x - 1, y + 1.5, 52] }; });
  // S9 Gus prancing (side-behind, horse ahead)
  dir.follow(T0(9), (t, u) => { const g = gus.position; return { pos: [g.x - 3.6, g.y + 2.0, 60.5], look: [g.x + 2.5, g.y + 1.0, 55.0] }; });
  // S10 columns rise: high orbit
  dir.follow(T0(10), orbitF(HX, PY, HZ, 74, 58, 26, 36, 0.25, 1.0, 6));
  // S11 rise up one column
  { const c = colPos.find(p => p[2] === 'front' && Math.abs(p[0] - (HX - 17.5)) < 0.1 && Math.abs(p[1] - (HZ + 32)) < 0.1);
    dir.follow(T0(11), (t, u) => { const k = ease.cruise(u), a = lerp(1.1, -0.2, k), r = lerp(9, 6.5, k); return { pos: [c[0] + Math.sin(a) * r, PY + lerp(1.5, 23, k), c[1] + Math.cos(a) * r], look: [c[0], PY + lerp(2, 19, k), c[1]] }; }); }
  // S12-S13 stone beam cracks, then capitals and cedar beams
  dir.follow(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: L3([HX - 12, PY + 9, HZ + 41], [HX + 9, PY + 14, HZ + 38], k), look: L3([HX, PY + 17.5, HZ + 32], [HX + 3.5, PY + 18.8, HZ + 32], k) }; });
  // S14-S15 storm over the terrace, then x-ray channels
  dir.follow(T0(14), (t, u) => { const k = ease.cruise(u); return { pos: L3([-60, 42, 100], [-20, 62, 92], k), look: L3([-10, 14, 20], [5, 10, 5], k) }; });
  // S16 track along the relief frieze
  dir.follow(T0(16), (t, u) => { const k = ease.cruise(u), x = lerp(HX - HP + 3, HX - 9, k); return { pos: [x - 1, PY - 1.6, HZ + HP + 3.4], look: [x + 2.2, PY - 2.1, HZ + HP] }; });
  // S17 the roof goes, a few columns remain
  dir.follow(T0(17), orbitF(HX, PY, HZ, 62, 48, 14, 24, 0.3, -0.3, 8));
  // S18 golden hero orbit
  dir.follow(T0(18), orbitF(0, 0, 0, 165, 135, 55, 42, 0.45, -0.15, 16));
  // S19 Gus on a stump, camera pushes in
  const FIN_A0 = 1.05, FIN_A1 = 0.1, FIN_E = 0.3;
  const FIN_YAW = (() => { const a = (FIN_A0 + FIN_A1) / 2 + 0.55; return Math.atan2(-Math.cos(a), Math.sin(a)); })();
  dir.follow(T0(19), (t, u) => {
    const c = cols[FIN_COL], G = V3(c.position.x, PY + BASEH + STUMP + 0.45, c.position.z);
    const k = ease.linear(u), d = lerp(3.9, 3.2, k), a = lerp(FIN_A0, FIN_A1, k);
    const fw = V3(Math.sin(a) * Math.cos(FIN_E), Math.sin(FIN_E), Math.cos(a) * Math.cos(FIN_E));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 0.62, 0)).toArray() };
  });

  const punchT = [platT, linesT, pitchT, mortarT, clampT, stepsT, cmT, stallT, c72T, m20T, crackT, cedarT, chanT, delT, bcT, T0(18) + 0.5];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [platT, linesT, pitchT, cutT, builtT, mortarT, stepsT, cmT, horseT, robeT, T0(9) + 0.9, m20T, cedarT, bullT, stormT, chanT, delT, bcT, T0(18) + 0.5, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 6; i++) sfx.push({ t: c72T - 1.2 + i * 0.25, type: 'pop' });
  for (let i = 0; i < 9; i++) sfx.push({ t: T0(9) + 0.2 + i * 0.36, type: 'pop' });
  sfx.push({ t: T0(1) + 1.0, type: 'thud' }, { t: T0(3) + 0.4, type: 'thud' }, { t: clampT, type: 'thud' }, { t: crackT + 0.9, type: 'thud' }, { t: c72T, type: 'ding' }, { t: chanT + 0.4, type: 'ding' }, { t: stallT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing sanity
  scene.updateMatrixWorld(true);
  const occ = []; scene.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o !== ground && o.geometry && o.visible) occ.push(o); });
  { const c = cols[FIN_COL], G = [c.position.x, PY + BASEH + STUMP + 0.4, c.position.z]; if (!kit.isClear(occ, [G[0] + 3, G[1] + 1, G[2] + 2], G, 0.3)) console.error('persepolis: finale shot blocked'); }
  console.error(`persepolis: ${cols.length} columns, ${steps.length} steps, ${blocks.length} wall blocks, ${clamps.length} clamps`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
