// Giethoorn canal village (Overijssel, Netherlands): scene + shot list. One block per script sentence (T0(i)).
// Three sets: the VILLAGE (origin; canals at WY, island tops at y = 0), the BOG (naive muddy road, S1-S3) and the
// peat FIELD (S4-S7: digging, flooding, storm), with a cut front face at z = F.z + FZ for the cutaway shots.
import { withFollow, liveLabel, placeHud, colorGeo, colorMesh, vcMat, thatchTexture, rippleTexture, farmhouse, bridgeGeo, bridgeY, punterGeo, whisperGeo, cow, horse, cart, clogGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const WY = -0.55;                    // canal water level
  const F = V3(600, 0, 0), FZ = 28;    // peat field set, front cut face at z = F.z + FZ
  const B = V3(-600, 0, 0);            // bog set

  // ---------------- ground: one big plane with holes for the village and the peat field ----------------
  { const sh = new THREE.Shape(); sh.moveTo(-2500, -2500); sh.lineTo(2500, -2500); sh.lineTo(2500, 2500); sh.lineTo(-2500, 2500); sh.lineTo(-2500, -2500);
    const hole = (x0, z0, x1, z1) => { const h = new THREE.Path(); h.moveTo(x0, -z0); h.lineTo(x0, -z1); h.lineTo(x1, -z1); h.lineTo(x1, -z0); h.lineTo(x0, -z0); sh.holes.push(h); };
    hole(-150, -80, 150, 80); hole(F.x - 21, F.z - 30, F.x + 21, F.z + 50);
    const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, kit.mat(0x86b35e)); m.receiveShadow = true; scene.add(m); }
  // far farmland: tree lines and fields so the horizon is never empty
  { const r = rng(3), L = [];
    for (let k = 0; k < 260; k++) { const a = r() * Math.PI * 2, d = 230 + r() * 500, x = Math.sin(a) * d, z = Math.cos(a) * d;
      if (Math.abs(x - F.x) < 90 && Math.abs(z - F.z) < 90) continue; if (Math.abs(x - B.x) < 90 && Math.abs(z - B.z) < 90) continue;
      const h = 5 + r() * 6; L.push({ geo: new THREE.IcosahedronGeometry(1, 0), s: [4 + r() * 4, h, 4 + r() * 4], p: [x, h * 0.75, z], c: r() < 0.5 ? 0x4f7f3a : 0x67944a }); L.push({ s: [0.5, h * 0.6, 0.5], p: [x, h * 0.3, z], c: 0x6e5138 }); }
    for (let k = 0; k < 70; k++) { const x = -900 + r() * 1800, z = -900 + r() * 1800; if (Math.hypot(x, z) < 200 || Math.hypot(x - F.x, z) < 90 || Math.hypot(x - B.x, z) < 90) continue; L.push({ s: [40 + r() * 60, 0.05, 30 + r() * 50], p: [x, 0.03, z], c: [0x9cc46a, 0x7faa52, 0xb6c97a, 0x93b85d][k % 4] }); }
    const m = colorMesh(scene, L, vcMat({ flat: true })); m.castShadow = false; }

  // ---------------- materials ----------------
  const thatch = kit.mat(0xffffff, { unique: true }); thatch.map = thatchTexture(4); thatch.map.repeat.set(1, 1);
  const rip = rippleTexture(7); rip.repeat.set(100, 55);
  const waterMat = new THREE.MeshStandardMaterial({ map: rip, roughness: 0.3, metalness: 0.08 });

  // ================================ VILLAGE ================================
  const V = new THREE.Group(); scene.add(V);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(300, 160), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = WY; water.receiveShadow = true; V.add(water);
  const XD = []; for (let k = 0; k <= 10; k++) XD.push(-130 + 26 * k);           // side-ditch centres (4 m wide)
  const CX = []; for (let k = 0; k < 10; k++) CX.push(XD[k] + 13);                  // island centres
  const HERO = 5;                                                                   // hero island (x = 13, south)
  const landList = [];
  const PEAT = 0x5b4630, GRASS = 0x7fae55;
  const island = (x0, z0, x1, z1) => { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    landList.push({ s: [w, 2.9, d], p: [cx, -1.55, cz], c: PEAT }, { s: [w, 0.1, d], p: [cx, -0.05, cz], c: GRASS });
    // wooden bank edging at the waterline
    landList.push({ s: [w + 0.1, 0.35, 0.12], p: [cx, WY + 0.2, z0 - 0.02], c: 0x4a3322 }, { s: [w + 0.1, 0.35, 0.12], p: [cx, WY + 0.2, z1 + 0.02], c: 0x4a3322 },
      { s: [0.12, 0.35, d + 0.1], p: [x0 - 0.02, WY + 0.2, cz], c: 0x4a3322 }, { s: [0.12, 0.35, d + 0.1], p: [x1 + 0.02, WY + 0.2, cz], c: 0x4a3322 }); };
  const S_ISL = [], N_ISL = [];
  for (let k = 0; k < 10; k++) {
    const x0 = XD[k] + 2, x1 = XD[k + 1] - 2;
    island(x0, 5, x1, 30); S_ISL.push({ k, x0, x1, z0: 5, z1: 30, cx: CX[k] });
    island(x0, -32, x1, -5); N_ISL.push({ k, x0, x1, z0: -32, z1: -5, cx: CX[k] });
  }
  island(-150, 36, 150, 80); island(-150, -80, 150, -36);
  island(-150, -36, -132, 30); island(132, -36, 150, 30);
  island(-150, 30, -132, 36); island(132, 30, 150, 36);
  colorMesh(V, landList);
  // footpath along the north bank (brick), on every north island
  colorMesh(V, N_ISL.map(I => ({ s: [I.x1 - I.x0, 0.06, 1.7], p: [I.cx, 0.02, -7.6], c: 0xc79a7c })));

  // reeds along banks
  { const r = rng(9), L = [];
    const tuft = (x, z) => { for (let q = 0; q < 7; q++) { const h = 0.9 + r() * 1.1; L.push({ s: [0.05, h, 0.05], p: [x + (r() - 0.5) * 0.7, WY + h / 2, z + (r() - 0.5) * 0.5], rz: (r() - 0.5) * 0.4, rx: (r() - 0.5) * 0.4, c: r() < 0.5 ? 0x6f8f3a : 0x9aa957 }); } };
    for (const I of S_ISL.concat(N_ISL)) for (let x = I.x0 + 1; x < I.x1 - 1; x += 1.6) { if (r() < 0.45) tuft(x, I.z0 - 0.35); if (r() < 0.45) tuft(x, I.z1 + 0.35); }
    for (const I of S_ISL.concat(N_ISL)) for (let z = I.z0 + 1; z < I.z1 - 1; z += 1.6) { if (r() < 0.5) tuft(I.x0 - 0.35, z); if (r() < 0.5) tuft(I.x1 + 0.35, z); }
    colorMesh(V, L); }

  // per-island decor (trees, hedges, flower beds, garden fence, jetty), merged per island so it can pop in S9
  const decor = [];
  function islandDecor(I, south, seed) {
    const r = rng(seed), L = [], g = new THREE.Group(); V.add(g);
    const hz = south ? 17 : -20;
    const tree = (x, z, s) => { L.push({ s: [0.35 * s, 2.2 * s, 0.35 * s], p: [x, 1.1 * s, z], c: 0x6e5138 }); L.push({ geo: new THREE.IcosahedronGeometry(1, 0), s: [1.6 * s, 1.9 * s, 1.6 * s], p: [x, 2.9 * s, z], c: r() < 0.5 ? 0x4f8a3a : 0x67a04a }); };
    for (let q = 0; q < 4; q++) { const x = I.x0 + 1.5 + r() * (I.x1 - I.x0 - 3), z = south ? 24 + r() * 5 : -26 - r() * 5; tree(x, z, 1.1 + r() * 0.8); }
    tree(I.x0 + 2, south ? 9 : -12, 0.9 + r() * 0.4); if (r() < 0.6) tree(I.x1 - 2, south ? 10 : -11.5, 0.8 + r() * 0.4);
    // hedge along the waterfront
    const zf = south ? 6.2 : -9.6;
    L.push({ s: [I.x1 - I.x0 - 8, 0.8, 0.6], p: [I.cx - 3, 0.4, zf], c: 0x3f7a35 });
    // flower beds
    for (let q = 0; q < 24; q++) L.push({ s: [0.3, 0.3, 0.3], p: [I.cx - 7 + r() * 5, 0.15, (south ? 8.5 : -12) + r() * 2.5], c: [0xe8562a, 0xf2c14e, 0xd9437b, 0xffffff, 0x9b7fd1][q % 5] });
    // picket fence along one side
    for (let z = (south ? 8 : -30); z < (south ? 30 : -9); z += 0.8) L.push({ s: [0.08, 0.8, 0.08], p: [I.x1 - 0.6, 0.4, z], c: 0xf1ece0 });
    L.push({ s: [0.06, 0.06, south ? 22 : 21], p: [I.x1 - 0.6, 0.7, south ? 19 : -19.5], c: 0xf1ece0 });
    // jetty
    const jz = south ? I.z0 - 0.8 : I.z1 + 0.8;
    L.push({ s: [3.2, 0.12, 1.6], p: [I.cx - 4, -0.15, jz], c: 0x8a6440 });
    for (const dx of [-1.5, 1.5]) L.push({ s: [0.16, 1.2, 0.16], p: [I.cx - 4 + dx, -0.5, jz + (south ? -0.7 : 0.7)], c: 0x4a3322 });
    // garden path from jetty to door
    L.push({ s: [1.1, 0.04, Math.abs(hz - (south ? 5 : -5)) - 6.5], p: [I.cx - 1.5, 0.02, south ? 8.3 : -12], c: 0xc9b48a });
    colorMesh(g, L, vcMat({ flat: true })); g.userData.baseScale = g.scale.clone();
    decor.push({ g, I, south }); return g;
  }
  S_ISL.forEach((I, n) => islandDecor(I, true, 100 + n)); N_ISL.forEach((I, n) => islandDecor(I, false, 200 + n));
  // outer land: trees, meadow cows, a few farms
  { const r = rng(17), L = [];
    for (let q = 0; q < 160; q++) { const x = -148 + r() * 296, z = (r() < 0.5 ? 1 : -1) * (42 + r() * 36); const s = 1 + r() * 1.2;
      L.push({ s: [0.4 * s, 2.2 * s, 0.4 * s], p: [x, 1.1 * s, z], c: 0x6e5138 }); L.push({ geo: new THREE.IcosahedronGeometry(1, 0), s: [1.8 * s, 2.2 * s, 1.8 * s], p: [x, 3.1 * s, z], c: r() < 0.5 ? 0x4f8a3a : 0x5f9a45 }); }
    colorMesh(V, L, vcMat({ flat: true })); }
  for (let q = 0; q < 10; q++) { const c = cow(V, 1); c.position.set(-120 + q * 25 + (q % 3) * 4, 0, q % 2 ? 48 : -50); c.rotation.y = q * 1.3; }

  // farmhouses
  const houses = [];
  S_ISL.forEach((I, n) => { const h = farmhouse(V, thatch, { variant: n, d: 12 + (n % 3), roofH: 6 + (n % 2) }); h.position.set(I.cx + (n % 2 ? 1 : -1), 0, 17); h.rotation.y = Math.PI + (n % 3 - 1) * 0.04; houses.push({ h, n, south: true, I }); });
  N_ISL.forEach((I, n) => { const h = farmhouse(V, thatch, { variant: n + 1, d: 12 + ((n + 1) % 3), roofH: 6 + ((n + 1) % 2) }); h.position.set(I.cx + (n % 2 ? -1 : 1), 0, -20); h.rotation.y = (n % 3 - 1) * 0.04; houses.push({ h, n, south: false, I }); });
  [[-100, 55], [-40, 60], [30, 52], [95, 58], [-80, -55], [10, -60], [70, -52]].forEach(([x, z], n) => { const h = farmhouse(V, thatch, { variant: n }); h.position.set(x, 0, z); h.rotation.y = z > 0 ? Math.PI : 0; });
  const heroH = houses.find(h => h.south && h.n === HERO);

  // bridges: main canal (north path -> south islands) and path bridges over the side ditches
  const bMat = vcMat({ roughness: 0.8 });
  const mainBG = bridgeGeo(11, 2.0, 1.5), sideBG = bridgeGeo(5.6, 0.9, 1.3);
  const bridges = [];
  CX.forEach((x, k) => { const piv = new THREE.Group(); piv.position.set(x + 6, 0, -5.5); V.add(piv);
    const m = new THREE.Mesh(mainBG, bMat); m.castShadow = m.receiveShadow = true; m.position.z = 5.5; piv.add(m); bridges.push({ g: piv, main: true, x: x + 6, k }); });
  XD.forEach((x, k) => { if (k === 0 || k === 10) return; const g = new THREE.Group(); g.position.set(x, 0, -7.6); g.rotation.y = Math.PI / 2; V.add(g);
    const m = new THREE.Mesh(sideBG, bMat); m.castShadow = m.receiveShadow = true; g.add(m); g.userData.baseScale = g.scale.clone(); bridges.push({ g, main: false, x, k }); });
  // a few bridges over the back canals
  [[-78, 33], [0, 33], [78, 33], [-52, -34], [52, -34]].forEach(([x, z]) => { const g = new THREE.Group(); g.position.set(x, 0, z); V.add(g);
    const m = new THREE.Mesh(bridgeGeo(7, 1.2, 1.3), bMat); m.castShadow = true; g.add(m); g.userData.baseScale = g.scale.clone(); bridges.push({ g, main: false, x, k: 99 }); });
  const heroBridgeX = CX[HERO] + 6;
  const heroBridges = bridges.filter(b => b.main && Math.abs(b.x - heroBridgeX) < 30);

  // canal fills (S8): peat blocks over every canal that sink to open the "streets"
  const fills = [];
  { const fm = vcMat();
    const add = (x0, z0, x1, z1) => { const m = new THREE.Mesh(colorGeo([{ s: [x1 - x0, 2, z1 - z0], p: [0, -1, 0], c: PEAT }, { s: [x1 - x0 + 0.02, 0.1, z1 - z0 + 0.02], p: [0, -0.04, 0], c: 0x8aa858 }]), fm); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; V.add(m); fills.push({ m, x: (x0 + x1) / 2, z: (z0 + z1) / 2 }); };
    for (let k = 0; k < 12; k++) add(-132 + k * 22, -5, -110 + k * 22, 5);
    XD.forEach(x => { add(x - 2, 5, x + 2, 30); add(x - 2, -32, x + 2, -5); });
    for (let k = 0; k < 7; k++) { add(-132 + k * 37.7, 30, -132 + (k + 1) * 37.7, 36); add(-132 + k * 37.7, -36, -132 + (k + 1) * 37.7, -32); } }

  // ---------------- boats ----------------
  const pGeo = punterGeo(7, 0.85, 0.5), pMat = vcMat({ roughness: 0.8 }), wGeo = whisperGeo(5.5, 1.0);
  const shirts = [0x2f6b8f, 0xc0392b, 0x3a7d44, 0xe0a030, 0x6c4f9c, 0xf1ece0, 0x2c3e50];
  const polers = [];
  function person(parent, [x, y, z], c, s = 1) { const p = kit.person(parent, [x, y, z], s); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.7, 8), kit.mat(c)); m.position.y = 0.85; m.castShadow = true; p.add(m); return p; }
  function punter(parent, cargo = 'hay', seed = 0, withPoler = true) {
    const g = new THREE.Group(); parent.add(g);
    const m = new THREE.Mesh(pGeo, pMat); m.castShadow = m.receiveShadow = true; g.add(m);
    if (withPoler) { const p = person(g, [-2.7, 0.3, 0], shirts[seed % shirts.length]); const piv = new THREE.Group(); piv.position.set(0.1, 1.35, 0.25); p.add(piv);
      kit.rod(piv, [0, 0, 0], [-1.6, -3.6, 0.2], 0.035, 0x8a6a4a); kit.rod(piv, [0, 0, 0], [1.0, 2.2, -0.1], 0.035, 0x8a6a4a); polers.push({ piv, ph: seed * 1.3 }); }
    if (cargo === 'hay') colorMesh(g, [{ geo: new THREE.IcosahedronGeometry(1, 1), s: [2.4, 1.1, 0.95], p: [0.5, 0.85, 0], c: 0xd9b86a }, { geo: new THREE.IcosahedronGeometry(1, 0), s: [1.5, 0.8, 0.8], p: [1.6, 1.2, 0.1], c: 0xe6c97a }], vcMat({ flat: true }));
    if (cargo === 'peat') { const L = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) for (let l = 0; l < 2; l++) L.push({ s: [0.55, 0.28, 0.4], p: [-0.6 + i * 0.6, 0.5 + l * 0.3, -0.25 + j * 0.5], c: l ? 0x4a3322 : 0x3a281a }); colorMesh(g, L); }
    if (cargo === 'cow') { const c = cow(g, 0.95); c.position.set(0.4, 0.3, 0); g.userData.cow = c; }
    if (cargo === 'folk') for (let i = 0; i < 2; i++) person(g, [0.2 + i * 1.4, 0.2, 0], shirts[(seed + i + 2) % shirts.length], 0.8);
    return g;
  }
  function whisper(parent, seed) { const g = new THREE.Group(); parent.add(g); const m = new THREE.Mesh(wGeo, pMat); m.castShadow = true; g.add(m);
    for (let i = 0; i < 4; i++) person(g, [-1.4 + i * 0.95, 0.15, (i % 2 ? 0.3 : -0.3)], shirts[(seed + i) % shirts.length], 0.72); return g; }
  // generic traffic on the main canal
  const traffic = [];
  [['hay', 1, -2.6, 1.6], ['peat', -1, 2.6, 1.9], ['folk', 1, -2.6, 1.4], ['cow', -1, 2.6, 1.7], ['hay', -1, 2.6, 2.1], ['folk', 1, -2.6, 1.8], ['peat', 1, -2.6, 1.5], ['hay', -1, 2.6, 1.6]].forEach(([c, dirn, z, v], n) => {
    const g = punter(V, c, n + 3); traffic.push({ g, dirn, z, v, x0: -130 + n * 37 + (n % 2) * 9 }); });
  const whispers = [0, 1, 2, 3, 4].map(n => ({ g: whisper(V, n), dirn: n % 2 ? -1 : 1, z: n % 2 ? 1.1 : -1.1, v: 1.5 + (n % 3) * 0.25, x0: [-40, 10, -18, 30, -60][n] }));
  const wrapX = x => ((x + 135) % 270 + 270) % 270 - 135;
  // moored punters at the jetties (pop in S9)
  const moored = decor.map(({ I, south }, n) => { const g = punter(V, n % 3 === 0 ? 'hay' : n % 3 === 1 ? 'peat' : 'none', n, false); g.position.set(I.cx - 4, WY + 0.15, south ? I.z0 - 1.6 : I.z1 + 1.6); g.rotation.y = (n % 2) * Math.PI; return { g, south }; });
  // hero boats
  const hayBoat = punter(V, 'hay', 11), cowBoat = punter(V, 'cow', 12);
  const heroMoor = punter(V, 'none', 5, false); heroMoor.position.set(CX[HERO] - 4, WY + 0.15, 3.4); heroMoor.rotation.y = Math.PI;
  const bales = []; for (let i = 0; i < 4; i++) { const b = kit.box(V, [0.9, 0.5, 0.55], 0xd9b86a, [0, 0, 0], { center: true }); bales.push(b); }
  // walkers on the path (follow bridge arches over the ditches)
  const walkers = [0, 1, 2, 3, 4, 5].map(n => ({ p: person(V, [0, 0, 0], shirts[n % shirts.length]), x0: -120 + n * 42, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.2), z: -7.6 + (n % 2 ? 0.35 : -0.35) }));
  // parking at the village edge + car that has to stop (S13)
  const park = new THREE.Group(); V.add(park);
  kit.box(park, [44, 0.05, 30], 0x8d8f91, [-178, 0.0, -50]); kit.box(park, [130, 0.05, 6], 0x7b7d80, [-245, 0.0, -42]);
  for (let i = 0; i < 6; i++) kit.car(park, [-192 + i * 5.2, 0.05, -60], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1][i], Math.PI / 2);
  const movingCar = kit.car(park, [-260, 0.05, -42], 0xe86a5c, 0);
  kit.box(park, [0.3, 1.1, 0.3], 0x333333, [-157, 0, -45]);
  const barrier = new THREE.Group(); barrier.position.set(-157, 1.0, -45); park.add(barrier);
  colorMesh(barrier, [0, 1, 2, 3, 4, 5].map(i => ({ s: [0.16, 0.16, 1.0], p: [0, 0, 0.5 + i], c: i % 2 ? 0xffffff : 0xd8402f })));
  // no-entry sign (red disc, white bar)
  { const g = new THREE.Group(); g.position.set(-157, 0, -39); park.add(g); kit.box(g, [0.1, 2.2, 0.1], 0x777777, [0, 0, 0]);
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 20), kit.mat(0xd8402f)); d.rotation.z = Math.PI / 2; d.position.y = 2.5; g.add(d); kit.box(g, [0.08, 0.18, 0.75], 0xffffff, [0.03, 2.41, 0]); }

  // ---------------- Gus + clog (S14) and finale ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const clog = new THREE.Group(); V.add(clog); { const m = new THREE.Mesh(clogGeo(), vcMat({ roughness: 0.6 })); m.castShadow = true; m.scale.setScalar(1.25); clog.add(m); }
  const feather = new THREE.Group(); clog.add(feather);
  colorMesh(feather, [{ s: [0.08, 1.6, 0.05], p: [0, -0.4, 0], c: 0x8a6a4a }, { geo: new THREE.SphereGeometry(0.5, 8, 6), s: [0.45, 0.7, 0.08], p: [0, -1.1, 0], c: 0xf4f1ea }]);
  const gusBubble = kit.bubble(scene, 'Show-off.', [0, 0, 0], 0.9); gusBubble.visible = false;
  const nextBubble = kit.bubble(scene, 'Next?', [0, 0, 0], 1.0); nextBubble.visible = false;
  const G0 = 52, gx = t => G0 + 0.55 * (t - T0(14));

  // goat horns dig (S16)
  const DIG = V3(-20.5, 0, -16);
  const dig = new THREE.Group(); dig.position.copy(DIG); V.add(dig);
  colorMesh(dig, [{ s: [1.8, 0.06, 1.4], p: [0, 0.02, 0], c: 0x3a281a }]);
  const clump = colorMesh(dig, [{ geo: new THREE.IcosahedronGeometry(0.5, 0), s: [1, 0.6, 0.9], p: [0, 0, 0], c: 0x3a281a }], vcMat({ flat: true }));
  const horns = new THREE.Group(); dig.add(horns);
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.075, 6, 14, Math.PI * 0.75), kit.mat(0xe8dcc0)); h.position.set(s * 0.22, 0, 0); h.rotation.set(0, s * 0.35 + Math.PI / 2, 0); h.castShadow = true; h.scale.setScalar(1.6); horns.add(h); }
  const digger = person(V, [DIG.x + 0.3, 0, DIG.z - 1.5], 0x2f6b8f); digger.rotation.y = 2.6;
  const spade = new THREE.Group(); spade.position.set(-0.35, 1.2, 0.35); digger.add(spade);
  kit.rod(spade, [0, 0, 0], [0, -1.3, 0.25], 0.04, 0x8a6a4a); kit.box(spade, [0.35, 0.45, 0.05], 0x8e959c, [0, -1.55, 0.3], { center: true });

  // ================================ BOG (S1-S3) ================================
  const BG = new THREE.Group(); BG.position.copy(B); scene.add(BG);
  { const r = rng(41), L = [{ s: [160, 0.06, 120], p: [0, 0.03, 0], c: 0x6b7a3f }];
    for (let q = 0; q < 160; q++) L.push({ s: [2 + r() * 8, 0.04, 1.5 + r() * 6], p: [-70 + r() * 140, 0.07, -50 + r() * 100], ry: r() * 3, c: r() < 0.4 ? 0x4a3a26 : r() < 0.7 ? 0x7d8c4a : 0x8a6f4f });
    for (let q = 0; q < 50; q++) L.push({ s: [1.5 + r() * 4, 0.03, 1 + r() * 3], p: [-70 + r() * 140, 0.09, -50 + r() * 100], c: 0x3e5a55 });
    for (let q = 0; q < 1400; q++) { const x = -60 + r() * 120, z = -45 + r() * 90; if (Math.abs(z) < 2.5) continue; const h = 0.5 + r() * 1.1; L.push({ s: [0.05, h, 0.05], p: [x, h / 2, z], rz: (r() - 0.5) * 0.5, rx: (r() - 0.5) * 0.4, c: r() < 0.5 ? 0x8a9a4a : 0xb0a060 }); }
    for (let q = 0; q < 220; q++) L.push({ geo: new THREE.IcosahedronGeometry(0.5, 0), s: [1, 0.5, 1], p: [-60 + r() * 120, 0.15, -45 + r() * 90], c: r() < 0.5 ? 0x7a5a6a : 0x5f6b3a });
    colorMesh(BG, L, vcMat({ flat: true })); }
  const road = kit.box(BG, [1, 0.08, 3.2], 0x7a5a3a, [0, 0.06, 0]);
  const ROAD0 = -45, ROAD1 = 30;
  const bogHouses = [0, 1, 2, 3, 4].map(n => { const h = farmhouse(BG, thatch, { w: 6, d: 9, roofH: 4.5, variant: n }); h.position.set(-34 + n * 14, 0, -9); h.userData.baseScale = h.scale.clone(); return h; });
  const cartG = new THREE.Group(); BG.add(cartG); const theCart = cart(cartG); const theHorse = horse(cartG); theHorse.position.x = 4.3;
  const farmer = person(BG, [0, 0, 2.2], 0x3a7d44);
  const bubbles = []; for (let i = 0; i < 10; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), kit.mat(0x4a3a26, { roughness: 0.3 })); BG.add(b); bubbles.push(b); }
  const mud = kit.box(BG, [8, 0.04, 4.5], 0x2e2418, [0, 0.1, 0]);
  // hearth (S3)
  const HE = V3(8, 0, 10), PB0x = 5.4, PB0z = 12.2;
  colorMesh(BG, [...Array(10)].map((_, i) => ({ geo: new THREE.IcosahedronGeometry(0.35, 0), s: [1, 0.7, 1], p: [HE.x + Math.cos(i / 10 * 6.28) * 1.0, 0.2, HE.z + Math.sin(i / 10 * 6.28) * 1.0], c: 0x8a8a84 })), vcMat({ flat: true }));
  kit.rod(BG, [HE.x - 1.2, 0, HE.z - 0.8], [HE.x, 2.4, HE.z], 0.05, 0x5a3b26); kit.rod(BG, [HE.x + 1.2, 0, HE.z - 0.8], [HE.x, 2.4, HE.z], 0.05, 0x5a3b26); kit.rod(BG, [HE.x, 0, HE.z + 1.3], [HE.x, 2.4, HE.z], 0.05, 0x5a3b26);
  { const r = rng(43), L = [];
    for (let q = 0; q < 900; q++) { const a = r() * 6.28, d = 2.2 + Math.pow(r(), 0.7) * 14, x = HE.x - 3 + Math.cos(a) * d, z = HE.z + 3 + Math.sin(a) * d * 0.7; if (Math.hypot(x - PB0x, z - PB0z) < 1.2) continue;
      const k = r(); if (k < 0.55) { const h = 0.3 + r() * 0.8; L.push({ s: [0.05, h, 0.05], p: [x, h / 2, z], rz: (r() - 0.5) * 0.6, rx: (r() - 0.5) * 0.5, c: r() < 0.5 ? 0x8a9a4a : 0xb7a862 }); }
      else if (k < 0.85) L.push({ geo: new THREE.IcosahedronGeometry(0.3, 0), s: [1, 0.55, 1], p: [x, 0.1, z], c: r() < 0.5 ? 0x8a5a7a : 0x6f7f3a });
      else L.push({ s: [0.5, 0.25, 0.35], p: [x, 0.13, z], ry: r() * 3, c: 0x3a281a }); }
    colorMesh(BG, L, vcMat({ flat: true })); }
  const kettle = kit.box(BG, [0.6, 0.5, 0.6], 0x333333, [HE.x, 1.3, HE.z]);
  const flames = [0, 1, 2, 3, 4].map(i => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 6), kit.mat(i % 2 ? 0xffb43c : 0xff6a2a, { emissive: i % 2 ? 0xffa020 : 0xff4a10, emissiveIntensity: 1.2, unique: true })); m.position.set(HE.x + Math.cos(i * 1.3) * 0.35, 0.5, HE.z + Math.sin(i * 1.3) * 0.35); BG.add(m); return m; });
  const peatBlockMat = kit.mat(0x2e2014, { unique: true });
  const peatBlock = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.35, 0.45), peatBlockMat); peatBlock.castShadow = true; BG.add(peatBlock);
  const PB0 = V3(5.4, 0, 12.2);

  // ================================ PEAT FIELD (S4-S7) ================================
  const FG = new THREE.Group(); FG.position.copy(F); scene.add(FG);
  const NS = 9, SEG = 7, ZL = -30, LEN = FZ - ZL, SL = LEN / SEG;
  const stripX = i => -20 + 5 * i, pitX = j => -17.5 + 5 * j;
  colorMesh(FG, [{ s: [42, 5, LEN], p: [0, -3.5, (FZ + ZL) / 2], c: 0xd9c08a },
    // sand grains in the section
    ...[...Array(160)].map((_, q) => ({ s: [0.25, 0.12, 0.05], p: [-20.5 + ((q * 37) % 41), -1.3 - ((q * 13) % 17) / 10, FZ + 0.02], c: q % 2 ? 0xc2a56e : 0xe8d4a2 })),
    { s: [42, 3, 22], p: [0, -4.5, FZ + 11], c: 0xcdb27c }, { s: [1, 3, 22], p: [-21.5, -1.5, FZ + 11], c: 0x6b5236 }, { s: [1, 3, 22], p: [21.5, -1.5, FZ + 11], c: 0x6b5236 },
    { s: [42, 1, 1], p: [0, -0.5, ZL - 0.5], c: 0x3a281a },
    ...[...Array(420)].map((_, q) => { const x = -20 + ((q * 53) % 400) / 10, z = FZ + 0.5 + ((q * 31) % 210) / 10, k = q % 4;
      return k === 0 ? { geo: new THREE.IcosahedronGeometry(0.25, 0), s: [1, 0.6, 1], p: [x, -2.95, z], c: 0x9a8a72 } : k === 1 ? { s: [0.06, 0.5, 0.06], p: [x, -2.75, z], rz: (q % 7 - 3) * 0.1, c: 0x7f9a4a } : { s: [1.2, 0.05, 0.25], p: [x, -2.98, z], ry: 0.2, c: k === 2 ? 0xbfa36c : 0xe3cd98 }; })]);
  const stripSegs = [];
  { const r = rng(55);
    for (let i = 0; i < NS; i++) for (let s = 0; s < SEG; s++) {
      const z = ZL + (s + 0.5) * SL;
      const L = [{ s: [2, 1, SL - 0.02], p: [0, -0.5, 0], c: 0x3a281a }, { s: [2.02, 0.08, SL], p: [0, -0.04, 0], c: 0x6e7a3a }];
      for (let q = 0; q < 6; q++) L.push({ s: [0.3, 0.06, 0.25], p: [-0.8 + r() * 1.6, -0.3 - r() * 0.6, SL / 2 - 0.0], c: 0x4a3626 });
      const m = colorMesh(FG, L); m.position.set(stripX(i), 0, z); stripSegs.push({ m, i, s, d: r() });
    } }
  const pitSegs = [];
  for (let j = 0; j < NS - 1; j++) for (let s = 0; s < SEG; s++) {
    const m = colorMesh(FG, [{ s: [3, 1, SL - 0.02], p: [0, -0.5, 0], c: 0x33241a }, { s: [3.02, 0.08, SL], p: [0, -0.04, 0], c: 0x6e7a3a }]);
    m.position.set(pitX(j), 0, ZL + (s + 0.5) * SL); pitSegs.push({ m, j, s });
  }
  const tDig = s => T0(4) + 0.25 + (SEG - 1 - s) * 0.38;     // front segment first
  // peat stacks on the strips (pop as the neighbouring pit is dug)
  const stacks = [];
  for (let i = 1; i < NS - 1; i++) for (let s = 0; s < SEG; s++) {
    const L = []; for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) L.push({ s: [0.5, 0.25, 0.35], p: [-0.3 + b * 0.6, 0.13 + a * 0.26, -0.6 + a * 0.05], ry: a * 0.6, c: a % 2 ? 0x4a3322 : 0x5a3e28 });
    for (let a = 0; a < 2; a++) L.push({ s: [0.5, 0.25, 0.35], p: [-0.3 + a * 0.6, 0.13, 0.9], c: 0x4a3322 });
    const m = colorMesh(FG, L); m.position.set(stripX(i), 0, ZL + (s + 0.5) * SL); m.userData.baseScale = m.scale.clone(); stacks.push({ m, i, s });
  }
  const fieldDiggers = [2, 4, 6].map((i, n) => { const p = person(FG, [stripX(i) - 0.5, 0, FZ - 3 - n * 2], [0x2f6b8f, 0xc0392b, 0x3a7d44][n]); p.rotation.y = Math.PI / 2;
    const sp = new THREE.Group(); sp.position.set(0.3, 1.2, 0.3); p.add(sp); kit.rod(sp, [0, 0, 0], [0, -1.3, 0.3], 0.04, 0x8a6a4a); kit.box(sp, [0.3, 0.4, 0.05], 0x8e959c, [0, -1.5, 0.35], { center: true }); return { p, sp, n }; });
  const flyers = [...Array(10)].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.35), kit.mat(0x3a281a)); m.castShadow = true; FG.add(m); return m; });
  // flood water in the pits (S5-S6), translucent so the section reads
  const pitWaterMat = new THREE.MeshStandardMaterial({ color: 0x3f8fae, transparent: true, opacity: 0.55, roughness: 0.25, depthWrite: false });
  const pitWater = [...Array(NS - 1)].map((_, j) => { const m = new THREE.Mesh(new THREE.BoxGeometry(2.98, 1, LEN), pitWaterMat); m.position.set(pitX(j), -1, (FZ + ZL) / 2); m.renderOrder = 2; FG.add(m); return m; });
  // storm lake (S7)
  const lakeGeo = new THREE.PlaneGeometry(42, LEN, 60, 70); lakeGeo.rotateX(-Math.PI / 2);
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x5f8f9a, roughness: 0.3, flatShading: true, transparent: true, opacity: 0.92 });
  const lake = new THREE.Mesh(lakeGeo, lakeMat); lake.position.set(0, -0.15, (FZ + ZL) / 2); FG.add(lake);
  const lakeP = lakeGeo.attributes.position, lakeX = Float32Array.from({ length: lakeP.count }, (_, i) => lakeP.getX(i)), lakeZ = Float32Array.from({ length: lakeP.count }, (_, i) => lakeP.getZ(i));
  const frontWater = new THREE.Mesh(new THREE.BoxGeometry(41.9, 0.85, 0.05), pitWaterMat); frontWater.position.set(0, -0.575, FZ - 0.01); frontWater.renderOrder = 2; FG.add(frontWater);
  const caps = [...Array(40)].map((_, q) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.25), kit.mat(0xeef6f6)); FG.add(m); return { m, x: -19 + (q * 7.3) % 38, z: ZL + 2 + (q * 11.7) % (LEN - 4), ph: q * 0.7 }; });
  const scaleMan = person(FG, [pitX(4), -1, FZ - 1.6], 0xe0a030);
  const dimRod = kit.rod(FG, [pitX(4) + 2.0, -1, FZ + 0.15], [pitX(4) + 2.0, 0, FZ + 0.15], 0.05, 0xffffff);
  const ticks = [-1, 0].map(y => kit.box(FG, [0.6, 0.06, 0.06], 0xffffff, [pitX(4) + 2.0, y, FZ + 0.15], { center: true }));
  // rain streaks around the camera (S7)
  const rainMat = new THREE.MeshBasicMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.55 });
  const rain = [...Array(140)].map((_, q) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.9, 0.025), rainMat); m.rotation.z = 0.25; scene.add(m); return { m, x: ((q * 53) % 100) / 100 * 16 - 8, z: 2 + ((q * 29) % 100) / 100 * 12, ph: (q * 0.137) % 1, v: 1.6 + (q % 5) * 0.2 }; });

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, t0, t1, sx, sy, frac, opts) => { const s = kit.label(scene, text, [0, 0, 0], 1, opts); s.visible = false; hud.push({ spr: s, t0, t1, sx, sy, frac }); return s; };
  const w1 = at(/met/i, T0(6), T0(6) + 1.0), w1776 = at(/17|seventeen/i, T0(7), T0(7) + 2.4), wHund = at(/hundred/i, T0(13), T0(13) + 1.8);
  const wOver = at(/overtake/i, T0(14), T0(14) + 3.0), wHorns = at(/horns/i, T0(16), T0(16) + 1.8), wNamed = at(/named/i, T0(16), T0(16) + 2.6);
  H('NO STREETS', 0.5, T0(1), 0, 1.067, 0.089, { color: '#ffffff' });
  H('SOFT PEAT', T0(2) + 0.6, T1(2), 0, 1.067, 0.089, { color: '#ffd166' });
  H('PEAT = FUEL', T0(3) + 1.0, T1(3), 0, 1.067, 0.089, { color: '#ffb43c' });
  H('≈ 1 m', w1, T1(6), 0, 1.067, 0.1, { color: '#ffd166' });
  H('1776', w1776, T1(7), 0, 1.067, 0.11, { color: '#ffd166' });
  H('PUNTER', T0(9) + 1.6, T1(9), 0, 1.067, 0.089, { color: '#ffffff' });
  const cnt = liveLabel(scene, [0, 0, 0], 1, { maxChars: 12, color: '#ffd166' }); cnt.visible = false; hud.push({ spr: cnt, t0: wHund - 0.3, t1: T1(13), sx: 0, sy: 1.067, frac: 0.1 });
  H('BRIDGES', wHund + 0.2, T1(13), 0, 0.66, 0.059);
  H('GEYTENHOREN', wHorns, T1(16), 0, 1.067, 0.08, { color: '#ffd166' });
  H('"goat horn"', wNamed, T1(16), 0, 0.676, 0.059);
  H('GIETHOORN', T0(17) + 0.3, T0(18), 0, 1.1, 0.107, { color: '#ffffff' });
  H('NETHERLANDS', T0(17) + 0.7, T0(18), 0, 0.676, 0.059, { color: '#ffe2b8' });

  // ================================ UPDATE ================================
  const tHouse = h => T0(9) + 0.2 + (h.I.cx + 130) / 260 * 2.4 + (h.south ? 0 : 0.25);
  const tFill = f => T0(8) + 0.5 + (f.x + 140) / 280 * 2.6 + Math.abs(f.z) / 36 * 0.4;
  const tBridge = b => b.main && heroBridges.includes(b) ? at(/arched/i, T0(12), T0(12) + 1.6) + heroBridges.indexOf(b) * 0.35 : T0(13) + 0.3 + (b.x + 130) / 260 * 2.6;
  const vVillage = t => t < T0(1) || t >= T0(8);
  on(t => {
    const inV = vVillage(t), hookT = t < T0(1);
    V.visible = inV; BG.visible = t >= T0(1) && t < T0(4); FG.visible = t >= T0(4) && t < T0(8);
    setGolden(prog(t, T0(15), 2.5));
    rip.offset.set(t * 0.012, t * 0.02);

    // ----- village staging -----
    if (inV) {
      fills.forEach(f => { if (hookT || t >= tFill(f) + 0.8) { f.m.visible = false; return; } f.m.visible = true; f.m.position.y = -1.7 * prog(t, tFill(f), 0.8, ease.in); });
      houses.forEach(h => { if (h === heroH) return; const t0 = tHouse(h); const vis = hookT || t >= t0; h.h.visible = vis; if (!vis) return;
        h.h.position.y = hookT ? 0 : 14 * (1 - prog(t, t0, 0.55, ease.in)); });
      decor.forEach(d => { const t0 = tHouse({ I: d.I, south: d.south }) + 0.3; if (hookT) kit.popScale(d.g, 1); else pop(d.g, t, t0, 0.5); });
      // hero farm grows tall (S11)
      { const g = heroH.h, w = g.userData.walls, r = g.userData.roof; const vis = hookT || t >= T0(11); g.visible = vis;
        if (vis) { const k = hookT ? 1 : prog(t, T0(11) + 0.3, 1.2, ease.out); w.scale.y = lerp(0.35, 1, k); const kr = hookT ? 1 : prog(t, T0(11) + 0.9, 0.7, ease.in); r.position.y = 2.6 * w.scale.y + (1 - kr) * 14; } }
      moored.forEach((m, n) => { const t0 = tHouse({ I: decor[n].I, south: decor[n].south }) + 0.4; m.g.visible = hookT || t >= t0; m.g.position.y = WY + 0.15 + Math.sin(t * 1.7 + n) * 0.04; });
      heroMoor.visible = hookT || t >= T0(11); heroMoor.position.y = WY + 0.15 + Math.sin(t * 1.5) * 0.04;
      // hay bales fly from the moored punter into the hay door
      bales.forEach((b, i) => { const t0 = T0(11) + 1.9 + i * 0.42, k = clamp((t - t0) / 0.6); b.visible = t >= T0(11) && t < T1(11) + 0.1 && k < 1;
        const A = V3(CX[HERO] - 4 + (i - 1.5) * 0.6, WY + 0.8, 3.4), Bp = V3(heroH.h.position.x, 4.5, heroH.h.position.z - 6.4);
        b.position.lerpVectors(A, Bp, k); b.position.y += Math.sin(k * Math.PI) * 3; b.rotation.set(k * 4, k * 2, 0); if (t < t0) b.position.copy(A); });
      bridges.forEach(b => { const t0 = tBridge(b); const vis = hookT || t >= t0; b.g.visible = vis; if (!vis) return;
        if (hookT) { b.g.rotation.x = 0; if (!b.main) kit.popScale(b.g, 1); else b.g.scale.set(1, 1, 1); return; }
        if (b.main && heroBridges.includes(b)) b.g.rotation.x = -Math.PI / 2 * (1 - prog(t, t0, 0.75, ease.out));
        else if (b.main) { b.g.rotation.x = 0; const k = prog(t, t0, 0.45, ease.back); b.g.scale.set(1, Math.max(0.001, k), Math.max(0.001, k)); }
        else pop(b.g, t, t0, 0.45); });
      // traffic
      const showTraffic = hookT || (t >= T0(12) && t < T0(14));
      traffic.forEach(b => { b.g.visible = showTraffic; const x = wrapX(b.x0 + b.dirn * b.v * t); b.g.position.set(x, WY + 0.15 + Math.sin(t * 2 + b.x0) * 0.03, b.z); b.g.rotation.y = b.dirn > 0 ? 0 : Math.PI; });
      whispers.forEach(b => { b.g.visible = t >= T0(15) && !(t >= T0(18) && Math.abs(wrapX(b.x0 + b.dirn * b.v * (t - T0(15))) - 12) < 6); const x = wrapX(b.x0 + b.dirn * b.v * (t - T0(15))); b.g.position.set(x, WY + 0.2 + Math.sin(t * 2 + b.x0) * 0.03, b.z); b.g.rotation.y = b.dirn > 0 ? 0 : Math.PI; });
      polers.forEach(p => { p.piv.rotation.z = Math.sin(t * 1.6 + p.ph) * 0.35; });
      // hero boats
      hayBoat.visible = t >= T0(10) && t < T0(13); cowBoat.visible = (t >= T0(10) && t < T0(11)) || (t >= T0(14) && t < T0(15));
      if (t < T0(11)) { const x = -46 + 2.4 * (t - T0(10)); hayBoat.position.set(x, WY + 0.15, -1.2); cowBoat.position.set(x + 11, WY + 0.15, -1.2); }
      else { hayBoat.position.set(8 + 2.5 * (t - T0(12)), WY + 0.15, 0.8); }
      if (t >= T0(14)) cowBoat.position.set(G0 - 13 + 4.6 * (t - T0(14)), WY + 0.15, -1.7);
      cowBoat.rotation.y = 0; hayBoat.rotation.y = 0; hayBoat.position.y += Math.sin(t * 2) * 0.03; cowBoat.position.y += Math.sin(t * 2.3) * 0.03;
      { const c = cowBoat.userData.cow; c.rotation.y = Math.sin(t * 0.8) * 0.15; c.children[0].rotation.z = Math.sin(t * 1.3) * 0.03; }
      walkers.forEach(w => { const x = wrapX(w.x0 + w.v * t); let y = 0; XD.forEach(xd => { if (Math.abs(x - xd) < 2.8) y = bridgeY(x - xd, 5.6, 0.9); });
        w.p.position.set(x, y + Math.abs(Math.sin(t * 7 + w.x0)) * 0.06, w.z); w.p.rotation.y = w.v > 0 ? 0 : Math.PI; w.p.visible = hookT || t >= T0(9) + 2; });
      // car comes in and stops at the barrier
      { const k = prog(t, T0(13) + 0.2, 2.6, ease.out); movingCar.position.x = lerp(-262, -165, k); movingCar.visible = t >= T0(13) && t < T0(14); }
      // Gus in the clog (S14)
      clog.visible = t >= T0(14) && t < T0(15); feather.visible = clog.visible;
      if (clog.visible) { const x = gx(t); clog.position.set(x, WY + 0.05 + Math.sin(t * 3) * 0.04, 1.2); clog.rotation.set(Math.sin(t * 2.2) * 0.05, 0, Math.sin(t * 2.7) * 0.04);
        feather.position.set(-0.3, 1.25, 0.65); feather.rotation.set(0, 0, Math.sin(t * 6.5) * 0.7 * (t < wOver + 0.3 ? 1 : 0.1)); }
      // dig (S16)
      dig.visible = digger.visible = t >= T0(16) && t < T0(17) + 1.5;
      if (dig.visible) { const k = prog(t, T0(16) + 0.4, 0.5, ease.out), kh = prog(t, wHorns - 0.35, 0.7, ease.back);
        spade.rotation.x = -0.6 + Math.sin(clamp((t - T0(16)) / 1.1) * Math.PI * 2) * 0.5;
        clump.position.set(0.9 * k, 0.2 + 0.5 * Math.sin(k * Math.PI), 0.2 * k); clump.rotation.z = k * 2;
        horns.position.y = lerp(-0.4, 0.55, kh) + Math.sin(t * 3) * 0.05; horns.rotation.y = t * 0.8; horns.scale.setScalar(Math.max(0.001, kh)); }
    }

    // ----- bog (S1-S3) -----
    if (BG.visible) {
      const kr = prog(t, T0(1) + 0.1, 1.4, ease.out), len = lerp(0.01, ROAD1 - ROAD0, kr);
      road.scale.x = len; road.position.x = ROAD0 + len / 2;
      bogHouses.forEach((h, n) => pop(h, t, T0(1) + 0.4 + n * 0.32, 0.5));
      // cart rolls in, then sinks
      const xr = t < T0(2) ? lerp(-30, -9, prog(t, T0(1), D(1), ease.linear)) : -9 + 2.2 * (1 - Math.exp(-(t - T0(2)) * 0.9));
      const sink = prog(t, T0(2) + 0.6, 2.4, ease.out);
      cartG.position.set(xr, -0.65 * sink, 0); cartG.rotation.z = -0.08 * sink; cartG.rotation.x = 0.05 * sink;
      theCart.userData.wheels.forEach(w => { w.rotation.z = -xr / 0.8; });
      theHorse.userData.legs.forEach((l, n) => { l.rotation.z = Math.sin(t * (t < T0(2) ? 9 : 14) + n * 1.6) * (t < T0(2) ? 0.45 : 0.7); });
      theHorse.position.y = 0.25 * sink + Math.abs(Math.sin(t * 9)) * 0.06; theHorse.rotation.z = 0.12 * sink + Math.sin(t * 7) * 0.04 * sink;
      farmer.position.set(xr - 1.5 + (t > T0(2) + 1 ? Math.sin(t * 5) * 0.3 : 0), Math.abs(Math.sin(t * 8)) * 0.07, 2.4); farmer.rotation.y = t > T0(2) + 1 ? -1.2 + Math.sin(t * 4) * 0.4 : 0;
      mud.position.x = -7; mud.visible = t >= T0(2); mud.scale.x = 0.3 + 0.7 * sink;
      bubbles.forEach((b, i) => { const ph = ((t * 0.9 + i * 0.37) % 1); b.visible = t > T0(2) + 0.8 && t < T0(3); b.position.set(-7 + Math.cos(i * 2.4) * 2.2, 0.1 + ph * 0.25, Math.sin(i * 2.4) * 1.4); b.scale.setScalar(0.4 + ph * 1.6); });
      // peat block: rises, dries pale, flies into the hearth
      { const k1 = prog(t, T0(3) + 0.15, 0.8, ease.out), kd = prog(t, T0(3) + 0.8, 1.0), k2 = prog(t, T0(3) + 1.9, 0.8, ease.inOut);
        peatBlock.visible = t >= T0(3) && k2 < 1;
        peatBlockMat.color.setHex(0x2e2014).lerp(new THREE.Color(0x9c7a52), kd);
        const p = V3(PB0.x, lerp(-0.2, 1.4, k1) + Math.sin(t * 3) * 0.06, PB0.z);
        peatBlock.position.lerpVectors(p, V3(HE.x, 0.4, HE.z), k2); peatBlock.position.y += Math.sin(k2 * Math.PI) * 1.8; peatBlock.rotation.set(k1 * 0.6 + k2 * 3, t * 0.7, 0);
        const fire = t < T0(3) ? 0.25 : 0.25 + 0.95 * prog(t, T0(3) + 2.6, 0.5, ease.back);
        flames.forEach((f, i) => { const fl = 0.75 + 0.35 * Math.sin(t * 17 + i * 2.1) + 0.15 * Math.sin(t * 29 + i); f.scale.set(fire * (0.8 + 0.2 * Math.sin(t * 11 + i)), fire * fl * (1.2 + i * 0.12), fire); f.position.y = 0.5 * fire * fl + 0.1; });
        kettle.position.y = 1.3 + (t > T0(3) + 2.8 ? Math.abs(Math.sin(t * 20)) * 0.06 : 0); }
    }

    // ----- field (S4-S7) -----
    if (FG.visible) {
      pitSegs.forEach(p => { const k = prog(t, tDig(p.s), 0.35, ease.in); p.m.visible = k < 1; p.m.position.y = -0.98 * k; });
      stacks.forEach(s => { pop(s.m, t, tDig(s.s) + 0.25, 0.4); const sg = stripSegs[s.i * SEG + s.s].m; s.m.position.y = sg.position.y; s.m.rotation.z = sg.rotation.z; });
      fieldDiggers.forEach(d => { d.sp.rotation.x = -0.3 + Math.sin(t * 7 + d.n * 2) * 0.6; d.p.position.y = t > T0(5) ? -1 : 0; d.p.visible = t < T0(5); });
      flyers.forEach((f, q) => { const per = 0.7, ph = (t - T0(4)) / per + q * 0.31, k = ph % 1, lane = Math.floor(ph) + q;
        f.visible = t > T0(4) + 0.2 && t < T1(4) - 0.1; const j = (lane * 3) % (NS - 1), z = FZ - 2 - ((lane * 5) % 12);
        const a = V3(pitX(j), -0.6, z), b = V3(pitX(j) + 2.5 * (lane % 2 ? 1 : -1), 0.6, z + 0.5);
        f.position.lerpVectors(a, b, k); f.position.y += Math.sin(k * Math.PI) * 2.2; f.rotation.set(k * 5, k * 3, 0); });
      pitWater.forEach((m, j) => { const k = prog(t, T0(5) + 0.4 + j * 0.16, 1.3, ease.out); m.visible = t >= T0(5) && t < T0(7) + 1.2 && k > 0.01; m.scale.y = Math.max(0.01, 0.85 * k); m.position.y = -1 + 0.85 * k / 2 + (t > T0(5) + 2 ? Math.sin(t * 2 + j) * 0.01 : 0); });
      const storm = t >= T0(7);
      lake.visible = storm; frontWater.visible = storm;
      if (storm) { const A = 0.06 + 0.12 * prog(t, T0(7), 1.5); for (let i = 0; i < lakeP.count; i++) { const x = lakeX[i], z = lakeZ[i]; lakeP.setY(i, A * (Math.sin(0.7 * x + 0.4 * z - 3.2 * t) + 0.6 * Math.sin(0.35 * x - 0.9 * z - 4.1 * t + 1) + 0.4 * Math.sin(1.3 * x + 0.7 * z - 5.3 * t))); } lakeP.needsUpdate = true; lakeGeo.computeVertexNormals(); }
      stripSegs.forEach(s => { const t0 = T0(7) + 0.9 + s.d * (D(7) - 1.4), k = storm ? prog(t, t0, 0.9, ease.in) : 0; s.m.position.y = -0.85 * k + (k > 0 && k < 1 ? Math.sin(t * 30 + s.d * 9) * 0.03 : 0); s.m.rotation.z = k * (s.d - 0.5) * 0.25; });
      caps.forEach(c => { c.m.visible = storm; const ph = (t * 0.8 + c.ph) % 1; c.m.position.set(c.x + ph * 3, -0.05 + Math.sin(ph * Math.PI) * 0.12, c.z); c.m.scale.setScalar(Math.max(0.01, Math.sin(ph * Math.PI))); });
      scaleMan.visible = t >= T0(6) && t < T0(7); scaleMan.position.y = -1;
      dimRod.visible = t >= w1 - 0.2 && t < T0(7); growRodK(dimRod, prog(t, w1 - 0.2, 0.4)); ticks.forEach(tk => tk.visible = dimRod.visible);
    }
  });
  function growRodK(m, k) { kit.growRod(m, k); }

  // ================================ CAMERA ================================
  const dir = withFollow(new Director(camera));
  const HX = heroH.h.position.x, HZ = heroH.h.position.z;
  dir
    // S0 hook: skim low and fast down the main canal, under footbridges, punters sliding past
    .follow(0, (t, u) => { const x = -82 + t * 12.5; return { pos: [x, 0.95 + Math.sin(t * 2.2) * 0.1, 0.3 + Math.sin(t * 1.3) * 0.7], look: [x + 12, 2.0, -0.4 + Math.sin(t * 0.7) * 1.2] }; })
    // S1 naive road: track along the road as it draws itself, houses pop
    .follow(T0(1), (t, u) => { const x = lerp(-34, -12, u); return { pos: [B.x + x, lerp(3.2, 2.6, u), B.z + 9], look: [B.x + x + 8, 1.4, B.z - 2] }; })
    // S2 sinking cart: close and low on the wheels
    .follow(T0(2), (t, u) => ({ pos: [B.x + lerp(-13.5, -10.5, u), lerp(1.3, 0.8, u), B.z + lerp(5.5, 4.3, u)], look: [B.x - 7.5, 0.5, B.z] }))
    // S3 peat = fuel: low by the hearth, the block rises in the foreground then flies into the fire
    .follow(T0(3), (t, u) => ({ pos: [B.x + lerp(1.4, 6.8, u), lerp(1.2, 1.7, u), B.z + lerp(15.6, 14.4, u)], look: [B.x + lerp(5.4, 7.6, u), lerp(1.2, 0.8, u), B.z + lerp(12.2, 10.4, u)] }))
    // S4 digging: over the diggers, blocks flying onto the strips
    .follow(T0(4), (t, u) => ({ pos: [F.x + lerp(-9, 3, u), lerp(5.5, 4.2, u), F.z + FZ + lerp(5, 2, u)], look: [F.x + lerp(-2, 4, u), 0, F.z + FZ - 8] }))
    // S5-S6 cutaway: front of the section, pits flood, person for scale
    .follow(T0(5), (t, u) => { const k = prog(t, T0(5), T1(6) - T0(5), ease.linear); return { pos: [F.x + pitX(4) + lerp(-6, 2.5, k), lerp(2.6, 0.9, k), F.z + FZ + lerp(8, 4.8, k)], look: [F.x + pitX(4) + lerp(-2, 1.0, k), lerp(-1.3, -1.0, k), F.z + FZ - 2.5] }; })
    // S7 storm: above the field, strips crumble into a lake
    .follow(T0(7), (t, u) => ({ pos: [F.x + lerp(-12, 6, u), lerp(7, 5, u), F.z + FZ + lerp(8, 3, u)], look: [F.x + lerp(-4, 3, u), -0.4, F.z + FZ - 12] }))
    // S8-S9 aerial: canals open across the village, then farms drop onto every island
    .follow(T0(8), (t, u) => { const k = prog(t, T0(8), T1(9) - T0(8), ease.inOut); return { pos: [lerp(-150, -40, k), lerp(95, 30, k), lerp(70, 48, k)], look: [lerp(-40, 0, k), 0, lerp(-5, 0, k)] }; })
    // S10 chase the hay punter; the cow punter ahead
    .follow(T0(10), (t, u) => { const x = -46 + 2.4 * (t - T0(10)); return { pos: [x - 5.5, 1.7, 1.4], look: [x + 5, 0.8, -1.4] }; })
    // S11 hero farm grows tall, roof drops, hay flies in
    .follow(T0(11), (t, u) => ({ pos: [HX + lerp(-13, -6, u), lerp(2.2, 4.5, u), lerp(-2.5, -1.0, u)], look: [HX, lerp(3.5, 5.5, u), HZ - 4] }))
    // S12 hero bridges swing down; the hay boat slides under
    .follow(T0(12), (t, u) => ({ pos: [heroBridgeX + lerp(-15, -9, u), lerp(1.2, 1.0, u), lerp(-1.8, -2.4, u)], look: [heroBridgeX + 2, 1.6, 0.5] }))
    // S13 high over the west side: bridges pop everywhere, a car stops at the edge
    .add({ t0: T0(13), orbit: { center: [-135, 0, -25], radius: 75, radius2: 60, height: 45, height2: 36, a0: 1.2, a1: 1.6, lookY: 0 }, push: 0, drift: 0 })
    // S14 Gus in the clog, the cow punter overtakes
    .follow(T0(14), (t, u) => { const x = gx(t); return { pos: [x + lerp(-1.6, 1.2, u), lerp(0.75, 0.9, u), 4.1], look: [x - 0.3 + u * 0.6, 0.2, 0.6] }; })
    // S15 golden: track a whisper boat under the bridges
    .follow(T0(15), (t, u) => { const b = whispers[2].g.position; return { pos: [b.x - 7, 1.5, b.z + 3.6], look: [b.x + 6, 1.1, b.z - 1.5] }; })
    // S16-S17: low on the dig, then crane up over the whole village for the title
    .follow(T0(16), (t, u) => { const k = prog(t, T0(17) - 0.2, D(17) + 0.2, ease.inOut);
      const a = lerp(-0.6, -1.4, prog(t, T0(16), D(16), ease.linear));
      const p0 = [DIG.x + Math.sin(a) * 3.1, 1.25, DIG.z + Math.cos(a) * 3.1];
      return { pos: [lerp(p0[0], -40, k), lerp(p0[1], 48, k), lerp(p0[2], 70, k)], look: [lerp(DIG.x, 10, k), lerp(0.75, 0, k), lerp(DIG.z, -10, k)] }; })
    // S18 Gus on the hero bridge, camera moves alongside and toward him
    .follow(T0(18), (t, u) => { const c = gusSpot(); const a = lerp(-1.6, -0.85, u), d = lerp(7.6, 7.2, u), h = lerp(1.35, 1.0, u);
      return { pos: [c.x + d * Math.sin(a), c.y + h, c.z + d * Math.cos(a)], look: [c.x, c.y + 0.6 + 0.27 * d, c.z] }; });
  function gusSpot() { return V3(heroBridgeX - 0.7, 2.0 + 0.985, 0); }

  dir.punch([T0(2) + 0.4, T0(3) + 1.0, T0(5) + 0.3, w1, w1776, T0(8) + 0.3, T0(10) + 0.3, at(/tall/i, T0(11), T0(11) + 1.2), wHund, wOver, wHorns, T0(17) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // Gus (S14 clog, S18 finale) placed after the camera so he can face it
  const _cp = new THREE.Vector3();
  dir.post.push((t, cam) => {
    // HUD
    hud.forEach(h => { if (t < h.t0 || t >= h.t1) { h.spr.visible = false; return; } placeHud(h.spr, cam, h.sx, h.sy, h.frac, prog(t, h.t0, 0.45, ease.back)); });
    if (t >= wHund - 0.3 && t < T1(13)) cnt.userData.set(`${Math.round(lerp(1, 100, prog(t, wHund - 0.3, 1.6, ease.out)))}+`);
    // rain around the camera
    const rOn = t >= T0(7) && t < T0(8); const fw = new THREE.Vector3(); cam.getWorldDirection(fw); const fl = Math.hypot(fw.x, fw.z) || 1, fx = fw.x / fl, fz = fw.z / fl;
    rain.forEach(r => { r.m.visible = rOn; if (!rOn) return; const y = 5 - ((t * r.v + r.ph) % 1) * 10; r.m.position.set(cam.position.x + fx * r.z - fz * r.x, cam.position.y + y, cam.position.z + fz * r.z + fx * r.x); });
    // sun follows the action so shadows cover every set
    const lx = cam.position.x + fw.x * 30, lz = cam.position.z + fw.z * 30, g = prog(t, T0(15), 2.5);
    sun.target.position.set(lx, 0, lz); sun.position.set(lx + 120 + 120 * g, 200 - 140 * g, lz + 140);
    // Gus
    gus.visible = false; gusBubble.visible = false; nextBubble.visible = false;
    if (t >= T0(14) && t < T0(15)) {
      gus.visible = true; gus.scale.setScalar(0.8);
      const x = clog.position.x; gus.position.set(x - 0.3, clog.position.y + 0.38, 1.2); gus.rotation.set(0, 0, 0);
      const look = prog(t, wOver - 0.2, 0.4);
      gus.rotation.y = lerp(0, 0.9, look); gus.rotation.z = -0.15 * look;
      gus.userData.flap(t, t > wOver + 0.4 && t < wOver + 0.9);
      if (t > wOver + 0.7) { gusBubble.visible = true; gusBubble.position.set(x + 0.4, clog.position.y + 1.75, 1.2); kit.popScale(gusBubble, prog(t, wOver + 0.7, 0.35, ease.back)); }
    }
    if (t >= T0(17) + 2.2) {
      const c = gusSpot(); gus.visible = true; gus.scale.setScalar(1.0);
      const k = prog(t, T0(17) + 2.2, 1.0, ease.out);
      gus.position.set(c.x + lerp(-5, 0, k), c.y + lerp(5, 0, k) + (k >= 1 ? Math.abs(Math.sin(t * 6)) * 0.04 : 0), c.z + lerp(3, 0, k));
      _cp.copy(cam.position); const th = Math.atan2(-(_cp.z - c.z), _cp.x - c.x);
      gus.rotation.set(0, th + 1.0 + Math.sin(t * 2.1) * 0.08, 0);
      gus.userData.flap(t, k < 0.98);
      if (t >= T0(18) + 0.35) { nextBubble.visible = true; const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0);
        nextBubble.position.copy(c).addScaledVector(r, 1.5); nextBubble.position.y += 0.4; kit.popScale(nextBubble, prog(t, T0(18) + 0.35, 0.4, ease.back)); }
    }
  });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.t0 != null && sfx.push({ t: h.t0, type: 'pop' }));
  houses.forEach(h => h !== heroH && h.n % 3 === 0 && sfx.push({ t: tHouse(h) + 0.55, type: 'thud' }));
  heroBridges.forEach(b => sfx.push({ t: tBridge(b) + 0.7, type: 'thud' }));
  sfx.push({ t: T0(11) + 1.6, type: 'thud' }, { t: T0(3) + 2.7, type: 'ding' }, { t: wOver + 0.7, type: 'pop' }, { t: T0(17) + 0.3, type: 'ding' }, { t: T0(18) + 0.35, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
