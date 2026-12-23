// Colosseum — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { A, B, AA, AB, STOREY, NB, arcSamples, ringGeo, diskGeo, groundGeo, InstSet, textPlane, roman, dynLabel, boat, oxCart, lion, colossus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const TRAV = 0xe3d6bd, TRAV2 = 0xefe6d2, DARK = 0x6f604c;

  // ---------------- ground, lake, Nero's portico ----------------
  const groundMat = kit.mat(P.ground, { unique: true });
  const ground = new THREE.Mesh(groundGeo(1800, 1800, AA, AB), groundMat); ground.receiveShadow = true; scene.add(ground);
  const plazaMat = kit.mat(0x6e5a3e, { unique: true });
  const plaza = new THREE.Mesh(ringGeo(122, 102, AA, AB, 0.12), plazaMat); plaza.receiveShadow = true; scene.add(plaza);
  const waterMat = kit.mat(P.water, { unique: true, roughness: 0.3, metalness: 0.1 });
  const lake = new THREE.Mesh(diskGeo(121, 101), waterMat); lake.position.y = 0.35; lake.receiveShadow = true; scene.add(lake);

  const portico = new THREE.Group(); scene.add(portico);
  const colPts = arcSamples(150, 130, 150).pts;
  new InstSet(portico, kit.mat(0xf1e9d8), colPts.map(p => ({ x: p.x, y0: 0, z: p.z, w: 1.1, h: 7.5, d: 1.1, r: p.rot })), { geo: new THREE.CylinderGeometry(0.5, 0.5, 1, 8) });
  const pr = new THREE.Mesh(ringGeo(152.5, 132.5, 146.5, 126.5, 1.4, 200), kit.mat(0xe7dcc4)); pr.position.y = 7.5; pr.castShadow = true; portico.add(pr);
  const pr2 = new THREE.Mesh(ringGeo(153, 133, 146, 126, 0.8, 200), kit.mat(0xc0623b)); pr2.position.y = 8.9; portico.add(pr2);
  colossus(kit, scene, [-128, -30], 30);

  // boats on Nero's lake
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const b = boat(kit, scene, [0xd9a63a, 0xe2b04a, 0xc98f2e][n % 3]); b.scale.setScalar(1.5);
    boats.push({ g: b, ra: [110, 100, 92, 84, 66, 104][n], rb: [92, 84, 74, 68, 52, 86][n], a0: [1.62, 1.5, 1.85, 1.3, 0.6, 3.6][n], v: [0.07, -0.06, 0.05, -0.07, -0.08, 0.05][n] });
  }

  // ---------------- Rome around it ----------------
  const city = new THREE.Group(); scene.add(city);
  const rC = rng(80), walls = [], roofs = [];
  for (let x = -440; x < 440; x += 24) for (let z = -400; z < 420; z += 24) {
    const cx = x + 12, cz = z + 12;
    if ((cx / 178) ** 2 + (cz / 158) ** 2 < 1) continue;
    if (Math.abs(cz) < 14 && cx < 0) continue;            // Via Sacra (west)
    if (Math.abs(cx) < 14 && cz > 0) continue;            // road south
    if (Math.abs(cz - 230) < 14) continue;                // cross street
    if (rC() > 0.82) continue;
    const w = 12 + rC() * 8, d = 12 + rC() * 8, h = 7 + Math.pow(rC(), 1.8) * 16, rot = (rC() - 0.5) * 0.1;
    walls.push({ x: cx, y0: 0, z: cz, w, h, d, r: rot, c: [0xe8d6b4, 0xdcc39a, 0xefe3cc, 0xd8b88f][Math.floor(rC() * 4)] });
    roofs.push({ x: cx, y0: h, z: cz, w: w + 1, h: 1.2, d: d + 1, r: rot });
  }
  new InstSet(city, kit.mat(0xffffff), walls, { color: e => e.c });
  new InstSet(city, kit.mat(0xc0623b), roofs);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), kit.mat(0x9cbf74)); hill.scale.set(150, 40, 120); hill.position.set(-300, -12, 300); hill.receiveShadow = true; scene.add(hill);
  const rT = rng(9);
  for (let i = 0; i < 40; i++) kit.tree(scene, [-300 + (rT() - 0.5) * 220, 18 + rT() * 6, 300 + (rT() - 0.5) * 160], 2 + rT() * 1.5);
  for (let i = 0; i < 26; i++) { const a = rT() * Math.PI * 2; kit.tree(scene, [Math.cos(a) * (160 + rT() * 12), 0, Math.sin(a) * (140 + rT() * 10)], 1.6 + rT()); }
  // carts + walkers on the roads
  const carts = [];
  for (let n = 0; n < 5; n++) { const c = oxCart(kit, scene, [0xd8cdb4, 0xe3d6bd, 0xb8322a][n % 3]); carts.push({ g: c, n }); }
  const roadPeople = [];
  for (let n = 0; n < 50; n++) roadPeople.push({ p: kit.person(scene, [0, 0, 0]), n, v: (n % 2 ? 1 : -1) * (1.2 + (n % 5) * 0.2), off: (n * 53) % 300, lane: (n % 4 - 1.5) * 2.5, road: n % 2 });

  // ---------------- the Colosseum (group can sink) ----------------
  const colo = new THREE.Group(); scene.add(colo);
  const bays = arcSamples(A, B, NB, 0).pts;          // bay centres (bay 20 = front, +z axis)
  const bnds = arcSamples(A, B, NB, 0.5).pts;        // bay boundaries (piers)
  const bayW = 2 * Math.PI * Math.sqrt((A * A + B * B) / 2) / NB;
  const angDist = th => { let d = Math.abs(((th - Math.PI / 2) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI); return d / Math.PI; }; // 0 front .. 1 back

  // cavea (stepped bowl of seats) + podium
  const cavea = new THREE.Group(); colo.add(cavea);
  const NT = 10, tierY = i => 5 + i * 3.6, frac = i => i / NT * 0.92;
  const ell = f => [lerp(AA + 3, A - 7.5, f), lerp(AB + 3, B - 7.5, f)];
  for (let i = 0; i < NT; i++) {
    const [ai, bi] = ell(frac(i));
    const m = new THREE.Mesh(ringGeo(A - 7.4, B - 7.4, ai, bi, tierY(i), 120), kit.mat(i % 2 ? 0xd9ccb2 : 0xcdbf9f));
    m.castShadow = m.receiveShadow = true; cavea.add(m);
  }
  const podium = new THREE.Mesh(ringGeo(AA + 3.2, AB + 3.2, AA, AB, 5.4, 120), kit.mat(0xf4efe4)); podium.castShadow = podium.receiveShadow = true; cavea.add(podium);
  // seated crowd (instanced), on tiers 1..9
  const rS = rng(50), seats = [];
  for (let i = 1; i < NT; i++) {
    const n = Math.round(150 + i * 30);
    for (let q = 0; q < n; q++) {
      const th = rS() * Math.PI * 2, f = lerp(frac(i), frac(i + 1 < NT ? i + 1 : i) + (i + 1 < NT ? 0 : 0.06), 0.15 + rS() * 0.7);
      const [a, b] = ell(f);
      seats.push({ x: Math.cos(th) * a, y0: tierY(i), z: Math.sin(th) * b, w: 0.7, h: 1.1, d: 0.7, r: -th, arr: rS(), ph: rS() * 6.28, th });
    }
  }
  const crowdCols = [0xf4efe4, 0xf4efe4, 0xb8322a, 0x4f6fa8, 0xd9a63a, 0x6c8f4a, 0x8a5a3a, 0x9b7fd1];
  const seatSet = new InstSet(cavea, kit.mat(0xffffff), seats, { color: (e, i) => crowdCols[i % crowdCols.length], geo: new THREE.CylinderGeometry(0.32, 0.4, 1, 6) });

  // naive outer wall with ONE gate
  const naive = new THREE.Group(); colo.add(naive);
  const nw = new THREE.Mesh(ringGeo(A - 2, B - 2, A - 7.5, B - 7.5, 14, 140), kit.mat(TRAV)); nw.castShadow = nw.receiveShadow = true; naive.add(nw);
  kit.box(naive, [7, 9, 2], 0x2b241c, [0, 0, B - 1.6]);
  kit.box(naive, [9, 1.4, 2.4], TRAV2, [0, 9, B - 1.4]);

  // facade storeys (arcades 0..2 + attic 3)
  const storeys = [];
  const capSize = [[1.5, 0.5, 1.2], [2.1, 0.7, 1.0], [1.6, 1.4, 1.3]];   // Doric / Ionic / Corinthian capitals
  for (let s = 0; s < 3; s++) {
    const y0 = STOREY[s], h = STOREY[s + 1] - y0, oh = h * (s === 0 ? 0.7 : 0.66);
    const g = new THREE.Group(); colo.add(g);
    const stone = [], cols = [], caps = [];
    bnds.forEach((p, k) => {
      const dist = angDist(p.th);
      stone.push({ x: p.x - p.nx * 0.4, y0, z: p.z - p.nz * 0.4, w: 2.6, h, d: 3.4, r: p.rot, dist });
      cols.push({ x: p.x + p.nx * 1.55, y0, z: p.z + p.nz * 1.55, w: 1.0, h: h - 1.4 - capSize[s][1], d: 0.8, r: p.rot, dist });
      caps.push({ x: p.x + p.nx * 1.6, y0: y0 + h - 1.4 - capSize[s][1], z: p.z + p.nz * 1.6, w: capSize[s][0], h: capSize[s][1], d: capSize[s][2], r: p.rot, dist });
    });
    bays.forEach(p => stone.push({ x: p.x - p.nx * 0.4, y0: y0 + oh, z: p.z - p.nz * 0.4, w: bayW + 0.3, h: h - oh, d: 3.2, r: p.rot, dist: angDist(p.th) }));
    const inner = new THREE.Mesh(ringGeo(A - 5.6, B - 5.6, A - 7.4, B - 7.4, h, 140), kit.mat(DARK)); inner.position.y = y0; g.add(inner);
    const floor = new THREE.Mesh(ringGeo(A - 1.5, B - 1.5, A - 7.4, B - 7.4, 0.5, 140), kit.mat(0x8c7c64)); floor.position.y = y0 + oh + 0.3; g.add(floor);
    const band = new THREE.Mesh(ringGeo(A + 2.2, B + 2.2, A - 1.6, B - 1.6, 1.4, 160), kit.mat(TRAV2)); band.position.y = y0 + h - 1.4; band.castShadow = true; g.add(band);
    storeys.push({ g, y0, h, inner, floor, band,
      stone: new InstSet(g, kit.mat(TRAV), stone), cols: new InstSet(g, kit.mat(TRAV2), cols), caps: new InstSet(g, kit.mat(0xf6efdf), caps) });
  }
  // attic
  const attic = new THREE.Group(); attic.position.y = STOREY[3]; colo.add(attic);
  const AH = STOREY[4] - STOREY[3];
  const aw = new THREE.Mesh(ringGeo(A + 0.4, B + 0.4, A - 2.6, B - 2.6, AH, 160), kit.mat(TRAV)); aw.castShadow = aw.receiveShadow = true; attic.add(aw);
  const atTop = new THREE.Mesh(ringGeo(A + 1.6, B + 1.6, A - 2.6, B - 2.6, 1.2, 160), kit.mat(TRAV2)); atTop.position.y = AH - 1.2; attic.add(atTop);
  new InstSet(attic, kit.mat(TRAV2), bnds.map(p => ({ x: p.x + p.nx * 0.6, y0: 0, z: p.z + p.nz * 0.6, w: 1.1, h: AH - 1.2, d: 0.6, r: p.rot })));
  new InstSet(attic, kit.mat(0x3a3128), bays.filter((p, k) => k % 2 === 0).map(p => ({ x: p.x + p.nx * 0.35, y0: 4.5, z: p.z + p.nz * 0.35, w: 2.0, h: 2.8, d: 0.3, r: p.rot })));
  new InstSet(attic, kit.mat(0xd9a63a, { metalness: 0.5, roughness: 0.4 }), bays.filter((p, k) => k % 2 === 1).map(p => ({ x: p.x + p.nx * 0.45, y0: 4.2, z: p.z + p.nz * 0.45, w: 2.6, h: 3.2, d: 0.3, r: p.rot })));   // gilded shields
  // masts for the velarium (240) and corbels
  const mastPts = arcSamples(A - 0.9, B - 0.9, 240).pts;
  const masts = new InstSet(colo, kit.mat(0x8a6a4a), mastPts.map((p, i) => ({ x: p.x + p.nx * 1.5, y0: STOREY[4] - 4, z: p.z + p.nz * 1.5, w: 0.5, h: 16, d: 0.5, r: p.rot, dist: angDist(Math.atan2(p.z / B, p.x / A)) })), { geo: new THREE.CylinderGeometry(0.5, 0.5, 1, 6) });
  // painted numerals over the ground-floor arches (76 numbered; 4 axial bays reserved)
  const numerals = []; let num = 0;
  bays.forEach((p, k) => {
    const axial = k % 20 === 0;
    const txt = axial ? '' : roman(++num);
    if (!txt) return;
    const m = textPlane(colo, txt, 1.3);
    m.position.set(p.x + p.nx * 1.4, STOREY[0] + 10.5 * 0.7 + 1.1, p.z + p.nz * 1.05); m.rotation.y = p.rot;
    numerals.push({ m, k, txt });
  });
  // iron clamps (x-ray dots on the facade piers)
  const clampList = [];
  bnds.forEach(p => { for (let s = 0; s < 3; s++) for (const f of [0.25, 0.55, 0.85]) clampList.push({ x: p.x + p.nx * 2.05, y0: STOREY[s] + (STOREY[s + 1] - STOREY[s]) * f, z: p.z + p.nz * 0.95, w: 2.4, h: 0.7, d: 0.4, r: p.rot, dist: angDist(p.th) }); });
  const clampMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.6 });
  const clamps = new InstSet(colo, clampMat, clampList, { cast: false });

  // velarium (60 striped panels that unfold from the rim)
  const NP = 60, velPos = [new Float32Array(NP / 2 * 18), new Float32Array(NP / 2 * 18)];
  const velGeo = velPos.map(a => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); return g; });
  const vel = velGeo.map((g, i) => { const m = new THREE.Mesh(g, kit.mat(i ? 0xb8322a : 0xf4ecd8, { unique: true })); m.material.side = THREE.DoubleSide; m.castShadow = true; m.frustumCulled = false; colo.add(m); return m; });
  const setVel = k => {
    const cnt = [0, 0];
    for (let i = 0; i < NP; i++) {
      const t0 = i / NP * Math.PI * 2, t1 = (i + 1) / NP * Math.PI * 2, arr = velPos[i % 2];
      const O = th => [Math.cos(th) * (A - 1), 58, Math.sin(th) * (B - 1)];
      const I = th => { const o = O(th), inn = [Math.cos(th) * (AA + 12), 47, Math.sin(th) * (AB + 10)]; return o.map((v, j) => lerp(v, inn[j], k)); };
      const q = [O(t0), O(t1), I(t1), O(t0), I(t1), I(t0)].flat();
      arr.set(q, cnt[i % 2]); cnt[i % 2] += 18;
    }
    velGeo.forEach(g => { g.attributes.position.needsUpdate = true; g.computeVertexNormals(); });
    vel.forEach(m => (m.visible = k > 0.01));
  };

  // ---------------- underground: foundations + hypogeum ----------------
  const clay = new THREE.Mesh(diskGeo(150, 130), kit.mat(0xb4743c)); clay.position.y = -12.3; scene.add(clay); clay.visible = false;
  const found = new THREE.Mesh(ringGeo(A + 12, B + 12, AA + 0.7, AB + 0.7, 12), kit.mat(0x7d7870, { unique: true })); found.position.y = -12; scene.add(found);
  const hyp = new THREE.Group(); scene.add(hyp);
  const pitW = new THREE.Mesh(ringGeo(AA + 0.7, AB + 0.7, AA, AB, 7.2), kit.mat(0x9b8a70)); pitW.position.y = -7.1; hyp.add(pitW);
  const pitF = new THREE.Mesh(diskGeo(AA + 0.2, AB + 0.2), kit.mat(0x7d6d56)); pitF.position.y = -7; pitF.receiveShadow = true; hyp.add(pitF);
  for (const z of [-21, -17.5, -12.5, -7.5, -2.5, 2.5, 7.5, 12.5, 17.5, 21]) {
    const half = AA * Math.sqrt(Math.max(0, 1 - (z / AB) ** 2)) - 1.2;
    if (half < 3) continue;
    for (let x = -half; x < half; x += 9) kit.box(hyp, [Math.min(7, half - x), 6.2, 0.8], 0xa8977a, [x + Math.min(7, half - x) / 2, -7, z]);
  }
  const lifts = [], rL = rng(28);
  for (let n = 0; n < 28; n++) {
    const z = [-10, -5, 0, 5, 10, -15, 15][n % 7], half = AA * Math.sqrt(1 - (z / AB) ** 2) - 4;
    const x = -half + ((Math.floor(n / 7) + 0.5) / 4) * 2 * half;
    const g = new THREE.Group(); g.position.set(x, -6.8, z); hyp.add(g);
    kit.box(g, [2.6, 0.3, 2.6], 0x8a6a4a, [0, 0, 0]);
    for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) kit.box(g, [0.15, 2.4, 0.15], 0x5a3d26, [dx, 0.3, dz]);
    const li = n % 3 === 0 ? lion(kit, g, 0.9) : null; if (li) li.position.y = 0.3;
    const shaft = kit.rod(hyp, [x, -7, z], [x, 0, z], 0.08, 0x333333);
    lifts.push({ g, li, ph: rL() * 6.28, sp: 0.8 + rL() * 0.5 });
  }
  const capstans = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); g.position.set(-25 + n * 10, -7, 0); hyp.add(g);
    kit.box(g, [0.8, 3, 0.8], 0x5a3d26, [0, 0, 0]);
    const rot = new THREE.Group(); g.add(rot);
    kit.box(rot, [5, 0.3, 0.3], 0x8a6a4a, [0, 1.6, 0]); kit.box(rot, [0.3, 0.3, 5], 0x8a6a4a, [0, 1.6, 0]);
    for (let q = 0; q < 4; q++) { const w = kit.person(rot, [Math.cos(q * Math.PI / 2) * 2.3, 0, Math.sin(q * Math.PI / 2) * 2.3]); w.rotation.y = -q * Math.PI / 2; }
    capstans.push(rot);
  }

  // arena floor: two wooden halves (slide apart) + sand layer
  const half = sgn => {
    const s = new THREE.Shape(), N = 48;
    for (let i = 0; i <= N; i++) { const th = i / N * Math.PI; const x = AA * Math.cos(th), y = AB * Math.sin(th); i ? s.lineTo(x, y) : s.moveTo(x, y); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false }); g.rotateX(Math.PI / 2); if (sgn < 0) g.rotateY(Math.PI);
    return g;
  };
  const woodMat = kit.mat(0xa0784c, { unique: true });
  const floorHalves = [1, -1].map(sgn => {
    const g = new THREE.Group(); scene.add(g);
    const m = new THREE.Mesh(half(sgn), woodMat); m.position.y = 0.2; m.receiveShadow = true; m.castShadow = true; g.add(m);
    for (let z = 2; z < AB; z += 2.2) { const w = AA * Math.sqrt(1 - (z / AB) ** 2) * 2 - 1; kit.box(g, [w, 0.06, 0.12], 0x6e4f30, [0, 0.2, z * sgn]); }
    return { g, sgn };
  });
  const trap = new THREE.Group(); trap.position.set(6, 0.25, 3); floorHalves[0].g.add(trap);
  const trapLid = kit.box(trap, [2.6, 0.12, 2.6], 0x3a2c1e, [0, 0, 1.3]); trap.userData.lid = trapLid;
  const sandMat = kit.mat(0xe9d6a6, { unique: true });
  const sand = new THREE.Mesh(diskGeo(AA - 0.1, AB - 0.1), sandMat); sand.position.y = 0.3; sand.receiveShadow = true; scene.add(sand);
  const streams = [];
  for (let n = 0; n < 6; n++) streams.push(kit.rod(scene, [-24 + n * 9.5, 40, (n % 2 ? 6 : -6)], [-24 + n * 9.5, 0.3, (n % 2 ? 6 : -6)], 0.5, 0xe9d6a6));

  // ---------------- people & props for beats ----------------
  // the crowd at the single gate -> later streams through 80 arches
  const rJ = rng(3), jam = [];
  const frontBays = bays.map((p, k) => ({ p, k })).filter(o => o.p.z > 45 && Math.abs(o.p.x) < 60);
  for (let n = 0; n < 220; n++) {
    const u = rJ(), w = 4 + u * 26;
    const x = (rJ() - 0.5) * w * 1.6, z = B + 1.5 + u * 30 + rJ() * 2;
    const tb = frontBays[Math.floor(rJ() * frontBays.length)].p;
    jam.push({ p: kit.person(scene, [x, 0, z]), x, z, ph: rJ() * 6.28, tb, del: rJ() });
  }
  const bMove = kit.bubble(scene, 'MOVE!', [-7, 3.4, B + 12], 3); bMove.visible = false;
  const bOuch = kit.bubble(scene, 'OUCH!', [8, 3.4, B + 10], 3); bOuch.visible = false;

  // construction yard: travertine blocks, treadwheel crane, workers
  const YX = 40, YZ = 93, yard = new THREE.Group(); yard.position.set(YX, 0, YZ); scene.add(yard);
  const blkMat = kit.mat(TRAV, { unique: true, transparent: true });
  const blocks = [];
  for (let n = 0; n < 6; n++) {
    const b = kit.box(yard, [3.2, 1.4, 2.4], 0, [n % 2 ? 0.25 : -0.25, n * 1.42, 0], { material: blkMat });
    blocks.push({ b, y: n * 1.42 + 0.7, x: n % 2 ? 0.25 : -0.25 });
  }
  const yclamps = [];
  for (let n = 1; n < 6; n++) for (const x of [-0.9, 0.9]) { const c = kit.box(yard, [0.9, 0.3, 0.35], 0, [x, n * 1.42 - 0.15, 1.15], { material: clampMat }); c.visible = false; yclamps.push(c); }
  // treadwheel crane
  const crane = new THREE.Group(); crane.position.set(-7, 0, 0); yard.add(crane);
  kit.rod(crane, [-1.5, 0, 0], [2.5, 12, 0], 0.25, 0x6e4f30, { shadow: true });
  kit.rod(crane, [-1.5, 0, 3], [2.5, 12, 0], 0.25, 0x6e4f30, { shadow: true });
  kit.rod(crane, [2.5, 12, 0], [7, 0.5, 6], 0.08, 0x333333);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.25, 6, 18), kit.mat(0x8a6a4a)); wheel.position.set(-2.5, 2.9, 1.5); wheel.castShadow = true; crane.add(wheel);
  for (let q = 0; q < 6; q++) { const sp = kit.box(wheel, [0.15, 5.2, 0.15], 0x6e4f30, [0, 0, 0], { center: true }); sp.rotation.z = q * Math.PI / 6; }
  const runner = kit.person(crane, [-2.5, 0.4, 1.5]);
  const hang = kit.box(crane, [2, 1, 1.6], TRAV, [2.5, 6, 0]);
  const hangRope = kit.rod(crane, [2.5, 12, 0], [2.5, 7, 0], 0.06, 0x333333);
  const workers = [kit.person(yard, [2.6, 0, 1.8]), kit.person(yard, [-2.8, 0, 2.2]), kit.person(yard, [1.2, 0, 3.4])];
  const warn = kit.label(scene, '!', [20, 22, B + 2], 8, { color: '#ff4a2e', stroke: '#ffffff' }); warn.visible = false;
  const warnY = kit.label(yard, '!', [0, 11.5, 0], 3.6, { color: '#ff4a2e', stroke: '#ffffff' }); warnY.visible = false;

  // sailors on the attic (velarium)
  const sailors = [];
  for (let n = 0; n < 8; n++) { const p = mastPts[(110 + n * 3) % 240]; sailors.push(kit.person(colo, [p.x - p.nx * 1.0, STOREY[4], p.z - p.nz * 1.0])); }

  // fighters + lions in the arena (finale)
  const fighters = [], lions = [];
  for (let n = 0; n < 6; n++) fighters.push(kit.person(scene, [0, 0.3, 0], 1.1));
  for (let n = 0; n < 3; n++) lions.push(lion(kit, scene, 1.3));
  const banners = [];
  for (let n = 0; n < 24; n++) { const p = mastPts[n * 10]; const b = kit.box(colo, [0.15, 3.2, 2.4], [0xb8322a, 0xd9a63a, 0x4f6fa8][n % 3], [p.x + p.nx * 1.5, STOREY[4] + 8, p.z + p.nz * 1.5 + 0], { unique: false }); b.rotation.y = p.rot + Math.PI / 2; b.userData.r = b.rotation.y; banners.push(b); }

  // Gus
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const gusLift = kit.box(scene, [2.4, 0.3, 2.4], 0x8a6a4a, [6, -3, 4.3]); gusLift.visible = false;

  // ---------------- labels ----------------
  const lbl80 = dynLabel(scene, 6, '80 ARCHES'); lbl80.position.set(0, 34, B + 6); lbl80.visible = false;
  const lblNum = kit.label(scene, 'ARCH XXIII', [0, 0, 0], 2.6); lblNum.visible = false;
  const lblRing = kit.label(scene, 'CONCRETE RING', [62, 6, 66], 6); lblRing.visible = false;
  const lblOrder = ['DORIC', 'IONIC', 'CORINTHIAN'].map((s, i) => { const l = kit.label(scene, s, [0, 0, 0], 4.2); l.visible = false; return l; });
  const lbl48 = kit.label(scene, '≈ 48 m', [0, 58, B + 4], 7); lbl48.visible = false;
  const lbl300 = kit.label(scene, '≈ 300 t OF IRON', [18, 36, B + 8], 6.5); lbl300.visible = false;
  const bHot = kit.bubble(scene, 'So hot!', [0, 0, 0], 3); bHot.visible = false;
  const lbl240 = kit.label(scene, '≈ 240 MASTS', [0, 50, -40], 8); lbl240.visible = false;
  const lbl28 = kit.label(scene, '28 LIFTS', [8, 6, 0], 3.4); lbl28.visible = false;
  const lblSand = kit.label(scene, 'HARENA = SAND', [-2, 8, 0], 3.6); lblSand.visible = false;
  const bGus = kit.bubble(scene, 'GUS! GUS!', [0, 0, 0], 2.2); bGus.visible = false;
  const lblDay = dynLabel(scene, 7, 'DAY 100'); lblDay.position.set(0, 18, 0); lblDay.visible = false;
  const title = kit.label(scene, 'COLOSSEUM', [0, 85, 0], 24); title.visible = false;
  const sub = kit.label(scene, 'Rome · AD 80', [0, 57, 0], 10); sub.visible = false;
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); bNext.visible = false;

  // pick an attic spot for Gus at the end that the camera can see
  scene.updateMatrixWorld(true);
  const occ = []; colo.traverse(o => o.isMesh && occ.push(o));
  const gusCands = mastPts.filter(p => p.z > 30 && p.x < 0 && p.x > -60).map(p => ({ g: [p.x - p.nx * 1.3, STOREY[4], p.z - p.nz * 1.3], p }));
  const camEnd = c => [c.g[0] - c.p.nx * 7, c.g[1] + 3.5, c.g[2] - c.p.nz * 7], camStart = c => [c.g[0] - c.p.nx * 14 + 5, c.g[1] + 8, c.g[2] - c.p.nz * 14];
  const gc = gusCands.find(c => [camEnd(c), camStart(c)].every(cp => kit.isClear(occ, cp, [c.g[0], c.g[1] + 0.8, c.g[2]], 0.6))) || gusCands[0];
  const gusSpot = gc.g;

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const W = words || [];
  const at = re => (W.find(w => re.test(w.w)) || {}).s;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    // lake drains in S1, mud turns into a paved plaza
    const drain = prog(t, T0(1) + 0.2, 1.6, ease.inOut);
    lake.visible = drain < 0.999; lake.position.y = lerp(0.35, -0.2, drain); lake.scale.set(1 - drain * 0.9, 1, 1 - drain * 0.9);
    plazaMat.color.setHex(0x6e5a3e).lerp(new THREE.Color(0xd8cbb0), prog(t, T0(4), 3));
    boats.forEach(b => { const a = b.a0 + b.v * t; b.g.visible = t < T0(1) + 1.2; b.g.position.set(Math.cos(a) * b.ra, lerp(0.35, -1.5, drain), Math.sin(a) * b.rb); b.g.rotation.y = Math.atan2(-Math.cos(a) * b.rb * Math.sign(b.v), -Math.sin(a) * b.ra * Math.sign(b.v)) + Math.PI / 2 * 0 ; b.g.rotation.y = -Math.atan2(Math.cos(a) * b.rb, -Math.sin(a) * b.ra) + (b.v < 0 ? Math.PI : 0); b.g.userData.row(t + b.a0); });
    carts.forEach(c => { const n = c.n, u = (((t * 2.2 + n * 70) % 340) + 340) % 340; if (n % 2) { c.g.position.set(-180 - u, 0, n % 4 === 1 ? 3 : -3); c.g.rotation.y = Math.PI; } else { c.g.position.set(n % 4 === 0 ? -3 : 3, 0, 160 + u); c.g.rotation.y = -Math.PI / 2; } c.g.userData.roll(t); });
    roadPeople.forEach(r => { const u = (((r.off + r.v * t) % 300) + 300) % 300; if (r.road) r.p.position.set(-178 - u, 0, r.lane); else r.p.position.set(r.lane, 0, 158 + u); r.p.position.y = Math.abs(Math.sin(t * 8 + r.n)) * 0.1; });

    // the Colosseum appears in S1 (bowl), arches S4, storeys S8
    const built = t >= T0(1) + 0.9;
    colo.visible = built;
    const bowlUp = prog(t, T0(1) + 0.9, 1.4, ease.out);
    const sc = t < T0(4) ? 0.33 * bowlUp : t < T0(8) ? lerp(0.33, 0.45, prog(t, T0(4) + 0.4, 1.4)) : lerp(0.45, 1, prog(t, T0(8) + 0.8, 3.6));
    cavea.scale.y = Math.max(0.001, sc);
    naive.visible = t < T0(4) + 1.2; naive.scale.y = Math.max(0.001, (t < T0(4) ? bowlUp : 1 - prog(t, T0(4) + 0.2, 1.0)));
    // sinking (S6) and recovery (S7)
    const sink = prog(t, T0(6) + 0.3, 2.2, ease.in) * (1 - prog(t, T0(7) + 1.2, 2.4));
    colo.position.y = -3.5 * sink; colo.rotation.z = 0.03 * sink + (t >= T0(6) && t < T0(7) ? Math.sin(t * 30) * 0.002 : 0);
    show(warn, t, T0(6) + 0.6, T0(7));

    const arcK = (e) => prog(t, T0(4) + 0.3 + e.dist * 2.2, 0.55, ease.out);
    const stK = [arcK, e => prog(t, T0(8) + 1.0 + e.dist * 0.7, 0.8, ease.out), e => prog(t, T0(8) + 2.2 + e.dist * 0.7, 0.8, ease.out)];
    const growing = t >= T0(4) && t < T0(9);
    const wob = t >= T0(9) && t < T0(10) + 0.3 ? 1 : 0;
    storeys.forEach((st, s) => {
      st.g.visible = t >= T0(s === 0 ? 4 : 8);
      if (!st.g.visible) return;
      if (growing || wob || st.g.userData.dirty) {
        const f = e => { const k = stK[s](e); return wob ? { k, dx: Math.sin(t * 23 + e.dist * 40 + s) * 0.12, dz: Math.cos(t * 19 + e.dist * 30) * 0.12 } : k; };
        st.stone.apply(f); st.cols.apply(f); st.caps.apply(e => ({ k: stK[s](e) > 0.98 ? 1 : 0 }));
        st.g.userData.dirty = growing || wob;
      }
      const kk = s === 0 ? prog(t, T0(4) + 0.3, 2.8) : stK[s]({ dist: 0.5 });
      st.inner.scale.y = Math.max(0.001, kk); st.floor.visible = st.band.visible = kk > 0.9;
    });
    const atK = prog(t, T0(8) + 3.3, 0.9, ease.out);
    attic.visible = atK > 0.001; attic.scale.y = Math.max(0.001, atK);
    // labels for arches & orders
    vis(lbl80, t, T0(4) + 0.4, T0(5)); if (lbl80.visible) { pop(lbl80, t, T0(4) + 0.4); lbl80.userData.set(`${Math.max(1, Math.round(80 * prog(t, T0(4) + 0.4, 2.4, ease.linear)))} ARCHES`); }
    const ordT = [T0(8) + 0.1, T0(8) + 1.3, T0(8) + 2.5];
    lblOrder.forEach((l, s) => { const p = bays[20 + 3]; l.position.set(p.x + 6, STOREY[s] + 7.5, p.z + 6); show(l, t, ordT[s], ordT[s] + 1.15); });
    show(lbl48, t, T0(8) + 3.8, T0(9));
    numerals.forEach(o => (o.m.visible = t >= T0(4) + 0.3 + angDist(bays[o.k].th) * 2.2 + 0.4));

    // S3 jam -> S4/S5 people stream through the arches
    const jamOn = t >= T0(2) - 0.5 && t < T0(7);
    jam.forEach((j, n) => {
      j.p.visible = jamOn; if (!jamOn) return;
      if (t < T0(4) + 0.4) { j.p.position.set(j.x + Math.sin(t * 6 + j.ph) * 0.25, Math.abs(Math.sin(t * 9 + j.ph)) * 0.15, j.z - Math.abs(Math.sin(t * 3 + j.ph)) * 0.4); return; }
      const out = new THREE.Vector3(j.tb.x + j.tb.nx * 4, 0, j.tb.z + j.tb.nz * 4), inn = new THREE.Vector3(j.tb.x - j.tb.nx * 6, 0, j.tb.z - j.tb.nz * 6);
      const k1 = prog(t, T0(4) + 0.4 + j.del * 1.5, 2.6, ease.linear), k2 = prog(t, T0(5) - 0.6 + j.del * 4, 1.6, ease.linear);
      const p = new THREE.Vector3(j.x, 0, j.z).lerp(out, k1).lerp(inn, k2);
      j.p.position.set(p.x, Math.abs(Math.sin(t * 9 + j.ph)) * 0.12, p.z); j.p.visible = k2 < 0.98;
    });
    show(bMove, t, T0(3) + 0.3, T0(3) + 2.1); show(bOuch, t, T0(3) + 2.1, T0(4));
    const nb = numerals.find(o => o.txt === 'XXIII').k; const nbp = bays[nb];
    lblNum.position.set(nbp.x + nbp.nx * 3, 12.4, nbp.z + nbp.nz * 3); show(lblNum, t, T0(5) + 1.6, T0(6));

    // S7 foundations x-ray
    const xr = t >= T0(7) && t < T0(8) ? prog(t, T0(7), 0.4) * (1 - prog(t, T1(7) - 0.4, 0.4)) : 0;
    [groundMat, plazaMat, woodMat, sandMat].forEach(m => { if (m.transparent !== xr > 0) m.needsUpdate = true; m.transparent = xr > 0; m.opacity = 1 - 0.75 * xr; m.depthWrite = xr < 0.5; });
    clay.visible = xr > 0.02;
    const pour = prog(t, T0(7) + 0.4, 2.6, ease.inOut);
    found.visible = t >= T0(7); found.scale.y = Math.max(0.001, pour);
    show(lblRing, t, T0(7) + 1.0, T0(8));

    // S9-S11 blocks: wobble, then clamps
    const yOn = t >= T0(9) - 0.2 && t < T0(12);
    yard.visible = yOn;
    const wobY = t >= T0(9) && t < T0(11) ? 1 - prog(t, T0(10) + 0.2, 0.5) : 0;
    blocks.forEach((b, n) => { b.b.position.set(b.x + Math.sin(t * 14 + n * 1.7) * 0.35 * wobY * n / 5, b.y, Math.cos(t * 11 + n) * 0.2 * wobY * n / 5); b.b.rotation.z = Math.sin(t * 13 + n * 2) * 0.09 * wobY * n / 5; });
    show(warnY, t, T0(9) + 0.4, T0(10));
    const cx = t >= T0(11) ? prog(t, T0(11), 0.5) : 0;
    if (blkMat.userData.tr !== cx > 0) { blkMat.needsUpdate = true; blkMat.userData.tr = cx > 0; } blkMat.transparent = cx > 0; blkMat.opacity = 1 - 0.55 * cx; blkMat.depthWrite = cx < 0.5;
    yclamps.forEach((c, n) => { c.visible = t >= T0(10) + 0.4 + n * 0.08; });
    wheel.rotation.z = -t * 1.6; runner.position.y = 0.3 + Math.abs(Math.sin(t * 7)) * 0.1;
    const hy = 2 + ((t * 1.2) % 8); hang.position.y = hy; hangRope.scale.y = Math.max(0.01, 12 - hy - 1);
    workers.forEach((w, n) => { w.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.25; w.rotation.y = Math.sin(t * 2 + n); });
    const clOn = t >= T0(11) && t < T0(12);
    clamps.m.visible = clOn;
    if (clOn) clamps.apply(e => ({ k: 1, s: prog(t, T0(11) + 0.8 + e.dist * 1.6, 0.3, ease.back) }));
    clampMat.emissiveIntensity = 0.6 + 1.2 * Math.max(0, Math.sin((t - T0(11)) * 5));
    show(lbl300, t, T0(11) + 1.0, T0(12));

    // seated crowd fills in S8, bobs when hot / cheering
    const fill = prog(t, T0(8) + 1.5, 3.5, ease.linear);
    const cheer = t >= T0(17) + 1.2 && t < T0(19) ? 1.3 : t >= T0(12) && t < T0(14) ? 0.8 : 0;
    if (t >= T0(8) && (fill < 1 || cheer || !seatSet.m.userData.done)) {
      seatSet.apply(e => ({ k: e.arr < fill ? 1 : 0, dy: cheer * Math.max(0, Math.sin(t * 9 + e.ph)) * 0.6 }));
      seatSet.m.userData.done = fill >= 1 && !cheer;
    }
    seatSet.m.visible = t >= T0(8);
    // velarium
    const masK = e => prog(t, T0(13) + 0.2 + e.dist * 1.2, 0.5, ease.out);
    masts.m.visible = t >= T0(13);
    if (t >= T0(13) && (t < T0(14) + 0.5 || !masts.m.userData.done)) { masts.apply(e => masK(e)); masts.m.userData.done = t >= T0(14) + 0.5; }
    const vk = t < T0(13) ? 0 : t < T0(19) ? prog(t, T0(13) + 1.5, 2.6, ease.inOut) : 1 - prog(t, T0(19), 1.2);
    setVel(vk);
    sailors.forEach((s, n) => { s.visible = t >= T0(13) && t < T0(14); s.rotation.z = Math.sin(t * 6 + n) * 0.25; });
    const hp = seats.find(e => e.y0 > 30 && e.z > 40 && Math.abs(e.x) < 12) || seats[0];
    bHot.position.set(hp.x, hp.y0 + 2.4, hp.z); show(bHot, t, T0(12) + 0.1, T0(13) + 0.6);
    show(lbl240, t, T0(13) + 1.4, T0(14));

    // S14-S16 arena floor opens, hypogeum, sand
    const open = t >= T0(14) && t < T0(16) + 1.2 ? prog(t, T0(14) + 0.3, 0.9) * (1 - prog(t, T0(16) + 0.2, 0.8)) : 0;
    floorHalves.forEach(h => (h.g.position.z = h.sgn * open * 30));
    const sandK = t < T0(14) ? 1 : t < T0(16) ? 1 - prog(t, T0(14) + 0.2, 0.3) : prog(t, T0(16) + 1.0, 2.2, ease.out);
    sand.visible = sandK > 0.01; sand.scale.set(Math.max(0.01, sandK), 1, Math.max(0.01, sandK));
    streams.forEach((s, n) => { s.visible = t >= T0(16) + 0.9 && t < T0(16) + 3.6; s.scale.x = s.scale.z = 1 + Math.sin(t * 30 + n) * 0.2; });
    hyp.visible = t >= T0(14) && t < T0(16) + 1.0;
    portico.visible = t < T0(4);
    lifts.forEach((l, n) => { const u = (Math.sin(t * l.sp + l.ph) + 1) / 2; l.g.position.y = lerp(-6.8, -0.6, u); if (l.li) { l.li.userData.walk(t); l.li.rotation.y = t * 0.6 + n; } });
    capstans.forEach((c, n) => (c.rotation.y = t * (0.9 + n * 0.1) * (n % 2 ? 1 : -1)));
    show(lbl28, t, T0(15) + 0.8, T0(16));
    show(lblSand, t, T0(16) + 1.6, T0(17));

    // S17 Gus rides a lift up through a trapdoor
    const gOn17 = t >= T0(17) && t < T0(18);
    const lidOpen = gOn17 ? prog(t, T0(17) + 0.7, 0.4, ease.out) * (1 - prog(t, T0(17) + 2.6, 0.4)) : 0;
    trapLid.rotation.x = 0; trap.rotation.x = -lidOpen * 1.8;
    const rise = prog(t, T0(17) + 0.8, 1.2, ease.out);
    gusLift.visible = gOn17 && rise < 1 && t < T0(17) + 2.6;
    gusLift.position.y = lerp(-3, 0.05, rise);
    bGus.position.set(-4, 6.5, -6); show(bGus, t, T0(17) + 2.4, T0(18));

    // S18 games: lions chase fighters around the arena, banners wave, day counter
    const gm = t >= T0(18) && t < T0(19);
    fighters.forEach((f, n) => { f.visible = gm; const a = t * 0.7 + n * 1.05; f.position.set(Math.cos(a) * 22, 0.3 + Math.abs(Math.sin(t * 9 + n)) * 0.2, Math.sin(a) * 12); });
    lions.forEach((l, n) => { l.visible = gm; const a = t * 0.7 + n * 2.1 - 0.5; l.position.set(Math.cos(a) * 22, 0.3, Math.sin(a) * 12); l.rotation.y = -a - Math.PI; l.userData.walk(t); });
    banners.forEach((b, n) => { b.visible = t >= T0(18); b.rotation.y = b.userData.r + Math.sin(t * 4 + n) * 0.4; });
    vis(lblDay, t, T0(18) + 0.3, T0(19)); if (lblDay.visible) { pop(lblDay, t, T0(18) + 0.3); lblDay.userData.set(`DAY ${Math.max(1, Math.round(100 * prog(t, T0(18) + 0.3, D(18) - 0.6, ease.inOut)))}`); }

    // Gus: S2 lands on the naive wall, S17 lift, S19-S20 attic
    let gOn = false;
    if (t >= T0(2) - 0.4 && t < T0(3) + 1.0) {
      gOn = true; const k = prog(t, T0(2) - 0.4, 1.0, ease.out);
      gus.position.set(lerp(30, 2, k), 14 + lerp(16, 0, k), lerp(B + 30, B - 3.5, k)); gus.rotation.y = -0.4; gus.userData.flap(t, k < 0.98);
    } else if (gOn17 && t >= T0(17) + 0.8) {
      gOn = true; const hop = prog(t, T0(17) + 2.2, 0.6, ease.out);
      gus.position.set(6 + hop * 1.5, gusLift.position.y + 0.15 + Math.sin(hop * Math.PI) * 1.2, 4.3 + hop * 1.5); gus.rotation.y = 0.8 + Math.sin(t * 3) * 0.2; gus.userData.flap(t, t > T0(17) + 2.0 && hop < 1 || t > T0(17) + 3.3);
    } else if (t >= T0(19) + 0.6) {
      gOn = true; const k = prog(t, T0(19) + 0.6, 1.8, ease.out);
      gus.position.set(gusSpot[0] + lerp(-40, 0, k), gusSpot[1] + lerp(30, 0, k), gusSpot[2] + lerp(30, 0, k)); gus.rotation.y = 0.9 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;

    // titles
    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));
    bNext.position.set(gusSpot[0] + 0.8, gusSpot[1] + 2.6, gusSpot[2] + 0.5); show(bNext, t, T0(20) + 0.6, 1e9);
  });
  setVel(0);

  // labels always draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const nbp = bays[numerals.find(o => o.txt === 'XXIII').k];
  const g = gusSpot;
  dir.add({ t0: 0, from: { pos: [-42, 5, 137], look: [-14, 1.5, 96] }, to: { pos: [26, 5.5, 138], look: [42, 1.5, 92] }, ease: ease.linear, push: 0, drift: 0.12 })
    .add({ t0: T0(1), from: { pos: [-150, 55, 165], look: [0, 0, 0] }, to: { pos: [-80, 20, 105], look: [0, 6, 0] }, drift: 0.45 })
    .add({ t0: T0(2), from: { pos: [12, 20, B + 12], look: [2, 14.5, B - 3.5] }, to: { pos: [26, 9, B + 44], look: [0, 4, B + 8] }, push: 0, drift: 0.25 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 165, radius2: 140, height: 12, height2: 26, a0: 0.55, a1: -0.35, lookY: 9 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [nbp.x - 34, 3, nbp.z + 14], look: [nbp.x - 18, 5, nbp.z] }, to: { pos: [nbp.x + 6, 6, nbp.z + 13], look: [nbp.x, 8.5, nbp.z] }, push: 0.05, drift: 0.1 })
    .add({ t0: T0(6), from: { pos: [70, 3, 92], look: [40, 5, 66] }, to: { pos: [-10, 2.5, 96], look: [-40, 5, 70] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(7), from: { pos: [150, 50, 120], look: [45, -8, 45] }, to: { pos: [80, 16, 92], look: [35, -8, 45] }, drift: 0.6 })
    .add({ t0: T0(8), from: { pos: [36, 5, B + 26], look: [8, 9, B] }, to: { pos: [60, 40, B + 70], look: [4, 32, B - 6] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(9), from: { pos: [YX + 16, 2.5, YZ + 12], look: [YX, 4, YZ] }, to: { pos: [YX - 2, 7, YZ + 10], look: [YX, 4.5, YZ] }, push: 0.05, drift: 0.8 })
    .add({ t0: T0(11), from: { pos: [YX + 7, 6, YZ + 10], look: [YX, 4, YZ] }, to: { pos: [YX + 26, 26, YZ + 58], look: [10, 20, B] }, ease: ease.inOut, push: 0, drift: 0.15 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 66, radius2: 56, height: 44, height2: 49, a0: 0.75, a1: -0.85, lookY: 28 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [-10, 38, 24], look: [0, 0, 0] }, to: { pos: [14, 3, 18], look: [30, -4, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(16), from: { pos: [-30, 3.5, 17], look: [0, 0, 0] }, to: { pos: [14, 5, 19], look: [-2, 1, 0] }, push: 0.05, drift: 0.2 })
    .add({ t0: T0(17), from: { pos: [22, 4.5, 16], look: [6, 1.2, 4.3] }, to: { pos: [10, 1.8, 11], look: [6.5, 1.4, 4.8] }, push: 0, drift: 1.1 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 50, radius2: 40, height: 42, height2: 32, a0: -0.6, a1: 0.7, lookY: 2 }, push: 0 })
    .add({ t0: T0(19), from: { pos: [-150, 55, 170], look: [0, 40, 0] }, to: { pos: [-75, 40, 120], look: [0, 36, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(20), from: { pos: camStart(gc), look: [g[0], g[1] + 1, g[2]] }, to: { pos: camEnd(gc), look: [g[0], g[1] + 1.2, g[2]] }, push: 0, drift: 0.35 });
  dir.punch([T0(2), T0(10), T0(12), T0(14), at(/^50/), at(/^80/), at(/^48/), at(/^300/), at(/^240/), at(/^28/), at(/^100/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.3, T0(3) + 2.1, T0(4) + 0.4, T0(5) + 1.6, T0(7) + 1.0, T0(8) + 0.1, T0(8) + 1.3, T0(8) + 2.5, T0(8) + 3.8, T0(11) + 1.0, T0(12) + 0.1, T0(13) + 1.4, T0(15) + 0.8, T0(16) + 1.6, T0(17) + 2.4, T0(18) + 0.3, T0(19) + 0.6, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(6) + 1.6, type: 'thud' }, { t: T0(7) + 3.0, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(11) + 1.6, type: 'ding' }, { t: T0(17) + 2.0, type: 'ding' }, { t: T0(1) + 2.3, type: 'thud' });

  console.error(`colosseum: ${seats.length} seats, ${numerals.length} numerals, ${clampList.length} clamps, ${walls.length} houses`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
