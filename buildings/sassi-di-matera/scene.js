// Sassi di Matera — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: the Gravina ravine runs along z. The town side (west, x < 0) is a staircase of rock columns:
// column L spans x in [-9(L+1), -9L], top y = 6(L+1). Cave L is dug into the face x = -9L at floor y = 6L,
// so the roof of cave L is street L+1. The plateau (y = 48) starts at x = -72.
// Section plane: z = -60. The slice z in [-60, -52] is built from 1 m voxels (caves, cisterns, conduits, the
// Palombaro Lungo). Everything at z < -60 is the "cap"; it drops away for the cutaway shots, so the camera
// always sits outside the rock looking +z at the cut face.
import { instBoxes, withFollow, hudPlace, liveLabel, HUD_D, makePath, digger, sheep, donkeyCart, carrier, thermometer } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const W = words || [];
  const wordAt = (re, from = 0) => (W.find(w => w.s >= from - 0.05 && re.test(w.w)) || {}).s;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const R = rng(1993);

  // ---------------- constants ----------------
  const LW = 9, LH = 6, NL = 8, TOPY = 48;
  const fx = L => -LW * L;                 // face x of column L (street L lies in front of it)
  const sy = L => LH * L;                  // street / cave floor height of level L
  const colTop = x => (x >= 0 ? 0 : x < -72 ? TOPY : LH * (Math.floor(-x / LW) + 1));
  const ZS = -60, ZB = -52, ZM = -57.5;     // section face, slice back, plane for things inside voids
  const ROCK = [0xdcc7a1, 0xd2b98f, 0xe3d1ad, 0xcbb086];
  const BUILT = [0xf1e6cf, 0xe9dcc0, 0xf5ecd9, 0xe2d2b2];
  const DARK = 0x4a3626;
  const col = new THREE.Color();
  const jit = (hex, a = 0.06) => col.set(hex).offsetHSL(0, 0, (R() - 0.5) * a).getHex();

  // ---------------- voxel slice ----------------
  const X0 = -170, X1 = 0, Y0 = -6, Y1 = TOPY;
  const NX = X1 - X0, NY = Y1 - Y0;
  const cell = new Uint8Array(NX * NY);    // 0 = void, 1 = rock, 2 = built (house fronts)
  const id = (x, y) => (x - X0) * NY + (y - Y0);   // x, y = cell min corner (integers)
  for (let x = X0; x < X1; x++) for (let y = Y0; y < Y1; y++) if (y + 0.5 < colTop(x + 0.5)) cell[id(x, y)] = 1;
  const setRect = (x0, x1, y0, y1, v) => { for (let x = Math.round(x0); x < Math.round(x1); x++) for (let y = Math.round(y0); y < Math.round(y1); y++) if (x >= X0 && x < X1 && y >= Y0 && y < Y1) cell[id(x, y)] = v; };
  const houses = [];
  for (let L = 0; L < NL; L++) {
    const f = fx(L), y = sy(L);
    setRect(f - 6, f, y, y + 4, 0); setRect(f - 5, f - 1, y + 4, y + 5, 0);           // cave + vault
    setRect(f, f + 2, y, y + 5, 2); setRect(f, f + 1, y, y + 4, 0); setRect(f + 1, f + 2, y, y + 3, 0);   // built front, open door
    // bell-shaped cistern under the cave floor: rows from the bottom (half widths in cells)
    const cx = f - 3.5;
    [[2.5, 0], [2.5, 1], [1.5, 2], [0.5, 3]].forEach(([hw, r]) => setRect(cx - hw, cx + hw, y - 6 + r, y - 5 + r, 0));
    // conduit: pipe enters the street in front of the house, runs under the floor into the bell;
    // extended toward the cistern of the level above (link)
    setRect(f + 2, f + 3, y - 2, y, 0); setRect(f - 4, f + 3, y - 2, y - 1, 0);
    if (L < NL - 1) { setRect(f - 11, f - 4, y - 2, y - 1, 0); setRect(f - 11, f - 10, y - 1, y, 0); }
    houses.push({ L, f, y, cx });
  }
  // Palombaro Lungo under the plateau square
  const PX0 = -152, PX1 = -102, PY0 = 30, PY1 = 45;
  setRect(PX0, PX1, PY0, PY1, 0); setRect(PX0 + 2, PX1 - 2, PY1, PY1 + 1, 0); setRect(PX0 + 7, PX1 - 7, PY1 + 1, PY1 + 2, 0);
  setRect(-128, -127, PY1 + 1, TOPY, 0); setRect(-114, -113, PY1 + 1, TOPY, 0);
  for (const px of [-141, -121, -107]) setRect(px, px + 1, PY0 + 9, PY1 + 2, 1);     // partition arches
  const rockList = [], builtList = [];
  for (let x = X0; x < X1; x++) for (let y = Y0; y < Y1; y++) {
    const v = cell[id(x, y)]; if (!v) continue;
    if (x < -72 && y < 18) continue;                      // filled by one box below
    const p = [x + 0.5, y + 0.5, (ZS + ZB) / 2], s = v === 1 ? [0.93, 0.93, ZB - ZS] : [1, 1, ZB - ZS];
    if (v === 1) rockList.push({ p, s, c: jit(ROCK[Math.floor((y + 60) / 3) % 4], 0.18) });
    else builtList.push({ p, s, c: jit(BUILT[(x * 7 + y * 3) & 3], 0.05) });
  }
  const sliceG = new THREE.Group(); scene.add(sliceG);
  const vMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const rockVox = instBoxes(sliceG, vMat, rockList, true);
  const builtVox = instBoxes(sliceG, vMat, builtList, true);
  kit.box(sliceG, [X1 - X0 - 72 + 0, 24, ZB - ZS], ROCK[1], [(X0 - 72) / 2, -6, (ZS + ZB) / 2]);
  kit.box(sliceG, [230, 54, ZB - ZS], ROCK[0], [-285, -6, (ZS + ZB) / 2]);
  // void back walls (slightly darker so the openings read)
  const backList = [];
  houses.forEach(h => {
    backList.push({ p: [h.f - 3, h.y + 2.5, ZB - 0.05], s: [6, 5, 0.1] }, { p: [h.f + 1, h.y + 2, ZB - 0.05], s: [2, 4, 0.1] });
    backList.push({ p: [h.cx, h.y - 4, ZB - 0.05], s: [5, 4, 0.1] }, { p: [h.f - 0.5, h.y - 1.5, ZB - 0.05], s: [9, 1, 0.1] });
  });
  backList.push({ p: [(PX0 + PX1) / 2, (PY0 + PY1 + 2) / 2, ZB - 0.05], s: [PX1 - PX0, PY1 - PY0 + 2, 0.1] });
  instBoxes(sliceG, kit.mat(0xb89a70), backList, false);

  // ---------------- main rock (behind the slice) + cap (in front) ----------------
  const rockMain = new THREE.Group(), cap = new THREE.Group(); scene.add(rockMain, cap);
  for (let L = 0; L < NL; L++) {
    const h = sy(L) + LH + 6;
    kit.box(rockMain, [LW, h, 260 - ZB], ROCK[L % 4], [fx(L) - LW / 2, -6, (ZB + 260) / 2]);
    kit.box(cap, [LW, h, 200], ROCK[L % 4], [fx(L) - LW / 2, -6, ZS - 100]);
  }
  kit.box(rockMain, [330, 54, 460 - ZB], ROCK[0], [-72 - 165, -6, (ZB + 460) / 2]);
  kit.box(cap, [330, 54, 340], ROCK[0], [-72 - 165, -6, ZS - 170]);
  kit.plane(scene, [3000, 3000], 0xcdb88e, [0, -6, 0]);
  kit.plane(scene, [1200, 3000], 0xd8c79f, [-1000, TOPY - 0.05, 0]);
  kit.plane(scene, [1200, 3000], 0xd8c79f, [760, 45.9, 0]);
  // ravine floor + stream
  kit.box(scene, [36, 6, 1200], 0xcbb48a, [17, -6, 0]);
  const stream = kit.box(scene, [7, 0.12, 1200], P.water, [15.5, 0, 0], { roughness: 0.3, emissive: 0x2a7fb0, emissiveIntensity: 0.15 });
  // east wall: three rough tiers with natural caves
  const eastList = [], eastCave = [], shrubs = [];
  for (let z = -300; z < 320; z += 10 + R() * 6) {
    const dz = 10 + R() * 7;
    const a = 34 + R() * 3, b = 44 + R() * 5, c = 58 + R() * 6;
    const h1 = 12 + R() * 6, h2 = 26 + R() * 7, h3 = 42 + R() * 4;
    eastList.push({ p: [(a + 160) / 2, h1 / 2, z], s: [160 - a, h1, dz], c: jit(ROCK[0]) });
    eastList.push({ p: [(b + 160) / 2, h2 / 2, z], s: [160 - b, h2, dz], c: jit(ROCK[1]) });
    eastList.push({ p: [(c + 160) / 2, h3 / 2, z], s: [160 - c, h3, dz], c: jit(ROCK[2]) });
    if (R() < 0.55) eastCave.push({ p: [a - 0.05, 2 + R() * (h1 - 5), z + (R() - 0.5) * 4], s: [0.2, 2 + R() * 1.5, 2 + R() * 2] });
    if (R() < 0.55) eastCave.push({ p: [b - 0.05, h1 + 2 + R() * (h2 - h1 - 5), z + (R() - 0.5) * 4], s: [0.2, 2 + R() * 1.5, 2 + R() * 2] });
    for (const [xx, yy] of [[a + 2 + R() * 6, h1], [b + 2 + R() * 8, h2]]) if (R() < 0.7) shrubs.push({ p: [xx, yy + 0.6, z + (R() - 0.5) * dz], s: [1.2 + R(), 1 + R() * 0.8, 1.2 + R()] });
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }), eastList, true);
  instBoxes(scene, kit.mat(0x3d2c21), eastCave, false);
  // rubble / ledges on the town-side faces and streets (main and cap separately)
  const rubMain = [], rubCap = [];
  for (let n = 0; n < 5200; n++) {
    const L = Math.floor(R() * NL), z = -260 + R() * 520;
    if (z > ZS - 0.5 && z < ZB + 0.5) continue;
    const onFace = R() < 0.6, s = 0.3 + R() * 1.0;
    const o = onFace ? { p: [fx(L) + 0.1, sy(L) + R() * LH, z], s: [0.5 + R() * 0.6, s * 0.7, s * (1 + R())], c: jit(R() < 0.5 ? 0xa98a5e : 0xf4e9d2, 0.1) }
      : { p: [fx(L) + 1 + R() * (LW - 1.5), sy(L) + 0.1, z], s: [s, s * 0.5, s], c: jit(0xc9ad80, 0.08) };
    if (!onFace && L === 0) o.p[1] = 0.1, o.p[0] = 1 + R() * 10;
    (z < ZS ? rubCap : rubMain).push(o);
  }
  instBoxes(rockMain, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), rubMain, false);
  instBoxes(cap, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), rubCap, false);
  // natural cave holes in the bare faces far from the town
  const holeList = [];
  for (let n = 0; n < 90; n++) { const L = Math.floor(R() * NL), z = (R() < 0.5 ? 75 + R() * 180 : -250 + R() * 180); holeList.push({ p: [fx(L) + 0.06, sy(L) + 0.6 + R() * 2, z], s: [0.1, 2 + R() * 1.6, 2 + R() * 2] }); }
  instBoxes(scene, kit.mat(0x3d2c21), holeList.filter(o => o.p[2] > ZB), false);
  instBoxes(cap, kit.mat(0x3d2c21), holeList.filter(o => o.p[2] < ZS), false);
  // ravine floor boulders + shrubs
  const boulders = [];
  for (let n = 0; n < 900; n++) {
    const z = -300 + R() * 620, x = 0.5 + R() * 33; if (x > 11 && x < 20.5) continue;
    const s = 0.4 + Math.pow(R(), 2) * 2.4; boulders.push({ p: [x, s * 0.35, z], s: [s * (1 + R() * 0.6), s * 0.8, s * (1 + R() * 0.5)], ry: R() * 3, c: jit(R() < 0.5 ? 0xd6c09a : 0xbfa57c, 0.1) });
    if (R() < 0.35) shrubs.push({ p: [x + (R() - 0.5) * 3, 0.5, z + (R() - 0.5) * 3], s: [1 + R() * 1.4, 0.8 + R(), 1 + R() * 1.4] });
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), boulders, true);
  const pebbles = [];
  for (let n = 0; n < 5000; n++) { const x = 0.3 + R() * 33.5, z = -90 + R() * 240; if (x > 11.6 && x < 19.4) continue; const s = 0.15 + R() * 0.45; pebbles.push({ p: [x, 0.02, z], s: [s * (1 + R()), 0.08, s], ry: R() * 3, c: R() < 0.5 ? 0x9c8258 : 0xf6eedc }); }
  for (let n = 0; n < 4500; n++) { const x = -150 + R() * 78, z = -58 + R() * 110; const s = 0.2 + R() * 0.6; pebbles.push({ p: [x, TOPY + 0.03, z], s: [s * (1 + R()), 0.08, s], ry: R() * 3, c: R() < 0.5 ? 0xa68b60 : 0xf6eedc }); }
  for (let n = 0; n < 6300; n++) { const L = 1 + Math.floor(R() * (NL - 1)), x = fx(L) + 2.3 + R() * 6.5, z = ZB + 0.3 + R() * 150; const s = 0.15 + R() * 0.45; pebbles.push({ p: [x, sy(L) + 0.03, z], s: [s * (1 + R()), 0.08, s], ry: R() * 3, c: R() < 0.5 ? 0xa68b60 : 0xf6eedc }); }
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), pebbles, false);
  for (let n = 0; n < 160; n++) { const L = Math.floor(R() * NL), z = 72 + R() * 180; shrubs.push({ p: [fx(L) + 2 + R() * 6, sy(L) + 0.5, z], s: [1 + R(), 0.8 + R() * 0.6, 1 + R()] }); }
  const shrubMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0x8fa65a), shrubs.length);
  { const d = new THREE.Object3D(); shrubs.forEach((o, i) => { d.position.set(...o.p); d.scale.set(...o.s); d.rotation.set(0, i, 0); d.updateMatrix(); shrubMesh.setMatrixAt(i, d.matrix); }); shrubMesh.castShadow = true; scene.add(shrubMesh); }
  // sheep grazing by the stream (hook)
  const flock = []; for (let n = 0; n < 14; n++) { const s = sheep(kit, scene, 1.1); s.userData.z0 = 30 + n * 6 + R() * 3; s.userData.x0 = n % 2 ? 9 + R() * 1.5 : 22 + R() * 2; flock.push(s); }
  const shepherd = kit.person(scene, [23, 0, 62], 1);
  // birds over the ravine (hook)
  const birds = []; for (let n = 0; n < 6; n++) { const b = new THREE.Group(); kit.box(b, [0.5, 0.15, 0.2], 0x3a3f47, [0, 0, 0]); const wl = kit.box(b, [0.2, 0.05, 1.6], 0x3a3f47, [0, 0, 0]); b.userData.w = wl; scene.add(b); birds.push(b); }

  // ---------------- plateau: naive houses, quarry, road, square, modern town ----------------
  const naive = [];
  for (let n = 0; n < 10; n++) {
    const g = new THREE.Group(); g.position.set(-80, TOPY, -36 + n * 8); scene.add(g);
    const c = BUILT[n % 4];
    kit.box(g, [5.2, 4.2, 6.2], c, [0, 0, 0]);
    kit.box(g, [5.6, 0.4, 6.6], 0xd9c7a2, [0, 4.2, 0]);
    kit.box(g, [0.15, 2.1, 1.2], DARK, [2.62, 0, 0.8]);
    kit.box(g, [0.15, 0.8, 0.8], 0x3d4a57, [2.62, 2.4, -1.5]);
    g.userData.h = 4.6; naive.push(g);
  }
  const naiveFolk = [0, 1, 2, 3].map(k => kit.person(scene, [-76, TOPY, -30 + k * 17], 1));
  const thermo = thermometer(kit, scene, [-77.2, TOPY + 1.2, 4.4], 3.6); thermo.rotation.y = Math.PI / 2;
  const heat = []; for (let n = 0; n < 14; n++) { const m = kit.box(scene, [0.12, 1.6, 0.12], 0xffa040, [0, 0, 0], { unique: true, transparent: true, emissive: 0xff7a1a, emissiveIntensity: 0.8 }); m.castShadow = false; heat.push(m); }
  // quarry: stepped pale pit rim + stacked blocks
  const quarry = new THREE.Group(); quarry.position.set(-128, TOPY, 22); scene.add(quarry);
  for (let k = 0; k < 4; k++) kit.box(quarry, [22 - k * 4, 1.2, 16 - k * 3], k % 2 ? 0xf0e3c6 : 0xe4d2ad, [0, k * 1.2, 0]);
  for (let n = 0; n < 18; n++) kit.box(quarry, [1.2, 0.7, 0.8], 0xf2e8d2, [-9 + (n % 6) * 1.3, 0, 9.5 + Math.floor(n / 6) * 0.9]);
  const quarrymen = [0, 1, 2].map(k => digger(kit, quarry, [-4 + k * 3, 4.8, 0], k, k));
  const road = kit.box(scene, [46, 0.08, 4], 0xc8b38a, [-104, TOPY, 14]); road.rotation.y = 0.3;
  const roadA = new THREE.Vector3(-125, TOPY, 20), roadB = new THREE.Vector3(-84, TOPY, 6);
  const carts = [0, 1, 2].map(() => donkeyCart(kit, scene));
  const carriers = [0, 1, 2, 3, 4].map(() => carrier(kit, scene));
  // square over the Palombaro + plateau town blocks
  kit.box(scene, [70, 0.1, 50], 0xe9dcc0, [-127, TOPY, ZS + 25]);
  const fountain = kit.box(scene, [3, 0.9, 3], 0xd9c7a2, [-127, TOPY, ZS + 2.5]);
  const squareFolk = []; for (let n = 0; n < 26; n++) { const p = kit.person(scene, [0, TOPY, 0], 1); p.userData.ph = R() * 6; p.userData.r = 4 + R() * 18; p.userData.c = [-127 + (R() - 0.5) * 30, ZS + 6 + R() * 20]; squareFolk.push(p); }
  const plateauTown = []; const rT = rng(7);
  for (let x = -330; x < -95; x += 14) for (let z = -300; z < 320; z += 14) {
    if (x > -165 && z > ZS - 5 && z < ZS + 52) continue;           // the square
    if (x > -114 && z < 40) continue;                               // keep the camera path clear
    if (x > -150 && z > -5 && z < 50) continue;                     // quarry area
    if (rT() < 0.35) continue;
    const w = 7 + rT() * 5, d = 7 + rT() * 5, h = 5 + rT() * 9;
    plateauTown.push({ p: [x, TOPY + h / 2, z], s: [w, h, d], c: jit(BUILT[Math.floor(rT() * 4)], 0.08) });
  }
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), plateauTown.filter(o => o.p[2] > ZS), true);
  instBoxes(cap, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 }), plateauTown.filter(o => o.p[2] <= ZS).map(o => ({ ...o, p: [o.p[0], o.p[1], o.p[2]] })), true);

  // ---------------- the town: house fronts, stairs, parapets, walkers (per level, pop in on S14) ----------------
  const DIGZ = 12, DIGL = 4;
  const levels = [];
  const winMat = kit.mat(0x3d4a57, { unique: true, emissive: 0xffb54a, emissiveIntensity: 0 });
  const doorMat = kit.mat(DARK, { unique: true, emissive: 0xff9a30, emissiveIntensity: 0 });
  const stairZ = L => [-38 + ((L * 23) % 30), 22 + ((L * 17) % 26)];
  for (let L = 0; L < NL; L++) {
    const g = new THREE.Group(); g.position.y = sy(L); scene.add(g);
    const walls = [], roofs = [], doors = [], wins = [], steps = [], parap = [];
    const f = fx(L), sz = stairZ(L);
    let z = -51 + R() * 1.5;
    while (z < 70) {
      const w = 4 + R() * 3;
      const hitStair = sz.some(s => z + w > s - 0.6 && z < s + 9.6);
      const hitDig = L === DIGL && z + w > DIGZ - 4.5 && z < DIGZ + 4.5;
      if (hitStair || hitDig) { z += 1.5; continue; }
      const h = 4.2 + R() * 1.2, zc = z + w / 2, c = jit(BUILT[Math.floor(R() * 4)], 0.06);
      walls.push({ p: [f + 1, h / 2, zc], s: [2, h, w], c });
      roofs.push({ p: [f + 1.05, h + 0.15, zc], s: [2.3, 0.3, w + 0.2], c: jit(0xd8c49c, 0.05) });
      doors.push({ p: [f + 2.03, 1.05, zc + (R() - 0.5) * (w - 1.6)], s: [0.08, 2.1, 1.1] });
      if (w > 4.6) wins.push({ p: [f + 2.03, 2.9, zc + (R() < 0.5 ? 1 : -1) * (w / 2 - 0.9)], s: [0.08, 0.8, 0.8] });
      if (R() < 0.3) walls.push({ p: [f + 0.6, h + 0.9, zc + (R() - 0.5) * w * 0.5], s: [0.6, 1.2, 0.6], c: jit(0xe8dcc2) });
      z += w + 0.3 + R() * 0.8;
    }
    sz.forEach(s => { for (let k = 0; k < 8; k++) steps.push({ p: [f + 0.9, (k + 1) * 0.75 / 2, s + k * 1.1 + 0.55], s: [1.8, (k + 1) * 0.75, 1.1], c: jit(0xe6d6b6, 0.04) }); });
    if (L > 0) {           // parapet along the front edge of this street (above the houses of level L-1)
      let z0 = -52;
      const cuts = stairZ(L - 1).map(s => s + 8.8).sort((a, b) => a - b);
      for (const c of [...cuts, 70]) { if (c - z0 > 1) parap.push({ p: [f + LW - 0.2, 0.35, (z0 + Math.min(c - 0.5, 70)) / 2], s: [0.4, 0.7, Math.min(c - 0.5, 70) - z0] }); z0 = c + 1.6; }
    }
    const vm = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    instBoxes(g, vm(), walls); instBoxes(g, vm(), roofs); instBoxes(g, doorMat, doors, false); instBoxes(g, winMat, wins, false);
    instBoxes(g, vm(), steps); instBoxes(g, kit.mat(0xeadfc8), parap);
    const walkers = []; for (let n = 0; n < 4; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.userData = { L, x: f + 3.2 + R() * 4.5, z0: -48 + R() * 110, v: (R() < 0.5 ? -1 : 1) * (1.1 + R() * 0.8) }; walkers.push(p); }
    levels.push({ g, walkers });
  }
  // dig site (S5-S6): hole grows on the face, blocks fly out and stack into a wall
  const DF = fx(DIGL), DY = sy(DIGL);
  const digHole = kit.box(scene, [0.12, 3.6, 4.2], 0x2f2219, [DF + 0.07, DY, DIGZ], { unique: true });
  const diggers = [0, 1].map(k => digger(kit, scene, [DF + 1.2, DY, DIGZ - 1.3 + k * 2.6], k * 2, Math.PI));
  const chips = []; for (let n = 0; n < 26; n++) chips.push(kit.box(scene, [0.25, 0.2, 0.22], 0xeadbbd, [0, 0, 0], { center: true }));
  const wallBlocks = [];
  for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
    const zc = DIGZ - 3.5 + c, yc = DY + 0.45 + r * 0.9;
    if (r < 3 && (c === 3 || c === 4)) continue;          // doorway
    if (r === 3 && c === 6) continue;                      // window
    wallBlocks.push({ m: kit.box(scene, [1.0, 0.85, 0.95], jit(BUILT[(r + c) % 4], 0.05), [0, 0, 0], { center: true }), to: new THREE.Vector3(DF + 1.5, yc, zc), k: wallBlocks.length });
  }
  const digRoof = kit.box(scene, [2.3, 0.3, 8.4], 0xd8c49c, [DF + 1.2, DY + 4.5, DIGZ]);

  // ---------------- section interiors: residents, lamps, water, channels ----------------
  const inside = new THREE.Group(); scene.add(inside);
  const resid = [];
  houses.forEach((h, k) => {
    resid.push(kit.person(inside, [h.f - 2.2, h.y, ZM + 1.2], 0.95));
    kit.box(inside, [1.6, 0.8, 1.0], 0x8a6a4a, [h.f - 4.2, h.y, ZM + 1.5]);
    kit.box(inside, [0.4, 0.4, 0.3], 0xffc361, [h.f - 5.7, h.y + 2.4, ZB - 0.3], { emissive: 0xffa21f, emissiveIntensity: 1.3 });
  });
  const caveThermo = thermometer(kit, inside, [fx(3) - 5.2, sy(3) + 0.6, ZB - 0.6], 2.6); caveThermo.userData.set(0.42);
  const waterMat = kit.mat(0x4fa3cf, { roughness: 0.2, emissive: 0x2a7fb0, emissiveIntensity: 0.35 });
  const cisternWater = houses.map(h => { const m = kit.box(scene, [5, 1, ZB - ZS - 1], 0, [h.cx, h.y - 6, (ZS + ZB) / 2], { material: waterMat }); m.geometry = m.geometry.clone(); m.geometry.translate(0, 0.5, 0); m.position.y = h.y - 6; return m; });
  const chanMat = kit.mat(0x7cc4e6, { roughness: 0.2, emissive: 0x3b9ad0, emissiveIntensity: 0.4 });
  houses.forEach(h => {
    kit.box(scene, [6.6, 0.12, 0.9], 0, [h.f - 3.6, h.y + LH + 0.02, ZM], { material: chanMat });        // roof channel on the street above
    kit.rod(scene, [h.f + 2.5, h.y + 5.1, ZM], [h.f + 2.5, h.y - 1.5, ZM], 0.18, 0x9b6a45);            // drainpipe
  });
  const palWater = kit.box(scene, [PX1 - PX0, 1, ZB - ZS - 1], 0, [(PX0 + PX1) / 2, PY0, (ZS + ZB) / 2], { material: kit.mat(0x4fa3cf, { roughness: 0.15, emissive: 0x2a7fb0, emissiveIntensity: 0.3, transparent: true, opacity: 0.72, unique: true }) });
  const ripples = []; for (let n = 0; n < 34; n++) ripples.push(kit.box(scene, [2.5 + R() * 3, 0.06, 0.25], 0xdff4ff, [0, 0, 0], { emissive: 0x9fdcff, emissiveIntensity: 0.6 }));
  palWater.receiveShadow = palWater.castShadow = false;
  cisternWater.forEach(m => (m.receiveShadow = m.castShadow = false));
  const shafts = [-127.5, -113.5].map(x => kit.box(scene, [1.0, 1, 1.2], 0, [x, 0, ZM], { material: new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.4, depthWrite: false }) }));
  shafts.forEach(m => { m.castShadow = m.receiveShadow = false; m.geometry = m.geometry.clone(); m.geometry.translate(0, -0.5, 0); m.position.y = TOPY; });
  // market stalls on the square
  const stallC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xe86a5c, 0x9b7fd1];
  for (let n = 0; n < 6; n++) { const sx = -148 + n * 8.5, sz = ZS + 40 + (n % 2) * 6; kit.box(scene, [3.2, 1.0, 2.0], 0x8a6a4a, [sx, TOPY, sz]); for (const dx of [-1.5, 1.5]) kit.box(scene, [0.15, 2.4, 0.15], 0x5a3a28, [sx + dx, TOPY, sz - 0.9]); kit.box(scene, [3.8, 0.25, 2.8], stallC[n], [sx, TOPY + 2.4, sz]); }
  for (let n = 0; n < 5; n++) kit.tree(scene, [-155 + n * 11, TOPY, ZS + 49], 1.3);
  const cob = []; for (let n = 0; n < 3200; n++) { const s2 = 0.3 + R() * 0.5; cob.push({ p: [-161 + R() * 68, TOPY + 0.12, ZS + 0.5 + R() * 49], s: [s2 * (1 + R()), 0.06, s2], ry: R() * 3, c: R() < 0.5 ? 0xc9b48c : 0xfaf3e3 }); }
  instBoxes(scene, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }), cob, false);
  palWater.geometry = palWater.geometry.clone(); palWater.geometry.translate(0, 0.5, 0); palWater.position.y = PY0;
  kit.box(scene, [PX1 - PX0 - 4, 0.3, 1.4], 0x8a6a4a, [(PX0 + PX1) / 2, 41, ZB - 1.2]);              // visitor walkway
  const palFolk = []; for (let n = 0; n < 9; n++) palFolk.push(kit.person(scene, [PX0 + 4 + n * 5.2, 41.3, ZB - 1.2], 0.9));
  // dimension rods for the Palombaro (in front of the face)
  const dimMat = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.5 });
  const dimV = kit.rod(scene, [PX1 + 1.2, PY0, ZS - 0.6], [PX1 + 1.2, PY1, ZS - 0.6], 0.25, 0, { material: dimMat });
  const dimH = kit.rod(scene, [PX0, PY1 + 3.4, ZS - 0.6], [PX1, PY1 + 3.4, ZS - 0.6], 0.25, 0, { material: dimMat });
  // sunlight wedge in cave 3 (S7)
  const beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
  scene.add(beam); beam.visible = false;

  // water drops along paths
  const pathOf = h => makePath([[h.f - 6, h.y + LH + 0.15, ZM], [h.f - 0.2, h.y + LH + 0.15, ZM], [h.f + 1.2, h.y + 5.2, ZM], [h.f + 2.5, h.y + 5.1, ZM], [h.f + 2.5, h.y - 1.5, ZM], [h.cx, h.y - 1.5, ZM], [h.cx, h.y - 4.5, ZM]]);
  const linkOf = h => makePath([[h.f - 10.5, h.y + LH - 5.5, ZM], [h.f - 10.5, h.y - 1.5, ZM], [h.cx, h.y - 1.5, ZM], [h.cx, h.y - 4.5, ZM]]);
  const paths = houses.map(pathOf), links = houses.map(h => (h.L < NL - 1 ? linkOf(h) : null));
  const NDROP = 1400;
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.28, 0), kit.mat(0x8fd3f5, { emissive: 0x3aa6e0, emissiveIntensity: 0.6 }), NDROP);
  drops.frustumCulled = false; scene.add(drops);
  const rainN = 900;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 1.3, 0.05), new THREE.MeshBasicMaterial({ color: 0xcfe8f7, transparent: true, opacity: 0.7 }), rainN);
  rain.frustumCulled = false; scene.add(rain);
  const rainSeed = Array.from({ length: rainN }, () => [R(), R(), R()]);
  const _o = new THREE.Object3D(), _v = new THREE.Vector3();

  // Gus
  const gus = kit.pigeon(scene, 0.95); gus.visible = false;
  const gusBig = kit.pigeon(scene, 1.6); gusBig.visible = false;
  const GP = new THREE.Vector3(fx(4) - 0.25, sy(5) + 0.7, 20);           // final perch: parapet at the front of street 5

  // ---------------- HUD overlays (camera-locked; above/below the caption band) ----------------
  const hud = [];
  const TOP = 0.62, BOTTOM = -0.64;
  const fit = (s, maxW = 9.2) => { if (s.scale.x > maxW) { s.scale.multiplyScalar(maxW / s.scale.x); s.userData.baseScale = s.scale.clone(); } return s; };
  const H = (text, h, oy, a, b, opts = {}) => { const s = fit(kit.label(scene, text, [0, 0, 0], h, opts)); s.visible = false; const e = { s, ox: opts.ox ?? 0, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  const HB = (text, h, ox, oy, a, b) => { const s = fit(kit.bubble(scene, text, [0, 0, 0], h), 6); s.visible = false; const e = { s, ox, oy, a, b, D: HUD_D }; hud.push(e); return e; };
  // sun disc sprite (S7)
  const sunC = document.createElement('canvas'); sunC.width = sunC.height = 128;
  { const g = sunC.getContext('2d'), gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.45, '#ffd34a'); gr.addColorStop(0.7, 'rgba(255,190,60,0.5)'); gr.addColorStop(1, 'rgba(255,190,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const sunTex = new THREE.CanvasTexture(sunC); sunTex.colorSpace = THREE.SRGBColorSpace;
  const sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
  sunSpr.scale.set(2.2, 2.2, 1); scene.add(sunSpr); sunSpr.visible = false;

  const wGrav = wordAt(/^grav/i, 0) ?? 2.6;
  const wQuarry = wordAt(/^quarry/i, T0(2)) ?? T0(2) + 1.8;
  const wLime = wordAt(/^limestone/i, T0(5)) ?? T0(5) + 1.0;
  const wWall = wordAt(/^wall/i, T0(6)) ?? T0(6) + 2.6;
  const wWinter = wordAt(/^winter/i, T0(7)) ?? T0(7) + 2.8;
  const wSummer = wordAt(/^summer/i, T0(7)) ?? T0(7) + 1.9;
  const wBottom = wordAt(/^bottom/i, T0(9)) ?? T0(9) + 2.4;
  const wBell = wordAt(/^bell/i, T0(11)) ?? T0(11) + 2.8;
  const w2000 = wordAt(/^2|^two/i, T0(12)) ?? T0(12) + 2.4;
  const wLinked = wordAt(/^link/i, T0(12)) ?? T0(12) + 3.4;
  const wRoof = wordAt(/^roof/i, T0(14)) ?? T0(14) + 2.2;
  const wStreet = wordAt(/^street/i, T0(14)) ?? T0(14) + 3.0;
  const wBath = wordAt(/^bath/i, T0(15)) ?? T0(15) + 1.4;
  const wRides = wordAt(/^rides/i, T0(15)) ?? T0(15) + 2.4;
  const wCist15 = wordAt(/^cistern/i, T0(15) + 2) ?? T1(15) - 0.6;
  const wPal = wordAt(/^pal/i, T0(16)) ?? T0(16) + 4.2;
  const w15 = wordAt(/^15|^fif/i, T0(17)) ?? T0(17) + 0.6;
  const w50 = wordAt(/^50|^fifty/i, T0(17) + 1) ?? T0(17) + 1.8;
  const w5m = wordAt(/^5|^five/i, T0(17) + 2) ?? T0(17) + 3.4;
  const wRest = wordAt(/^restored/i, T0(18)) ?? T0(18) + 1.6;
  const wUnesco = wordAt(/^unesco/i, T0(18)) ?? T0(18) + 3.0;

  H('THE GRAVINA', 1.5, TOP, wGrav - 0.1, T0(1));
  H('QUARRY', 1.4, TOP, wQuarry - 0.1, T0(3));
  H('BAKING', 1.5, TOP, T0(3) + 0.5, T0(4), { color: '#ffd27a' });
  H('SOFT LIMESTONE', 1.3, TOP, wLime - 0.1, T0(6));
  H('CALCARENITE', 1.2, BOTTOM, wLime + 0.6, T0(6));
  H('ZERO HAULING', 1.3, TOP, wWall - 0.3, T0(7));
  H('SUMMER: COOL', 1.25, BOTTOM, wSummer - 0.2, wWinter - 0.25);
  H('WINTER: MILD', 1.25, BOTTOM, wWinter - 0.2, T0(8));
  H('WATER?', 1.5, TOP, T0(8) + 0.1, T0(10));
  H('STREAM WAY DOWN', 1.2, BOTTOM, wBottom - 0.4, T0(10));
  H('ROOF CHANNEL', 1.3, TOP, T0(11) + 0.4, wBell - 0.1);
  H('BELL CISTERN', 1.3, TOP, wBell, T0(12));
  H('2,000+ CISTERNS', 1.25, TOP, w2000 - 0.1, T0(13));
  H('ALL LINKED', 1.3, BOTTOM, wLinked, T0(13));
  H('ROOF = STREET', 1.4, TOP, wRoof - 0.1, T0(15));
  HB('Spa day!', 1.5, -0.35, 0.42, wBath, wRides + 0.2);
  HB('Wrong pool…', 1.5, -0.3, -0.92, wCist15 + 0.15, T0(16));
  H('PALOMBARO LUNGO', 1.2, TOP, wPal - 0.1, T0(17));
  H('≈ 15 m DEEP', 1.3, TOP, w15 - 0.1, w50 - 0.1);
  H('≈ 50 m LONG', 1.3, TOP, w50 - 0.1, T0(18));
  H('≈ 5,000,000 L', 1.3, BOTTOM, w5m - 0.1, T0(18));
  H('UNESCO WORLD HERITAGE', 1.05, TOP, wUnesco - 0.1, T0(19));
  H('SINCE 1993', 1.2, BOTTOM, wUnesco + 0.5, T0(19));
  H('SASSI DI MATERA', 1.5, 0.66, T0(19) + 0.6, T0(20), { color: '#fff6e0' });
  H('Matera · southern Italy', 0.95, -0.68, T0(19) + 1.1, T0(20), { color: '#fff6e0' });
  const nextB = HB('Next?', 1.2, 0.16, -0.42, T0(20) + 0.5, 1e9);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : 1e9);
  const capK = t => (inS(t, 7) ? prog(t, T0(7), 0.6, ease.in) : inS(t, 10, 12) || inS(t, 15) || inS(t, 17) ? 1 : inS(t, 16) ? prog(t, T0(16) + 1.3, 0.7, ease.in) : 0);
  const fillOf = (L, t) => {
    let f = 0.08;
    if (L === 3) f = lerp(0.08, 0.6, prog(t, T0(11) + 1.6, D(11) - 1.4, ease.inOut));
    const k = prog(t, T0(12) + 0.4 + (NL - 1 - L) * 0.45, 1.6, ease.inOut);
    f = Math.max(f, lerp(f, 0.72, k));
    if (L === 4 && t >= T0(15)) f = 0.72;
    return f;
  };
  const setSun = (tx, tz, section, gk) => {
    sun.target.position.set(tx, 20, tz);
    const d = section ? [0.42, 0.78, -0.62] : [0.62, 0.72, 0.3];
    sun.position.set(tx + d[0] * 300, 20 + d[1] * 300 * (1 - 0.55 * gk), tz + d[2] * 300);
  };

  // ---------------- timeline ----------------
  on(t => {
    const gk = prog(t, T0(19) - 0.3, 1.4);
    setGolden(gk);
    const ck = capK(t);
    cap.position.y = -75 * ck; cap.visible = ck < 0.999;
    const sec = ck > 0;
    const focus = inS(t, 16, 17) ? [-127, ZS] : sec ? [-30, ZS] : t < T0(4) + 1 && t >= T0(1) ? [-90, 10] : [-20, 10];
    setSun(focus[0], focus[1], sec, gk);

    // HUD
    hud.forEach(e => { e.s.visible = t >= e.a && t < e.b; if (e.s.visible) kit.popScale(e.s, popK(t, e.a)); });

    // hook: sheep, shepherd, birds
    flock.forEach((s, n) => { s.position.set(s.userData.x0 + Math.sin(t * 0.7 + n) * 0.6, 0, s.userData.z0 - t * 1.4); s.rotation.y = Math.PI / 2; s.userData.walk(t); });
    shepherd.position.set(23, 0, 62 - t * 1.4);
    birds.forEach((b, n) => { b.position.set(6 + n * 3 + Math.sin(t + n) * 2, 14 + n * 1.5 + Math.sin(t * 2 + n) * 0.6, 60 - t * 9 - n * 5); b.userData.w.rotation.x = Math.sin(t * 14 + n) * 0.5; b.visible = t < T0(1); });

    // naive houses: pop in (S1), sink (S4)
    const sink = prog(t, T0(4) + 0.1, 0.9, ease.in);
    naive.forEach((g, n) => { const k = popK(t, T0(1) + 0.3 + n * 0.22, 0.4); g.visible = k > 0.001 && sink < 0.999; g.scale.set(1, Math.max(0.001, k), 1); g.position.y = TOPY - sink * 6; });
    naiveFolk.forEach((p, n) => { p.visible = t >= T0(1) && t < T0(4) + 0.6; p.position.z = -30 + n * 17 + Math.sin(t * 0.9 + n) * 3; p.position.y = TOPY + Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    thermo.visible = t >= T0(3) - 0.2 && t < T0(4) + 0.4; thermo.userData.set(0.25 + 0.7 * prog(t, T0(3) + 0.1, 2.0, ease.out)); thermo.position.y = TOPY + 1.2 - sink * 6;
    heat.forEach((m, n) => { const on = t >= T0(3) && t < T0(4) + 0.3; m.visible = on; if (!on) return; const ph = ((t * 0.9 + n * 0.37) % 1); const g = naive[3 + (n % 4)].position; m.position.set(g.x + (n % 3 - 1) * 1.6, TOPY + 4.8 + ph * 4.5, g.z + Math.sin(t * 6 + n) * 0.6 + ((n * 5) % 3 - 1) * 1.8); m.material.opacity = Math.sin(ph * Math.PI) * 0.9; m.rotation.x = Math.sin(t * 7 + n) * 0.4; });
    // quarry + haulers
    quarrymen.forEach(q => q.userData.swing(t));
    carts.forEach((c, n) => { const u = ((t - T0(1)) * 0.06 + n / 3) % 1; c.position.copy(roadA).lerp(roadB, u); c.rotation.y = Math.atan2(-(roadB.z - roadA.z), roadB.x - roadA.x); c.userData.walk(t); c.visible = t >= T0(1) && t < T0(4); });
    carriers.forEach((c, n) => { const u = ((t - T0(1)) * 0.08 + n / 5 + 0.1) % 1; c.position.copy(roadA).lerp(roadB, u); c.position.z += 2.6; c.position.y = TOPY + Math.abs(Math.sin(t * 8 + n)) * 0.12; c.visible = t >= T0(1) && t < T0(4); });

    // dig site
    const dk = prog(t, T0(5) + 0.6, D(5) - 0.6, ease.out);
    digHole.visible = t >= T0(5); digHole.scale.set(1, Math.max(0.01, dk), Math.max(0.01, dk));
    digHole.position.y = DY;
    diggers.forEach(d => { d.visible = t >= T0(4) + 0.6 && t < T0(13); d.userData.swing(t); });
    chips.forEach((c, n) => {
      const on = t >= T0(5) + 0.6 && t < T0(6) + 0.4; c.visible = on; if (!on) return;
      const ph = ((t - T0(5)) * 1.6 + n / chips.length) % 1;
      c.position.set(DF + 0.3 + ph * 3.5, DY + 1.8 + Math.sin(ph * Math.PI) * 2.2 - ph * 1.6, DIGZ + ((n * 7) % 9 - 4) * 0.45 * ph);
      c.rotation.set(ph * 9, ph * 7, 0);
    });
    wallBlocks.forEach(b => {
      const ta = T0(6) + 0.25 + b.k * (D(6) - 1.2) / wallBlocks.length;
      const k = prog(t, ta, 0.5, ease.inOut);
      b.m.visible = t >= ta;
      const from = new THREE.Vector3(DF - 0.5, DY + 1.6, DIGZ);
      b.m.position.copy(from).lerp(b.to, k); b.m.position.y += Math.sin(k * Math.PI) * 2.4; b.m.rotation.y = (1 - k) * 2;
    });
    digRoof.visible = t >= T0(6) + D(6) - 0.6; if (digRoof.visible) digRoof.scale.set(1, 1, Math.max(0.01, prog(t, T0(6) + D(6) - 0.6, 0.4, ease.back)));

    // section content visible from the first cutaway on
    builtVox.visible = t >= T0(7); inside.visible = t >= T0(7);
    resid.forEach((p, n) => { p.position.x = houses[n].f - 2.2 + Math.sin(t * 0.8 + n) * 1.2; p.visible = !(t >= T0(18) && t < wRest); });
    cisternWater.forEach((m, L) => { m.scale.y = 0.01 + fillOf(L, t) * 3.8; });
    palWater.scale.y = lerp(3, 8.5, prog(t, T0(16) + 1.6, D(16) + D(17) - 2, ease.inOut));
    ripples.forEach((m, n) => { m.visible = inS(t, 16, 17); m.position.set(PX0 + 3 + (((n * 9.7) + t * (1.5 + (n % 3))) % 44), PY0 + palWater.scale.y + 0.04, ZS + 1 + (n % 6) * 1.1); });
    shafts.forEach(m => { m.visible = inS(t, 16, 17); m.scale.y = TOPY - PY0 - palWater.scale.y; });
    palFolk.forEach((p, n) => (p.position.x = PX0 + 4 + ((n * 5.2 + t * 1.1) % 42)));
    const dimK = prog(t, w15 - 0.1, 0.6, ease.out), dimK2 = prog(t, w50 - 0.1, 0.8, ease.out);
    kit.growRod(dimV, inS(t, 17) ? dimK : 0); kit.growRod(dimH, inS(t, 17) ? dimK2 : 0);
    squareFolk.forEach((p, n) => { const u = p.userData; const a = u.ph + t * 0.12 * (n % 2 ? 1 : -1); p.position.set(u.c[0] + Math.cos(a) * u.r * 0.4, TOPY, u.c[1] + Math.sin(a) * u.r * 0.3); });

    // sunlight wedge in cave 3 (S7): summer short, winter long
    const h3 = houses[3];
    beam.visible = inS(t, 7);
    if (beam.visible) {
      const wk = prog(t, wWinter - 0.5, 0.9, ease.inOut);
      const xEnd = lerp(h3.f + 0.6, h3.f - 5.8, wk), yTop = lerp(h3.y + 3.0, h3.y + 2.6, wk);
      const a = beamGeo.attributes.position.array;
      a.set([h3.f + 2, yTop, ZM - 1.5, h3.f + 2, h3.y + 0.06, ZM - 1.5, xEnd, h3.y + 0.06, ZM - 1.5]); beamGeo.attributes.position.needsUpdate = true; beamGeo.computeBoundingSphere();
      sunSpr.visible = true;
      sunSpr.userData.ox = lerp(-0.62, -0.78, wk); sunSpr.userData.oy = lerp(0.78, 0.3, wk);
    } else sunSpr.visible = false;

    // town: levels pop in during S14 (bottom to top), walkers
    const restored = t >= wRest;
    levels.forEach((lv, L) => {
      const k = popK(t, T0(13) + 0.3 + L * 0.45, 0.5);
      lv.g.visible = k > 0.001; lv.g.scale.set(1, Math.max(0.001, k), 1);
      lv.walkers.forEach((p, n) => {
        const u = p.userData; p.visible = lv.g.visible && !(t >= T0(18) && !restored) && t >= T0(13) + 0.7 + L * 0.45;
        const span = 118, zz = -50 + ((((u.z0 + 50) + u.v * t) % span) + span) % span;
        p.position.set(u.x, sy(L) + Math.abs(Math.sin(t * 8 + n)) * 0.1, zz);
      });
    });
    const lightK = t >= T0(18) ? prog(t, wRest - 0.2, 1.0) : 0;
    winMat.emissiveIntensity = 1.6 * Math.max(lightK, gk); doorMat.emissiveIntensity = 0.5 * Math.max(lightK, gk);

    // rain + drops
    const rainOn = t >= T0(10) + 0.15 && t < T0(13);
    rain.visible = rainOn;
    if (rainOn) {
      const c = inS(t, 12) ? [-28, 30, ZS - 4] : [-28, 26, ZS - 3], Wd = inS(t, 12) ? 70 : 34;
      for (let i = 0; i < rainN; i++) { const s = rainSeed[i]; const y = c[1] + 18 - (((s[1] * 40) + t * 26) % 40); _o.position.set(c[0] + (s[0] - 0.5) * Wd, y, c[2] + (s[2] - 0.2) * 16); _o.scale.set(1, 1, 1); _o.rotation.set(0, 0, 0.12); _o.updateMatrix(); rain.setMatrixAt(i, _o.matrix); }
      rain.instanceMatrix.needsUpdate = true;
    }
    let nd = 0;
    const put = (path, u) => { if (nd >= NDROP) return; path.at(u, _v); _o.position.copy(_v); _o.scale.setScalar(1); _o.updateMatrix(); drops.setMatrixAt(nd++, _o.matrix); };
    if (inS(t, 11)) { for (let k = 0; k < 16; k++) { const u = ((t - T0(11) - 0.4) * 0.45 + k / 16); if (u > 0) put(paths[3], u % 1); } }
    if (inS(t, 10)) { for (let k = 0; k < 10; k++) { const u = ((t - T0(10)) * 0.5 + k / 10); put(paths[3], (u % 1) * 0.35); } }
    if (inS(t, 12)) houses.forEach((h, L) => {
      for (let k = 0; k < 10; k++) put(paths[L], ((t - T0(12)) * 0.5 + k / 10) % 1);
      if (links[L] && t > wLinked - 0.6) for (let k = 0; k < 6; k++) put(links[L], ((t - wLinked) * 0.55 + k / 6 + 1) % 1);
    });
    if (inS(t, 15)) { for (let k = 0; k < 14; k++) put(paths[4], ((t - T0(15)) * 0.42 + k / 14) % 1); }
    drops.count = nd; drops.instanceMatrix.needsUpdate = true;

    // Gus gag (S15): splash in the street channel above house 4, swept along the channel, down the pipe, into the cistern
    const h4 = houses[4];
    gus.visible = false;
    if (inS(t, 15)) {
      gus.visible = true;
      const land = prog(t, T0(15), 0.9, ease.out);
      const ride = prog(t, wRides, wCist15 - wRides + 0.2, ease.inOut);
      const p4 = makePath([[h4.f - 4.2, h4.y + LH + 0.05, ZM], [h4.f - 0.2, h4.y + LH + 0.05, ZM], [h4.f + 1.2, h4.y + 5.2, ZM], [h4.f + 2.5, h4.y + 5.0, ZM], [h4.f + 2.5, h4.y - 1.6, ZM], [h4.cx, h4.y - 1.6, ZM], [h4.cx, h4.y - 6 + fillOf(4, t) * 3.8 - 0.35, ZM]]);
      if (t < wRides) {
        gus.position.set(lerp(h4.f + 6, h4.f - 4.2, land), h4.y + LH + 0.05 + lerp(9, 0, land), ZM + lerp(-6, 0, land));
        gus.rotation.set(0, Math.PI * 0.95 + Math.sin(t * 9) * 0.15 * land, Math.sin(t * 11) * 0.12 * land);
        gus.userData.flap(t, land < 0.97 || Math.sin(t * 5) > 0.6);
      } else {
        p4.at(ride, gus.position); gus.rotation.set(0, 0, ride > 0.35 && ride < 0.8 ? -1.2 : Math.sin(t * 12) * 0.2); gus.userData.flap(t, false);
        if (ride > 0.98) { gus.position.y += Math.abs(Math.sin((t - wCist15) * 6)) * 0.25; gus.rotation.set(0, -0.6, 0); }
      }
    }
    // final Gus on the parapet (S19 fly-in, S20 hero)
    gusBig.visible = t >= T0(19) + 1.4;
    if (gusBig.visible) {
      const k = prog(t, T0(19) + 1.4, 1.6, ease.out);
      gusBig.position.set(GP.x + lerp(30, 0, k), GP.y + lerp(16, 0, k), GP.z + lerp(-20, 0, k));
      gusBig.rotation.y = -Math.PI / 2 + Math.sin(t * 1.8) * 0.12 * (k > 0.98);
      gusBig.userData.flap(t, k < 0.98 || (t > T0(20) && Math.sin(t * 5) > 0.2));
    }
  });

  // ---------------- camera ----------------
  const hudPost = (t, cam) => {
    hud.forEach(e => e.s.visible && hudPlace(e.s, cam, e.ox, e.oy, e.D));
    if (sunSpr.visible) hudPlace(sunSpr, cam, sunSpr.userData.ox, sunSpr.userData.oy, HUD_D);
  };
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.3 }), hudPost);
  const L3 = houses[3], L4 = houses[4];
  // S0 hook: fast and low down the empty ravine, over boulders and sheep
  dir.follow(0, (t, u) => {
    const k = 1 - Math.pow(1 - u, 1.5);
    const pos = [lerp(-34, 12, k), lerp(58, 3.2, k), lerp(132, 46, k)], look = [lerp(18, 2, k), lerp(16, 3.5, k), lerp(72, 16, k)];
    return { pos, look };
  });
  // S1 along the row of plain houses on the plateau edge
  dir.add({ t0: T0(1), from: { pos: [-64, 53, -40], look: [-80, 50.5, -26] }, to: { pos: [-66, 54.5, 14], look: [-80, 50.5, 26] }, ease: ease.linear, push: 0, drift: 0.12 });
  // S2 track a cart on the haul road from the quarry
  dir.follow(T0(2), (t, u) => {
    const c = carts[0].position;
    const a = lerp(0.2, 1.5, u), r = lerp(7, 5.5, u);
    return { pos: [c.x + Math.sin(a) * r, TOPY + lerp(2.4, 3.6, u), c.z + Math.cos(a) * r], look: [c.x, TOPY + 1.1, c.z] };
  });
  // S3 push in on a baking house with the thermometer
  dir.add({ t0: T0(3), orbit: { center: [-79, TOPY + 2.6, 4], radius: 12, radius2: 9, height: 3.6, height2: 2.0, a0: 0.75, a1: 2.3, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 });
  // S4-S5 houses sink, swoop over the edge and down to the diggers on the cave face
  dir.follow(T0(4), (t, u) => {
    const k = prog(t, T0(4) + 0.1, 1.8, ease.inOut), d = (t - T0(4)) * 0.6;
    const p = [lerp(-62, DF + 8.5, k), lerp(57, DY + 6.5 - d * 0.4, k), lerp(26, DIGZ + 15 - d * 1.5, k)];
    const l = [lerp(-80, DF + 0.5, k), lerp(49, DY + 2.2, k), lerp(6, DIGZ, k)];
    return { pos: p, look: l };
  });
  // S6 orbit the new wall as blocks fly into place
  dir.add({ t0: T0(6), orbit: { center: [DF + 1, DY + 2.2, DIGZ], radius: 12, radius2: 9, height: 3.2, height2: 2.0, a0: 0.55, a1: 2.35, lookY: 0 }, ease: ease.linear, push: 0, drift: 0 });
  // S7 cutaway (cap drops): cave 3 in section, summer vs winter sun
  dir.add({ t0: T0(7), from: { pos: [L3.f + 8, L3.y + 6.5, ZS - 12], look: [L3.f + 1, L3.y + 2.2, ZS] }, to: { pos: [L3.f - 12, L3.y + 3, ZS - 10], look: [L3.f - 4, L3.y + 2, ZS] }, ease: ease.linear, push: 0, drift: 0 });
  // S8-S9 from the top edge, dive down the bare slope to the stream far below
  dir.follow(T0(8), (t, u) => {
    const k = u * (0.75 + 0.25 * u);
    return { pos: [lerp(-64, -2, k), lerp(50, 8, k), lerp(-12, -32, k)], look: [lerp(-40, 15, k), lerp(37, 0.5, k), lerp(-4, -16, k)] };
  });
  // S10-S11 rain on the section: channel, drainpipe, conduit, bell cistern
  dir.add({ t0: T0(10), from: { pos: [L3.f + 4, L3.y + 6, ZS - 19], look: [L3.f - 0.5, L3.y + 1, ZS] }, to: { pos: [L3.f - 6, L3.y + 2, ZS - 14], look: [L3.f - 1.5, L3.y, ZS] }, ease: ease.linear, push: 0, drift: 0.18 });
  // S12 climb the whole section as every cistern fills and spills into the next
  dir.add({ t0: T0(12), from: { pos: [-8, 10, ZS - 30], look: [-20, 10, ZS] }, to: { pos: [-50, 34, ZS - 27], look: [-48, 30, ZS] }, ease: ease.linear, push: 0, drift: 0.15 });
  // S13-S14 rush along the town front as it fills in level by level
  dir.follow(T0(13), (t, u) => {
    const k = ease.inOut(u);
    return { pos: [lerp(14, -10, k), lerp(9, 32, k), lerp(-44, 34, k)], look: [lerp(-12, -40, k), lerp(8, 30, k), lerp(-22, 56, k)] };
  });
  // S15 Gus gag on the section, house 4
  dir.follow(T0(15), (t, u) => {
    const g = gus.position, b = new THREE.Vector3(L4.f - 1, L4.y + 1.5, ZS);
    const l = b.lerp(new THREE.Vector3(g.x, g.y, ZS), 0.55);
    return { pos: [l.x + lerp(8, -7, u), l.y + lerp(4.5, 1.5, u), ZS - 13], look: l.toArray() };
  });
  // S16 down onto the square, cap drops, into the Palombaro section
  dir.follow(T0(16), (t, u) => {
    const kz = prog(t, T0(16) + 0.7, 1.7, ease.inOut), ky = prog(t, T0(16) + 2.3, 1.8, ease.inOut), d = (t - T0(16));
    return { pos: [lerp(-98, -128, kz) - d * 1.2, lerp(55, 42, ky), lerp(-4 - d * 2, -94, kz)], look: [lerp(-130, -126, kz), lerp(49, 39, ky), lerp(-44, ZS, kz)] };
  });
  // S17 glide along the giant cistern
  dir.add({ t0: T0(17), from: { pos: [-90, 46, ZS - 28], look: [-108, 40, ZS] }, to: { pos: [-152, 44, ZS - 25], look: [-136, 40, ZS] }, ease: ease.linear, push: 0, drift: 0 });
  // S18 the town empty, then restored and lit
  dir.add({ t0: T0(18), from: { pos: [12, 14, -36], look: [-20, 21, -8] }, to: { pos: [2, 24, 24], look: [-30, 29, 44] }, ease: ease.linear, push: 0, drift: 0.12 });
  // S19 golden-hour hero of the layered town
  dir.add({ t0: T0(19), from: { pos: [30, 26, 96], look: [-30, 28, 18] }, to: { pos: [8, 44, 30], look: [-34, 30, 10] }, ease: ease.linear, push: 0, drift: 0.12 });
  // S20 Gus on the parapet: camera moves in toward him, Gus held low in frame
  dir.follow(T0(20), (t, u) => {
    const d = lerp(12, 7.6, u), a = lerp(1.3, -0.25, u);
    const v = new THREE.Vector3(Math.cos(a), 0.16, Math.sin(a)).normalize();
    const c = GP.clone().add(new THREE.Vector3(0, 1.1, 0));
    const pos = c.clone().addScaledVector(v, d);
    const look = c.clone().add(new THREE.Vector3(0, 0.235 * d, 0));
    return { pos: pos.toArray(), look: look.toArray() };
  });

  // framing check (blocked shots) against the finished town
  const occ = [];
  [rockMain, sliceG, ...levels.map(l => l.g)].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  scene.updateMatrixWorld(true);
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0, 0.5, 1]) { const p = s.from.pos.map((v, k) => lerp(v, s.to.pos[k], u)), l = s.from.look.map((v, k) => lerp(v, s.to.look[k], u)); if (!kit.isClear(occ, p, l, 2)) console.error(`sassi: shot ${i} blocked at u=${u}`); } });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(8), T0(10), T0(13), wWall, w2000, wRoof, wCist15, w15, w50, w5m, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.9, type: 'thud' }, { t: T0(7) + 0.5, type: 'thud' }, { t: T0(16) + 1.9, type: 'thud' }, { t: wCist15 + 0.1, type: 'ding' }, { t: w2000, type: 'ding' }, { t: T0(6) + D(6) - 0.5, type: 'thud' });

  console.error(`sassi: ${rockList.length} rock voxels, ${builtList.length} built voxels, ${levels.length} levels`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
