// Laguna Garzón Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): road runs along x (west = Maldonado side, east = Rocha side), north = -z, lagoon between |x| < SHORE.
// The ring (radius R, centre at the origin) sits on round pillars in the water; deck top at DH.
// Eastbound traffic takes the south half (z > 0), westbound the north half (z < 0).
import { R, DH, RW, WK, FORK, XE, SHORE, instBoxes, withFollow, hudPlace, aimAt, sector, ringPt, lineRod, setLine, polyAt, polyLens, waterTexture, sandTexture, grassTexture, egret } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0;
  const END = timing.duration;
  const D = i => (S[i + 1] ? S[i + 1].t0 : END) - T0(i);
  const LAST = S.length - 1, TITLE = S.length - 2;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4, nth = 0) => { const ws = W.filter(x => x.s >= T0(i) - 0.05 && x.s < (S[i + 1] ? S[i + 1].t0 : END) && re.test(x.w)); return ws[nth] ? ws[nth].s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let curSi = 0;

  // ---------------- key word times ----------------
  const wLagoon = wAt(/lagoon/i, 0, 1.4), wHighway = wAt(/highway/i, 0, 4.4);
  const wRaft = wAt(/raft/i, 1, 0.8), wTwo = wAt(/two/i, 1, 1.6), wDay = wAt(/daylight/i, 1, 3.0);
  const wStraight = wAt(/straight/i, 2, 1.8), wShore = wAt(/shore/i, 2, 3.0);
  const wRace = wAt(/racetrack/i, 3, 2.0), wNobody = wAt(/nobody/i, 3, 2.8);
  const wTwist = wAt(/twist/i, 4, 0.4), wSplit = wAt(/split/i, 4, 1.6), wCircle = wAt(/circle/i, 4, 2.6);
  const wHundred = wAt(/hundred/i, 5, 1.0), wThree = wAt(/three/i, 5, 2.2), wRoad = wAt(/road/i, 5, 3.2);
  const wEase = wAt(/ease/i, 6, 1.0), wSlow = wAt(/slow/i, 6, 1.8), wSee = wAt(/see/i, 6, 2.8);
  const wTwoWay = wAt(/two/i, 7, 0.8), wHead = wAt(/head/i, 7, 2.4);
  const wHalf = wAt(/half/i, 8, 1.2), wEast = wAt(/eastbound/i, 8, 2.6), wWest = wAt(/westbound/i, 8, 3.6);
  const wWalk = wAt(/walkway/i, 9, 1.6), wStroll = wAt(/stroll/i, 9, 3.0), wFish = wAt(/fish/i, 9, 4.0);
  const wRod = wAt(/rod/i, 10, 1.2), wSwing = wAt(/swings/i, 10, 1.8), wCast = wAt(/cast/i, 10, 2.8), wHooks = wAt(/hooks/i, 10, 3.4), wBehind = wAt(/behind/i, 10, 4.8);
  const wFeet = wAt(/feet/i, 11, 1.0), wPillars = wAt(/pillars/i, 11, 2.0);
  const wOpen = wAt(/open/i, 12, 1.4), wShadow = wAt(/shadow/i, 12, 2.6);
  const wLow = wAt(/low/i, 13, 0.9), wBeach = wAt(/beach/i, 13, 2.0), wHorizon = wAt(/horizon/i, 13, 3.0);
  const wOpens = wAt(/opens/i, 14, 1.4), w2015 = wAt(/twenty|2015/i, 14, 2.0), wRetires = wAt(/retires/i, 14, 3.8);
  const wThousand = wAt(/thousand|1,?000/i, 15, 1.0), wView = wAt(/view/i, 15, 3.4);

  // ---------------- materials ----------------
  const wTex = waterTexture(); wTex.repeat.set(140, 140);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xffffff, roughness: 0.32, metalness: 0.05 });
  const sTex = sandTexture(); sTex.repeat.set(1 / 6, 1 / 6);
  const sandMat = new THREE.MeshStandardMaterial({ map: sTex, color: 0xffffff, roughness: 1 });
  const gTex = grassTexture(); gTex.repeat.set(1 / 8, 1 / 8);
  const grassMat = new THREE.MeshStandardMaterial({ map: gTex, color: 0xffffff, roughness: 1 });
  const concrete = kit.mat(0xe4e0d8), concreteDark = kit.mat(0xc9c4bb), walkMat = kit.mat(0xd8cfc0);
  const asphalt = kit.mat(0x4e545b), white = kit.mat(0xf4f1ea), railMat = kit.mat(0xdfe3e6, { metalness: 0.3, roughness: 0.5 });
  const pillarMat = kit.mat(0xd6d1c7, { unique: true, emissive: 0xffb347, emissiveIntensity: 0 });
  const reedMat = kit.mat(0x6f8f3e), reedMat2 = kit.mat(0xa9a656);
  const wood = kit.mat(0x8a6a4a), woodDark = kit.mat(0x5d4632);

  // ---------------- water + shores ----------------
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), waterMat);
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  const LH = DH - 0.05;                                          // land top (road is flush with the deck)
  for (const sx of [-1, 1]) {
    kit.box(scene, [1400, LH + 2, 3000], 0, [sx * (SHORE + 700), -2, 0], { material: sandMat });
    // sloping beach down to the water (triangular prism along z)
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(16, 0); sh.lineTo(0, LH + 0.6); sh.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 3000, bevelEnabled: false }); geo.translate(0, -0.6, -1500);
    const m = new THREE.Mesh(geo, sandMat); m.receiveShadow = true; m.position.x = sx * SHORE; m.scale.x = -sx; scene.add(m);
    // grassy dune band behind the beach
    kit.box(scene, [1300, 0.12, 3000], 0, [sx * (SHORE + 60 + 650), LH, 0], { material: grassMat });
  }
  // sandbar + ocean beach to the south
  kit.box(scene, [2 * SHORE + 40, 2.2, 70], 0, [0, -1.4, 330], { material: sandMat });
  const r = rng(21);
  // dunes (low lumps) along both shores and the sandbar
  const duneGeo = new THREE.IcosahedronGeometry(1, 1), duneMat = kit.mat(0xe3d2ab, { flatShading: true });
  const dunes = [];
  for (let k = 0; k < 140; k++) {
    const sx = r() < 0.5 ? -1 : 1, x = sx * (SHORE + 22 + r() * 120), z = -500 + r() * 1000;
    if (Math.abs(z) < 14) continue;
    dunes.push([x, LH - 1, z, 6 + r() * 10, 1.5 + r() * 3.5, 6 + r() * 10]);
  }
  for (let k = 0; k < 30; k++) dunes.push([-SHORE + r() * 2 * SHORE, -0.4, 315 + r() * 30, 8 + r() * 10, 1.5 + r() * 2.5, 6 + r() * 8]);
  { const im = new THREE.InstancedMesh(duneGeo, duneMat, dunes.length), d = new THREE.Object3D();
    dunes.forEach((u, i) => { d.position.set(u[0], u[1], u[2]); d.scale.set(u[3], u[4], u[5]); d.rotation.y = i; d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
    im.receiveShadow = true; im.castShadow = true; scene.add(im); }
  // grass tufts on the dunes (detail for low shots)
  const tufts = [];
  for (let k = 0; k < 2600; k++) {
    const sx = r() < 0.5 ? -1 : 1, x = sx * (SHORE + 4 + r() * 150), z = -400 + r() * 800;
    if (Math.abs(z) < 9) continue;
    tufts.push({ p: [x, LH + 0.4, z], s: [0.12, 0.8 + r() * 0.7, 0.12], ry: r() * 3, rz: (r() - 0.5) * 0.5, c: r() < 0.5 ? 0x7d9a4a : 0xb0aa6a });
  }
  for (let k = 0; k < 900; k++) tufts.push({ p: [-SHORE + r() * 2 * SHORE, 0.6, 296 + r() * 14], s: [0.12, 0.8 + r() * 0.8, 0.12], ry: r() * 3, rz: (r() - 0.5) * 0.5, c: r() < 0.5 ? 0x7d9a4a : 0xb0aa6a });
  instBoxes(scene, kit.mat(0xffffff), tufts, false);
  // reed beds in the water near the shores + a big bed in the south-west for the hook
  const reeds = [];
  const reedBed = (cx, cz, rx, rz, n) => { for (let k = 0; k < n; k++) { const a = r() * 6.283, q = Math.sqrt(r()); const x = cx + Math.cos(a) * rx * q, z = cz + Math.sin(a) * rz * q; const h = 1.6 + r() * 1.6; reeds.push({ p: [x, h / 2 - 0.2, z], s: [0.09, h, 0.09], rz: (r() - 0.5) * 0.3, rx: (r() - 0.5) * 0.3, c: r() < 0.6 ? 0x6f8f3e : 0xa9a656 }); } };
  // hook corridor: reed clumps flank the camera lane (lane runs from (-125,160) to (-40,40))
  for (let k = 0; k < 46; k++) {
    const u = k / 46, lx = lerp(-128, -36, u), lz = lerp(170, 34, u), side = k % 2 ? 1 : -1;
    const nx = 0.83, nz = 0.56;                    // lane normal
    const off = side * (2.0 + r() * 3);
    reedBed(lx + nx * off, lz + nz * off, 1.4 + r() * 1.4, 1.4 + r() * 1.4, 110);
    if (k % 3 === 0) reedBed(lx + nx * off * 2.6, lz + nz * off * 2.6, 3, 3, 120);
  }
  // reed fringe in front of the low side view (S13)
  for (let x = -70; x < 60; x += 7 + r() * 5) reedBed(x, 84 + r() * 3, 1.5 + r(), 1.2, 70);
  for (const sx of [-1, 1]) for (let k = 0; k < 26; k++) { const z = -320 + k * 26 + r() * 10; if (Math.abs(z) < 22) continue; reedBed(sx * (SHORE - 8 - r() * 10), z, 4 + r() * 5, 6 + r() * 6, 70); }
  instBoxes(scene, kit.mat(0xffffff), reeds, true);
  // egrets standing in the shallows (some take off in the hook)
  const birds = [];
  for (let k = 0; k < 16; k++) {
    const u = (k + 0.5) / 16, lx = lerp(-122, -40, u), lz = lerp(162, 40, u), off = (k % 2 ? 1 : -1) * (2.2 + r() * 2.5);
    const b = egret(kit, scene); b.position.set(lx + 0.83 * off, -0.15, lz + 0.56 * off); b.rotation.y = r() * 6; b.scale.setScalar(1.2);
    birds.push({ b, p0: b.position.clone(), ph: r() * 6, fly: k % 3 === 0 });
  }
  for (let k = 0; k < 10; k++) { const b = egret(kit, scene); b.position.set((r() < 0.5 ? -1 : 1) * (SHORE - 14 - r() * 20), -0.15, -200 + r() * 400); b.rotation.y = r() * 6; b.scale.setScalar(1.2); }

  // beach houses, trees, lamp posts on both shores
  const houses = [], roofs = [];
  for (let k = 0; k < 70; k++) {
    const sx = r() < 0.5 ? -1 : 1, x = sx * (SHORE + 45 + r() * 260), z = (r() < 0.5 ? -1 : 1) * (22 + r() * 260);
    const w = 8 + r() * 6, d = 7 + r() * 5, h = 3 + r() * 3.5;
    houses.push({ p: [x, LH + h / 2, z], s: [w, h, d], c: r() < 0.7 ? 0xf6f2ea : 0xe9dccb });
    roofs.push({ p: [x, LH + h + 0.3, z], s: [w + 0.8, 0.6, d + 0.8], c: r() < 0.5 ? 0x9a5a44 : 0x5f6670 });
    if (r() < 0.6) kit.tree(scene, [x + w * 0.7, LH, z + d * 0.4], 1.6 + r());
  }
  instBoxes(scene, kit.mat(0xffffff), houses);
  instBoxes(scene, kit.mat(0xffffff), roofs);
  for (let k = 0; k < 90; k++) { const sx = r() < 0.5 ? -1 : 1; const z = (r() < 0.5 ? -1 : 1) * (14 + r() * 300); kit.tree(scene, [sx * (SHORE + 30 + r() * 300), LH, z], 1.4 + r() * 1.2); }

  // land road (flush with the deck) on both shores, with lane marks
  const roadL = [];
  for (const sx of [-1, 1]) {
    kit.box(scene, [900, 0.1, 9], 0, [sx * (SHORE + 450 - 10), LH, 0], { material: asphalt });
    for (let x = SHORE; x < SHORE + 880; x += 9) roadL.push({ p: [sx * x, LH + 0.11, 0], s: [4, 0.02, 0.22] });
  }
  instBoxes(scene, white, roadL, false);

  // ---------------- the raft ferry ----------------
  const raft = new THREE.Group(); scene.add(raft);
  kit.box(raft, [15, 0.9, 7.5], 0, [0, -0.5, 0], { material: woodDark });
  kit.box(raft, [15.2, 0.15, 7.7], 0, [0, 0.38, 0], { material: wood });
  for (const z of [-3.7, 3.7]) kit.box(raft, [15, 0.9, 0.12], 0xf2c14e, [0, 0.45, z]);
  kit.box(raft, [2.2, 2.4, 1.6], 0xf6f2ea, [0, 0.45, -4.6]);                 // little wheelhouse on the side
  kit.box(raft, [2.5, 0.25, 1.9], 0xe86a5c, [0, 2.85, -4.6]);
  kit.box(raft, [15, 0.6, 1.2], 0, [0, -0.5, -4.6], { material: woodDark });
  const raftCars = [kit.car(raft, [-3.4, 0.45, 0], P.cars[1], 0), kit.car(raft, [3.0, 0.45, 0], P.cars[2], 0)];
  const cableR = kit.rod(scene, [-SHORE + 6, 0.5, 0], [SHORE - 6, 0.5, 0], 0.06, 0x333333);
  const slips = [];
  for (const sx of [-1, 1]) { const m = kit.box(scene, [20, 0.4, 8], 0x9a958c, [sx * (SHORE - 5), 0, 0]); m.rotation.z = sx * 0.22; m.position.y = 1.8; slips.push(m); }
  const queue = [];
  for (let k = 0; k < 9; k++) queue.push(kit.car(scene, [-SHORE - 10 - k * 6.2, LH, 1.8], P.cars[(k + 3) % P.cars.length], 0));
  for (let k = 0; k < 6; k++) queue.push(kit.car(scene, [SHORE + 10 + k * 6.2, LH, -1.8], P.cars[(k + 5) % P.cars.length], Math.PI));

  // ---------------- naive straight bridge ----------------
  const straight = new THREE.Group(); scene.add(straight);
  const sLen = 2 * SHORE + 10;
  const sDeck = new THREE.Group(); straight.add(sDeck); sDeck.position.x = -SHORE - 5;
  kit.box(sDeck, [sLen, 1.0, 10], 0, [sLen / 2, DH - 1.0, 0], { material: concrete });
  kit.box(sDeck, [sLen, 0.06, 7], 0, [sLen / 2, DH, 0], { material: asphalt });
  for (let x = 4; x < sLen; x += 9) kit.box(sDeck, [4, 0.02, 0.22], 0xf4f1ea, [x, DH + 0.06, 0]);
  for (let x = 20; x < sLen - 10; x += 25) for (const z of [-2.5, 2.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, DH + 2, 12), concreteDark); p.position.set(x, DH / 2 - 2, z); p.castShadow = true; sDeck.add(p); }
  const racers = [];
  for (let k = 0; k < 8; k++) racers.push({ c: kit.car(scene, [0, DH, 0], P.cars[k % P.cars.length], 0), dir: k % 2 ? -1 : 1, s0: k * 47 });
  const streaks = [];
  for (let k = 0; k < 24; k++) { const m = kit.box(scene, [7, 0.08, 0.08], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.7 }); m.castShadow = false; streaks.push(m); }

  // ---------------- the ring bridge ----------------
  const ringG = new THREE.Group(); scene.add(ringG);
  const halves = { N: new THREE.Group(), S: new THREE.Group() };
  ringG.add(halves.N, halves.S);
  const RI = R - RW - WK, RO = R + RW + WK;
  for (const [key, a0, a1] of [['N', 0, Math.PI], ['S', Math.PI, 2 * Math.PI]]) {
    const g = halves[key], n = 40;
    g.add(sector(RI, RO, a0, a1, DH - 1.1, DH, concrete, n));
    g.add(sector(R - RW, R + RW, a0, a1, DH, DH + 0.06, asphalt, n));
    g.add(sector(R + RW - 0.35, R + RW - 0.15, a0, a1, DH + 0.06, DH + 0.08, white, n));
    g.add(sector(R - RW + 0.15, R - RW + 0.35, a0, a1, DH + 0.06, DH + 0.08, white, n));
    g.add(sector(R + RW, RO, a0, a1, DH, DH + 0.2, walkMat, n));                   // outer walkway
    g.add(sector(RI, R - RW, a0, a1, DH, DH + 0.2, walkMat, n));                   // inner walkway
    g.add(sector(RO - 0.25, RO, a0, a1, DH + 0.2, DH + 0.45, concreteDark, n));   // outer kerb
    g.add(sector(RO - 0.22, RO + 0.02, a0, a1, DH + 1.2, DH + 1.3, railMat, n));  // outer handrail
    g.add(sector(RI, RI + 0.25, a0, a1, DH + 0.2, DH + 0.45, concreteDark, n));
    g.add(sector(RI - 0.02, RI + 0.22, a0, a1, DH + 1.2, DH + 1.3, railMat, n));
    g.add(sector(R + RW - 0.05, R + RW + 0.15, a0, a1, DH + 0.06, DH + 0.5, concreteDark, n)); // low barrier road|walk
    g.add(sector(R - RW - 0.15, R - RW + 0.05, a0, a1, DH + 0.06, DH + 0.5, concreteDark, n));
  }
  // rail posts (instanced)
  const posts = [];
  for (let k = 0; k < 220; k++) { const a = k / 220 * Math.PI * 2; for (const rr of [RO - 0.1, RI + 0.1]) { const p = ringPt(rr, a, DH + 0.82); posts.push({ p: [p.x, p.y, p.z], s: [0.08, 0.8, 0.08], ry: a }); } }
  instBoxes(ringG, railMat, posts, false);
  // pillars under the ring (round, in the water)
  const pillars = [];
  const pillarGeo = new THREE.CylinderGeometry(0.75, 0.75, DH + 3, 16);
  for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * Math.PI * 2; for (const rr of [R - 2.2, R + 2.2]) { const p = ringPt(rr, a, (DH - 1.1) / 2 - 1.5); const m = new THREE.Mesh(pillarGeo, pillarMat); m.position.copy(p); m.castShadow = m.receiveShadow = true; ringG.add(m); pillars.push({ m, a }); } }
  const ripples = pillars.filter((p, k) => k % 2 === 0).map(p => { const m = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.25, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.m.position.x, 0.05, p.m.position.z); scene.add(m); return { m, a: p.a }; });
  // forks: Y from the approach end (±XE, 0) to the ring at ±FORK
  const forkPieces = [];
  const forkTo = (A, B) => {
    const g = new THREE.Group(); ringG.add(g);
    const len = A.distanceTo(B) + 3, ang = Math.atan2(-(B.z - A.z), B.x - A.x);
    g.position.copy(A.clone().add(B).multiplyScalar(0.5)); g.rotation.y = ang;
    kit.box(g, [len, 1.1, 2 * RW + 2 * WK], 0, [0, DH - 1.1, 0], { material: concrete });
    kit.box(g, [len, 0.06, 2 * RW], 0, [0, DH, 0], { material: asphalt });
    for (const z of [RW + WK / 2, -RW - WK / 2]) kit.box(g, [len, 0.2, WK], 0, [0, DH, z], { material: walkMat });
    for (const z of [RW + WK - 0.1, -RW - WK + 0.1]) kit.box(g, [len, 0.1, 0.24], 0, [0, DH + 1.2, z], { material: railMat });
    const p = new THREE.Mesh(pillarGeo, pillarMat); p.position.set(0, (DH - 1.1) / 2 - 1.5, 0); p.castShadow = true; g.add(p);
    forkPieces.push(g);
  };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const a = sx > 0 ? sz * FORK : Math.PI - sz * FORK; forkTo(V3(sx * XE, 0, 0), ringPt(R, a, 0)); }
  // approaches: shore -> fork point
  const approaches = new THREE.Group(); scene.add(approaches);
  for (const sx of [-1, 1]) {
    const len = SHORE + 6 - XE, cx = sx * (XE + len / 2);
    kit.box(approaches, [len, 1.1, 12], 0, [cx, DH - 1.1, 0], { material: concrete });
    kit.box(approaches, [len, 0.06, 7.6], 0, [cx, DH, 0], { material: asphalt });
    for (let x = 2; x < len; x += 9) kit.box(approaches, [4, 0.02, 0.22], 0xf4f1ea, [sx * (XE + x), DH + 0.07, 0]);
    for (const z of [-5, 5]) kit.box(approaches, [len, 0.2, 2.2], 0, [cx, DH, z], { material: walkMat });
    for (const z of [-5.9, 5.9]) kit.box(approaches, [len, 0.1, 0.24], 0, [cx, DH + 1.2, z], { material: railMat });
    for (let x = XE + 14; x < SHORE; x += 22) { const p = new THREE.Mesh(pillarGeo, pillarMat); p.position.set(sx * x, (DH - 1.1) / 2 - 1.5, 0); p.castShadow = true; approaches.add(p); }
  }

  // ---------------- traffic ----------------
  const arcPts = (a0, a1, n = 28) => { const o = []; for (let i = 0; i <= n; i++) o.push(ringPt(R, lerp(a0, a1, i / n), DH + 0.06)); return o; };
  const Y = DH + 0.06;
  const ebPts = [V3(-520, Y, 1.8), V3(-XE, Y, 1.8), ...arcPts(Math.PI + FORK, 2 * Math.PI - FORK), V3(XE, Y, 1.8), V3(520, Y, 1.8)];
  const wbPts = [V3(520, Y, -1.8), V3(XE, Y, -1.8), ...arcPts(FORK, Math.PI - FORK), V3(-XE, Y, -1.8), V3(-520, Y, -1.8)];
  const ebL = polyLens(ebPts), wbL = polyLens(wbPts), ebT = ebL.reduce((a, b) => a + b), wbT = wbL.reduce((a, b) => a + b);
  const traffic = [];
  for (let k = 0; k < 16; k++) traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[k % P.cars.length]), pts: ebPts, L: ebL, T: ebT, s0: k * ebT / 16 });
  for (let k = 0; k < 16; k++) traffic.push({ c: kit.car(scene, [0, 0, 0], P.cars[(k + 3) % P.cars.length]), pts: wbPts, L: wbL, T: wbT, s0: k * wbT / 16 + 13 });
  // speed along the path: slower on the ring (|x| < XE)
  const ARC0 = 520 - XE;                                   // where the curve starts along both paths
  const ARCL = ebT - 2 * ARC0;
  // map time -> distance with 18 m/s on approaches, 9 m/s on the ring (piecewise, periodic)
  const tA = ARC0 / 18, tR = ARCL / 9, tCyc = 2 * tA + tR;
  const distAt = tt => { const c = ((tt % tCyc) + tCyc) % tCyc; if (c < tA) return c * 18; if (c < tA + tR) return ARC0 + (c - tA) * 9; return ARC0 + ARCL + (c - tA - tR) * 18; };
  const hero = kit.car(scene, [0, 0, 0], 0xe86a5c);                     // chase-cam car (S6)
  const pairA = kit.car(scene, [0, 0, 0], 0x4f8fd6), pairB = kit.car(scene, [0, 0, 0], 0xf2c14e);   // head-on pair (S7)
  // direction arrows (S8): chevrons above each half
  const arrows = [];
  const chevGeo = new THREE.ConeGeometry(1.1, 2.6, 3);
  for (const [half, col, a0, a1, dirn] of [['S', 0xff8a3d, Math.PI + 0.35, 2 * Math.PI - 0.35, 1], ['N', 0x4fb3ff, Math.PI - 0.35, 0.35, -1]]) {
    for (let k = 0; k < 7; k++) {
      const a = lerp(a0, a1, (k + 0.5) / 7), m = new THREE.Mesh(chevGeo, kit.mat(col, { unique: true, emissive: col, emissiveIntensity: 0.7 }));
      const p = ringPt(R, a, DH + 2.6); m.position.copy(p);
      const tg = ringPt(R, a + 0.01 * (a1 > a0 ? 1 : -1), 0).sub(ringPt(R, a, 0)).normalize();
      m.quaternion.setFromUnitVectors(V3(0, 1, 0), tg); m.visible = false; scene.add(m); arrows.push({ m, k, half });
    }
  }

  // ---------------- people on the walkway ----------------
  const RWO = R + RW + WK / 2, RWI = R - RW - WK / 2;
  const strollers = [];
  for (let k = 0; k < 22; k++) { const p = kit.person(scene, [0, 0, 0]); strollers.push({ p, a0: Math.PI + 0.2 + k * 0.13, v: (k % 2 ? 1 : -1) * 0.022, rr: k % 3 === 0 ? RWI : RWO - 0.4 + (k % 2) * 0.6 }); }
  const fishers = [];
  for (let k = 0; k < 6; k++) {
    const a = 3 * Math.PI / 2 - 1.2 + k * 0.1;
    const p = ringPt(RO - 0.7, a, DH + 0.2), g = kit.person(scene, [p.x, p.y, p.z]); g.rotation.y = a;
    const rod = kit.rod(scene, [p.x + Math.cos(a) * 0.3, DH + 1.3, p.z - Math.sin(a) * 0.3], [p.x + Math.cos(a) * 3.2, DH + 3.0, p.z - Math.sin(a) * 3.2], 0.025, 0x2a2a2a);
    const ln = kit.rod(scene, [p.x + Math.cos(a) * 3.2, DH + 3.0, p.z - Math.sin(a) * 3.2], [p.x + Math.cos(a) * 3.4, 0.05, p.z - Math.sin(a) * 3.4], 0.008, 0xeeeeee);
    fishers.push({ g, rod, ln });
  }
  const sitters = [];
  for (let k = 0; k < 3; k++) {
    const a = 3 * Math.PI / 2 + 0.55 + k * 0.1, p = ringPt(RO - 0.5, a, DH + 0.2);
    const bench = kit.box(scene, [0.5, 0.45, 1.6], 0x8a6a4a, [p.x, p.y, p.z]); bench.rotation.y = a;
    const g = kit.person(scene, [p.x, p.y + 0.05, p.z], 1); g.scale.set(1, 0.72, 1); g.rotation.y = a; sitters.push(g, bench);
  }

  // ---------------- Gus + the fisherman ----------------
  const GS = 0.5;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  gus.children.forEach(o => {
    if (o.isMesh && o.geometry.type === 'CylinderGeometry' && o.geometry.parameters.radiusTop === 0.04) { o.scale.set(1.5, 2.6, 1.5); o.position.y = 0.39; }
    else o.position.y += 0.26;
  });
  for (const z of [0.15, -0.15]) kit.box(gus, [0.26, 0.05, 0.12], 0xe0705a, [0.12, 0, z]);
  const gusWings = gus.children.filter(o => o.userData.side);
  const foldWings = () => gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
  const unfoldWings = () => gusWings.forEach(w => w.scale.set(1, 1, 1));
  // tiny rod in his wing: pivot rotates about local z (negative = forward)
  const rodPiv = new THREE.Group(); rodPiv.position.set(0.25, 1.0, 0.42); gus.add(rodPiv);
  kit.box(rodPiv, [0.07, 3.2, 0.07], 0x3a2a1a, [0, 0, 0]);
  kit.box(rodPiv, [0.18, 0.18, 0.2], 0xd9d4cb, [0, 0.5, 0.06]);            // reel
  const rodTip = new THREE.Object3D(); rodTip.position.set(0, 3.2, 0); rodPiv.add(rodTip);
  const gLine = lineRod(kit.mat(0xffffff), 0.012); scene.add(gLine); gLine.visible = false;
  const hook = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), kit.mat(0xff6b3d)); scene.add(hook); hook.visible = false;
  const aG = 3 * Math.PI / 2 + 0.25;                       // gag spot on the south outer walkway
  const outG = V3(Math.cos(aG), 0, -Math.sin(aG)), tanG = V3(-Math.sin(aG), 0, -Math.cos(aG));
  const GG = ringPt(RO - 0.12, aG, DH + 1.3);              // Gus on the handrail
  const FM = ringPt(RO - 1.45, aG, DH + 0.2);              // fisherman behind him
  const fisherman = kit.person(scene, [FM.x, FM.y, FM.z]); fisherman.rotation.y = aG; fisherman.visible = false;
  const fmRod = new THREE.Group(); fisherman.add(fmRod); fmRod.position.set(0.25, 1.05, 0.2);
  kit.box(fmRod, [0.04, 1.6, 0.04], 0x2a2a2a, [0, 0, 0]); fmRod.rotation.z = -1.2;
  const hat = new THREE.Group(); scene.add(hat); hat.visible = false; hat.scale.setScalar(1.3);
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 16), kit.mat(0xe9d8a6)); hat.add(b); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.2, 14), kit.mat(0xe9d8a6)); c.position.y = 0.11; hat.add(c); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 14), kit.mat(0x3d6b8a)); band.position.y = 0.05; hat.add(band); }
  const hatHome = V3(FM.x, FM.y + 1.72, FM.z);
  const hatLand = GG.clone().addScaledVector(outG, 3.6).setY(0.06).addScaledVector(tanG, 1.2);
  const bHey = kit.bubble(scene, 'Hey!', [0, 0, 0], 0.55), bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.36);
  [bHey, bNext].forEach(b => (b.visible = false));
  // final spot: Gus on the outer handrail of the south half, a little west of the gag spot
  const aF = 3 * Math.PI / 2 - 0.42;
  const GF = ringPt(RO - 0.12, aF, DH + 1.3), outF = V3(Math.cos(aF), 0, -Math.sin(aF));

  // ---------------- S5 measure props, S14 ribbon ----------------
  const diaMat = kit.mat(0xffd24a, { unique: true, emissive: 0xffd24a, emissiveIntensity: 0.8 });
  const dia = kit.rod(scene, [-R, DH + 2.2, 0], [R, DH + 2.2, 0], 0.5, 0, { material: diaMat }); dia.visible = false;
  const runner = new THREE.Mesh(new THREE.SphereGeometry(1.6, 14, 10), kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 1 })); scene.add(runner); runner.visible = false;
  const trail = []; for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.1 - k * 0.06, 10, 8), kit.mat(0xffa070, { unique: true, emissive: 0xff8a50, emissiveIntensity: 0.8 })); scene.add(m); m.visible = false; trail.push(m); }
  const ribbonX = -XE - 14;
  const ribbon = new THREE.Group(); scene.add(ribbon);
  for (const z of [-4.6, 4.6]) kit.box(ribbon, [0.25, 1.6, 0.25], 0xf4f1ea, [ribbonX, DH + 0.2, z]);
  const ribL = new THREE.Group(), ribR = new THREE.Group(); ribL.position.set(ribbonX, DH + 1.4, -4.6); ribR.position.set(ribbonX, DH + 1.4, 4.6); ribbon.add(ribL, ribR);
  kit.box(ribL, [0.06, 0.3, 4.6], 0xd8343a, [0, -0.15, 2.3]); kit.box(ribR, [0.06, 0.3, 4.6], 0xd8343a, [0, -0.15, -2.3]);
  const openers = []; for (let k = 0; k < 14; k++) openers.push(kit.person(scene, [ribbonX - 3 - (k % 7) * 1.1, DH + 0.2, (k < 7 ? -5.2 : 5.2)]));
  const confetti = []; { const rc = rng(8); for (let k = 0; k < 60; k++) { const m = kit.box(scene, [0.25, 0.04, 0.18], [0xffd24a, 0xff6b3d, 0x4fb3ff, 0x6cc3a0][k % 4], [0, 0, 0], { unique: true }); m.castShadow = false; m.visible = false; confetti.push({ m, vx: (rc() - 0.5) * 6, vy: 4 + rc() * 5, vz: (rc() - 0.5) * 8, sp: rc() * 9 }); } }

  // ---------------- HUD labels ----------------
  const hud = [];
  const H = (text, a, b, oy = 0.62, size = 1.0, ox = 0, opts = {}) => { const s = kit.label(scene, text, [0, 0, 0], size, opts); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  const GOLD = { color: '#ffd24a' }, RED = { color: '#ffb0a0' }, BLUE = { color: '#bfe8ff' };
  const UP = 1.05, LO = 0.62;
  H('QUIET LAGOON', wLagoon - 0.1, wHighway - 0.1, UP, 1.0, 0, BLUE);
  H('NO HIGHWAY', wHighway - 0.1, T0(1), LO, 1.15, 0, RED);
  H('2 CARS PER TRIP', wTwo - 0.1, T0(2), UP, 0.95, 0, GOLD);
  H('DAYLIGHT ONLY', wDay - 0.1, T0(2), LO, 0.95);
  H('STRAIGHT BRIDGE', wStraight - 0.1, T0(3), UP, 1.0);
  H('RACETRACK!', wRace - 0.1, T0(4), UP, 1.2, 0, RED);
  H('SPLIT IT', wSplit - 0.1, T0(5), UP, 1.15, 0, GOLD);
  H('≈ 100 M ACROSS', wHundred - 0.1, T0(6), UP, 1.0, 0, GOLD);
  H('300+ M OF ROAD', wThree - 0.1, T0(6), LO, 1.0, 0, { color: '#ffc0a0' });
  H('EASE OFF', wEase - 0.1, T0(7), UP, 1.1, 0, GOLD);
  H('LAGOON VIEWS', wSee - 0.1, T0(7), LO, 1.0, 0, BLUE);
  H('HEAD-ON?', wHead - 0.25, T0(8), UP, 1.2, 0, RED);
  H('ONE WAY EACH HALF', wHalf - 0.1, T0(9), UP, 0.95, 0, GOLD);
  H('WALKWAY', wWalk - 0.1, T0(10), UP, 1.1, 0, GOLD);
  H('STROLL · SIT · FISH', wStroll - 0.1, T0(10), LO, 0.9);
  H('PILLARS IN THE LAGOON', wPillars - 0.3, T0(12), UP, 0.85, 0, GOLD);
  H('LESS SHADOW', wShadow - 0.2, T0(13), UP, 1.1, 0, BLUE);
  H('LOW + SLIM', wLow - 0.1, T0(14), UP, 1.1, 0, GOLD);
  H('OPENED 2015', w2015 - 0.1, T0(15), UP, 1.1, 0, GOLD);
  H('RAFT RETIRES', wRetires - 0.1, T0(15), LO, 0.9);
  H('~1,000 VEHICLES / DAY', wThousand - 0.1, T0(16), UP, 0.85, 0, GOLD);
  const title = H('LAGUNA GARZÓN BRIDGE', T0(TITLE) + 0.4, T0(LAST), UP, 0.82, 0, { color: '#ffffff' });
  H('Uruguay · 2015', T0(TITLE) + 0.9, T0(LAST), LO, 0.7, 0, GOLD);

  // ---------------- timeline ----------------
  const _p = new THREE.Vector3(), _q = new THREE.Vector3();
  const sunBase = sun.position.clone();
  on(t => {
    const si = sidx(t); curSi = si;
    setGolden(prog(t, T0(TITLE) - 0.3, 1.6));
    wTex.offset.set(t * 0.022, t * 0.011);

    // sun sweep for the shadow beat (S12)
    if (si === 12) { const k = (t - T0(12)) / D(12); sun.position.set(lerp(-160, 160, k), 190, 120); } else if (si < TITLE) sun.position.copy(sunBase);

    // birds: bob, some take off in the hook
    birds.forEach((o, k) => {
      const b = o.b; b.visible = si <= 1;
      if (o.fly && t > 0.6 + k * 0.08) { const f = t - (0.6 + k * 0.08); b.position.set(o.p0.x - f * 2.5, -0.15 + Math.min(12, f * f * 2.2 + f * 1.5), o.p0.z - f * 3); b.rotation.z = 0.3; }
      else { b.position.copy(o.p0); b.position.y = -0.15 + Math.sin(t * 2 + o.ph) * 0.03; b.rotation.z = 0; }
    });

    // raft: shuttles in S0-S1, retires in S14
    const raftOn = si <= 1 || si === 14;
    raft.visible = raftOn; cableR.visible = si <= 1; slips.forEach(m => (m.visible = si <= 1));
    if (si <= 1) { const k = clamp(t / (T0(2))); raft.position.set(lerp(-SHORE + 30, SHORE - 60, ease.smooth(k)), 0.15 + Math.sin(t * 1.7) * 0.06, 0); raft.rotation.set(Math.sin(t * 1.3) * 0.012, 0, Math.sin(t * 1.1) * 0.01); }
    else if (si === 14) { const k = clamp((t - wRetires + 0.6) / 3); raft.position.set(-60 - k * 25, 0.15 + Math.sin(t * 1.7) * 0.06, 34 + k * 26); raft.rotation.set(0, k * 0.8, 0); }
    raftCars.forEach(c => (c.visible = si <= 1));
    queue.forEach((c, k) => { c.visible = si <= 1; const x0 = c.userData.x0 ?? (c.userData.x0 = c.position.x); c.position.x = x0 + Math.sign(x0) * -Math.min(1.2, Math.max(0, Math.sin(t * 0.8 + k) * 1.2)); });

    // straight bridge (S2-S3)
    const stOn = si === 2 || si === 3;
    straight.visible = stOn;
    if (stOn) { const g = prog(t, T0(2) + 0.2, 2.4, ease.out); sDeck.scale.x = Math.max(0.001, g); }
    racers.forEach((o, k) => {
      o.c.visible = si === 3 || (si === 2 && t > T0(2) + 2.6);
      const s = ((o.s0 + (t - T0(2)) * 34) % (2 * SHORE)) - SHORE;
      o.c.position.set(o.dir * s, DH + 0.06, o.dir * 1.8); o.c.rotation.y = o.dir > 0 ? 0 : Math.PI;
    });
    streaks.forEach((m, k) => {
      const o = racers[k % racers.length]; m.visible = si === 3 && o.c.visible;
      m.position.set(o.c.position.x - o.dir * (4.5 + (k >> 3) * 2.5), DH + 0.7 + ((k >> 3) - 1) * 0.35, o.c.position.z + ((k % 3) - 1) * 0.4);
      m.material.opacity = 0.75 - (k >> 3) * 0.2;
    });

    // ring: squeezed flat (reads as the straight deck) then swings open in S4
    const ringOn = si >= 4;
    ringG.visible = ringOn; approaches.visible = ringOn;
    const open = si === 4 ? prog(t, wSplit - 0.25, 1.7, ease.inOut) : 1;
    ringG.scale.set(1, 1, Math.max(0.03, open));
    ripples.forEach((o, k) => { const on2 = si === 11; o.m.visible = on2; if (on2) { const f = ((t - T0(11)) * 0.9 + k * 0.13) % 1; o.m.scale.setScalar(1 + f * 2.2); o.m.material.opacity = 0.6 * (1 - f); } });
    pillarMat.emissiveIntensity = si === 11 ? 0.55 * Math.max(0, Math.sin(clamp((t - wPillars + 0.4) / 1.4) * Math.PI)) : 0;

    // traffic: on the ring from S5 on (not in S7, not during the ribbon until it opens)
    traffic.forEach((o, k) => {
      let vis = si >= 5 && si !== 7 && si !== 10 && si !== 9;
      const s = distAt(t + o.s0 / 12);
      const { p, ang } = polyAt(o.pts, o.L, s);
      if (si === 14 && t < wOpens + 0.3 && o.pts === ebPts && p.x < ribbonX + 2 && p.x > ribbonX - 60) vis = vis && false;
      o.c.visible = vis; if (vis) { o.c.position.copy(p); o.c.rotation.y = ang; }
    });
    // chase car (S6)
    hero.visible = si === 6;
    if (si === 6) { const s = ARC0 - 30 + (t - T0(6)) * lerp(17, 8, prog(t, T0(6), 1.6, ease.out)); const { p, ang } = polyAt(ebPts, ebL, s); hero.position.copy(p); hero.rotation.y = ang; hero.userData.ang = ang; }
    // head-on pair (S7): both on the north half, heading for each other
    pairA.visible = pairB.visible = si === 7;
    if (si === 7) {
      const k = clamp((t - T0(7)) / D(7)), stop = prog(t, wHead - 0.2, 0.5, ease.out);
      const a1 = lerp(Math.PI / 2 + 0.75, Math.PI / 2 + 0.12, Math.min(ease.out(k * 1.2), 1) * (1 - stop * 0.0)), a2 = lerp(Math.PI / 2 - 0.75, Math.PI / 2 - 0.12, Math.min(ease.out(k * 1.2), 1));
      const sk = stop * Math.sin(Math.min(1, (t - wHead + 0.2) * 3) * Math.PI) * 0.15;
      pairA.position.copy(ringPt(R, a1, Y)); pairA.rotation.y = a1 - Math.PI / 2 + sk;
      pairB.position.copy(ringPt(R, a2, Y)); pairB.rotation.y = a2 + Math.PI / 2 - sk;
    }
    // arrows (S8)
    arrows.forEach(o => { const t0 = (o.half === 'S' ? wHalf : wHalf + 0.5) + o.k * 0.12; const show = si === 8 && t > t0; o.m.visible = show; if (show) { const s = popK(t, t0, 0.3) * 2.2; o.m.scale.setScalar(Math.max(0.01, s)); o.m.material.emissiveIntensity = 0.5 + 0.6 * Math.max(0, Math.sin((t - t0) * 6 - o.k * 0.8)); } });

    // walkway people (S9-S10, S14-S17)
    const pplOn = si >= 9;
    strollers.forEach((o, k) => { const a = o.a0 + o.v * (t - T0(9)) * 3; o.p.visible = pplOn && !(si === LAST && Math.abs(a - aF) < 0.2); const p = ringPt(o.rr, a, DH + 0.2); o.p.position.copy(p); o.p.position.y += Math.abs(Math.sin(t * 6 + k)) * 0.06; o.p.rotation.y = a + (o.v > 0 ? Math.PI / 2 : -Math.PI / 2); });
    fishers.forEach(o => { o.g.visible = o.rod.visible = o.ln.visible = pplOn; });
    sitters.forEach(o => (o.visible = pplOn));

    // S5 measuring props
    dia.visible = si === 5 && t > wHundred - 0.3; if (dia.visible) kit.growRod(dia, prog(t, wHundred - 0.3, 0.7, ease.out));
    const runOn = si === 5 && t > wThree - 0.3;
    runner.visible = runOn;
    const ra = (t - wThree + 0.3) * 2.6;
    if (runOn) runner.position.copy(ringPt(R, Math.PI + ra, DH + 2.2));
    trail.forEach((m, k) => { m.visible = runOn && ra - (k + 1) * 0.07 > 0; if (m.visible) m.position.copy(ringPt(R, Math.PI + ra - (k + 1) * 0.07, DH + 2.2)); });

    // S14 ribbon + confetti
    const ribOn = si === 14;
    ribbon.visible = ribOn; openers.forEach((p, k) => { p.visible = ribOn; p.position.y = DH + 0.2 + (t > wOpens ? Math.abs(Math.sin(t * 9 + k)) * 0.25 : 0); });
    const cut = prog(t, wOpens, 0.6, ease.out);
    ribL.rotation.x = -cut * 1.4; ribR.rotation.x = cut * 1.4;
    confetti.forEach((c, k) => { const f = t - wOpens; c.m.visible = ribOn && f > 0 && f < 4; if (c.m.visible) { c.m.position.set(ribbonX + c.vx * f, DH + 1.6 + c.vy * f - 4.9 * f * f * 0.5, c.vz * f); if (c.m.position.y < DH + 0.25) c.m.position.y = DH + 0.25; c.m.rotation.set(f * c.sp, f * c.sp * 0.7, 0); } });

    // --- Gus ---
    gus.visible = si === 10 || si === LAST;
    rodPiv.visible = si === 10;
    fisherman.visible = si === 10;
    gLine.visible = hook.visible = si === 10;
    hat.visible = si === 10;
    if (si === 10) {
      unfoldWings(); foldWings();
      gus.position.copy(GG); gus.rotation.set(0, aG, 0);
      // rod: rest forward-up, backswing over his head, snap forward
      const back = prog(t, wSwing, 0.55, ease.inOut), fwd = prog(t, wHooks - 0.3, 0.3, ease.out);
      rodPiv.rotation.z = lerp(lerp(-0.55, 1.05, back) + (t > wSwing + 0.6 && t < wHooks - 0.3 ? Math.sin((t - wSwing) * 14) * 0.06 : 0), -0.9, fwd);
      gus.rotation.z = lerp(0, 0.18, back) * (1 - fwd) - 0.1 * fwd;
      if (t > wSwing + 0.5 && t < wHooks - 0.3) gus.position.y += Math.abs(Math.sin(t * 10)) * 0.03;
      scene.updateMatrixWorld();
      rodTip.getWorldPosition(_p);
      // hook path
      const restHook = _p.clone().add(V3(0, -0.6, 0));
      const hooked = t > wHooks - 0.3;
      const toHat = prog(t, wSwing + 0.2, 0.55, ease.inOut);
      if (!hooked) hook.position.copy(restHook.clone().lerp(hatHome.clone().add(V3(0, 0.12, 0)), toHat));
      // hat: on his head until hooked, then flies off over the water, lands and floats
      const fl = clamp((t - (wHooks - 0.25)) / 1.1);
      if (!hooked) { hat.position.copy(hatHome); hat.rotation.set(0, 0, 0); }
      else {
        const pp = hatHome.clone().lerp(hatLand, ease.out(fl)); pp.y = lerp(hatHome.y, hatLand.y, fl) + Math.sin(fl * Math.PI) * 2.6;
        if (fl >= 1) pp.y = 0.06 + Math.sin(t * 2.4) * 0.03;
        hat.position.copy(pp); hat.rotation.set(fl * 5, fl * 3, 0);
        hook.position.copy(pp).add(V3(0, 0.12, 0));
      }
      setLine(gLine, _p, hook.position);
      // fisherman flinches and turns his head after the hat goes
      fisherman.rotation.set(0, aG + (hooked ? Math.sin(Math.min(1, (t - wHooks + 0.3) * 2) * Math.PI) * 0.35 : 0), 0);
      fmRod.rotation.z = -1.2 + (hooked ? Math.sin(t * 9) * 0.05 : 0);
    } else if (si === LAST) {
      const k = prog(t, T0(LAST) - 0.05, 0.5, ease.out);
      gus.position.set(GF.x - outF.x * (1 - k) * 2.5, GF.y + Math.sin(k * Math.PI) * 0.6 + (k >= 0.97 ? Math.abs(Math.sin(t * 3.2)) * 0.02 : 0), GF.z - outF.z * (1 - k) * 2.5);
      // face the moving camera (front three-quarter)
      const ac = finalCamAng(t);
      gus.rotation.set(0, ac - 0.85 + Math.sin(t * 2.0) * 0.06, 0);
      unfoldWings(); gus.userData.flap(t, k < 0.97); if (k >= 0.97) foldWings();
    }
  });

  // ---------------- camera ----------------
  // final shot: camera azimuth around Gus (world angle of the camera as seen from Gus)
  const aOut = Math.atan2(-outF.z, outF.x);
  function finalCamAng(t) { const u = clamp((t - T0(LAST)) / (END - T0(LAST))); return aOut - 0.7 + 1.3 * u; }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
    kit.popScale(bHey, curSi === 10 && t > wBehind - 0.3 ? popK(t, wBehind - 0.3, 0.3) : 0);
    bHey.position.copy(fisherman.position).add(V3(0, 2.35, 0)).addScaledVector(_r, 0.25);
    kit.popScale(bNext, curSi === LAST && t > T0(LAST) + 0.5 ? popK(t, T0(LAST) + 0.5, 0.3) : 0);
    if (curSi === LAST) {
      bNext.position.copy(gus.position).addScaledVector(_r, 0.5).addScaledVector(_u, 0.42);
      if (DEBUG_GUS) {
        gus.updateMatrixWorld();
        // project with the real portrait camera (logical fov is horizontal)
        const pc = cam.clone(); pc.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * 16 / 9)); pc.aspect = 9 / 16; pc.updateProjectionMatrix(); pc.updateMatrixWorld();
        const bc = new THREE.Vector3(0, 0.86, 0).applyMatrix4(gus.matrixWorld).project(pc);
        const hd = new THREE.Vector3(0.68, 1.73, 0).applyMatrix4(gus.matrixWorld).project(pc);
        const ft = new THREE.Vector3(0.05, 0, 0).applyMatrix4(gus.matrixWorld).project(pc);
        const xs = []; gus.traverse(o => { if (!o.isMesh) return; let q = o, skip = false; while (q && q !== gus) { if (q === rodPiv) skip = true; q = q.parent; } if (skip) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox; for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) xs.push(new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld).project(pc).x); });
        bNext.updateMatrixWorld(); const nb = bNext.position.clone().project(pc), nt = bNext.position.clone().addScaledVector(_u, bNext.scale.y).project(pc);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% feetY=${((1 - ft.y) / 2 * 100).toFixed(1)}% nextTop=${((1 - nt.y) / 2 * 100).toFixed(1)}% nextBot=${((1 - nb.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  const follow0 = dir.follow.bind(dir);
  // hand-held wobble on every follow shot (scaled by distance)
  dir.follow = (t0, fn, amt = 1) => follow0(t0, (t, u) => {
    const r2 = fn(t, u), d = Math.hypot(r2.pos[0] - r2.look[0], r2.pos[1] - r2.look[1], r2.pos[2] - r2.look[2]), A = 0.02 * Math.min(d, 60) * amt;
    return { pos: [r2.pos[0] + Math.sin(t * 1.9) * A + Math.sin(t * 6.3) * A * 0.3, r2.pos[1] + Math.sin(t * 2.7 + 1) * A * 0.6, r2.pos[2] + Math.cos(t * 1.6) * A], look: [r2.look[0] + Math.sin(t * 2.3 + 2) * A * 0.8, r2.look[1] + Math.cos(t * 2.9) * A * 0.5, r2.look[2] + Math.sin(t * 1.4) * A * 0.8] };
  });
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));

  // S0 hook: skim low and fast through the reeds, egrets lifting off, then rise to see the lagoon
  dir.follow(0, (t, u) => {
    const k = ease.linear(u), x = lerp(-128, -40, k), z = lerp(170, 36, k);
    const rise = ease.inOut(clamp((u - 0.62) / 0.38));
    const y = 0.9 + Math.sin(t * 5) * 0.08 + rise * 22;
    const look = [x + lerp(16, 90, rise), lerp(0.9, 2, k) + rise * 2, z - lerp(24, 110, rise)];
    return { pos: [x, y, z], look };
  }, 0.6);
  // S1 raft: tracking alongside the little ferry
  dir.follow(T0(1), (t, u) => { const rp = raft.position; return { pos: [rp.x + lerp(-18, 12, u), lerp(5.5, 8, u), rp.z + lerp(21, 19, u)], look: [rp.x + 1, 1.2, rp.z] }; });
  // S2-S3 straight bridge grows, then low along the deck as cars race past
  dir.follow(T0(2), (t, u) => {
    const k = clamp((t - T0(2)) / (D(2) + D(3))), lowK = ease.inOut(clamp((t - T0(3) + 0.3) / 1.2));
    const a = seg([-SHORE - 50, 40, 70], [-40, 22, 48], ease.inOut(clamp(k * 1.6)));
    const b = seg([-30, DH + 2.4, 9], [40, DH + 1.6, 7], clamp((t - T0(3)) / D(3)));
    const la = seg([-20, DH, 0], [60, DH, 0], ease.inOut(clamp(k * 1.6))), lb = seg([10, DH + 1.2, 0], [80, DH + 1.2, -2], clamp((t - T0(3)) / D(3)));
    return { pos: seg(a, b, lowK), look: seg(la, lb, lowK) };
  }, 0.5);
  // S4 ring splits open: 3/4 view from the south-west, rising
  dir.follow(T0(4), (t, u) => ({ pos: [lerp(-75, -45, u), lerp(30, 52, u), lerp(80, 86, u)], look: [0, DH, 8] }));
  // S5 top-down orbit
  dir.follow(T0(5), (t, u) => { const a = lerp(0.6, -0.4, u); return { pos: [Math.sin(a) * 26, lerp(150, 128, u), Math.cos(a) * 26 + 22], look: [0, 0, 8] }; });
  // S6 chase cam behind the red car round the curve
  dir.follow(T0(6), (t, u) => {
    const hp = hero.position, ang = hero.userData.ang ?? 0, fx = Math.cos(ang), fz = -Math.sin(ang);
    const back = lerp(10, 5.5, u), side = lerp(-4.5, 5.5, u);
    return { pos: [hp.x - fx * back + fz * side, hp.y + lerp(4.2, 1.9, u), hp.z - fz * back - fx * side], look: [hp.x + fx * 12, hp.y + 0.8, hp.z + fz * 12] };
  }, 0.4);
  // S7 head-on: close side view of the north curve
  dir.follow(T0(7), (t, u) => { const c = ringPt(R, Math.PI / 2, Y); return { pos: [c.x + lerp(-6, 6, u), DH + lerp(6, 4.5, u), c.z + lerp(-26, -20, u)], look: [c.x, DH + 0.8, c.z] }; }, 0.5);
  // S8 arrows: elevated view sweeping over the ring
  dir.follow(T0(8), (t, u) => { const a = lerp(2.3, 3.6, u); return { pos: [Math.sin(a) * 105, lerp(55, 42, u), Math.cos(a) * 105], look: [0, DH, 0] }; });
  // S9 walkway glide at eye level along the south outer walkway
  dir.follow(T0(9), (t, u) => { const a = lerp(3 * Math.PI / 2 - 0.95, 3 * Math.PI / 2 - 0.25, u); const p = ringPt(RWO - 1.6, a, DH + 2.4), l = ringPt(RWO + 2.5, a + 0.2, DH + 1.0); return { pos: [p.x, p.y, p.z], look: [l.x, l.y, l.z] }; }, 0.4);
  // S10 gag: side view along the walkway, slightly outside, both in profile
  dir.follow(T0(10), (t, u) => {
    const mid = GG.clone().lerp(FM, 0.5);
    const pos = mid.clone().addScaledVector(tanG, lerp(4.6, 3.2, u)).addScaledVector(outG, lerp(0.4, 2.4, u)).setY(DH + lerp(2.1, 1.4, u));
    const k = prog(t, wHooks - 0.2, 0.9, ease.inOut);
    const tgt = mid.clone().setY(DH + 1.3).lerp(GG.clone().addScaledVector(outG, 2.0).setY(DH + 0.4), k * 0.3);
    return { pos: pos.toArray(), look: aimAt(pos.toArray(), tgt.toArray(), 0, -0.1) };
  }, 0.25);
  // S11 under the deck among the pillars, low over the water
  dir.follow(T0(11), (t, u) => { const a = lerp(3 * Math.PI / 2 + 0.7, 3 * Math.PI / 2 - 0.2, u); const p = ringPt(R + lerp(9, 6, u), a, lerp(1.3, 1.8, u)), l = ringPt(R - 2, a - 0.35, DH - 2.2); return { pos: [p.x, p.y, p.z], look: [l.x, l.y, l.z] }; });
  // S12 high, top-down-ish, sun sweeping
  dir.follow(T0(12), (t, u) => ({ pos: [lerp(-30, 25, u), lerp(140, 118, u), lerp(80, 62, u)], look: [0, 0, 0] }));
  // S13 low side view from the south beach through the grass
  dir.follow(T0(13), (t, u) => ({ pos: [lerp(-34, 22, u), 1.1, 96], look: [lerp(-14, 12, u), DH - 0.5, 40] }), 0.4);
  // S14 opening: above the ribbon looking east, cars roll through
  dir.follow(T0(14), (t, u) => ({ pos: [ribbonX - lerp(22, 12, u), DH + lerp(9, 6, u), lerp(16, 12, u)], look: [ribbonX + lerp(4, 18, u), DH + 0.5, lerp(0, 6, u)] }), 0.5);
  // S15 rising orbit with the stream of cars
  dir.follow(T0(15), (t, u) => { const a = lerp(-0.9, 0.3, u), rr = lerp(80, 110, u); return { pos: [Math.sin(a) * rr, lerp(22, 55, u), Math.cos(a) * rr], look: [0, DH, 0] }; });
  // TITLE: golden hero sweep
  dir.follow(T0(TITLE), (t, u) => { const a = lerp(0.95, 0.2, u), rr = lerp(128, 98, u); return { pos: [Math.sin(a) * rr, lerp(34, 24, u), Math.cos(a) * rr], look: [0, DH - 4, 0] }; });
  // LAST: Gus on the handrail, camera gliding around him at a constant distance (outside, over the water)
  const gc = new THREE.Vector3(GF.x, GF.y + 0.86 * GS, GF.z);
  dir.follow(T0(LAST), (t, u) => {
    const a = finalCamAng(t), d = 3.85;
    const pos = [gc.x + Math.cos(a) * d, gc.y + 2.3, gc.z - Math.sin(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.1, -0.58) };
  }, 0.6);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wLagoon, wHighway, wTwo, wRace, wTwist, wCircle, wHundred, wThree, wEase, wHead, wHalf, wWalk, wHooks, wPillars, wShadow, wLow, w2015, wThousand, T0(TITLE) + 0.4];
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: wSplit + 1.2, type: 'thud' }, { t: wHooks, type: 'pop' }, { t: wBehind - 0.3, type: 'pop' }, { t: wOpens, type: 'ding' }, { t: T0(TITLE) + 0.4, type: 'ding' }, { t: T0(LAST) + 0.5, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
