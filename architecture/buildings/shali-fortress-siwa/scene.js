// Shali, the salt-mud hill town of Siwa Oasis, Egypt — scene + shot list. One block per sentence (T0(i) = start of sentence i).
import { withFollow, screenPlace, toScreen, inst, instBoxes, folk, sandTexture, kershefTexture, rockTexture, palms, camel } from './lib.js';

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

  // ---------------- terrain ----------------
  const HR = 40, HH = 17;                                   // Shali hill (dome)
  const hAt = (x, z) => { const s = (x * x + z * z) / (HR * HR); return s < 1 ? HH * Math.sqrt(1 - s) : 0; };
  const sT = sandTexture(3); sT.repeat.set(700, 700);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: sT, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const oT = sandTexture(8, [196, 170, 122], false); oT.repeat.set(60, 60);
  const oasisG = new THREE.Mesh(new THREE.CircleGeometry(235, 64), new THREE.MeshStandardMaterial({ map: oT, roughness: 1 }));
  oasisG.rotation.x = -Math.PI / 2; oasisG.position.y = 0.02; oasisG.receiveShadow = true; scene.add(oasisG);
  const rT = rockTexture(17); rT.repeat.set(1, 1);
  const hillGeo = new THREE.SphereGeometry(1, 64, 32, 0, TAU, 0, Math.PI / 2);
  { const P = hillGeo.attributes.position, U = hillGeo.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) * HR / 9, P.getZ(i) * HR / 9 + P.getY(i) * HH / 9); U.needsUpdate = true; }
  const hill = new THREE.Mesh(hillGeo, new THREE.MeshStandardMaterial({ map: rT, roughness: 1 }));
  hill.scale.set(HR, HH, HR); hill.position.y = -0.05; hill.receiveShadow = hill.castShadow = true; scene.add(hill);
  // dunes all around the oasis
  { const r = rng(5), N = 160, dt = sandTexture(11, [228, 192, 138]); dt.repeat.set(8, 4);
    const dunes = inst(scene, new THREE.SphereGeometry(1, 24, 12, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ map: dt, roughness: 1 }), N);
    let n = 0; for (let k = 0; k < 2000 && n < N; k++) { const a = r() * TAU, rr = 260 + r() * 420, x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (Math.abs(x - 36) < 16 && z > 150) continue;
      dm.position.set(x, -0.5, z); dm.rotation.set(0, r() * 3, 0); dm.scale.set(30 + r() * 50, 8 + r() * 18, 18 + r() * 25); dm.updateMatrix(); dunes.setMatrixAt(n++, dm.matrix); }
    dunes.count = n; dunes.instanceMatrix.needsUpdate = true; }

  // ---------------- salt lake + crust ----------------
  const LC = [-150, 30], LA = 80, LB = 45;
  const lf = (x, z) => Math.sqrt(((x - LC[0]) / LA) ** 2 + ((z - LC[1]) / LB) ** 2);
  const ringP = (f, a) => [LC[0] + LA * f * Math.cos(a), LC[1] + LB * f * Math.sin(a)];
  const mud = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(0x6a5440, { roughness: 1 })); mud.rotation.x = -Math.PI / 2; mud.scale.set(LA * 1.4, LB * 1.4, 1); mud.position.set(LC[0], 0.04, LC[1]); mud.receiveShadow = true; scene.add(mud);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 64), kit.mat(0x5fb0c4, { roughness: 0.25, metalness: 0.1 })); lake.rotation.x = -Math.PI / 2; lake.scale.set(LA * 0.98, LB * 0.98, 1); lake.position.set(LC[0], 0.07, LC[1]); scene.add(lake);
  const PL = []; { const r = rng(13); for (let x = LC[0] - LA * 1.4; x < LC[0] + LA * 1.4; x += 1.9) for (let z = LC[1] - LB * 1.4; z < LC[1] + LB * 1.4; z += 1.9) { const px = x + (r() - 0.5) * 0.9, pz = z + (r() - 0.5) * 0.9, f = lf(px, pz); if (f < 0.93 || f > 1.36) continue; PL.push([px, pz, 1.05 + r() * 0.35, r() * 3, r()]); } }
  const plates = inst(scene, new THREE.CylinderGeometry(1, 1.04, 0.16, 6), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }), PL.length);
  { const col = new THREE.Color(); PL.forEach((p, i) => plates.setColorAt(i, col.setHSL(0.1, 0.25, 0.86 + p[4] * 0.1))); plates.instanceColor.needsUpdate = true; }
  const setPlates = k => { PL.forEach(([x, z, s, ry, v], i) => { dm.position.set(x, 0.1 + v * 0.04 + k * 0.05, z); dm.rotation.set((v - 0.5) * 0.1 * k, ry, (v - 0.5) * 0.12 * k); const sc = s * (1 - 0.2 * k); dm.scale.set(sc, 1, sc); dm.updateMatrix(); plates.setMatrixAt(i, dm.matrix); }); plates.instanceMatrix.needsUpdate = true; };
  setPlates(0); let plK = 0;

  // demo hut site on the lake shore, chopping spot on the crust
  const angD = 0.42;
  const [dx0, dz0] = ringP(1.5, angD), DEMO = V3(dx0, 0, dz0);
  const [cx0, cz0] = ringP(1.2, angD - 0.05), CHOP = V3(cx0, 0.1, cz0);

  // ---------------- palms ----------------
  const NEWH = { x0: 30, x1: 80, z0: 50, z1: 95 };
  const palmOK = (x, z) => {
    const r = Math.hypot(x, z);
    if (r < 62 || r > 232) return false;
    if (lf(x, z) < 1.48) return false;
    if (Math.hypot(x - DEMO.x, z - DEMO.z) < 18 || Math.hypot(x - CHOP.x, z - CHOP.z) < 10) return false;
    if (Math.abs(x - 36) < 6 && z > 150) return false;
    if (Math.abs(x) < 12 && z > 40 && z < 140) return false;
    if (x > NEWH.x0 - 6 && x < NEWH.x1 + 6 && z > NEWH.z0 - 6 && z < NEWH.z1 + 6) return false;
    return true;
  };
  const PALMS = []; { const r = rng(9); for (let k = 0; k < 9000 && PALMS.length < 900; k++) { const x = (r() * 2 - 1) * 232, z = (r() * 2 - 1) * 232; if (!palmOK(x, z)) continue; PALMS.push([x, 0, z, 7 + r() * 6, r()]); }
    for (let z = 152; z < 232; z += 3.2) for (const s of [-1, 1]) PALMS.push([36 + s * (6.5 + r() * 5), 0, z + r() * 2, 6 + r() * 5, r()]); }
  palms(scene, kit, PALMS, dm);
  // dry tufts + stones along the hook path
  { const r = rng(12), N = 1400, tufts = inst(scene, new THREE.ConeGeometry(0.3, 0.8, 5), kit.mat(0x9a8a4a), N, false);
    for (let i = 0; i < N; i++) { const s = r() < 0.5 ? -1 : 1; dm.position.set(36 + s * (1.0 + r() * 10), 0.3, 230 + r() * 150); dm.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6); dm.scale.setScalar(0.5 + r() * 1.3); dm.updateMatrix(); tufts.setMatrixAt(i, dm.matrix); }
    tufts.instanceMatrix.needsUpdate = true;
    const stones = inst(scene, new THREE.IcosahedronGeometry(0.5, 0), kit.mat(0x8a7050), 400);
    for (let i = 0; i < 400; i++) { const s = r() < 0.5 ? -1 : 1; dm.position.set(36 + s * (1.5 + r() * 14), 0.1, 230 + r() * 150); dm.rotation.set(r() * 3, r() * 3, 0); dm.scale.set(0.4 + r() * 1.2, 0.3 + r() * 0.6, 0.4 + r() * 1.0); dm.updateMatrix(); stones.setMatrixAt(i, dm.matrix); }
    stones.instanceMatrix.needsUpdate = true; }

  // ---------------- materials ----------------
  const kSide = new THREE.MeshStandardMaterial({ map: kershefTexture(5, { win: true }), roughness: 0.95 });
  const kSide2 = new THREE.MeshStandardMaterial({ map: kershefTexture(7, { win: true, tone: [206, 182, 146] }), roughness: 0.95 });
  const kTop = new THREE.MeshStandardMaterial({ map: kershefTexture(9), roughness: 0.95 });
  const wT = kershefTexture(21); wT.repeat.set(1, 2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wT, roughness: 0.95 });
  const palmWood = kit.mat(0x7a5a3a);
  const darkMat = kit.mat(0x2a1f17);

  // ---------------- houses on the hill (melting geometry) ----------------
  const meltGeo = () => {
    const g = new THREE.BoxGeometry(1, 1, 1, 3, 4, 3); g.translate(0, 0.5, 0);
    const P = g.attributes.position, A = P.array.slice(), B = P.array.slice();
    for (let i = 0; i < P.count; i++) { const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
      const n = ((Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453) % 1 + 1) % 1 - 0.5;
      const r2 = (x * x + z * z) / 0.5, yy = y * (0.6 - 0.34 * r2 * y) + n * 0.07 * y, bl = 1 + 0.26 * (1 - y) ** 2 - 0.14 * y + n * 0.08;
      B[i * 3] = x * bl; B[i * 3 + 1] = Math.max(0, yy); B[i * 3 + 2] = z * bl; }
    g.userData = { A, B, k: -1 };
    return g;
  };
  const setMelt = (g, k) => { if (Math.abs(g.userData.k - k) < 1e-3) return; g.userData.k = k; const { A, B } = g.userData, P = g.attributes.position.array; for (let i = 0; i < P.length; i++) P[i] = A[i] + (B[i] - A[i]) * k; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); };
  const HOUSES = [];
  { const r = rng(41);
    for (let rr = 1.5; rr < 41.5; rr += 4.3) { const n = Math.max(1, Math.round(TAU * rr / 4.6)); const a0 = r() * TAU;
      for (let j = 0; j < n; j++) { const a = a0 + j / n * TAU + (r() - 0.5) * 0.15, rad = rr + (r() - 0.5) * 1.2; const x = Math.sin(a) * rad, z = Math.cos(a) * rad;
        if (Math.abs(x) < 2.8 && z > 22) continue;                  // lane up from the gate
        const yb = hAt(x, z), storeys = rad < 12 ? 2 : (r() < 0.45 ? 2 : 1), h = storeys * 2.7 + 1.6;
        HOUSES.push({ x, z, y: yb - 1.6, w: 3.6 + r() * 1.6, d: 3.6 + r() * 1.6, h, ry: a + (r() - 0.5) * 0.3, r: rad, v: r(), A: false }); } } }
  // the restored set (front half, about half of it) + a hero house near the gate lane
  let hero = null; { let best = 1e9; for (const h of HOUSES) { const d = Math.hypot(h.x - 9, h.z - 30); if (d < best) { best = d; hero = h; } } }
  HOUSES.forEach(h => { h.A = h === hero || (h.z > -4 && h.v < 0.55); });
  const HA = HOUSES.filter(h => h.A), HB = HOUSES.filter(h => !h.A);
  const gA = meltGeo(), gB = meltGeo();
  const mats = [kSide, kSide2, kTop, kTop, kSide2, kSide];
  const mA = inst(scene, gA, mats, HA.length), mB = inst(scene, gB, mats, HB.length);
  { const col = new THREE.Color(); [[mA, HA], [mB, HB]].forEach(([m, L]) => { L.forEach((h, i) => m.setColorAt(i, col.setHSL(0.09, 0.2, 0.82 + h.v * 0.16))); m.instanceColor.needsUpdate = true; }); }
  const maxR = 41.5;
  const setHouses = (m, L, kf) => { L.forEach((h, i) => { const k = kf(h); dm.position.set(h.x, h.y, h.z); dm.rotation.set(0, h.ry, 0); dm.scale.set(h.w, Math.max(0.001, h.h * k), h.d); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); }); m.instanceMatrix.needsUpdate = true; };

  // ---------------- the wall + single gate ----------------
  const WR = 44, WH = 7, GATE_W = 2.4;
  const wallG = new THREE.Group(); scene.add(wallG);
  { const segs = []; const n = Math.round(TAU * WR / 3);
    for (let j = 0; j < n; j++) { const a = j / n * TAU, x = Math.sin(a) * WR, z = Math.cos(a) * WR; if (Math.abs(x) < GATE_W / 2 + 1.4 && z > 0) continue;
      segs.push({ p: [x, WH / 2, z], s: [TAU * WR / n + 0.15, WH, 1.6], ry: a }); }
    instBoxes(wallG, wallMat, segs); }
  const zG = Math.sqrt(WR * WR - 4);
  for (const s of [-1, 1]) { kit.box(wallG, [2.4, WH + 2, 2.6], 0, [s * (GATE_W / 2 + 1.0), 0, zG], { material: wallMat }); }
  kit.box(wallG, [GATE_W + 1, 0.5, 1.9], 0, [0, WH - 1.8, zG], { material: palmWood });            // palm-log lintel
  kit.box(wallG, [GATE_W + 1, 1.3, 1.6], 0, [0, WH - 1.3, zG], { material: wallMat });
  // the lane inside the gate
  const lane = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 30), kit.mat(0xb89870)); lane.rotation.x = -Math.PI / 2; lane.position.set(0, 0.05, zG - 12); scene.add(lane);

  // ---------------- props on the bare hill top (S2-S3) ----------------
  const TOP = V3(0, HH, 0);
  const stoneP = new THREE.Group(); scene.add(stoneP); stoneP.position.set(-5.5, hAt(-5.5, 1.5) - 0.3, 1.5);
  { const r = rng(3); for (let k = 0; k < 9; k++) kit.box(stoneP, [1.4, 0.8, 0.9], 0x9a9488, [(k % 3) * 1.45 - 1.45, Math.floor(k / 3) * 0.82, (r() - 0.5) * 0.3]); }
  const timberP = new THREE.Group(); scene.add(timberP); timberP.position.set(0.5, hAt(0.5, -4.5) - 0.2, -4.5);
  for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 5, 8), kit.mat(0x8a5a30)); m.rotation.z = Math.PI / 2; m.position.set(0, 0.35 + (k < 3 ? 0 : 0.6), (k % 3) * 0.66 - 0.66 + (k < 3 ? 0 : 0.33)); m.castShadow = true; timberP.add(m); }
  const kilnP = new THREE.Group(); scene.add(kilnP); kilnP.position.set(5.5, hAt(5.5, 1.5) - 0.2, 1.5);
  kit.box(kilnP, [2.6, 1.2, 2.6], 0xa0583a, [0, 0, 0]);
  { const d = new THREE.Mesh(new THREE.SphereGeometry(1.3, 14, 8, 0, TAU, 0, Math.PI / 2), kit.mat(0xb0653f)); d.position.y = 1.2; d.castShadow = true; kilnP.add(d); kit.box(kilnP, [0.9, 0.8, 0.2], 0, [0, 0.2, 1.31], { material: darkMat }); }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.2, 8), new THREE.MeshBasicMaterial({ color: 0xffa030 })); flame.position.set(0, 0.6, 1.5); kilnP.add(flame);
  // blowing sand streaks
  const NSW = 160, sw = inst(scene, new THREE.BoxGeometry(0.9, 0.03, 0.03), kit.mat(0xf2dcb0, { transparent: true, opacity: 0.7 }), NSW, false);
  const SW = []; { const r = rng(15); for (let i = 0; i < NSW; i++) SW.push([r(), r() * 2 - 1, r() * 2.5, r()]); }

  // ---------------- demo hut (S5-S8) ----------------
  const hut = new THREE.Group(); scene.add(hut); hut.position.copy(DEMO); hut.rotation.y = -0.35;
  const LUMPS = []; { const r = rng(19);
    for (let c = 0; c < 8; c++) { const y = 0.19 + c * 0.38, off = (c % 2) * 0.27;
      for (let k = 0; k < 9; k++) LUMPS.push({ p: [-2.2 + k * 0.55 + off * (k < 8 ? 1 : 0), y, -2.2], ry: 0, c, v: r() });
      for (const s of [-1, 1]) for (let k = 0; k < 7; k++) LUMPS.push({ p: [s * 2.5, y, -1.75 + k * 0.55 + off * (k < 6 ? 1 : 0)], ry: Math.PI / 2, c, v: r() }); } }
  const lumpMat = new THREE.MeshStandardMaterial({ map: kershefTexture(31), roughness: 0.95, color: 0x8a7d6a });
  const lumps = inst(hut, new THREE.DodecahedronGeometry(0.5, 0), lumpMat, LUMPS.length);
  const NL = LUMPS.length;
  const mortar = [[5.4, 0.5, [0, 0, -2.05]], [0.5, 4.8, [-2.35, 0, 0]], [0.5, 4.8, [2.35, 0, 0]]].map(([w, d, p]) => { const m = kit.box(hut, [w, 3.05, d], 0x8a6a4a, p); m.scale.y = 0.001; return m; });
  const beams = []; for (let k = 0; k < 7; k++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 6.2, 7), palmWood); m.rotation.z = Math.PI / 2; m.castShadow = true; hut.add(m); beams.push(m); }
  // interior for the cutaway (S8)
  const rug = kit.box(hut, [3.2, 0.06, 2.6], 0xb0402e, [0, 0.02, -0.4]); kit.box(hut, [2.6, 0.07, 2.0], 0xe8c36a, [0, 0.03, -0.4]);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), kit.mat(0xa05a34)); pot.position.set(1.4, 0.35, -1.3); hut.add(pot);
  const coolBox = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.9, 4.0), new THREE.MeshBasicMaterial({ color: 0x6fc4ff, transparent: true, opacity: 0.0, depthWrite: false })); coolBox.position.set(0, 1.5, -0.1); hut.add(coolBox);
  const sitter = folk(kit, hut, 0xe8e0cc, 2); sitter.position.set(-0.6, 0.02, -0.6); sitter.rotation.y = -Math.PI / 2;
  const heatArrows = []; for (let k = 0; k < 6; k++) { const g = new THREE.Group(); const mm = kit.mat(0xff6a2a, { emissive: 0x662200, emissiveIntensity: 0.7 }); const c = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 10), mm); c.position.y = -0.6; c.rotation.x = Math.PI; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.0, 8), mm); st.position.y = 0.2; g.add(c, st); hut.add(g); heatArrows.push(g); }
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), kit.mat(0x9fd8ff, { emissive: 0x2a5577, emissiveIntensity: 0.6 })); drop.scale.set(1, 1.5, 1); scene.add(drop);
  const flying = inst(scene, new THREE.DodecahedronGeometry(0.5, 0), lumpMat, 12);

  // ---------------- people ----------------
  const robes = [0xe8e0cc, 0xd8cfb8, 0x8a6a48, 0x6f7f8a, 0xc8b89a, 0x5a5a5a, 0xf2ece0];
  const choppers = []; for (let k = 0; k < 3; k++) choppers.push(folk(kit, scene, robes[k], k * 1.7));
  const axes = choppers.map(f => { const a = kit.box(f.userData.arms[0], [0.08, 0.9, 0.08], 0x5a4030, [0, -1.0, 0]); kit.box(a, [0.35, 0.12, 0.1], 0x8e959c, [0.12, -0.42, 0]); return a; });
  const caravan = []; for (let k = 0; k < 4; k++) caravan.push(camel(kit, scene, [0xc49a62, 0xb88a52, 0xd0a870, 0xa87a48][k]));
  const drivers = []; for (let k = 0; k < 2; k++) drivers.push(folk(kit, scene, robes[k * 3], k));
  const file1 = []; for (let k = 0; k < 6; k++) file1.push(folk(kit, scene, robes[k % 7], k * 1.1));
  const movers = []; for (let k = 0; k < 7; k++) { const f = folk(kit, scene, robes[(k + 2) % 7], k * 0.8); kit.box(f.userData.body, [0.6, 0.45, 0.6], [0xb0402e, 0xe8c36a, 0x4f8fd6, 0xd8cfb8][k % 4], [0, 1.95, 0]); movers.push(f); }
  const builders = []; for (let k = 0; k < 3; k++) builders.push(folk(kit, scene, robes[(k + 4) % 7], k));
  const town = []; for (let k = 0; k < 14; k++) town.push(folk(kit, scene, robes[k % 7], k * 0.7));

  // new homes below (S15+)
  const NEWHOMES = []; { const r = rng(61); for (let k = 0; k < 400 && NEWHOMES.length < 9; k++) { const x = lerp(NEWH.x0, NEWH.x1, r()), z = lerp(NEWH.z0, NEWH.z1, r()); if (NEWHOMES.some(h => Math.hypot(h.x - x, h.z - z) < 10)) continue; NEWHOMES.push({ x, z, ry: (r() - 0.5) * 0.6 }); } }
  NEWHOMES.sort((a, b) => Math.hypot(a.x, a.z - 56) - Math.hypot(b.x, b.z - 56));
  const newHomes = NEWHOMES.map(h => { const g = new THREE.Group(); scene.add(g); g.position.set(h.x, 0, h.z); g.rotation.y = h.ry; kit.box(g, [6, 3.4, 5], 0xeee4d2, [0, 0, 0]); kit.box(g, [6.3, 0.4, 5.3], 0xd8cbb2, [0, 3.4, 0]); kit.box(g, [1.0, 2.0, 0.2], 0, [0, 0, 2.52], { material: kit.mat(0x4f8fd6) }); return g; });

  // scaffold on the hero house (S16)
  const scaf = new THREE.Group(); scene.add(scaf);
  { const hx = hero.w / 2 + 0.7, hz = hero.d / 2 + 0.7, top = hero.h + 0.6;
    for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) kit.rod(scaf, [sx * hx, 0, sz * hz], [sx * hx, top, sz * hz], 0.09, 0, { material: palmWood });
    for (const y of [top * 0.45, top * 0.9]) { kit.rod(scaf, [-hx, y, hz], [hx, y, hz], 0.08, 0, { material: palmWood }); kit.rod(scaf, [hx, y, -hz], [hx, y, hz], 0.08, 0, { material: palmWood }); }
    kit.box(scaf, [hero.w + 1.2, 0.12, 0.8], 0x9a7a52, [0, top * 0.45, hz]); kit.box(scaf, [0.8, 0.12, hero.d + 1.2], 0x9a7a52, [hx, top * 0.45, 0]);
    scaf.position.set(hero.x, hero.y + 1.6, hero.z); scaf.rotation.y = hero.ry; scaf.userData.plankY = top * 0.45; scaf.userData.hz = hz; scaf.userData.hx = hx; }
  const scafKids = scaf.children.slice();

  // storm clouds + rain
  const NC = 60, clouds = inst(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: 0x5f6670, roughness: 1, transparent: true, opacity: 0.92, depthWrite: false }), NC, false);
  const CL = []; { const r = rng(21); for (let i = 0; i < NC; i++) CL.push([(r() * 2 - 1) * 160, 48 + r() * 18, (r() * 2 - 1) * 140, 14 + r() * 14, r()]); }
  const NRn = 600, rain = inst(scene, new THREE.BoxGeometry(0.04, 1.2, 0.04), kit.mat(0xdfeaf4, { transparent: true, opacity: 0.7 }), NRn, false);
  const RN = []; { const r = rng(71); for (let i = 0; i < NRn; i++) RN.push([r() * 2 - 1, r(), r() * 2 - 1]); }
  const stormTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#59616b'); gr.addColorStop(0.6, '#8d949b'); gr.addColorStop(1, '#9aa0a5'); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();

  // ---------------- Gus + his sandcastle ----------------
  const gus = kit.pigeon(scene, 0.45); gus.visible = false;
  const G1 = V3(7.5, 0.02, 53.5);
  const bucket = new THREE.Group(); scene.add(bucket);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.32, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xe8402f, roughness: 0.6, side: THREE.DoubleSide })); b.position.y = 0.16; b.castShadow = true; bucket.add(b);
    const bt = new THREE.Mesh(new THREE.CircleGeometry(0.15, 14), kit.mat(0xc8302a)); bt.rotation.x = -Math.PI / 2; bt.position.y = 0.002; bucket.add(bt);
    const sandIn = new THREE.Mesh(new THREE.CircleGeometry(0.19, 14), kit.mat(0xe0c08a)); sandIn.rotation.x = -Math.PI / 2; sandIn.position.y = 0.3; bucket.add(sandIn); bucket.userData.sandIn = sandIn; }
  const castle = new THREE.Group(); scene.add(castle);
  { const m = kit.mat(0xe0c08a); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.32, 14), m); c.position.y = 0.16; c.castShadow = true; castle.add(c);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; kit.box(castle, [0.06, 0.06, 0.06], 0, [Math.sin(a) * 0.12, 0.32, Math.cos(a) * 0.12], { material: m }); } }
  const heap = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2), kit.mat(0xe0c08a)); heap.receiveShadow = true; scene.add(heap);
  const NG = 30, grains = inst(scene, new THREE.BoxGeometry(0.03, 0.03, 0.03), kit.mat(0xe8c890), NG, false);

  // ---------------- overlays ----------------
  const lab = (txt, opt) => kit.label(scene, txt, [0, 0, 0], 4, opt);
  const Lb = {
    desert: lab('WESTERN DESERT', { color: '#ffe2a8' }), raid: lab('RAIDER-PROOF', { color: '#ff9a7a' }),
    siwa: lab('SIWA OASIS', { color: '#c8ff8a' }), km: lab('560 KM FROM CAIRO', { color: '#ffcf7a' }),
    usual: lab('THE USUAL WAY', { color: '#fff2c8' }), forest: lab('NO FOREST', { color: '#ff9a7a' }), fuel: lab('NO FUEL', { color: '#ff9a7a' }),
    crust: lab('SALT CRUST', { color: '#ffffff' }), lakes: lab('SALT LAKES', { color: '#bfe3ff' }),
    kers: lab('KERSHEF', { color: '#ffcf7a' }), lumps: lab('SALTY MUD LUMPS', { color: '#fff2c8' }),
    glue: lab('CLAY MUD MORTAR', { color: '#fff2c8' }), palm: lab('PALM-TRUNK BEAMS', { color: '#c8ff8a' }),
    rain10: lab('≈ 10 MM RAIN A YEAR', { color: '#bfe3ff' }), hard: lab('ROCK HARD', { color: '#ffcf7a' }),
    thick: lab('THICK WALLS', { color: '#fff2c8' }), cool: lab('COOL INSIDE', { color: '#9fe0ff' }),
    yrs: lab('≈ 800 YEARS AGO', { color: '#ffcf7a' }), shali: lab('SHALI', { color: '#ffffff' }),
    st5: lab('UP TO 5 STOREYS', { color: '#ffcf7a' }), wall1: lab('ONE DEFENSIVE WALL', { color: '#fff2c8' }),
    weak: lab('GATES = WEAK SPOTS', { color: '#ff9a7a' }), gate1: lab('JUST 1 GATE', { color: '#9effa8' }),
    weakness: lab('ONE BIG WEAKNESS', { color: '#ff9a7a' }), water: lab('WATER', { color: '#9fd8ff' }),
    y1926: lab('1926', { color: '#ffcf7a' }), d1: lab('DAY 1', { color: '#bfe3ff' }), d2: lab('DAY 2', { color: '#bfe3ff' }), d3: lab('DAY 3', { color: '#ff9a7a' }),
    melt: lab('LIKE SANDCASTLES', { color: '#ff9a7a' }), below: lab('NEW HOMES BELOW', { color: '#fff2c8' }),
    rest: lab('RESTORED 2018–2020', { color: '#ffcf7a' }), same: lab('SAME SALTY MUD', { color: '#fff2c8' }),
    title: lab('SHALI'), sub: lab('Siwa Oasis, Egypt'), sub2: lab('a town built of salt and mud', { color: '#fff2c8' }),
  };
  const X1 = lab('X', { color: '#ff3b2f' }), X2 = lab('X', { color: '#ff3b2f' });
  const B = { huh: kit.bubble(scene, 'Huh?', [0, 0, 0], 3), next: kit.bubble(scene, 'Next?', [0, 0, 0], 3) };
  [...Object.values(Lb), X1, X2, B.huh, B.next].forEach(o => (o.visible = false));

  // ---------------- key times ----------------
  const raidT = wt(/raider/i, 0, 0.7), egT = wt(/egypt/i, 0, 2.5);
  const siwaT = wt(/siwa/i, 1, 0.4), kmT = wt(/560|five/i, 1, 1.6);
  const stoneT = wt(/stone/i, 2, 1.0), timbT = wt(/timber/i, 2, 1.4), kilnT = wt(/bricks/i, 2, 1.9);
  const forestT = wt(/forest/i, 3, 1.3), fuelT = wt(/fuel/i, 3, 3.0);
  const lakesT = wt(/lakes/i, 4, 0.9), crustT = wt(/crusted/i, 4, 2.2);
  const cutT = wt(/^cut/i, 5, 0.9), kersT = wt(/called/i, 5, 2.0) + 0.3, stackT = wt(/stack/i, 5, 3.0);
  const glueT = wt(/glue/i, 6, 0.0), palmT = wt(/palm/i, 6, 1.7);
  const mmT = wt(/10|ten/i, 7, 0.7), hardT = wt(/rock/i, 7, 3.7);
  const thickT = wt(/thick/i, 8, 0.2), coolT = wt(/cool/i, 8, 1.4);
  const yrsT = wt(/800|eight/i, 9, 1.4), shaliT = wt(/shali/i, 9, 2.7);
  const st5T = wt(/five/i, 10, 1.6), wallT = wt(/defensive/i, 10, 3.7);
  const weakT = wt(/weak/i, 11, 1.6), oneT = wt(/^one$/i, 11, 3.3);
  const liftT = wt(/lifts/i, 12, 2.8), flatT = wt(/flat/i, 12, 4.4);
  const weakness = wt(/weakness/i, 13, 1.9), waterT = wt(/water/i, 13, 2.8);
  const y26T = wt(/1926|nineteen/i, 14, 0.1), rainT = wt(/rain/i, 14, 1.5), daysT = wt(/days/i, 14, 2.4), meltT = wt(/melting/i, 14, 4.1);
  const slumpT = wt(/slump/i, 15, 0.5), belowT = wt(/new/i, 15, 3.0);
  const y18T = wt(/2018/i, 16, 1.4), repT = wt(/repair/i, 16, 3.6), sameT = wt(/same/i, 16, 5.3);
  const RAIN0 = T0(14) + 0.6;
  const meltK = t => (t < RAIN0 ? 0 : prog(t, RAIN0, T1(14) + 0.6 - RAIN0, ease.inOut));
  const restK = t => (t < repT - 0.8 ? 0 : prog(t, repT - 0.8, 2.2, ease.inOut));
  const COURSE0 = cutT + 0.2, COURSE1 = T0(6) + 0.8;
  const lumpT0 = j => COURSE0 + (j / NL) * (COURSE1 - COURSE0);

  let skyTex = null;
  const WPA = Math.asin(6 / WR);                                    // finale perch on the wall top, left of the gate
  const GP = V3(-Math.sin(WPA) * WR, WH, Math.cos(WPA) * WR);
  on(t => {
    // ----- light: day, storm, golden -----
    const gold = prog(t, T0(17) - 0.3, 1.4);
    if (skyTex && scene.background !== skyTex) scene.background = skyTex;
    setGolden(gold);
    skyTex = scene.background;
    const stormK = t >= T0(13) && t < T0(16) ? clamp(Math.min(prog(t, T0(13), 1.6), 1 - prog(t, T1(15) - 1.0, 1.0))) : 0;
    if (stormK > 0.5) scene.background = stormTex;
    sun.intensity = lerp(2.6, 0.5, stormK) + (t >= T0(7) && t < T0(8) ? 0.9 : 0); hemi.intensity = lerp(1.5 - 0.5 * gold, 0.95, stormK);
    if (stormK > 0) { scene.fog.color.set('#8f969c').lerp(new THREE.Color(style.PALETTE.skyHorizon), 1 - stormK); scene.fog.near = lerp(260, 70, stormK); scene.fog.far = lerp(900, 520, stormK); }
    else { scene.fog.near = 260; scene.fog.far = 900; if (gold < 0.001) scene.fog.color.set(style.PALETTE.skyHorizon); }
    let focus = [0, 0, 0];
    if (t < T0(1)) focus = [36, 0, 300]; else if (t < T0(2)) focus = [-20, 0, 90]; else if (t >= T0(4) && t < T0(9)) focus = [DEMO.x, 0, DEMO.z]; else if (t >= T0(12) && t < T0(13)) focus = [G1.x, 0, G1.z];
    sun.target.position.set(...focus);
    sun.position.set(focus[0] + 120 + 120 * gold, 200 - 140 * gold, focus[2] + 140);

    // ----- S0 caravan on the hook path -----
    const cOn = t < T0(1) + 0.5;
    caravan.forEach((c, k) => { c.visible = cOn; if (!cOn) return; c.position.set(34.0, 0, 318 - k * 5.2 - t * 1.4); c.rotation.y = Math.PI / 2; c.userData.walk(t + k); });
    drivers.forEach((p, k) => { p.visible = cOn; if (!cOn) return; p.position.set(32.6, 0, 320 - k * 11 - t * 1.4); p.rotation.y = Math.PI / 2; p.userData.walk(t, true); });

    // ----- S2-S3 hill-top options -----
    const optOn = t >= T0(2) && t < T0(4);
    stoneP.visible = timberP.visible = kilnP.visible = optOn;
    if (optOn) {
      stoneP.scale.setScalar(Math.max(0.001, pk(t, stoneT - 0.15)));
      timberP.scale.setScalar(Math.max(0.001, pk(t, timbT - 0.15))); timberP.position.y = hAt(0.5, -4.5) - 0.2 - 1.4 * prog(t, forestT + 0.4, 1.2);
      kilnP.scale.setScalar(Math.max(0.001, pk(t, kilnT - 0.15)));
      const fl = 1 - prog(t, fuelT, 0.6); flame.visible = fl > 0.01; flame.scale.set(fl * (1 + 0.15 * Math.sin(t * 30)), fl * (1 + 0.25 * Math.sin(t * 23)), fl);
    }
    sw.visible = optOn;
    if (optOn) { for (let i = 0; i < NSW; i++) { const [u, z, y, ph] = SW[i]; const c = ((t * 0.7 + u) % 1); dm.position.set(lerp(-22, 22, c), HH - 1 + y, z * 10); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); sw.setMatrixAt(i, dm.matrix); } sw.instanceMatrix.needsUpdate = true; }

    // ----- S4 crust cracks -----
    const pkK = t < T0(4) ? 0 : prog(t, crustT - 0.6, 1.2, ease.out);
    if (Math.abs(pkK - plK) > 1e-3) { plK = pkK; setPlates(pkK); }

    // ----- S5-S8 demo hut -----
    const hutOn = t >= T0(4) && t < T0(9);
    hut.visible = hutOn;
    choppers.forEach((p, k) => { p.visible = t >= T0(4) && t < T0(7); if (!p.visible) return; p.position.set(CHOP.x + (k - 1) * 1.8, 0.1, CHOP.z + (k % 2) * 1.2); p.rotation.y = Math.atan2(-(DEMO.z - CHOP.z), DEMO.x - CHOP.x) + Math.PI / 2 + (k - 1) * 0.3; p.userData.walk(t, false);
      p.userData.arms[0].rotation.z = 0; p.userData.arms[0].rotation.x = 0; p.userData.arms[0].rotation.z = -1.6 + 1.3 * Math.abs(Math.sin(t * 5 + k * 1.3)); p.userData.body.rotation.z = -0.25 * Math.abs(Math.sin(t * 5 + k * 1.3)); });
    if (hutOn) {
      const dry = prog(t, T0(7) + 0.4, D(7) - 0.4);
      lumpMat.color.set(0x8a7d6a).lerp(new THREE.Color(0xf0e6d2), dry);
      let nf = 0; hut.updateMatrixWorld();
      LUMPS.forEach((L, j) => { const t0 = lumpT0(j), k = t < t0 ? 0 : 1; dm.position.set(...L.p); dm.rotation.set(L.v, L.ry, L.v * 0.5); dm.scale.set(k ? 0.62 : 0.001, k ? 0.45 : 0.001, k ? 0.62 : 0.001); dm.updateMatrix(); lumps.setMatrixAt(j, dm.matrix);
        if (t >= t0 - 0.7 && t < t0 && nf < 12) { const f = (t - (t0 - 0.7)) / 0.7, target = V3(...L.p).applyMatrix4(hut.matrixWorld), p = CHOP.clone().add(V3(0, 1.2, 0)).lerp(target, f); p.y += Math.sin(f * Math.PI) * 4; dm.position.copy(p); dm.rotation.set(t * 6 + j, j, 0); dm.scale.set(0.6, 0.45, 0.6); dm.updateMatrix(); flying.setMatrixAt(nf++, dm.matrix); } });
      lumps.instanceMatrix.needsUpdate = true; flying.count = nf; flying.instanceMatrix.needsUpdate = true; flying.visible = nf > 0;
      const mk = prog(t, glueT, 1.1, ease.out); mortar.forEach(m => { m.scale.y = Math.max(0.001, mk); m.visible = mk > 0.01; });
      beams.forEach((b, k) => { const s = prog(t, palmT - 0.3 + k * 0.12, 0.5, ease.out); b.visible = s > 0.001; b.position.set(lerp(9, 0, s), 3.2, -1.95 + k * 0.6); });
      // S7 drop falls on the wall top, then is gone
      const df = (t - (mmT - 0.3)) / 0.9; drop.visible = t >= T0(7) && df > 0 && df < 1.25; if (drop.visible) { const top = V3(-1.0, 3.35, -2.2).applyMatrix4(hut.matrixWorld); drop.position.copy(top).add(V3(0, Math.max(0, 1 - df) * 6, 0)); const sq = df > 1 ? 1 - (df - 1) * 4 : 1; drop.scale.set(1 + (df > 1 ? (df - 1) * 6 : 0), 1.5 * Math.max(0.05, sq), 1 + (df > 1 ? (df - 1) * 6 : 0)); }
      // S8 cool room + heat arrows
      const cOn8 = t >= T0(8) && t < T0(9);
      coolBox.material.opacity = cOn8 ? 0.22 * prog(t, coolT - 0.3, 0.6) * (0.85 + 0.15 * Math.sin(t * 4)) : 0;
      sitter.visible = rug.visible = pot.visible = cOn8 || t >= T0(7);
      heatArrows.forEach((g, k) => { g.visible = cOn8; if (!cOn8) return; const c = ((t - T0(8)) * 1.1 + k / 6) % 1, x = -2.4 + (k % 3) * 2.4, zz = -1.6 + Math.floor(k / 3) * 1.8; const y = c < 0.6 ? lerp(8, 4.1, c / 0.6) : lerp(4.1, 6.5, (c - 0.6) / 0.4); g.position.set(x, y, zz); g.rotation.set(c < 0.6 ? 0 : Math.PI, 0, 0); g.scale.setScalar(pk(t, thickT - 0.2 + k * 0.05)); });
    } else flying.visible = false;

    // ----- houses -----
    const mk = meltK(t), rk = restK(t);
    setMelt(gB, mk); setMelt(gA, mk * (1 - rk));
    const hOn = t >= T0(9);
    mA.visible = mB.visible = hOn;
    if (hOn) { const kf = h => pk(t, T0(9) + 0.2 + (maxR - h.r) / maxR * 3.4, 0.5); setHouses(mA, HA, kf); setHouses(mB, HB, kf); }
    wallG.scale.y = t < T0(11) ? Math.max(0.001, prog(t, wallT - 0.9, 1.1, ease.out)) : 1;
    wallG.visible = t >= T0(10) && wallG.scale.y > 0.01;
    lane.visible = t >= T0(10);

    // single file into the gate (S11), townsfolk on the lane
    file1.forEach((p, k) => { p.visible = t >= T0(11) && t < T0(12); if (!p.visible) return; const z = 66 - k * 3.2 - (t - T0(11)) * 1.5; p.position.set(Math.sin(k * 2.1) * 0.25, 0, z); p.rotation.y = Math.PI / 2; p.userData.walk(t, true, 8); });
    town.forEach((p, k) => { const v = t >= T0(17) || (t >= T0(9) && t < T0(13)); p.visible = v; if (!v) return; const c = ((t * 0.04 + k / 14) % 1); const x = (k % 2 ? 1 : -1) * 0.7, z = lerp(zG + 14, zG - 12, k % 2 ? c : 1 - c); p.position.set(x, 0, z); p.rotation.y = k % 2 ? Math.PI / 2 : -Math.PI / 2; p.userData.walk(t, true); });

    // ----- S12 Gus builds a sandcastle -----
    let gOn = false;
    const gag = t >= T0(12) - 0.1 && t < T0(13);
    bucket.visible = castle.visible = heap.visible = grains.visible = gag;
    if (gag) {
      gOn = true; gus.scale.setScalar(0.45);
      const flipT = liftT - 1.0, BP = G1.clone().add(V3(0.85, 0, 0.1));
      gus.position.copy(G1); gus.rotation.set(0, 0.25, 0);
      const pack = t < flipT; gus.rotation.z = pack ? -0.35 * Math.max(0, Math.sin(t * 9)) : t < liftT + 0.1 ? -0.1 : 0.12 * Math.sin(t * 3);
      gus.userData.flap(t, t >= flipT - 0.1 && t < liftT + 0.3);
      // bucket: upright while packing, flips, lifts off, lands on its side
      const fk = prog(t, flipT, 0.45, ease.inOut), lk = prog(t, liftT, 0.5, ease.out), dk = prog(t, liftT + 0.5, 0.5, ease.in);
      bucket.position.copy(BP).add(V3(0, (fk > 0 && fk < 1 ? Math.sin(fk * Math.PI) * 0.45 : 0) + (fk >= 1 ? 0.32 : 0) + lk * 0.8 - dk * 0.95, 0)).add(V3(dk * 0.5, 0, dk * 0.25));
      bucket.rotation.set(0, 0, Math.PI * fk + lk * 0.5 + dk * 0.6);
      bucket.userData.sandIn.visible = t > flipT - 1.5 && fk < 0.5;
      // castle revealed, then slumps into a flat heap
      const sk = prog(t, flatT - 0.55, 0.6, ease.out);
      castle.visible = t >= liftT; castle.position.copy(BP); castle.scale.set(1 + sk * 1.6, Math.max(0.05, 1 - sk * 0.95), 1 + sk * 1.6);
      heap.visible = sk > 0.05; heap.position.copy(BP); heap.scale.set(0.55 * sk, 0.06 * sk, 0.55 * sk);
      for (let i = 0; i < NG; i++) { let p; const a = i * 2.4;
        if (pack) { const c = ((t * 2 + i / NG) % 1); p = V3(BP.x + Math.cos(a) * 0.6 * (1 - c), 0.4 * Math.sin(c * Math.PI) + 0.05, BP.z + Math.sin(a) * 0.6 * (1 - c)); }
        else { const c = clamp((t - (flatT - 0.5)) / 0.8); p = V3(BP.x + Math.cos(a) * (0.1 + 0.5 * c), 0.02 + Math.max(0, Math.sin(c * Math.PI)) * 0.15, BP.z + Math.sin(a) * (0.1 + 0.5 * c)); if (c <= 0) p.y = -1; }
        dm.position.copy(p); dm.rotation.set(i, i, 0); dm.scale.setScalar(1); dm.updateMatrix(); grains.setMatrixAt(i, dm.matrix); }
      grains.instanceMatrix.needsUpdate = true;
    }

    // ----- S13-S15 storm, rain, melt; families move down -----
    clouds.visible = stormK > 0.01;
    if (clouds.visible) { for (let i = 0; i < NC; i++) { const [x, y, z, s, v] = CL[i]; const xx = x + lerp(-200, 0, prog(t, T0(13) - 0.2, 2.2, ease.out)) + t * 1.5; dm.position.set(xx, y, z); dm.rotation.set(0, v * 3, 0); dm.scale.set(s * 1.8, s * 0.5, s); dm.updateMatrix(); clouds.setMatrixAt(i, dm.matrix); } clouds.instanceMatrix.needsUpdate = true; }
    const rainOn = t >= RAIN0 - 0.3 && t < T1(15) - 0.6;
    rain.visible = rainOn;
    if (rainOn) { const c = camera.position, look = V3(); camera.getWorldDirection(look); const cx = c.x + look.x * 12, cy = c.y, cz = c.z + look.z * 12;
      for (let i = 0; i < NRn; i++) { const [rx, ry, rz] = RN[i]; const y = cy + 14 - (((ry * 28 + t * 26) % 28)); let px = cx + rx * 18, pz = cz + rz * 18; const dx = px - c.x, dz = pz - c.z, dd = Math.hypot(dx, dz); if (dd < 6) { px = c.x + dx / dd * 6; pz = c.z + dz / dd * 6; } dm.position.set(px, y, pz); dm.rotation.set(0, 0, 0.1); dm.scale.setScalar(1); dm.updateMatrix(); rain.setMatrixAt(i, dm.matrix); }
      rain.instanceMatrix.needsUpdate = true; }
    movers.forEach((p, k) => { const v = t >= T0(15) && t < T0(16); p.visible = v; if (!v) return; const f = clamp((t - T0(15)) * 0.16 + 0.05 - k * 0.045); const P0 = V3(0, 0, zG - 6), P1 = V3(0, 0, zG + 10), P2 = V3(NEWHOMES[k % NEWHOMES.length].x - 2, 0, NEWHOMES[k % NEWHOMES.length].z + 4);
      const q = f < 0.4 ? P0.clone().lerp(P1, f / 0.4) : P1.clone().lerp(P2, (f - 0.4) / 0.6); p.position.copy(q); const dirv = f < 0.4 ? P1.clone().sub(P0) : P2.clone().sub(P1); p.rotation.y = Math.atan2(-dirv.z, dirv.x); p.userData.walk(t, true, 8); p.userData.arms.forEach(a => (a.rotation.z = Math.PI * 0.85)); });
    newHomes.forEach((g, k) => { const v = t >= T0(15); g.visible = v; if (!v) return; g.scale.set(1, Math.max(0.001, t >= T0(16) ? 1 : pk(t, belowT - 0.3 + k * 0.12, 0.5)), 1); });

    // ----- S16 restoration -----
    const sOn = t >= T0(16) && t < T0(17);
    scaf.visible = sOn;
    if (sOn) { scafKids.forEach((c, k) => { c.visible = t >= T0(16) + 0.2 + k * 0.06; }); }
    builders.forEach((p, k) => { p.visible = sOn; if (!sOn) return; const U = scaf.userData; const lp = k < 2 ? V3(-1.2 + k * 2.2, U.plankY + 0.06, U.hz) : V3(U.hx, U.plankY + 0.06, 0.3); lp.applyAxisAngle(V3(0, 1, 0), hero.ry).add(scaf.position); p.position.copy(lp); p.rotation.y = hero.ry + (k < 2 ? -Math.PI / 2 : Math.PI); p.userData.walk(t, false); p.userData.arms[0].rotation.z = 1.3 + 0.5 * Math.sin(t * 6 + k); p.userData.arms[0].rotation.x = 0.3 * Math.sin(t * 6 + k); });

    // ----- S18 Gus on the wall top, turned toward the lens -----
    if (t >= T0(18)) {
      gOn = true; gus.scale.setScalar(0.5);
      const k = prog(t, T0(18), 0.7, ease.out);
      gus.position.set(GP.x + lerp(-2.0, 0, k), GP.y + lerp(1.6, 0, k), GP.z + lerp(1.0, 0, k));
      const c = camera.position; const yaw = Math.atan2(-(c.z - GP.z), c.x - GP.x);
      gus.rotation.set(0, yaw + 0.55 + Math.sin(t * 2.1) * 0.08 * (k >= 1), 0);
      const burst = k >= 0.98 && t > T0(18) + 1.0 && t < timing.duration - 1.0 && ((t - T0(18) - 1.0) % 0.9) < 0.3;
      gus.userData.flap(t, k < 0.98 || burst);
    }
    gus.visible = gOn;
  });

  // ---------------- screen-space overlays ----------------
  const fit = (o, frac) => { const a = o.userData.aspect || (o.userData.aspect = o.scale.x / o.scale.y); return Math.min(frac, 0.82 * (9 / 16) / a); };
  const shown = (o, t, a, b, ox, oy, frac, cam) => { if (t >= a && t < b) screenPlace(o, cam, ox, oy, fit(o, frac * 1.2), pk(t, a)); else o.visible = false; };
  const ASP = 9 / 16;
  const post = (t, cam) => {
    const TOPY = 1.05, T2 = TOPY - 0.42;
    shown(Lb.desert, t, 0.15, T0(1), 0, TOPY, 0.1, cam);
    shown(Lb.raid, t, raidT, T0(1), 0, T2, 0.085, cam);
    shown(Lb.siwa, t, siwaT - 0.1, T0(2), 0, TOPY, 0.1, cam);
    shown(Lb.km, t, kmT - 0.1, T0(2), 0, T2, 0.09, cam);
    shown(Lb.usual, t, T0(2) + 0.15, T0(3), 0, TOPY, 0.1, cam);
    shown(Lb.forest, t, forestT - 0.1, T0(4), 0, TOPY, 0.1, cam);
    shown(Lb.fuel, t, fuelT - 0.1, T0(4), 0, T2, 0.1, cam);
    // red X over the crossed-out options (3D anchors)
    const xs = (o, t0, p) => { if (t >= t0 && t < T0(4)) { o.position.copy(p); const s = 2.6 * pk(t, t0); o.scale.set(o.userData.baseScale.x / 4 * 2.6 * Math.max(0.001, pk(t, t0)), 2.6 * Math.max(0.001, pk(t, t0)), 1); o.visible = s > 0.01; } else o.visible = false; };
    xs(X1, forestT, V3(0.5, HH + 1.5, -4.5)); xs(X2, fuelT, V3(5.5, HH + 2.6, 1.5));
    shown(Lb.lakes, t, lakesT - 0.2, T0(5), 0, TOPY, 0.1, cam);
    shown(Lb.crust, t, crustT - 0.1, T0(5), 0, T2, 0.1, cam);
    shown(Lb.kers, t, kersT - 0.2, T0(6), 0, TOPY, 0.1, cam);
    shown(Lb.lumps, t, stackT - 0.3, T0(6), 0, T2, 0.08, cam);
    shown(Lb.glue, t, glueT + 0.1, T0(7), 0, TOPY, 0.09, cam);
    shown(Lb.palm, t, palmT - 0.1, T0(7), 0, T2, 0.09, cam);
    shown(Lb.rain10, t, mmT - 0.2, T0(8), 0, TOPY, 0.09, cam);
    shown(Lb.hard, t, hardT - 0.2, T0(8), 0, T2, 0.1, cam);
    shown(Lb.thick, t, thickT - 0.1, T0(9), 0, TOPY, 0.1, cam);
    shown(Lb.cool, t, coolT - 0.1, T0(9), 0, T2, 0.1, cam);
    shown(Lb.yrs, t, yrsT - 0.2, T0(10), 0, TOPY, 0.1, cam);
    shown(Lb.shali, t, shaliT - 0.1, T0(10), 0, T2, 0.1, cam);
    shown(Lb.st5, t, st5T - 0.2, T0(11), 0, TOPY, 0.1, cam);
    shown(Lb.wall1, t, wallT - 0.3, T0(11), 0, T2, 0.09, cam);
    shown(Lb.weak, t, weakT - 0.4, T0(12), 0, TOPY, 0.1, cam);
    shown(Lb.gate1, t, oneT - 0.2, T0(12), 0, T2, 0.1, cam);
    if (t >= flatT - 0.1 && t < T0(13)) { const hd = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.4, 0)); const [hx, hy] = toScreen(hd, cam); screenPlace(B.huh, cam, clamp(hx * ASP - 0.1, -0.75, 0.3), clamp(hy * 1.78 + 0.3, 0.35, 0.75), fit(B.huh, 0.13), pk(t, flatT - 0.1)); } else B.huh.visible = false;
    shown(Lb.weakness, t, weakness - 0.3, T0(14), 0, TOPY, 0.1, cam);
    shown(Lb.water, t, waterT - 0.15, T0(14), 0, T2, 0.1, cam);
    shown(Lb.y1926, t, y26T, T0(15), 0, TOPY, 0.11, cam);
    const dayN = t < daysT - 0.3 ? 0 : 1 + Math.min(2, Math.floor((t - (daysT - 0.3)) / 0.8));
    for (const [n, o] of [[1, Lb.d1], [2, Lb.d2], [3, Lb.d3]]) { if (dayN === n && t < T0(15)) screenPlace(o, cam, 0, T2, fit(o, 0.1), 1); else o.visible = false; }
    shown(Lb.melt, t, slumpT - 0.3, T0(16), 0, TOPY, 0.1, cam);
    shown(Lb.below, t, belowT - 0.2, T0(16), 0, T2, 0.09, cam);
    shown(Lb.rest, t, y18T - 0.2, T0(17), 0, TOPY, 0.09, cam);
    shown(Lb.same, t, sameT - 0.2, T0(17), 0, T2, 0.09, cam);
    shown(Lb.title, t, T0(17) + 0.3, T0(18), 0, 1.28, 0.11, cam);
    shown(Lb.sub, t, T0(17) + 0.8, T0(18), 0, 0.9, 0.06, cam);
    shown(Lb.sub2, t, T0(17) + 1.3, T0(18), 0, 0.64, 0.07, cam);
    if (t >= T0(18) + 0.6) {
      const hd = V3(), bk = V3(); gus.updateMatrixWorld(); gus.localToWorld(hd.set(0.68, 1.25, 0)); gus.localToWorld(bk.set(1.1, 1.2, 0));
      let [hx, hy] = toScreen(hd, cam), [bx] = toScreen(bk, cam); hx *= ASP; bx *= ASP;
      const side = bx >= hx ? 1 : -1;
      screenPlace(B.next, cam, clamp(hx + side * 0.13 - (side < 0 ? 0.3 : 0), -0.8, 0.55), Math.min(hy * 1.78 - 0.06, -0.45), 0.1, pk(t, T0(18) + 0.6));
    } else B.next.visible = false;
  };

  // ---------------- camera ----------------
  const dir = withFollow(new anim.Director(camera, { push: 0.1, drift: 0.14 }), post);
  const fol = (t0, fn) => dir.follow(t0, fn);
  // S0 hook: fast low flight over rippled sand past the camel caravan toward the palms
  fol(0, (t, u) => { const z = lerp(356, 250, u); return { pos: [37.2 + Math.sin(t * 2.2) * 1.4, 1.1 + Math.sin(t * 3.1) * 0.3, z], look: [35.0 + Math.sin(t * 2.2 + 0.9) * 3.2, 0.7, z - 10] }; });
  // S1 rise over the palm grove: salt lakes and the bare hill
  fol(T0(1), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(40, 22, k), lerp(7, 58, k), lerp(212, 140, k)], look: [lerp(10, -50, k), lerp(6, 0, k), lerp(150, 20, k)] }; });
  // S2-S3 orbit the hill top: the usual options, then crossed out
  fol(T0(2), (t, u) => { const k = ease.cruise(u), a = lerp(0.55, -0.45, k), r = lerp(17, 13, k); return { pos: [Math.sin(a) * r, HH + lerp(7, 4.5, k), Math.cos(a) * r], look: [0, HH + 0.8, -1] }; });
  // S4 skim along the salt crust
  fol(T0(4), (t, u) => { const k = ease.cruise(u), a = lerp(angD - 0.42, angD - 0.08, k); const [x, z] = ringP(1.32, a), [lx, lz] = ringP(1.05, a + 0.1); return { pos: [x, lerp(1.6, 2.6, k), z], look: [lx, 0.2, lz] }; });
  // S5-S6 orbit the hut as lumps fly in, mortar, beams
  const hutW = (x, y, z) => V3(x, y, z).applyAxisAngle(V3(0, 1, 0), hut.rotation.y).add(DEMO);
  fol(T0(5), (t, u) => { const k = ease.cruise(u), a = lerp(-0.9, 0.5, k), r = lerp(11, 9, k); const p = hutW(Math.sin(a) * r, lerp(5.5, 6.5, k), Math.cos(a) * r - 1); return { pos: p.toArray(), look: hutW(lerp(-2, 0, k), 1.6, -1).toArray() }; });
  // S7 close on the back wall in the blazing sun, a lone drop
  fol(T0(7), (t, u) => { const k = ease.cruise(u); return { pos: hutW(lerp(-3.5, -1.5, k), lerp(5.2, 4.4, k), lerp(-6.5, -5.4, k)).toArray(), look: hutW(-0.8, 2.6, -2.2).toArray() }; });
  // S8 cutaway: look into the open front
  fol(T0(8), (t, u) => { const k = ease.cruise(u); return { pos: hutW(lerp(1.4, 0.4, k), lerp(2.4, 2.0, k), lerp(7.5, 5.2, k)).toArray(), look: hutW(0, 2.0, -1.2).toArray() }; });
  // S9 wide: houses climb the hill in waves
  fol(T0(9), (t, u) => { const k = ease.cruise(u), a = lerp(0.95, 0.55, k); return { pos: [Math.sin(a) * lerp(105, 82, k), lerp(42, 30, k), Math.cos(a) * lerp(105, 82, k)], look: [0, 9, 0] }; });
  // S10 vertical rise up the stacked houses, the wall rises at the base
  fol(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(22, 14, k), lerp(3, 36, k), lerp(70, 58, k)], look: [lerp(8, 2, k), lerp(8, 17, k), lerp(32, 4, k)] }; });
  // S11 fly at the single gate behind the file of people
  fol(T0(11), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(3.5, 0.8, k), lerp(3.4, 2.6, k), lerp(84, 54, k)], look: [0, lerp(3.4, 3.2, k), lerp(40, 30, k)] }; });
  // S12 Gus close-up at the foot of the wall
  fol(T0(12), (t, u) => { const k = ease.cruise(u); return { pos: G1.clone().add(V3(lerp(0.2, 1.0, k), lerp(0.75, 0.6, k), lerp(3.0, 2.3, k))).toArray(), look: G1.clone().add(V3(0.5, 0.32, 0)).toArray() }; });
  // S13-S14 storm rolls in, rain, the town melts
  fol(T0(13), (t, u) => { const k = ease.cruise(u), a = lerp(0.65, 0.05, k), r = lerp(92, 62, k); return { pos: [Math.sin(a) * r, lerp(34, 20, k), Math.cos(a) * r], look: [0, lerp(14, 10, k), 0] }; });
  // S15 families walk down to new homes, melted town behind
  fol(T0(15), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(11, 17, k), lerp(2.2, 2.8, k), lerp(67, 70, k)], look: [lerp(2, 9, k), lerp(2.0, 2.6, k), lerp(52, 58, k)] }; });
  // S16 orbit the scaffolded house as the restored set firms up
  fol(T0(16), (t, u) => { const k = ease.cruise(u), a = hero.ry + lerp(0.6, -0.3, k), r = lerp(17, 13, k); return { pos: [hero.x + Math.sin(a) * r, hero.y + lerp(10, 7.5, k), hero.z + Math.cos(a) * r], look: [hero.x, hero.y + 3.5, hero.z] }; });
  // S17 golden hero orbit
  fol(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(1.05, 0.4, k), r = lerp(88, 72, k); return { pos: [Math.sin(a) * r, lerp(38, 30, k), Math.cos(a) * r], look: [0, 11, 0] }; });
  // S18 Gus on the wall top; camera slides alongside (constant distance, never pulls away)
  fol(T0(18), (t, u) => {
    const G = GP.clone(); G.y += 0.3;
    const k = ease.linear(u), d = 4.65, a = lerp(0.55, 0.15, k), e = 0.32;
    const fw = V3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    return { pos: G.clone().addScaledVector(fw, d).toArray(), look: G.clone().add(V3(0, 1.2, 0)).toArray() };
  });

  const punchT = [raidT, egT, kmT, forestT, fuelT, crustT, kersT, palmT, mmT, hardT, coolT, yrsT, st5T, oneT, flatT, waterT, y26T, daysT, slumpT, y18T, T0(17) + 0.3];
  dir.punch(punchT.map(t => ({ t, amount: 6 })));

  // ---------------- sound ----------------
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [raidT, siwaT, kmT, stoneT, timbT, kilnT, forestT, fuelT, lakesT, crustT, kersT, glueT, palmT, mmT, hardT, thickT, coolT, yrsT, shaliT, st5T, wallT, weakT, oneT, weakness, waterT, y26T, slumpT, belowT, y18T, sameT, T0(17) + 0.3, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 8; i++) sfx.push({ t: COURSE0 + i * (COURSE1 - COURSE0) / 8, type: 'thud' });
  for (let i = 0; i < 7; i++) sfx.push({ t: palmT - 0.1 + i * 0.12, type: 'thud' });
  sfx.push({ t: liftT - 1.0, type: 'thud' }, { t: flatT, type: 'ding' }, { t: rainT, type: 'thud' }, { t: repT, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
