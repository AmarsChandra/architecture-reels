// Bodiam Castle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): east = +x, south = +z, north = -z. The castle (44 m square) sits at the origin in a
// rectangular artificial moat 115 m (x) by 155 m (z). The gatehouse faces north. The original approach:
// a bridge from the WEST bank runs east to an octagonal island, turns 90° south to the barbican island,
// then a drawbridge reaches the gatehouse. Ponds step down from the north-west into the moat.
// Detached set far away: the naive keep on a hill (S1, S2).
import { withFollow, hudPlace, aimAt, along, polyLen, frustumGeo, soldier, waterTexture, stoneTexture, mudTexture, grassTexture, instBoxes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150 }); sun.shadow.camera.updateProjectionMatrix();
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const dur = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);

  // ---------------- key word times ----------------
  const wImp = wAt(/impossible/i, 0, 1.6), w1385 = wAt(/1385|thirteen/i, 0, 3.4);
  const wTower1 = wAt(/tower/i, 1, 1.6), wHill1 = wAt(/hill/i, 1, 2.4);
  const wSurr = wAt(/surround/i, 2, 1.8), wRoom = wAt(/room/i, 2, 3.2);
  const wValley = wAt(/valley/i, 3, 1.4), wRing = wAt(/ring/i, 3, 2.6), wCourt = wAt(/courtyard/i, 3, 3.6);
  const wKeep = wAt(/keep/i, 4, 0.5), wRooms = wAt(/rooms/i, 4, 1.4);
  const wRound = wAt(/round/i, 5, 0.6), wSquare = wAt(/square/i, 5, 2.2);
  const wWalk6 = wAt(/walk/i, 6, 1.0), wLadder = wAt(/ladder/i, 6, 2.4);
  const wMoat = wAt(/moat/i, 7, 1.6), w155 = wAt(/155|hundred/i, 7, 2.6);
  const wStraight = wAt(/straight/i, 8, 0.4), wGate8 = wAt(/gate/i, 8, 1.6), wTurns = wAt(/turns/i, 8, 2.4), wOct = wAt(/octagonal/i, 8, 3.6);
  const wSide = wAt(/side/i, 9, 2.2), wDef = wAt(/defenders/i, 9, 4.0);
  const wPort = wAt(/portcullis/i, 10, 0.8), wMurder = wAt(/murder/i, 10, 2.0), wGun = wAt(/keyhole|gun/i, 10, 3.0);
  const wJug = wAt(/juggles/i, 11, 0.8), wCorner = wAt(/corner/i, 11, 3.0), wHead = wAt(/head/i, 11, 3.6), wWalls11 = wAt(/walls/i, 11, 4.4);
  const wTwist = wAt(/twist/i, 12, 0.5), wFort = wAt(/fortress/i, 12, 3.0), wShow = wAt(/show/i, 12, 4.2);
  const wThin = wAt(/thin/i, 13, 0.8), wDeep = wAt(/deep/i, 13, 2.4), wTwo = wAt(/two|^2/i, 13, 2.0), wTwice = wAt(/twice/i, 13, 3.8);
  const wLook = wAt(/look/i, 14, 2.0);
  const wPonds = wAt(/ponds/i, 15, 1.6), wFloat = wAt(/float/i, 15, 3.6);

  // ---------------- materials ----------------
  const stoneBase = stoneTexture();
  const texCache = new Map();
  const stoneMat = (rx, ry, tint = 0xffffff) => {
    const key = `${Math.max(1, Math.round(rx))}x${Math.max(1, Math.round(ry))}:${tint}`;
    if (!texCache.has(key)) { const t = stoneBase.clone(); t.needsUpdate = true; t.repeat.set(Math.max(1, Math.round(rx)), Math.max(1, Math.round(ry))); texCache.set(key, new THREE.MeshStandardMaterial({ map: t, color: tint, roughness: 0.92 })); }
    return texCache.get(key);
  };
  const plainStone = kit.mat(0xc9b48c, { roughness: 0.95 });
  const waterTex = waterTexture(); waterTex.repeat.set(1 / 9, 1 / 9);
  const waterMat = new THREE.MeshStandardMaterial({ map: waterTex, color: 0xd8eef5, roughness: 0.2, metalness: 0.15 });
  const pondTex = waterTexture(); pondTex.repeat.set(3, 3);
  const pondMat = new THREE.MeshStandardMaterial({ map: pondTex, color: 0xd8eef5, roughness: 0.2, metalness: 0.15 });
  const chanMat = new THREE.MeshStandardMaterial({ map: pondTex, color: 0xa8d0de, roughness: 0.8 });
  const mudMat = new THREE.MeshStandardMaterial({ map: mudTexture(), color: 0xffffff, roughness: 1 });
  const dark = kit.mat(0x221d1a, { roughness: 0.6 });
  const roofMat = kit.mat(0x8a4b36, { roughness: 0.8, flatShading: true });
  const timber = kit.mat(0x5a3d26);
  const grassC = 0x86b45e;
  const grassTex = grassTexture(); grassTex.repeat.set(1 / 7, 1 / 7);
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, color: 0xffffff, roughness: 1 });
  const hillTex = grassTexture(); hillTex.repeat.set(22, 4);
  const hillMat = new THREE.MeshStandardMaterial({ map: hillTex, color: 0xffffff, roughness: 1, flatShading: true });

  // ---------------- ground with the moat cut out ----------------
  const MX = 57, MZ0 = -88, MZ1 = 67, MR = 16;          // moat: x in [-57,57], z in [-88,67] (115 x 155)
  const BED = -2.4, WL = -0.6;
  const rrect = (sh, x0, y0, x1, y1, r) => { sh.moveTo(x0 + r, y0); sh.lineTo(x1 - r, y0); sh.quadraticCurveTo(x1, y0, x1, y0 + r); sh.lineTo(x1, y1 - r); sh.quadraticCurveTo(x1, y1, x1 - r, y1); sh.lineTo(x0 + r, y1); sh.quadraticCurveTo(x0, y1, x0, y1 - r); sh.lineTo(x0, y0 + r); sh.quadraticCurveTo(x0, y0, x0 + r, y0); return sh; };
  // shape space: (x, y) -> world (x, -z) after rotation.x = -PI/2
  const moatShape = () => rrect(new THREE.Shape(), -MX, -MZ1, MX, -MZ0, MR);
  {
    const outer = new THREE.Shape(); outer.moveTo(-1400, -1400); outer.lineTo(1400, -1400); outer.lineTo(1400, 1400); outer.lineTo(-1400, 1400); outer.closePath();
    const hole = rrect(new THREE.Path(), -MX, -MZ1, MX, -MZ0, MR); outer.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(outer, { depth: 3, bevelEnabled: false, curveSegments: 6 });
    const m = new THREE.Mesh(g, grassMat); m.rotation.x = -Math.PI / 2; m.position.y = -3; m.receiveShadow = true; scene.add(m);
  }
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(2 * MX + 2, MZ1 - MZ0 + 2), mudMat); bed.rotation.x = -Math.PI / 2; bed.position.set(0, BED, (MZ0 + MZ1) / 2); bed.receiveShadow = true; scene.add(bed);
  const moatWater = new THREE.Mesh(new THREE.ShapeGeometry(moatShape(), 8), waterMat); moatWater.rotation.x = -Math.PI / 2; moatWater.position.y = WL; moatWater.receiveShadow = true; scene.add(moatWater);
  const cover = new THREE.Mesh(new THREE.ShapeGeometry(moatShape(), 8), grassMat); cover.rotation.x = -Math.PI / 2; cover.position.y = 0.02; cover.receiveShadow = true; scene.add(cover);
  // depth pole (S13)
  const pole = new THREE.Group(); pole.position.set(38, BED, 30); scene.add(pole);
  for (let k = 0; k < 6; k++) kit.box(pole, [0.35, 0.5, 0.35], k % 2 ? 0xffffff : 0xd8452f, [0, k * 0.5, 0]);

  // reeds along the moat banks and lily pads on the water
  const reedList = [], rR = rng(5);
  const moatEdge = f => {         // point on the moat rectangle perimeter, f in 0..1, plus inward normal
    const P = 2 * (2 * MX) + 2 * (MZ1 - MZ0); let d = f * P;
    if (d < 2 * MX) return [-MX + d, MZ0, 0, 1]; d -= 2 * MX;
    if (d < MZ1 - MZ0) return [MX, MZ0 + d, -1, 0]; d -= MZ1 - MZ0;
    if (d < 2 * MX) return [MX - d, MZ1, 0, -1]; d -= 2 * MX;
    return [-MX, MZ1 - d, 1, 0];
  };
  for (let k = 0; k < 1700; k++) {
    const e = moatEdge(rR()), off = 0.5 + rR() * 5.5, x = e[0] + e[2] * off, z = e[1] + e[3] * off;
    if (Math.abs(x) > MX - MR * 0.7 && (z < MZ0 + MR * 0.7 || z > MZ1 - MR * 0.7)) continue;
    if (Math.abs(z + 64) < 3 && x < -40) continue;   // keep the west bridge clear
    const h = 1.6 + rR() * 1.6; reedList.push({ p: [x, BED + h / 2 + 0.9, z], s: [0.12, h + 1.8, 0.12], rx: (rR() - 0.5) * 0.3, rz: (rR() - 0.5) * 0.3, c: [0x6f8f3a, 0x8aa04a, 0x5d7a34][k % 3] });
  }
  instBoxes(scene, kit.mat(0xffffff, { unique: true }), reedList, false);
  const padG = new THREE.Group(); scene.add(padG);
  { const pm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.06, 9), kit.mat(0x4f8a3a, { unique: true }), 260), d = new THREE.Object3D(); const rp = rng(17); let n = 0;
    while (n < 260) { const x = (rp() - 0.5) * 2 * (MX - 2), z = lerp(MZ0 + 2, MZ1 - 2, rp()); if (Math.abs(x) < 27 && Math.abs(z) < 27) continue; if (Math.abs(x) < 9 && z < -26) continue; if (Math.abs(z + 64) < 5) continue; if (rp() > (Math.abs(x) > 40 || z > 40 ? 1 : 0.35)) continue;
      const r = 0.5 + rp() * 0.8; d.position.set(x, 0, z); d.scale.set(r, 1, r); d.rotation.set(0, rp() * 6, 0); d.updateMatrix(); pm.setMatrixAt(n++, d.matrix); }
    padG.add(pm); }
  // willows + trees round the moat and the valley
  const trees = []; const rT = rng(9);
  for (let k = 0; k < 260; k++) {
    const a = rT() * 6.283, d = 85 + rT() * 260, x = Math.cos(a) * d * 1.1, z = Math.sin(a) * d - 10;
    if (Math.abs(x) < MX + 6 && z > MZ0 - 6 && z < MZ1 + 6) continue;
    if (x < -40 && x > -150 && z < -40 && z > -200) continue;     // pond terraces
    if (x > 20 && x < 60 && z > 60 && z < 100) continue;            // final Gus spot
    if (Math.abs(z + 64) < 8 && x < -40 && x > -120) continue;     // approach
    trees.push(kit.tree(scene, [x, 0, z], 2.2 + rT() * 2.2));
  }
  // bank willows close to the moat (hook detail)
  for (let k = 0; k < 40; k++) { const z = lerp(MZ0 + 10, MZ1 - 4, k / 40), s = k % 2; const x = s ? MX + 4 + rT() * 3 : -MX - 4 - rT() * 3; if (!s && Math.abs(z + 64) < 8) continue; kit.tree(scene, [x, 0, z], 2.4 + rT() * 1.4); }
  // the river Rother to the south and hedged fields
  const riverTex = waterTexture(); riverTex.repeat.set(330, 4);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(3000, 34), new THREE.MeshStandardMaterial({ map: riverTex, color: 0xd8eef5, roughness: 0.2, metalness: 0.15 })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.06, 200); scene.add(river);
  { const hl = []; const rh = rng(21); for (let k = 0; k < 70; k++) { const x = -600 + rh() * 1200, z = -500 + rh() * 650; if (Math.abs(x) < 170 && z > -230) continue; hl.push({ p: [x, 1, z], s: [40 + rh() * 50, 2, 2.4], ry: rh() < 0.5 ? 0 : Math.PI / 2, c: 0x4f7a38 }); } instBoxes(scene, kit.mat(0xffffff, { unique: true }), hl); }
  // sheep in the meadow south of the moat
  const sheep = []; { const rs = rng(33); for (let k = 0; k < 14; k++) { const g = new THREE.Group(); g.position.set(-60 + rs() * 120, 0, 92 + rs() * 60); scene.add(g); kit.box(g, [1.3, 0.8, 0.8], 0xf3efe4, [0, 0.45, 0]); kit.box(g, [0.4, 0.4, 0.4], 0x2a2a2a, [0.8, 0.8, 0]); g.rotation.y = rs() * 6; sheep.push(g); } }

  // ---------------- the castle ----------------
  const castle = new THREE.Group(); scene.add(castle);
  const HC = 22, WT = 12, TH = 2.4;
  const walls = new THREE.Group(); castle.add(walls);
  const wallBox = (parent, w, h, d, x, y, z) => { const m = kit.box(parent, [w, h, d], 0, [x, y, z], { material: stoneMat(Math.max(w, d) / 4, h / 4) }); return m; };
  // curtain walls (north wall split around the gate passage)
  wallBox(walls, 2 * HC, WT - BED, TH, 0, BED, HC);
  wallBox(walls, TH, WT - BED, 2 * HC, HC, BED, 0);
  wallBox(walls, TH, WT - BED, 2 * HC, -HC, BED, 0);
  wallBox(walls, HC - 2, WT - BED, TH, -(HC + 2) / 2, BED, -HC);
  wallBox(walls, HC - 2, WT - BED, TH, (HC + 2) / 2, BED, -HC);
  {
    const ml = [];
    for (let k = -HC + 1.5; k <= HC - 1.5; k += 2.1) { ml.push({ p: [k, WT + 0.6, HC + 0.8], s: [1.2, 1.2, 0.8] }); ml.push({ p: [HC + 0.8, WT + 0.6, k], s: [0.8, 1.2, 1.2] }); ml.push({ p: [-HC - 0.8, WT + 0.6, k], s: [0.8, 1.2, 1.2] }); if (Math.abs(k) > 3) ml.push({ p: [k, WT + 0.6, -HC - 0.8], s: [1.2, 1.2, 0.8] }); }
    instBoxes(walls, plainStone, ml);
    // high windows + loops on the outer faces
    const wl = [];
    for (const s of [-1, 1]) for (let k = -14; k <= 14; k += 7) { if (Math.abs(k) < 4) continue; wl.push({ p: [k, 8, s * (HC + TH / 2 + 0.03)], s: [1.1, 1.8, 0.1] }); wl.push({ p: [s * (HC + TH / 2 + 0.03), 8, k], s: [0.1, 1.8, 1.1] }); }
    instBoxes(walls, dark, wl, false);
  }
  const floor = kit.box(walls, [2 * HC - 1, 0.4 - BED, 2 * HC - 1], 0xa89b80, [0, BED, 0]);
  // courtyard ranges (S4): rooms against the inside of the walls
  const ranges = [];
  const RD = 7, RH = 8.5;
  const addRange = (x, z, len, ry) => {
    const g = new THREE.Group(); g.position.set(x, 0.4, z); g.rotation.y = ry; castle.add(g);
    kit.box(g, [len, RH, RD], 0, [0, 0, 0], { material: stoneMat(len / 4, RH / 4, 0xeee4d4) });
    const rf = new THREE.Mesh(frustumGeo(len / 2 + 0.3, RD / 2 + 0.4, len / 2 + 0.3, 0.05, 3.6), roofMat); rf.position.y = RH; rf.castShadow = true; g.add(rf);
    for (let k = -len / 2 + 2.5; k < len / 2 - 1; k += 3.4) { kit.box(g, [1.1, 1.6, 0.1], 0, [k, 1.6, RD / 2 + 0.04], { material: dark }); kit.box(g, [1.0, 1.8, 0.1], 0, [k, 5.2, RD / 2 + 0.04], { material: dark }); }
    for (const k of [-len / 3, len / 3]) kit.box(g, [1.0, 3.2, 1.0], 0, [k, RH + 1.2, -RD / 4], { material: plainStone });
    kit.box(g, [1.4, 2.4, 0.12], 0x6b4a30, [0, 0, RD / 2 + 0.05]);
    ranges.push(g); return g;
  };
  addRange(0, HC - TH / 2 - RD / 2, 2 * HC - TH - 2 * RD, Math.PI);                // south (hall)
  addRange(HC - TH / 2 - RD / 2, 0, 2 * HC - TH, -Math.PI / 2);                     // east
  addRange(-HC + TH / 2 + RD / 2, 0, 2 * HC - TH, Math.PI / 2);                     // west
  addRange(-12.5, -HC + TH / 2 + RD / 2, 2 * HC - TH - 2 * RD - 14, 0);             // north-west of the gate
  addRange(12.5, -HC + TH / 2 + RD / 2, 2 * HC - TH - 2 * RD - 14, 0);              // north-east of the gate

  // towers (S5): four round corners, square mid towers E/W/S, twin-towered gatehouse N
  const towers = [];
  const loopsList = [];
  const roundTower = (x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); castle.add(g);
    const r = 4.8, top = 16.5;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.3, top - BED, 18), stoneMat(2 * Math.PI * r / 4, (top - BED) / 4)); c.position.y = (top - BED) / 2 + BED; c.castShadow = c.receiveShadow = true; g.add(c);
    const ml = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; ml.push({ p: [Math.cos(a) * (r - 0.3), top + 0.6, Math.sin(a) * (r - 0.3)], s: [1.2, 1.2, 0.8], ry: -a + Math.PI / 2 }); }
    instBoxes(g, plainStone, ml);
    const out = Math.atan2(z, x);
    for (const da of [-0.6, 0, 0.6]) for (const y of [4, 10]) { const a = out + da; loopsList.push({ g, p: [Math.cos(a) * (r + 0.32), y, Math.sin(a) * (r + 0.32)], ry: -a + Math.PI / 2 }); }
    towers.push({ g, x, z, top }); return g;
  };
  const squareTower = (x, z, w, d, top) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); castle.add(g);
    wallBox(g, w, top - BED, d, 0, BED, 0);
    const ml = []; for (let k = -w / 2 + 0.7; k <= w / 2 - 0.6; k += 2) { ml.push({ p: [k, top + 0.6, d / 2 - 0.4], s: [1.1, 1.2, 0.8] }); ml.push({ p: [k, top + 0.6, -d / 2 + 0.4], s: [1.1, 1.2, 0.8] }); }
    for (let k = -d / 2 + 0.7; k <= d / 2 - 0.6; k += 2) { ml.push({ p: [w / 2 - 0.4, top + 0.6, k], s: [0.8, 1.2, 1.1] }); ml.push({ p: [-w / 2 + 0.4, top + 0.6, k], s: [0.8, 1.2, 1.1] }); }
    instBoxes(g, plainStone, ml);
    towers.push({ g, x, z, top }); return g;
  };
  for (const [x, z] of [[HC, HC], [-HC, HC], [HC, -HC], [-HC, -HC]]) roundTower(x, z);
  const tE = squareTower(HC + 1.5, 0, 7, 7.5, 15), tW = squareTower(-HC - 1.5, 0, 7, 7.5, 15), tS = squareTower(0, HC + 1.5, 7.5, 7, 15);
  for (const [g, nx, nz] of [[tE, 1, 0], [tW, -1, 0], [tS, 0, 1]]) for (const y of [4, 9.5]) loopsList.push({ g, p: [nx * 3.55 + (nz ? 0 : 0), y, nz * 3.55], ry: nx ? Math.PI / 2 : 0 });
  // gatehouse
  const GZ0 = -29.5, GZ1 = -20.5, GTOP = 17.5;
  const gate = new THREE.Group(); castle.add(gate);
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 5.2, 0, (GZ0 + GZ1) / 2); gate.add(g);
    wallBox(g, 6.4, GTOP - BED, GZ1 - GZ0, 0, BED, 0);
    const ml = []; for (let k = -2.6; k <= 2.7; k += 2) ml.push({ p: [k, GTOP + 0.6, -(GZ1 - GZ0) / 2 + 0.4], s: [1.1, 1.2, 0.8] }); for (let k = -3.8; k <= 3.9; k += 2) ml.push({ p: [s * 2.8, GTOP + 0.6, k], s: [0.8, 1.2, 1.1] });
    instBoxes(g, plainStone, ml);
    for (const y of [2.6, 8.5]) loopsList.push({ g, p: [s * 0.4, y, -(GZ1 - GZ0) / 2 - 0.05], ry: 0, key: true });
    loopsList.push({ g, p: [s * 3.25, 5, -1], ry: Math.PI / 2, key: true });
  }
  // the block over the gate passage + machicolation corbels
  wallBox(gate, 4.2, GTOP - 1 - 5.6, GZ1 - GZ0, 0, 5.6, (GZ0 + GZ1) / 2);
  for (let k = -1.5; k <= 1.6; k += 1) kit.box(gate, [0.5, 0.6, 0.8], 0, [k, 13.2, GZ0 - 0.3], { material: plainStone });
  kit.box(gate, [4.6, 0.6, 1.2], 0, [0, 13.8, GZ0 - 0.4], { material: plainStone });
  // passage floor, side walls (inner faces) and vault ceiling with murder holes
  kit.box(gate, [4.0, 0.3, GZ1 - GZ0 + 2], 0x8f826c, [0, 0.3, (GZ0 + GZ1) / 2]);
  const holeMat = kit.mat(0x1b1410, { unique: true, emissive: 0xff7a20, emissiveIntensity: 0 });
  const holes = []; for (const z of [-27.4, -25, -22.6]) { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), holeMat); h.position.set(0, 5.55, z); gate.add(h); holes.push(h); }
  // three portcullises
  const portG = []; const portMat = kit.mat(0x3b2e22, { roughness: 0.7 });
  for (const z of [-28.6, -25.8, -23.0]) {
    const g = new THREE.Group(); g.position.set(0, 0, z); gate.add(g);
    for (let k = -1.5; k <= 1.51; k += 0.5) kit.box(g, [0.16, 5.4, 0.16], 0, [k, 0, 0], { material: portMat });
    for (let y = 0.5; y < 5.4; y += 0.7) kit.box(g, [3.4, 0.14, 0.18], 0, [0, y, 0], { material: portMat });
    for (let k = -1.5; k <= 1.51; k += 0.5) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 5), portMat); sp.rotation.x = Math.PI; sp.position.set(k, -0.12, 0); g.add(sp); }
    portG.push(g);
  }
  // keyhole gun-ports / arrow loops: slit + round hole at the bottom
  const loops = loopsList.map(L => {
    const g = new THREE.Group(); g.position.set(...L.p); g.rotation.y = L.ry; L.g.add(g);
    kit.box(g, [0.22, 1.6, 0.12], 0, [0, 0, 0], { material: dark, center: false });
    if (L.key !== false) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.13, 12), dark); c.rotation.x = Math.PI / 2; c.position.y = 0; g.add(c); }
    return g;
  });
  const thinMat = kit.mat(0xff7a2a, { unique: true, transparent: true, opacity: 0.55, emissive: 0xff5a10, emissiveIntensity: 0.6 });
  const thinBox = kit.box(castle, [TH + 0.5, 4, 2 * HC - 12], 0, [HC, WT - 4, 0], { material: thinMat }); thinBox.castShadow = false; thinBox.visible = false;
  const castleMeshes = []; castle.traverse(o => o.isMesh && castleMeshes.push(o));

  // ---------------- approach: west bridge → octagon → barbican island → drawbridge ----------------
  const DECK = 0.7, OCT = [0, -64], BARB = [0, -45];
  const routeG = new THREE.Group(); scene.add(routeG);
  const deckMat = kit.mat(0x9c8a6c), parMat = plainStone;
  const decks = [];      // {m, f} f = position along the growth (0..1)
  const ROUTE = [[-MX - 2, DECK, -64], [-5.2, DECK, -64], [0, DECK, -64], [0, DECK, -50], [0, DECK, -40], [0, DECK, GZ0]];
  const RL = polyLen(ROUTE);
  {
    let acc = 0;
    for (let i = 1; i < ROUTE.length; i++) {
      const a = ROUTE[i - 1], b = ROUTE[i], L = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const onLand = (i === 2) || (i === 4);     // octagon and barbican are islands, not decks
      const n = Math.max(1, Math.round(L / 2));
      for (let k = 0; k < n; k++) {
        const f0 = (acc + (k + 0.5) * L / n) / RL;
        if (onLand) continue;
        const x = lerp(a[0], b[0], (k + 0.5) / n), z = lerp(a[2], b[2], (k + 0.5) / n), alongX = Math.abs(b[0] - a[0]) > 0.1;
        const g = new THREE.Group(); g.position.set(x, 0, z); routeG.add(g);
        kit.box(g, alongX ? [L / n + 0.05, 0.4, 3.4] : [3.4, 0.4, L / n + 0.05], 0, [0, DECK - 0.4, 0], { material: deckMat });
        for (const s of [-1, 1]) kit.box(g, alongX ? [L / n + 0.05, 0.9, 0.35] : [0.35, 0.9, L / n + 0.05], 0, alongX ? [0, DECK, s * 1.6] : [s * 1.6, DECK, 0], { material: parMat });
        if (k % 3 === 1) kit.box(g, [1.2, DECK - BED, 1.2], 0, [0, BED, 0], { material: plainStone });
        decks.push({ g, f: f0 });
      }
      acc += L;
    }
  }
  const fOct = Math.hypot(ROUTE[1][0] - ROUTE[0][0], 0) / RL, fBarb = (polyLen(ROUTE.slice(0, 4))) / RL;
  const octG = new THREE.Group(); octG.position.set(OCT[0], 0, OCT[1]); routeG.add(octG);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, DECK - BED, 8), stoneMat(8, 1)); m.position.y = (DECK + BED) / 2; m.rotation.y = Math.PI / 8; m.castShadow = m.receiveShadow = true; octG.add(m);
    const ml = []; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + Math.PI / 8 + Math.PI / 8; if (k === 4 || k === 2) continue; ml.push({ p: [Math.cos(a) * 5.0, DECK + 0.45, Math.sin(a) * 5.0], s: [3.6, 0.9, 0.4], ry: -a + Math.PI / 2 }); } instBoxes(octG, plainStone, ml); }
  const barbG = new THREE.Group(); barbG.position.set(BARB[0], 0, BARB[1]); routeG.add(barbG);
  { kit.box(barbG, [14, DECK - BED, 10], 0, [0, BED, 0], { material: stoneMat(3, 1) });
    for (const s of [-1, 1]) { kit.box(barbG, [4, 7, 4], 0, [s * 3.2, DECK, 0], { material: stoneMat(1, 2) }); const ml = []; for (const dx of [-1.3, 0, 1.3]) for (const dz of [-1.6, 1.6]) ml.push({ p: [s * 3.2 + dx, DECK + 7.5, dz], s: [0.8, 1, 0.6] }); instBoxes(barbG, plainStone, ml); }
    kit.box(barbG, [2.4, 3.5, 4.1], 0, [0, DECK + 3.6, 0], { material: stoneMat(1, 1) }); }
  // the straight bridge of S8 (the naive one): from the north bank to the gate
  const straightG = new THREE.Group(); scene.add(straightG);
  const straightDecks = [];
  for (let z = MZ0 - 1; z < GZ0; z += 2) { const g = new THREE.Group(); g.position.set(0, 0, z + 1); straightG.add(g); kit.box(g, [3.4, 0.4, 2.05], 0, [0, DECK - 0.4, 0], { material: deckMat }); straightDecks.push({ g, f: (z - MZ0) / (GZ0 - MZ0) }); }
  const arrow = new THREE.Group(); scene.add(arrow);
  { const m = kit.box(arrow, [0.9, 0.3, 9], 0xe23b2e, [0, 0, 0], { center: true }); m.material = kit.mat(0xe23b2e, { unique: true, emissive: 0xa01010, emissiveIntensity: 0.6 }); const hd = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3.2, 4), m.material); hd.rotation.x = Math.PI / 2; hd.position.z = 6; arrow.add(hd); }

  // ---------------- ponds (S15) ----------------
  const PONDS = [[-122, -186, 22, 15], [-100, -150, 20, 14], [-80, -116, 17, 12], [104, -64, 18, 13]];
  const ponds = PONDS.map(([x, z, rx, rz], i) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const bank = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 24), kit.mat(0x6b8f45)); bank.scale.set(rx + 2.5, 1, rz + 2.5); bank.position.y = 0.0; g.add(bank);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.1, 24), pondMat); w.scale.set(rx, 1, rz); w.position.y = 0.17; g.add(w);
    const rl = []; const rp = rng(40 + i); for (let k = 0; k < 70; k++) { const a = rp() * 6.283, r = 0.92 + rp() * 0.14; const h = 1.4 + rp() * 1.4; rl.push({ p: [Math.cos(a) * rx * r, h / 2, Math.sin(a) * rz * r], s: [0.12, h, 0.12], c: [0x6f8f3a, 0x8aa04a][k % 2] }); }
    instBoxes(g, kit.mat(0xffffff, { unique: true }), rl, false);
    return { g, w, rx, rz, i };
  });
  const channels = [[[-110, -172], [-104, -162]], [[-92, -138], [-86, -127]], [[-72, -106], [-60, -90]], [[MX - 2, -64], [86, -64]]].map(([a, b]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); const m = new THREE.Mesh(new THREE.PlaneGeometry(L + 2, 3), chanMat); m.rotation.x = -Math.PI / 2; m.rotation.z = -Math.atan2(b[1] - a[1], b[0] - a[0]); m.position.set((a[0] + b[0]) / 2, 0.2, (a[1] + b[1]) / 2); scene.add(m); return m;
  });

  // ---------------- the naive keep on a hill (S1, S2) ----------------
  const HX = -420, HZ = -330, HR = 70, HT = 26, HTR = 18;
  const hillG = new THREE.Group(); hillG.position.set(HX, 0, HZ); scene.add(hillG);
  { const m = new THREE.Mesh(new THREE.CylinderGeometry(HTR, HR, HT, 18, 2), hillMat); m.position.y = HT / 2; m.receiveShadow = true; hillG.add(m); }
  const keepG = new THREE.Group(); keepG.position.y = HT; hillG.add(keepG);
  wallBox(keepG, 10, 22, 10, 0, 0, 0);
  { const ml = []; for (let k = -4.3; k <= 4.4; k += 2.15) { ml.push({ p: [k, 22.6, 4.6], s: [1.1, 1.2, 0.8] }, { p: [k, 22.6, -4.6], s: [1.1, 1.2, 0.8] }, { p: [4.6, 22.6, k], s: [0.8, 1.2, 1.1] }, { p: [-4.6, 22.6, k], s: [0.8, 1.2, 1.1] }); } instBoxes(keepG, plainStone, ml);
    for (const y of [6, 11, 16]) for (const s of [-1, 1]) kit.box(keepG, [0.9, 1.6, 0.1], 0, [s * 2.2, y, 5.04], { material: dark });
    kit.box(keepG, [1.6, 2.6, 0.12], 0x5a3d26, [0, 0, 5.05]); }
  const hillY = r => (r <= HTR ? HT : HT * (HR - r) / (HR - HTR));
  const ringMen = []; for (let n = 0; n < 18; n++) ringMen.push(soldier(kit, scene, [0, 0, 0], [0x5a5f6b, 0x6b4a3a, 0x4a5a44][n % 3], n * 0.7, { spear: n % 2 === 0, banner: n % 6 === 3 ? 0x9a3a2a : null }));
  const household = []; for (let n = 0; n < 9; n++) household.push(soldier(kit, scene, [0, 0, 0], [0xb8453a, 0x3f6db0, 0xe0ae2e, 0x6c8f4a][n % 4], n * 1.3, { hat: false }));
  const cart = new THREE.Group(); scene.add(cart); kit.box(cart, [3, 1, 1.8], 0x8a6a44, [0, 0.6, 0]); kit.box(cart, [2.6, 1, 1.6], 0xd9c28a, [0, 1.6, 0]);
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.2, 10), timber); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.5, dz); cart.add(w); }

  // ---------------- people: attackers with ladders (S6), visitors (S9, S11, S14), defenders (S9-S10, S12+) ----------------
  const ladderMk = () => { const g = new THREE.Group(); scene.add(g); for (const s of [-1, 1]) kit.box(g, [0.14, 13, 0.14], 0x7a5634, [s * 0.4, 0, 0]); for (let y = 0.5; y < 13; y += 0.7) kit.box(g, [0.8, 0.08, 0.08], 0x7a5634, [0, y, 0]); return g; };
  const ladders = [0, 1, 2, 3].map(n => ({ g: ladderMk(), x: -15 + n * 10 }));
  const carriers = []; ladders.forEach((L, n) => { for (let k = 0; k < 2; k++) carriers.push({ p: soldier(kit, scene, [0, 0, 0], [0x5a5f6b, 0x6b4a3a][k], n * 2 + k, { hat: true }), n, k }); });
  const VCOL = [0xb8453a, 0x3f6db0, 0xe0ae2e, 0x7a4f9a, 0x2f7f6f, 0xd07a3a, 0x8a3a5a, 0x4a6a8a];
  const visitors = VCOL.map((c, n) => soldier(kit, scene, [0, 0, 0], c, n * 1.1, { hat: n % 3 === 0, banner: n === 0 ? 0xe0ae2e : null }));
  const DEF = [[-HC - 3.2, 16.5 + 0.1, -HC - 1.8], [-HC + 1.6, 16.5 + 0.1, -HC - 3.2], [-12, WT + 0.1, -HC + 0.2], [-6, WT + 0.1, -HC + 0.2], [-4.2, GTOP + 0.1, -27.2], [5.6, GTOP + 0.1, -27.2], [8, WT + 0.1, -HC + 0.2], [-HC + 0.2, WT + 0.1, -12]];
  const defenders = DEF.map((p, n) => soldier(kit, scene, p, 0x5a5f6b, n * 0.8, { spear: true }));

  // ---------------- Gus + berries (S11), final spot (S17) ----------------
  const GS = 0.5, GJS = 0.75;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const berryMat = kit.mat(0xd8253a, { unique: true, roughness: 0.4 });
  const berries = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), berryMat); m.visible = false; m.castShadow = true; scene.add(m); return m; });
  // Gus stands on the octagon's north parapet stone, facing west toward the arriving guests
  const GJ = new THREE.Vector3(OCT[0] + 1.2, DECK + 0.9, OCT[1] - 4.3);
  const jugStone = kit.box(scene, [1.6, 0.9, 1.2], 0, [GJ.x, DECK, GJ.z], { material: plainStone });
  const bGus = kit.bubble(scene, 'Tough crowd!', [0, 0, 0], 0.55), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.3);
  [bGus, bNext].forEach(b => (b.visible = false));
  const GF = new THREE.Vector3(30, 0.02, 76);      // final spot: south bank meadow, castle beyond the water

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.74, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  H('UNBEATABLE?', wImp - 0.1, T0(1), 1.12, 1.0);
  H('1385', w1385, T0(1), 0.74, 1.4, 0, GOLD);
  H('ONE TOWER', wTower1 - 0.1, T0(2), 0.74, 1.1);
  H('SURROUNDED', wSurr - 0.1, T0(3), 1.12, 1.0, 0, RED);
  H('NO ROOM', wRoom - 0.1, T0(3), 0.74, 1.2, 0, RED);
  H('NEAR-SQUARE', wRing - 0.2, T0(4), 0.74, 1.1);
  H('NO KEEP', wKeep - 0.1, T0(5), 1.12, 1.1, 0, GOLD);
  H('ROOMS IN THE WALLS', wRooms, T0(5), 0.74, 0.8);
  H('4 ROUND TOWERS', wRound - 0.1, T0(6), 1.12, 0.95, 0, GOLD);
  H('+ SQUARE MID TOWERS', wSquare - 0.1, T0(6), 0.74, 0.8);
  H('LADDERS', wLadder - 0.2, T0(7), 0.74, 1.2, 0, RED);
  H('155 M MOAT', w155, T0(8), 0.74, 1.25, 0, GOLD);
  H('STRAIGHT IN', wGate8 - 0.3, wTurns - 0.1, 0.74, 1.2, 0, RED);
  H('OCTAGON ISLAND', wOct - 0.1, T0(9), 0.74, 1.0, 0, GOLD);
  H('SIDE-ON', wSide - 0.1, T0(10), 0.74, 1.3, 0, GOLD);
  H('3 PORTCULLISES', wPort - 0.1, T0(11), 1.12, 0.95, 0, GOLD);
  H('MURDER HOLES', wMurder - 0.1, wGun - 0.1, 0.74, 0.95, 0, RED);
  H('KEYHOLE GUN-PORTS', wGun - 0.1, T0(11), 0.74, 0.85);
  H('FORTRESS?', wFort - 0.1, T0(13), 1.12, 1.15, 0, RED);
  H('...OR SHOW?', wShow - 0.1, T0(13), 0.74, 1.15, 0, GOLD);
  H('THIN WALLS', wThin - 0.1, wDeep - 0.2, 1.12, 1.05, 0, RED);
  H('≈2 M DEEP', wDeep - 0.2, T0(14), 0.74, 1.2, 0, BLUE);
  H('DRAINED TWICE', wTwice - 0.1, T0(14), 1.12, 1.0, 0, GOLD);
  H('THE VIEW', wLook - 0.2, T0(15), 0.74, 1.25, 0, GOLD);
  H('CHAIN OF PONDS', wPonds - 0.1, T0(16), 0.74, 1.05, 0, BLUE);
  H('BODIAM CASTLE', T0(16) + 0.4, T0(17), 1.12, 1.3);
  H('East Sussex · England', T0(16) + 0.9, T0(17), 0.76, 0.75);

  // ---------------- timeline ----------------
  let curSi = 0;
  const OCX = 0, OCZ = (MZ0 + MZ1) / 2;
  // visitors walking the route: d = metres along the route from the west bank approach
  const RW = [[-MX - 18, 0, -64], ...ROUTE.slice(0, 3), [0, DECK, -50], [0, DECK, -40], [0, DECK, GZ0], [0, 0.6, -18]];
  const RWL = polyLen(RW), dOct = polyLen(RW.slice(0, 4));
  const placeWalker = (p, d, t, n, faceOverride = null) => {
    const q = along(RW, d / RWL); p.position.set(q[0], q[1] + 0.02, q[2]);
    p.rotation.y = faceOverride ?? -q[3]; p.userData.walk(t, true, 7);
  };
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(16) - 0.3, 1.6));
    waterTex.offset.set(t * 0.04, -t * 0.09); pondTex.offset.set(-t * 0.03, t * 0.02);

    // --- castle parts ---
    castle.visible = si === 0 || si >= 3;
    const rise = si === 3 ? prog(t, T0(3) + 0.5, Math.max(1.2, wCourt - T0(3) - 0.3), ease.out) : 1;
    walls.scale.y = Math.max(0.01, rise); walls.position.y = 0;
    ranges.forEach((g, i) => { const k = si === 0 || si > 4 ? 1 : si < 4 ? 0 : popK(t, wRooms - 0.6 + i * 0.12, 0.45); g.visible = k > 0.01; g.scale.set(1, Math.max(0.01, k), 1); });
    towers.forEach((T, i) => { const k = si === 0 || si > 5 ? 1 : si < 5 ? 0 : popK(t, (i < 4 ? wRound - 0.4 + i * 0.12 : wSquare - 0.3 + (i - 4) * 0.12), 0.45); T.g.visible = k > 0.01; T.g.scale.set(1, Math.max(0.01, k), 1); });
    { const k = si === 0 || si > 5 ? 1 : si < 5 ? 0 : popK(t, wRound - 0.2, 0.45); gate.visible = k > 0.01; gate.scale.set(1, Math.max(0.01, k), 1); }

    // --- moat water / meadow cover ---
    const hasMoat = si === 0 || si >= 7;
    cover.visible = !hasMoat || (si === 7 && t < wMoat - 0.2);
    let lvl = WL, spread = 1;
    if (si === 7) spread = prog(t, wMoat - 0.4, 1.4, ease.out);
    if (si === 13) {
      const a = wDeep - 0.5, b = wTwice - 0.3;
      if (t < a) lvl = WL;
      else if (t < b) lvl = lerp(WL, BED + 0.08, prog(t, a, 0.9));
      else { const u = clamp((t - b) / 1.6); lvl = lerp(WL, BED + 0.08, 0.5 - 0.5 * Math.cos(u * Math.PI * 4 + Math.PI) * (u < 1 ? 1 : 0)); if (u >= 1) lvl = BED + 0.08; }
    }
    moatWater.visible = hasMoat; moatWater.position.y = lvl; moatWater.scale.set(Math.max(0.02, spread), Math.max(0.02, spread), 1);
    padG.visible = hasMoat && si !== 7 && si !== 13; padG.position.y = lvl + 0.05;
    pole.visible = si === 13;
    thinBox.visible = si === 13 && t > wThin - 0.2 && t < wDeep; thinMat.opacity = 0.35 + 0.3 * Math.abs(Math.sin(t * 7));
    // --- bridges ---
    straightG.visible = arrow.visible = si === 8 && t < wTurns - 0.1;
    if (si === 8) {
      const gk = prog(t, T0(8) + 0.05, Math.max(0.5, wGate8 - T0(8) - 0.3), ease.out);
      straightDecks.forEach(d => (d.g.visible = d.f <= gk));
      const ak = clamp((t - wGate8 + 0.2) / 0.8); arrow.position.set(0, DECK + 1.2, lerp(MZ0 - 4, GZ0 - 7, ease.in(ak))); arrow.visible = arrow.visible && ak > 0;
    }
    const routeVis = si === 0 || si >= 9 || (si === 8 && t >= wTurns - 0.1);
    routeG.visible = routeVis;
    const gr = si === 8 ? prog(t, wTurns - 0.1, Math.max(0.8, END), ease.linear) : 1;
    const growK = si === 8 ? clamp((t - (wTurns - 0.1)) / Math.max(0.8, (T0(9) - 0.3) - (wTurns - 0.1))) : 1;
    decks.forEach(d => { const k = clamp((growK - d.f) * 12 + 1); d.g.visible = k > 0.01; d.g.scale.set(1, Math.max(0.01, k), 1); });
    { const ko = si === 8 ? popK(t, wOct - 0.25, 0.45) : 1; octG.visible = ko > 0.01 && routeVis; octG.scale.setScalar(Math.max(0.01, ko)); }
    { const kb = si === 8 ? clamp((growK - fBarb) * 8 + 0.5) : 1; barbG.visible = kb > 0.01 && routeVis; barbG.scale.set(1, Math.max(0.01, kb), 1); }

    // --- gatehouse action (S10) ---
    portG.forEach((g, i) => { const k = si === 10 ? prog(t, wPort - 0.1 + i * 0.32, 0.35, ease.in) : si > 10 || si === 0 ? 0.0 : 0; g.position.y = si === 10 ? lerp(6.2, 0.4, k) : 6.2; g.visible = si === 10; });
    holeMat.emissiveIntensity = si === 10 && t > wMurder - 0.2 ? 0.8 + 0.4 * Math.sin(t * 9) : 0;
    loops.forEach((g, i) => { const k = si === 10 && t > wGun - 0.2 ? 1 + 0.25 * Math.max(0, Math.sin((t - wGun) * 8 - i * 0.3)) : 1; g.scale.setScalar(k); });

    // --- ponds (S15+) ---
    ponds.forEach((p, i) => { const k = si < 15 ? 0 : si === 15 ? prog(t, wPonds - 0.6 + i * 0.35, 0.6, ease.out) : 1; p.g.visible = k > 0.01; p.w.scale.set(p.rx * Math.max(0.02, k), 1, p.rz * Math.max(0.02, k)); });
    channels.forEach((m, i) => { m.visible = si >= 15 && (si > 15 || t > wPonds - 0.3 + i * 0.35); });

    // --- hill keep (S1, S2) ---
    hillG.visible = si === 1 || si === 2;
    { const k = si === 1 ? popK(t, T0(1) + 0.15, 0.5) : 1; keepG.scale.set(1, Math.max(0.01, k), 1); }
    ringMen.forEach((p, n) => {
      p.visible = si === 2; if (!p.visible) return;
      const a = n / ringMen.length * 6.283 + 0.4, k = prog(t, T0(2) + 0.1, Math.max(1, wSurr - T0(2) + 0.4), ease.inOut), r = lerp(58, 11.5, k);
      p.position.set(HX + Math.cos(a) * r, hillY(r), HZ + Math.sin(a) * r); p.rotation.y = -(a + Math.PI);
      p.userData.walk(t, k < 1, 8); p.userData.body.rotation.z = r > HTR ? 0.25 : 0;
      p.userData.arms[0].rotation.z = k >= 1 ? 2.2 + Math.sin(t * 6 + n) * 0.3 : 0;
    });
    household.forEach((p, n) => {
      p.visible = si === 2; if (!p.visible) return;
      const jam = t > wRoom - 0.5;
      const x = HX + 6.2 + (n % 3) * 0.6 + (jam ? Math.sin(t * 9 + n) * 0.15 : 0), z = HZ + 0.4 - 1.1 + Math.floor(n / 3) * 0.8;
      p.position.set(HX + lerp(-1.2, 1.2, (n % 3) / 2) + (jam ? Math.sin(t * 11 + n) * 0.12 : 0), HT, HZ + 5.8 + Math.floor(n / 3) * 0.75 + (n % 2) * 0.2);
      p.rotation.y = Math.PI / 2 + (jam ? Math.sin(t * 7 + n) * 0.5 : 0); p.userData.walk(t, jam, 10);
    });
    cart.visible = si === 2; cart.position.set(HX + 0.3, HT, HZ + 9.6); cart.rotation.y = Math.PI / 2 + Math.sin(t * 6) * 0.04;

    // --- attackers with ladders (S6) and fleeing in S7 ---
    const atk = si === 6 || (si === 7 && t < wMoat + 1.2);
    ladders.forEach((L, n) => {
      L.g.visible = atk; if (!atk) return;
      let z, lean = 0, y = 1.4;
      if (si === 6) { const k = prog(t, T0(6) - 0.1, Math.max(1, wLadder - T0(6) + 0.2), ease.linear); z = lerp(64, HC + TH / 2 + 3.2, k); lean = prog(t, wLadder + n * 0.12, 0.6, ease.out); }
      else { z = HC + TH / 2 + 3.2; lean = 1 - prog(t, wMoat - 0.6 + n * 0.1, 0.4); }
      // carried: lying along z at shoulder height; leaning: base out, top on the wall
      L.g.position.set(L.x, lerp(y, 0, lean), lerp(z + 6, z + 2.6, lean));
      L.g.rotation.set(lerp(-Math.PI / 2, -0.24, lean), 0, 0);
      if (lean < 0.01) L.g.position.set(L.x, y, z + 6.5 - 6.5);
    });
    carriers.forEach(c => {
      const L = ladders[c.n]; c.p.visible = atk; if (!atk) return;
      const ud = c.p.userData; ud.arms.forEach(a => a.rotation.set(0, 0, 0));
      if (si === 6) { const k = prog(t, T0(6) - 0.1, Math.max(1, wLadder - T0(6) + 0.2), ease.linear); const z = lerp(64, HC + TH / 2 + 3.2, k) + c.k * 5 + 1; c.p.position.set(L.x + 0.6, 0.02, z); c.p.rotation.y = Math.PI / 2; ud.walk(t, k < 1, 8); ud.arms[0].rotation.z = 2.8; }
      else { const k = clamp((t - wMoat + 0.6) / 1.6); const z = HC + TH / 2 + 4 + c.k * 3 + k * 30; c.p.position.set(L.x + 0.6, 0.02, z); c.p.rotation.y = -Math.PI / 2; ud.walk(t, true, 12); ud.arms.forEach(a => (a.rotation.z = 2.6)); }
    });

    // --- visitors ---
    visitors.forEach((p, n) => {
      const ud = p.userData; ud.arms.forEach(a => a.rotation.set(0, 0, 0)); ud.head.rotation.set(0, 0, 0); ud.body.rotation.set(0, 0, 0);
      p.visible = si === 9 || si === 11 || si === 14 || si >= 16;
      if (!p.visible) return;
      if (si === 9) { placeWalker(p, 28 + (t - T0(9)) * 2.6 - n * 2.6, t, n); const q = along(RW, (28 + (t - T0(9)) * 2.6 - n * 2.6) / RWL); if (q[3] === 0 || Math.abs(q[3]) < 0.01) { ud.head.rotation.y = -0.9; } }
      else if (si === 11) {
        // they walk toward Gus; at the octagon corner each one turns to face the walls (south) and looks up
        const d = dOct - 9 + (t - T0(11)) * 2.4 - n * 1.9;
        if (d < dOct + 0.2) { placeWalker(p, d, t, n); if (n >= 5) p.visible = false; }
        else { const ex = d - dOct; const q = along(RW, Math.min(dOct + 0.2 + Math.max(0, ex - 1.2) * 0.4, RWL) / RWL); p.position.set(q[0] + ((n % 3) - 1) * 1.2, q[1] + 0.02, q[2] + Math.floor(n / 3) * -0.6); const k = clamp((ex) / 0.4); p.rotation.y = lerp(0, -Math.PI / 2, ease.out(k)); ud.walk(t, ex > 1.2, 5); ud.head.rotation.z = 0.35 * k; ud.arms[0].rotation.z = k * 2.3 * (n % 2); if (n >= 5) p.visible = false; }
      }
      else if (si === 14) { placeWalker(p, 10 + (t - T0(14)) * 2.2 + (7 - n) * 2.4, t, n); ud.head.rotation.y = -0.8; }
      else { placeWalker(p, (n * 9 + t * 1.2) % (RWL - 4), t, n); if (si === 17) p.visible = false; }
    });
    // defenders turn to track (S9), stand guard later
    defenders.forEach((p, n) => {
      p.visible = si === 9 || si === 10 || si >= 12;
      if (!p.visible) return;
      const ud = p.userData; ud.walk(t, false);
      const [x, , z] = DEF[n];
      const lead = along(RW, (28 + (t - T0(9)) * 2.6) / RWL);
      const yaw = si === 9 ? -Math.atan2(lead[2] - z, lead[0] - x) : -Math.atan2(-64 - z, -20 - x);
      p.rotation.y = si === 9 ? yaw + Math.sin(t * 3 + n) * 0.05 : yaw;
      ud.arms[0].rotation.z = si === 9 && t > wDef - 0.3 ? 1.9 : 0;
    });
    sheep.forEach((g, i) => { g.position.x += 0; g.rotation.y += 0; g.children[1].position.y = 0.8 + Math.max(0, Math.sin(t * 2 + i)) * -0.35; });

    // --- Gus: juggling (S11) and final spot (S17) ---
    gus.visible = si === 11 || si === 17; jugStone.visible = si === 11;
    gus.scale.setScalar(GS); gus.rotation.set(0, 0, 0); gusWings.forEach(w => { w.scale.set(1, 1, 1); w.rotation.set(0, 0, 0); });
    berries.forEach(b => (b.visible = false));
    if (si === 11) {
      gus.scale.setScalar(GJS); gus.position.copy(GJ); const turnAway = clamp((t - (wHead + 0.9)) / 0.4);
      gus.rotation.y = lerp(Math.PI + 0.6, Math.PI + 0.9, turnAway);
      const stop = t > wHead + 0.7;
      // cascade: three berries on parabolic arcs above his head, wings flicking alternately
      const head = new THREE.Vector3(0.68, 1.46, 0).multiplyScalar(GJS).applyAxisAngle(new THREE.Vector3(0, 1, 0), gus.rotation.y).add(gus.position);
      const right = new THREE.Vector3(0.95, 0, -0.3);      // across the camera's view, so the cascade reads as an arc
      berries.forEach((b, i) => {
        b.visible = t > T0(11) + 0.2;
        if (!stop) {
          const ph = ((t - T0(11)) * 2.2 + i / 3) % 1, side = Math.floor((t - T0(11)) * 2.2 + i / 3) % 2 ? 1 : -1;
          b.position.copy(head).addScaledVector(right, side * lerp(0.28, -0.28, ph)); b.position.y += 0.3 + Math.sin(ph * Math.PI) * 0.95;
        } else {
          // the berries plop down one by one onto the stone in front of him
          const k = clamp((t - (wHead + 0.7) - i * 0.12) / 0.35);
          b.position.copy(head).addScaledVector(right, (i - 1) * 0.22); b.position.y = lerp(head.y + 0.6, GJ.y + 0.1, k * k); b.position.x += 0.25 * Math.cos(gus.rotation.y) * k;
        }
      });
      gusWings.forEach((w, j) => (w.rotation.x = stop ? 0.75 * w.userData.side : (0.4 + 0.6 * Math.max(0, Math.sin(t * 13.8 + j * Math.PI))) * w.userData.side));
      if (stop) { foldWings(); gus.rotation.z = -0.15 * prog(t, wHead + 0.8, 0.3); gus.position.y = GJ.y - 0.04 * prog(t, wHead + 0.8, 0.3); }
      else gus.position.y = GJ.y + Math.abs(Math.sin(t * 6.9)) * 0.05;
    } else if (si === 17) {
      const k = prog(t, T0(17) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z + (1 - k) * 2.5);
      const aCam = lerp(-0.6, 0.6, clamp((t - T0(17)) / (END - T0(17))));
      gus.rotation.set(0, aCam - Math.PI / 2 - 0.5 + Math.sin(t * 2.0) * 0.06, 0);
      gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bGus, curSi === 11 && t > wHead + 1.0 ? popK(t, wHead + 1.0, 0.3) : 0);
    bGus.position.copy(GJ).addScaledVector(_u, 1.5).addScaledVector(_r, 0.3);
    kit.popScale(bNext, curSi === 17 && t > T0(17) + 0.5 ? popK(t, T0(17) + 0.5, 0.3) : 0);
    if (curSi === 17) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.6).addScaledVector(_u, 0.55);
      if (DEBUG_GUS) {
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bb = new THREE.Box3().setFromObject(gus), xs = []; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).project(cam).x);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // handheld sway on every follow shot (scaled by distance to the look point); gentle on the final shot
  const follow0 = dir.follow.bind(dir);
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r = fn(t, u), d = Math.hypot(r.pos[0] - r.look[0], r.pos[1] - r.look[1], r.pos[2] - r.look[2]), A = 0.022 * d * amt;
    return { pos: [r.pos[0] + Math.sin(t * 1.9) * A, r.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r.pos[2] + Math.cos(t * 1.6) * A], look: [r.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r.look[1] + Math.cos(t * 2.9) * A * 0.5, r.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  // S0 hook: fast skim up the east side of the moat, reeds and lily pads whipping past, towers looming on the left
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), z = lerp(118, -46, k), x = lerp(53, 45, k);
    const y = lerp(1.3, 5, ease.in(u)) + Math.sin(t * 4.1) * 0.25, sway = Math.sin(t * 2.3) * 1.2;
    return { pos: [x + sway, y, z], look: [lerp(36, 12, k) + Math.sin(t * 3.1) * 3, lerp(1.5, 11, ease.inOut(u)), z - 22] };
  });
  // S1: rising up the face of the lone keep as it pops up
  dir.follow(T0(1), (t, u) => { const a = lerp(0.9, -0.1, u); return { pos: [HX + Math.sin(a) * 17, HT + lerp(1.5, 25, ease.inOut(u)), HZ + Math.cos(a) * 17], look: [HX, HT + lerp(6, 20, u), HZ] }; });
  // S2: orbit as the ring closes and the household jams the door
  dir.follow(T0(2), (t, u) => { const a = lerp(1.1, 0.5, u), R = lerp(30, 17, ease.inOut(u)); return { pos: [HX + Math.sin(a) * R, HT + lerp(10, 4.5, u), HZ + Math.cos(a) * R], look: [HX, HT + lerp(3, 2.5, u), HZ + 3] }; });
  // S3: swoop down into the valley as the walls rise
  dir.follow(T0(3), (t, u) => ({ pos: seg([-75, 30, 95], [-34, 7, 36], ease.inOut(u)), look: seg([-5, 0, 5], [-14, 6, 14], u) }));
  // S4: inside the courtyard as the ranges slide in
  dir.follow(T0(4), (t, u) => { const a = lerp(2.9, 0.9, u); return { pos: [Math.sin(a) * 6, lerp(3.0, 6.0, u), Math.cos(a) * 6], look: [Math.sin(a + Math.PI) * 10, 4.5, Math.cos(a + Math.PI) * 10] }; });
  // S5: orbit round the outside as the towers pop
  dir.follow(T0(5), (t, u) => { const a = lerp(-0.8, 0.9, u), R = lerp(56, 47, u); return { pos: [Math.sin(a) * R, lerp(30, 21, u), Math.cos(a) * R], look: [0, 6, 0] }; });
  // S6: low behind the ladder crew marching to the south wall
  dir.follow(T0(6), (t, u) => { const k = prog(t, T0(6) - 0.1, Math.max(1, wLadder - T0(6) + 0.2), ease.linear); const z = lerp(64, HC + TH / 2 + 3.2, k); return { pos: [lerp(22, 14, u), lerp(3.2, 5.5, u), z + lerp(18, 16, u)], look: [-2, lerp(3, 9, u), z - 6] }; });
  // S7: near top-down as the moat floods outward
  dir.follow(T0(7), (t, u) => { const a = lerp(-1.0, 0.8, u); return { pos: [Math.sin(a) * 40, lerp(150, 118, u), OCZ + Math.cos(a) * 40], look: [0, 0, OCZ] }; });
  // S8: from the north-east, high, watching the straight bridge then the new zigzag grow
  dir.follow(T0(8), (t, u) => ({ pos: seg([44, 44, -118], [-26, 30, -108], ease.inOut(u)), look: seg([0, 0, -52], [-16, 0, -56], u) }));
  // S9: tracking alongside the visitors on the west bridge, castle towers beyond (side-on)
  dir.follow(T0(9), (t, u) => { const d = 28 + (t - T0(9)) * 2.6 - 4, q = along(RW, d / RWL); return { pos: [q[0] + lerp(-12, 6, u), 4.2, -71.5], look: [q[0] + lerp(-2, 10, u), 3.5, -50] }; });
  // S10: dolly from the drawbridge into the gate passage as portcullises drop
  dir.follow(T0(10), (t, u) => ({ pos: seg([2.6, 2.3, -42], [0.6, 2.2, -33.2], ease.inOut(u)), look: seg([0, 4.2, GZ0], [0, 3.2, -22], u) }));
  // S11: beside Gus on the octagon, the guests arriving behind him then turning away
  dir.follow(T0(11), (t, u) => {
    const pos = seg([-3.4, 2.6, -71.9], [-1.0, 2.1, -71.0], u);
    return { pos, look: seg([0.9, 1.4, -67.3], [0.5, 1.5, -66.4], u) };
  });
  // S12: high slow orbit of the whole castle (fortress or show?)
  dir.follow(T0(12), (t, u) => { const a = lerp(1.9, 3.7, u), R = lerp(78, 62, u); return { pos: [Math.sin(a) * R, lerp(46, 30, u), Math.cos(a) * R - 10], look: [0, 4, -5] }; });
  // S13: low across the moat at the east wall, water draining past the depth pole
  dir.follow(T0(13), (t, u) => ({ pos: seg([52, 3.2, 52], [50, 1.6, 18], ease.inOut(u)), look: seg([HC, 9, 22], [36, BED + 1.2, 28], ease.inOut(clamp(u * 1.4))) }));
  // S14: guest-eye walk along the west bridge, castle sliding across the water on the right
  dir.follow(T0(14), (t, u) => { const x = lerp(-56, -10, u); return { pos: [x, DECK + 2.6, -66.5], look: [lerp(-20, 4, u), 5, -10] }; });
  // S15: high sweep from the north-west over the pond chain
  dir.follow(T0(15), (t, u) => { return { pos: seg([-160, 30, -225], [-125, 40, -100], ease.inOut(u)), look: seg([-110, 0, -170], [-40, 0, -70], ease.inOut(u)) }; });
  // S16: golden-hour orbit from the south-west across the water
  dir.follow(T0(16), (t, u) => { const a = lerp(-0.8, -0.3, u), R = lerp(72, 62, u); return { pos: [Math.sin(a) * R, lerp(13, 7, u), Math.cos(a) * R], look: [0, 6, -4] }; });
  // S17: Gus on the south bank, camera gliding alongside at a constant distance (no push)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(17), (t, u) => {
    const a = lerp(-0.6, 0.6, u), d = 3.3;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.15, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.62) };
  }, 0.4);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wImp, w1385, wTower1, wSurr, wRoom, wRing, wKeep, wRound, wSquare, wLadder, w155, wGate8, wOct, wSide, wPort, wMurder, wGun, wHead, wTwist, wFort, wShow, wThin, wTwo, wTwice, wLook, wPonds, T0(16) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  portG.forEach((g, i) => sfx.push({ t: wPort - 0.1 + i * 0.32 + 0.35, type: 'thud' }));
  ladders.forEach((L, n) => sfx.push({ t: wLadder + n * 0.12 + 0.6, type: 'thud' }));
  sfx.push({ t: T0(1) + 0.3, type: 'thud' }, { t: T0(3) + 0.8, type: 'thud' }, { t: wMoat - 0.3, type: 'whoosh' }, { t: wOct - 0.2, type: 'pop' }, { t: wHead + 0.8, type: 'pop' }, { t: wHead + 1.0, type: 'pop' }, { t: w1385, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' }, { t: T0(17) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
