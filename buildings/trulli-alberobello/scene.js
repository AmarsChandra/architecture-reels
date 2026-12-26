// Trulli of Alberobello — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { TR, ringR, ringY, coneOuterY, stoneSet, trulloStones, steppedConeGeo, pinnacleGeo, inst, hud, withFollow, beast, cart } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, def = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : def; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const hudPop = (s, t, a, b, nx, ny, h) => { if (a == null || t < a || t >= b) { s.visible = false; return; } hud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); };
  const solids = [];                                   // Box3 list for camera-inside checks
  const blockers = [];                                 // meshes for kit.isClear checks

  // ---------------- layout ----------------
  const NSITE = V3(-52, 0, 28);                        // the naive mortar + timber house
  const DSITE = V3(40, 0, 26);                         // "pull one stone" demo trullo
  const GSITE = V3(-24, 0, 6);                         // cistern dig
  const PILE = V3(5.5, 0, -6.5);                      // stone pile for the hero build
  const ROADZ = 45, STALL = V3(-110, 0, 53.5);
  const TRENCH = { x0: -8, x1: 8, z0: 0, z1: 9, d: 6 };
  const CIS = { x0: -2.6, x1: 2.6, y0: -4.6, y1: -1.3, z0: -3.5 };
  const excl = (x, z) => (z < -15 && Math.abs(x) < 160) || (Math.abs(x) < 15 && z > -24 && z < 18) || (z > 40 && z < 50) ||
    (Math.abs(x - NSITE.x) < 10 && Math.abs(z - NSITE.z) < 9) || (Math.abs(x - DSITE.x) < 14 && Math.abs(z - DSITE.z) < 13) ||
    (Math.abs(x - GSITE.x) < 9 && Math.abs(z - GSITE.z) < 9) || (Math.abs(x - STALL.x) < 7 && Math.abs(z - STALL.z) < 5);

  // ---------------- ground (with a hole for the section trench in front of the hero trullo) ----------------
  const SOIL = 0xc4936a;
  const gmat = kit.mat(SOIL, { roughness: 0.97 });
  const gplane = (x0, x1, z0, z1) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), gmat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m; };
  gplane(-1600, TRENCH.x0, -1600, 1600); gplane(TRENCH.x1, 1600, -1600, 1600);
  gplane(TRENCH.x0, TRENCH.x1, -1600, TRENCH.z0); gplane(TRENCH.x0, TRENCH.x1, TRENCH.z1, 1600);
  const lid = gplane(TRENCH.x0, TRENCH.x1, TRENCH.z0, TRENCH.z1);
  const LIMEC = 0xd9cdb2, secG = new THREE.Group(); scene.add(secG);
  const sbox = (x0, x1, y0, y1, z0, z1, c = LIMEC) => kit.box(secG, [x1 - x0, y1 - y0, z1 - z0], c, [(x0 + x1) / 2, y0, (z0 + z1) / 2]);
  const TD = -TRENCH.d, top = -0.02;
  sbox(TRENCH.x0 - 2, TRENCH.x0, TD, top, TRENCH.z0, TRENCH.z1 + 2); sbox(TRENCH.x1, TRENCH.x1 + 2, TD, top, TRENCH.z0, TRENCH.z1 + 2);
  sbox(TRENCH.x0, TRENCH.x1, TD, top, TRENCH.z1, TRENCH.z1 + 2);
  sbox(TRENCH.x0, TRENCH.x1, TD - 0.5, TD, TRENCH.z0, TRENCH.z1, 0xb9ad94);
  // the cut face under the house, with the cistern cavity
  sbox(TRENCH.x0, TRENCH.x1, -0.5, top, -9, 0, 0xb57f58);                       // soil layer
  sbox(TRENCH.x0, TRENCH.x1, CIS.y1, -0.5, -9, 0);                              // rock above the cistern
  sbox(TRENCH.x0, TRENCH.x1, TD, CIS.y0, -9, 0);
  sbox(TRENCH.x0, CIS.x0, CIS.y0, CIS.y1, -9, 0); sbox(CIS.x1, TRENCH.x1, CIS.y0, CIS.y1, -9, 0);
  sbox(CIS.x0, CIS.x1, CIS.y0, CIS.y1, -9, CIS.z0, 0x8f846f);
  const water = kit.box(secG, [CIS.x1 - CIS.x0 - 0.1, 1, -CIS.z0 - 0.1], 0x4f9fcf, [0, 0, CIS.z0 / 2], { center: true, roughness: 0.3, unique: true, emissive: 0x1d5f8a, emissiveIntensity: 0.35 });
  // stone pipe from the wall foot into the cistern (lies in the cut plane)
  const pipeM = kit.mat(0x9a8f7c);
  const pipeA = kit.rod(secG, [TR.Rw + 0.35, 0.05, 0.08], [TR.Rw + 0.35, -1.9, 0.08], 0.22, 0, { material: pipeM });
  const pipeB = kit.rod(secG, [TR.Rw + 0.35, -1.9, 0.08], [CIS.x1 - 0.1, -1.9, 0.08], 0.22, 0, { material: pipeM });
  secG.visible = false;

  // field patches (ploughed / dry grass / green) — not near sites
  const rF = rng(3), patches = [];
  for (let x = -330; x < 300; x += 38) for (let z = -260; z < 240; z += 32) {
    if (excl(x + 19, z + 16) || rF() < 0.35) continue;
    patches.push({ p: [x + 19, 0.02, z + 16], s: [34, 0.04, 28], c: [0xb88a60, 0xc8b47c, 0xa9b46e, 0xcf9f72][Math.floor(rF() * 4)] });
  }
  inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true, roughness: 1 }), patches, false);

  // ---------------- dry-stone field walls ----------------
  const rW = rng(9), wallBlocks = [];
  const STONEC = [0xe4ddcf, 0xd3cab8, 0xc9bfad, 0xece6da, 0xbdb3a2];
  const wallLine = (ax, az, bx, bz, detailed = true) => {
    const L = Math.hypot(bx - ax, bz - az), n = Math.floor(L / 0.7), ang = Math.atan2(bz - az, bx - ax);
    let gap = 0;
    for (let i = 0; i < n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (gap > 0) { gap--; continue; } if (rW() < 0.004) { gap = 6; continue; }
      if (excl(x, z) && !(z > 39 && z < 51 && Math.abs(z - ROADZ) > 3.4)) continue;
      if (Math.abs(x - STALL.x) < 6 && Math.abs(z - STALL.z) < 4) continue;
      for (let c = 0; c < 2; c++) wallBlocks.push({ p: [x + (c ? 0.3 * Math.cos(ang) : 0), 0.24 + c * 0.42, z + (c ? 0.3 * Math.sin(ang) : 0)], s: [0.62 + rW() * 0.12, 0.42, 0.58 - c * 0.08], r: -ang + (rW() - 0.5) * 0.15, c: STONEC[Math.floor(rW() * 5)] });
    }
  };
  wallLine(-330, ROADZ - 4.2, 320, ROADZ - 4.2); wallLine(-330, ROADZ + 4.2, 320, ROADZ + 4.2);
  for (let x = -290; x <= 230; x += 42) { wallLine(x, -20, x, ROADZ - 4.5); wallLine(x, ROADZ + 4.5, x, 190); }
  for (const z of [-16, 14, 84, 126, 168]) wallLine(-320, z, 300, z);
  for (let x = -330; x <= 330; x += 50) if (Math.abs(x) > 160) wallLine(x, -260, x, -20);
  inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), wallBlocks);


  // ---------------- yard wall round the hero + pebble scatter (texture so moving cameras read motion) ----------------
  const yard = [], rY = rng(12);
  for (let i = 0; i < 150; i++) {
    const a = i / 150 * Math.PI * 2; if (Math.abs(a - 2.4) < 0.12) continue;
    for (let c = 0; c < 2; c++) yard.push({ p: [Math.sin(a + c * 0.02) * 13.5, 0.24 + c * 0.42, Math.cos(a + c * 0.02) * 13.5], s: [0.64, 0.42, 0.55], r: -a + (rY() - 0.5) * 0.2, c: STONEC[Math.floor(rY() * 5)] });
  }
  inst(scene, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), yard);
  const peb = [], rPb = rng(14);
  for (let n = 0; n < 9000; n++) {
    const x = -75 + rPb() * 140, z = -14 + rPb() * 54;
    if (x > TRENCH.x0 - 0.5 && x < TRENCH.x1 + 0.5 && z > TRENCH.z0 - 0.5 && z < TRENCH.z1 + 0.5) continue;
    if (Math.hypot(x, z) < TR.Rw + 0.3 || Math.hypot(x - DSITE.x, z - DSITE.z) < TR.Rw + 0.3 || Math.hypot(x - GSITE.x, z - GSITE.z) < 2.6) continue;
    if (Math.abs(x - NSITE.x) < 4.5 && Math.abs(z - NSITE.z) < 3.5) continue;
    if (z > ROADZ - 3.3 && z < ROADZ + 3.3) continue;
    const sz = 0.12 + rPb() * rPb() * 0.45;
    peb.push({ p: [x, sz * 0.3, z], s: [sz * 1.3, sz * 0.6, sz], r: rPb() * 6, c: STONEC[Math.floor(rPb() * 5)] });
  }
  inst(scene, new THREE.DodecahedronGeometry(0.5, 0), kit.mat(0xffffff, { unique: true }), peb, false);

  // ---------------- olive trees ----------------
  const rO = rng(17), olT = [], olC = [];
  for (let x = -300; x < 280; x += 8) for (let z = -250; z < 200; z += 8) {
    const fx = Math.floor((x + 300) / 42), fz = Math.floor((z + 250) / 40);
    if (((fx * 7 + fz * 13) % 5) > 2) continue;
    const px = x + (rO() - 0.5) * 2.5, pz = z + (rO() - 0.5) * 2.5;
    if (excl(px, pz) || Math.abs(pz - ROADZ) < 6.0) continue;
    if (Math.hypot(px, pz) < 16 || Math.hypot(px - NSITE.x, pz - NSITE.z) < 20) continue;
    const s = 0.8 + rO() * 0.5;
    olT.push({ p: [px, 0.9 * s, pz], s: [s, s, s], r: rO() * 6, rz: (rO() - 0.5) * 0.3 });
    for (let k = 0; k < 2; k++) olC.push({ p: [px + (rO() - 0.5) * 1.6 * s, (2.3 + k * 0.6) * s, pz + (rO() - 0.5) * 1.6 * s], s: [1.5 * s, 1.0 * s, 1.5 * s], r: rO() * 6, c: k ? 0x8c9c68 : 0x7a8b58 });
  }
  inst(scene, new THREE.CylinderGeometry(0.2, 0.32, 1.8, 6), kit.mat(0x6e5a44), olT);
  inst(scene, new THREE.IcosahedronGeometry(1, 0), kit.mat(0xffffff, { unique: true }), olC);
  // distant hills on the horizon
  const rH = rng(21);
  for (let n = 0; n < 30; n++) {
    const a = n / 30 * Math.PI * 2, R = 700 + rH() * 150;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), kit.mat(rH() > 0.5 ? 0x9aa87a : 0xa9b088));
    m.scale.set(120 + rH() * 80, 30 + rH() * 25, 90); m.position.set(Math.sin(a) * R, -8, Math.cos(a) * R); m.rotation.y = a; scene.add(m);
  }
  // road
  kit.box(scene, [660, 0.06, 6.4], 0xdcc9a4, [-5, 0, ROADZ]);

  // ---------------- the town (hidden until "Now the fun part") ----------------
  const town = new THREE.Group(); scene.add(town);
  const rT = rng(31), tWalls = [], tCones = [], tPins = [], tLinks = [], tDoors = [];
  const Z0 = -23;
  for (let p = 0; p < 9; p++) for (const rowZ of [Z0 - p * 22, Z0 - p * 22 - 8]) {
    const facing = rowZ === Z0 - p * 22 ? 1 : -1;            // street side for doors (+z for the first row)
    let prev = null;
    for (let i = 0, x = -150 + rT() * 4; x < 150; i++, x += 7.4 + rT() * 0.6) {
      if (i % 7 === 3) { prev = null; continue; }            // lanes
      const r = 2.7 + rT() * 0.6, hw = 2.3 + rT() * 0.5, z = rowZ + (rT() - 0.5) * 0.8, ch = r * (1.25 + rT() * 0.25);
      tWalls.push({ p: [x, hw / 2, z], s: [r, hw, r], c: [0xf7f4ee, 0xf2eee6, 0xfbf9f4][Math.floor(rT() * 3)] });
      tCones.push({ p: [x, hw, z], s: [r * 0.98, ch, r * 0.98], r: rT() * 6, c: [0x8d908f, 0x878a8a, 0x979893, 0x80847f][Math.floor(rT() * 4)] });
      tPins.push({ p: [x, hw + ch * 0.95, z], s: [1, 1, 1], d: Math.hypot(x, z) });
      tDoors.push({ p: [x, 0.95, z + facing * (r - 0.05)], s: [0.9, 1.9, 0.3], c: 0x5a3b28 });
      if (prev && x - prev.x < 8.4) { const hmin = Math.min(hw, prev.hw); tLinks.push({ p: [(x + prev.x) / 2, hmin / 2, (z + prev.z) / 2], s: [x - prev.x, hmin, Math.min(r, prev.r) * 1.2], c: 0xf4f1ea }); }
      prev = { x, z, hw, r };
      solids.push(new THREE.Box3(V3(x - r - 0.4, -1, z - r - 0.4), V3(x + r + 0.4, hw + ch + 1.4, z + r + 0.4)));
    }
  }
  const tWallM = inst(town, new THREE.CylinderGeometry(1, 1, 1, 16), kit.mat(0xffffff, { unique: true }), tWalls);
  const coneGeo = steppedConeGeo(11);
  const tConeM = inst(town, coneGeo, kit.mat(0xffffff, { unique: true, roughness: 0.92 }), tCones);
  const pinGeo = pinnacleGeo();
  const tPinM = inst(town, pinGeo, kit.mat(0xf8f6f0), tPins);
  inst(town, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), tLinks);
  inst(town, new THREE.BoxGeometry(1, 1, 1), kit.mat(0xffffff, { unique: true }), tDoors, false);
  blockers.push(tWallM, tConeM);
  kit.box(town, [320, 0.05, 222], 0xe2d6c0, [0, 0, -127]);                      // paved town ground
  // townspeople walking the streets
  const walkers = [];
  for (let n = 0; n < 70; n++) { const p = n % 9, zs = Z0 - p * 22 + 7; walkers.push({ g: kit.person(town, [0, 0, 0]), z: zs + ((n % 3) - 1) * 1.6, x0: -150 + ((n * 53) % 300), v: (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.25) }); }
  town.visible = false;

  // ---------------- hero trullo (instanced stones) ----------------
  const hero = new THREE.Group(); scene.add(hero);
  const HS = trulloStones(1, rng(101));
  const stoneMat = () => kit.mat(0xffffff, { unique: true, roughness: 0.9 });
  const hWall = stoneSet(hero, HS.wall, stoneMat()), hIn = stoneSet(hero, HS.inner, stoneMat()), hOut = stoneSet(hero, HS.outer, stoneMat());
  // order the wall stones by course then angle (build order)
  const wOrder = HS.wall.map((it, i) => i).sort((a, b) => HS.wall[a].course - HS.wall[b].course || HS.wall[a].th - HS.wall[b].th);
  const wRank = new Array(HS.wall.length); wOrder.forEach((i, n) => (wRank[i] = n));
  const halfCyl = (r, h, front, color, y) => { const g = new THREE.CylinderGeometry(r, r, h, 20, 1, false, front ? -Math.PI / 2 : Math.PI / 2, Math.PI); const m = new THREE.Mesh(g, kit.mat(color)); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; hero.add(m); return m; };
  const slabF = halfCyl(0.85, 0.26, true, 0xc9bfa8, 0), slabB = halfCyl(0.85, 0.26, false, 0xc9bfa8, 0);
  const floorF = halfCyl(TR.Rw - TR.tw - 0.02, 0.06, true, 0xe0d6c4, 0), floorB = halfCyl(TR.Rw - TR.tw - 0.02, 0.06, false, 0xe0d6c4, 0);
  const pin = new THREE.Mesh(pinGeo, kit.mat(0xf8f6f0)); pin.castShadow = true; pin.position.y = TR.yTop + 0.26; hero.add(pin);
  const PIN_TOP = TR.yTop + 0.26 + 1.15;
  solids.push(new THREE.Box3(V3(-TR.Rw - 0.5, -0.1, -TR.Rw - 0.5), V3(TR.Rw + 0.5, PIN_TOP + 0.5, TR.Rw + 0.5)));
  // stone pile + workers for the build
  const pileG = new THREE.Group(); scene.add(pileG); const rP = rng(55);
  for (let n = 0; n < 40; n++) { const a = rP() * 6.3, rr = rP() * 2.2; kit.box(pileG, [0.7, 0.35, 0.5], STONEC[n % 5], [PILE.x + Math.cos(a) * rr, Math.max(0, 1.2 - rr * 0.5) * rP(), PILE.z + Math.sin(a) * rr]).rotation.y = rP() * 3; }
  const builders = [kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0])];
  const topWorker = kit.person(scene, [0, 0, 0]); const carried = kit.box(scene, [0.6, 0.3, 0.45], 0xd6ccb6, [0, 0, 0], { center: true });
  // a timber centering frame that appears and is then thrown away (S8: "you never need a wooden frame")
  const centering = [];
  { const post = kit.box(scene, [0.3, TR.yTop - 0.3, 0.3], 0x8a5d38, [0, 0, -0.6], { unique: true }); centering.push({ m: post, p0: post.position.clone(), v: V3(0, 7, -2), w: V3(1.5, 0, 2) });
    for (let n = 0; n < 9; n++) { const a = Math.PI / 2 + n / 8 * Math.PI, y = 1.2 + (n % 3) * 1.4, r = ringR(Math.max(0, Math.round((y + 1.0) / TR.hr) - 7)) * 0.75 + 0.6;
      const m = kit.rod(scene, [0, y + 1.6, -0.6], [Math.sin(a) * r, y, Math.cos(a) * r - 0.6], 0.12, 0x9a6b42);
      centering.push({ m, p0: m.position.clone(), q0: m.quaternion.clone(), v: V3(Math.sin(a) * 5, 6 + (n % 3) * 1.5, Math.cos(a) * 3 + 4), w: V3(3 + n, 2, 4 - n) }); } }
  // gravity arrows (on the cut faces)
  const arrows = [];
  const arrowM = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 });
  for (const k of [1, 4, 7]) for (const s of [-1, 1]) {
    const x = s * ringR(k), y = ringY(k) + TR.hr;
    const rod = kit.rod(scene, [x, y + 1.0, 0.55], [x, y + 0.15, 0.55], 0.06, 0, { material: arrowM });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.35, 8), arrowM); tip.rotation.z = Math.PI; tip.position.set(x, y + 0.05, 0.55); scene.add(tip);
    arrows.push({ rod, tip, k });
  }
  // sideways friction ticks
  for (const k of [2, 5, 8]) for (const s of [-1, 1]) {
    const x = s * (ringR(k) + 0.35), y = ringY(k) + TR.hr * 0.5;
    const rod = kit.rod(scene, [x + s * 0.7, y, 0.55], [x + s * 0.05, y, 0.55], 0.05, 0, { material: arrowM });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 8), arrowM); tip.rotation.z = s > 0 ? Math.PI / 2 : -Math.PI / 2; tip.position.set(x, y, 0.55); scene.add(tip);
    arrows.push({ rod, tip, k, side: true });
  }

  // ---------------- naive house (mortar + timber) ----------------
  const naive = new THREE.Group(); naive.position.copy(NSITE); scene.add(naive);
  const nBody = new THREE.Group(); naive.add(nBody);
  kit.box(nBody, [8, 3.2, 6], 0xe9e1d0, [0, 0, 0]);
  for (let y = 0.4; y < 3.2; y += 0.4) kit.box(nBody, [8.06, 0.05, 6.06], 0x9d9484, [0, y, 0]);
  for (let x = -3.5; x <= 3.5; x += 1) for (let y = 0; y < 8; y++) kit.box(nBody, [0.05, 0.4, 6.07], 0x9d9484, [x + (y % 2) * 0.5, y * 0.4, 0]);
  kit.box(nBody, [1.1, 2.1, 0.1], 0x6b4a32, [1.5, 0, 3.02]);
  const beams = [];
  for (let n = 0; n < 7; n++) for (const s of [-1, 1]) {
    const piv = new THREE.Group(); piv.position.set(-3.6 + n * 1.2, 3.2, s * 3.2); naive.add(piv);
    const b = kit.box(piv, [0.22, 0.22, 4.1], 0x9a6b42, [0, 0, -s * 2.0], { center: true, unique: true }); b.rotation.x = -s * 0.62; b.position.y = 1.15;
    beams.push({ piv, b, s, n });
  }
  const ridge = kit.box(naive, [8.4, 0.28, 0.28], 0x8a5d38, [0, 5.55, 0], { unique: true });
  const naiveWorker = kit.person(naive, [-5.5, 0, 2.5]);
  solids.push(new THREE.Box3(V3(NSITE.x - 5, -1, NSITE.z - 4), V3(NSITE.x + 5, 7, NSITE.z + 4)));

  // ---------------- road life: carts, the inspectors' carriage, timber stall ----------------
  const cartA = cart(kit, scene), donkeyA = beast(kit, scene, 0x8c8378), farmerA = kit.person(scene, [0, 0, 0]);
  kit.box(cartA, [2.4, 0.22, 0.22], 0x8a5d38, [0, 1.05, 0.2]).rotation.z = 0.05;
  const cartB = cart(kit, scene), donkeyB = beast(kit, scene, 0x7d756c), farmerB = kit.person(scene, [0, 0, 0]);
  kit.box(cartB, [2.4, 0.3, 0.3], 0x8a5d38, [0, 1.1, 0.3]); kit.box(cartB, [2.2, 0.26, 0.26], 0x9a6b42, [0, 1.1, -0.2]);
  const coach = new THREE.Group(); scene.add(coach);
  kit.box(coach, [2.8, 1.5, 1.6], 0x2f4a3c, [0, 1.0, 0]); kit.box(coach, [3.0, 0.15, 1.8], 0x1f2f26, [0, 2.5, 0]);
  kit.box(coach, [0.9, 0.6, 1.62], 0x9fb7c4, [0.3, 1.6, 0], { roughness: 0.3 });
  const coachWheels = [];
  for (const dx of [-1, 1]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 10), kit.mat(0x3a2a1c)); w.rotation.x = Math.PI / 2; w.position.set(dx * 1.0, 0.55, s * 0.9); coach.add(w); coachWheels.push(w); }
  const horses = [beast(kit, coach, 0x6b4a32, 1.15), beast(kit, coach, 0x5a3c28, 1.15)];
  horses[0].position.set(3.6, 0, 0.55); horses[1].position.set(3.6, 0, -0.55);
  const driver = kit.person(coach, [1.6, 1.75, 0]);
  const insp = [kit.person(scene, [0, 0, 0]), kit.person(scene, [0, 0, 0])];
  insp.forEach(p => kit.box(p, [0.5, 0.08, 0.5], 0x111111, [0, 1.68, 0]) && kit.box(p, [0.3, 0.28, 0.3], 0x111111, [0, 1.72, 0]));
  // timber stall at the end of the hook
  const stall = new THREE.Group(); stall.position.copy(STALL); scene.add(stall);
  for (const x of [-2.2, 2.2]) kit.box(stall, [0.3, 0.9, 1.6], 0x6b4a32, [x, 0, 0]);
  for (let n = 0; n < 5; n++) kit.box(stall, [5.6, 0.3, 0.3], [0x9a6b42, 0x8a5d38][n % 2], [0, 0.95 + Math.floor(n / 3) * 0.3, -0.45 + (n % 3) * 0.32]);
  const seller = kit.person(stall, [0.5, 0, -1.6]);
  const tag = kit.box(stall, [0.9, 0.55, 0.05], 0xf2c14e, [2.8, 1.5, 0.3], { unique: true });

  // limestone breaking out of the soil (S3)
  const rocks = [], rR = rng(77);
  for (let n = 0; n < 46; n++) {
    const x = -36 + rR() * 56, z = 51.5 + rR() * 13;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5 + rR() * 0.9, 0), kit.mat(STONEC[n % 5])); m.scale.set(1.4, 0.55, 1); m.rotation.y = rR() * 6; m.castShadow = true; scene.add(m);
    rocks.push({ m, x, z, d: rR() * 1.6 });
  }

  // ---------------- demo trullo for "pull one stone" ----------------
  const demo = new THREE.Group(); demo.position.copy(DSITE); scene.add(demo);
  const DS = trulloStones(2, rng(202));
  const dWall = stoneSet(demo, DS.wall, stoneMat()), dIn = stoneSet(demo, DS.inner, stoneMat()), dOut = stoneSet(demo, DS.outer, stoneMat());
  const dSlab = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.26, 16), kit.mat(0xe8a23a, { unique: true })); dSlab.castShadow = true; demo.add(dSlab);
  const dPin = new THREE.Mesh(pinGeo, kit.mat(0xf8f6f0)); demo.add(dPin);
  const puller = kit.person(demo, [6.2, 0, 4.6]); puller.rotation.y = 0.6;
  const rope = kit.rod(demo, [0, 0, 0], [0, 1, 0], 0.04, 0x5b4630);
  const heapR = rng(303);
  const fallItems = [...DS.inner.map((it, i) => ({ set: dIn, i, it })), ...DS.outer.map((it, i) => ({ set: dOut, i, it }))];
  fallItems.forEach(f => {
    const a = heapR() * 6.283, spill = heapR() < 0.18, rr = spill ? TR.Rw + 0.4 + heapR() * 1.6 : Math.sqrt(heapR()) * 2.2;
    f.to = V3(Math.sin(a) * rr, spill ? 0.15 + heapR() * 0.2 : 0.3 + 1.5 * (1 - rr / 2.3) + heapR() * 0.4, Math.cos(a) * rr);
    f.q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(heapR() * 3, heapR() * 3, heapR() * 3));
    f.delay = (TR.NR - 1 - f.it.course) * 0.035 + heapR() * 0.12;
  });
  const dust = []; for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xd8c7a8, { unique: true, transparent: true, opacity: 0.6 })); m.visible = false; demo.add(m); dust.push({ m, a: n / 14 * 6.28, h: (n % 3) * 0.9 }); }
  const justRocks = kit.bubble(scene, 'Just rocks?', [0, 0, 0], 0.85); justRocks.visible = false;
  solids.push(new THREE.Box3(V3(DSITE.x - 4, -1, DSITE.z - 4), V3(DSITE.x + 4, PIN_TOP + 0.5, DSITE.z + 4)));

  // ---------------- rain, runoff, puddle ----------------
  const cloud = new THREE.Group(); scene.add(cloud);
  for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(n % 2 ? 0xdfe4ea : 0xc9d0d8)); m.scale.set(3 + (n % 3), 1.8, 2.6); m.position.set((n - 4) * 2.1, 15 + (n % 2), (n % 3 - 1) * 2.2); cloud.add(m); }
  const NDROP = 260, rD = rng(88), drops = [];
  for (let n = 0; n < NDROP; n++) { const a = rD() * 6.283, rr = Math.sqrt(rD()) * 7.5; drops.push({ x: Math.sin(a) * rr, z: Math.cos(a) * rr, ph: rD(), r: rr }); }
  const dropM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.55, 0.05), kit.mat(0x8cc6ea, { unique: true, emissive: 0x3d7fb0, emissiveIntensity: 0.5 }), NDROP);
  dropM.frustumCulled = false; scene.add(dropM);
  const runM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 6, 4), kit.mat(0x6fb6e6, { unique: true, emissive: 0x2d6f9f, emissiveIntensity: 0.6 }), 120);
  runM.frustumCulled = false; scene.add(runM);
  const puddle = halfCyl(1.9, 0.03, false, 0x5aa6d6, 0.07); puddle.material = kit.mat(0x5aa6d6, { unique: true, roughness: 0.2, emissive: 0x245f86, emissiveIntensity: 0.4 });
  // gutter at the eave on the +x side
  const gutter = new THREE.Group(); hero.add(gutter);
  kit.box(gutter, [0.5, 0.18, 2.4], 0xa79c88, [TR.Rw + 0.3, TR.Hw - 0.12, -0.9]);
  kit.box(gutter, [0.4, TR.Hw - 0.1, 0.3], 0xa79c88, [TR.Rw + 0.35, 0, -0.15]);
  gutter.visible = false;
  // water path: down the +x side of the cone, into the gutter, down the wall, through the pipe into the cistern
  const wPath = [V3(0.9, TR.yTop + 0.1, -0.25), V3(ringR(5) + 0.6, ringY(5) + 0.3, -0.25), V3(ringR(0) + 0.65, TR.Hw + 0.25, -0.25), V3(TR.Rw + 0.3, TR.Hw + 0.05, -0.6),
    V3(TR.Rw + 0.35, TR.Hw - 0.2, 0.1), V3(TR.Rw + 0.35, -1.9, 0.25), V3(CIS.x1 - 0.2, -1.9, 0.25), V3(CIS.x1 - 0.5, -2.4, -0.4), V3(1.5, -4.0, -1.0)];
  const wLen = []; let wTot = 0; for (let i = 1; i < wPath.length; i++) { wTot += wPath[i].distanceTo(wPath[i - 1]); wLen.push(wTot); }
  const pathAt = u => { const d = u * wTot; let i = 0; while (i < wLen.length - 1 && wLen[i] < d) i++; const d0 = i ? wLen[i - 1] : 0; return wPath[i].clone().lerp(wPath[i + 1], clamp((d - d0) / (wLen[i] - d0))); };

  // ---------------- thermal props ----------------
  const rays = [];
  const rayM = kit.mat(0xffc94a, { unique: true, emissive: 0xffa400, emissiveIntensity: 0.9 });
  for (const [th, y] of [[1.75, 0.9], [2.05, 1.7], [1.6, 2.2], [2.35, 1.2], [1.9, 3.4]]) {
    const r = y > 2.6 ? ringR(2) + 0.7 : TR.Rw + 0.05; const p = [Math.sin(th) * r, y, Math.cos(th) * r];
    rays.push(kit.rod(scene, [p[0] + 9, p[1] + 9, p[2] - 2], p, 0.07, 0, { material: rayM }));
  }
  const glow = new THREE.Mesh(new THREE.CylinderGeometry(TR.Rw + 0.08, TR.Rw + 0.08, TR.Hw, 24, 1, true, Math.PI / 2, Math.PI * 0.55), kit.mat(0xff7a2e, { unique: true, transparent: true, opacity: 0, emissive: 0xff5a1e, emissiveIntensity: 0.6 }));
  glow.material.side = THREE.DoubleSide; glow.position.y = TR.Hw / 2; scene.add(glow);
  const resident = kit.person(scene, [-0.6, 0.05, -1.3]); resident.visible = false;
  const fire = kit.box(scene, [0.6, 0.35, 0.6], 0xff8a2b, [0.9, 0.05, -1.4], { unique: true, emissive: 0xff6a00, emissiveIntensity: 1.2 }); fire.visible = false;
  const fireLight = new THREE.PointLight(0xff9a3c, 0, 6); fireLight.position.set(0.9, 0.8, -1.3); scene.add(fireLight);
  const snow = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4), kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.3 }), 160); snow.frustumCulled = false; scene.add(snow);

  // ---------------- cistern dig ----------------
  const dig = new THREE.Group(); dig.position.copy(GSITE); scene.add(dig);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.04, 20), kit.mat(0x3d2a1c)); hole.position.y = 0.03; dig.add(hole);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.35, 6, 20), kit.mat(0xb57f58)); rim.rotation.x = Math.PI / 2; rim.position.y = 0.05; rim.scale.z = 0.5; dig.add(rim);
  const digger = kit.person(dig, [0.2, -1.05, -0.2]);
  const pick = new THREE.Group(); digger.add(pick); pick.position.set(0.25, 1.3, 0);
  kit.box(pick, [0.08, 1.2, 0.08], 0x7a5434, [0, -0.1, 0]); kit.box(pick, [0.8, 0.1, 0.1], 0x555555, [0, 1.05, 0]);
  const carrier = kit.person(dig, [0, 0, 0]); const carriedStone = kit.box(dig, [0.55, 0.28, 0.4], 0xd3cab8, [0, 0, 0], { center: true });
  for (let c = 0; c < 2; c++) for (let b = 0; b < 14; b++) { const th = b / 14 * 6.283 + c * 0.22; if (b > 9) continue; kit.box(dig, [1.1, 0.4, 0.9], STONEC[(b + c) % 5], [-6 + Math.sin(th) * 2.6, c * 0.42, -3 + Math.cos(th) * 2.6]).rotation.y = th; }
  const NFLY = 34, rG = rng(66), flyers = [];
  for (let n = 0; n < NFLY; n++) { const a = -0.5 + rG() * 1.4, rr = rG() * 1.5; flyers.push({ m: kit.box(dig, [0.55, 0.28, 0.42], STONEC[n % 5], [0, 0, 0], { center: true }), to: V3(3.6 + Math.cos(a) * rr, Math.max(0.15, 1.1 - rr * 0.6) + rG() * 0.2, 0.6 + Math.sin(a) * rr), ry: rG() * 3, ph: n / NFLY }); }
  solids.push(new THREE.Box3(V3(GSITE.x - 2.5, -1, GSITE.z - 2.5), V3(GSITE.x + 2.5, 2.5, GSITE.z + 2.5)));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gusMats = []; gus.traverse(o => { if (o.isMesh) gusMats.push({ o, m: o.material }); });
  const whiteM = kit.mat(0xfbfbf8, { unique: true });
  const brush = new THREE.Group(); gus.add(brush); brush.position.set(1.05, 1.15, 0);
  kit.box(brush, [0.5, 0.05, 0.05], 0x8a5d38, [0.2, 0, 0], { center: true }); kit.box(brush, [0.14, 0.1, 0.1], 0xffffff, [0.48, 0, 0], { center: true });
  const GTH = 0.42, GK = 3;                     // Gus spot on the outer cone (front, a little to the right)
  const gR = ringR(GK) + Math.min(TR.rad, ringR(GK) * 1.3) / 2 + 0.28;
  const GP = V3(Math.sin(GTH) * gR, ringY(GK) + TR.hr * 0.95, Math.cos(GTH) * gR);
  const pot = new THREE.Group(); scene.add(pot);
  const potB = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.36, 10), kit.mat(0x9fb3c2)); potB.position.y = 0.18; pot.add(potB);
  const potP = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 10), kit.mat(0xffffff)); potP.position.y = 0.35; pot.add(potP);
  const potTh = GTH + 0.42, potR = ringR(GK + 1) + 0.75, POT = V3(Math.sin(potTh) * potR, ringY(GK + 1) + TR.hr * 0.9, Math.cos(potTh) * potR);
  pot.position.copy(POT);
  // the painted symbol: a simple pigeon footprint
  const symC = document.createElement('canvas'); symC.width = symC.height = 256; const sg = symC.getContext('2d');
  sg.strokeStyle = '#fbfbf8'; sg.lineWidth = 26; sg.lineCap = 'round';
  sg.beginPath(); sg.moveTo(128, 230); sg.lineTo(128, 70); sg.moveTo(128, 120); sg.lineTo(52, 40); sg.moveTo(128, 120); sg.lineTo(204, 40); sg.moveTo(128, 160); sg.lineTo(128, 236); sg.stroke();
  const symTex = new THREE.CanvasTexture(symC); symTex.colorSpace = THREE.SRGBColorSpace;
  const symbol = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshStandardMaterial({ map: symTex, transparent: true, roughness: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
  { const th = GTH - 0.62, k = GK + 0.5, r = ringR(k) + 0.62, alpha = Math.atan2(ringR(0) - ringR(TR.NR - 1), (TR.NR - 1) * TR.hr);
    symbol.position.set(Math.sin(th) * r, ringY(k) + 0.2, Math.cos(th) * r);
    const n = V3(Math.sin(th) * Math.cos(alpha), Math.sin(alpha), Math.cos(th) * Math.cos(alpha)); symbol.lookAt(symbol.position.clone().add(n)); }
  symbol.visible = false; scene.add(symbol);
  const splash = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.09 + (n % 3) * 0.04, 6, 4), whiteM); m.visible = false; scene.add(m); splash.push({ m, v: V3(Math.cos(n * 2.4) * (0.8 + (n % 4) * 0.3), 1.6 + (n % 5) * 0.4, Math.sin(n * 2.4) * (0.8 + (n % 3) * 0.3)) }); }
  const oops = kit.bubble(scene, 'Oops.', [0, 0, 0], 0.55); oops.visible = false;
  const GF = V3(0, PIN_TOP, 0);                                                   // Gus's final perch: the hero pinnacle
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); nextB.visible = false;

  // ---------------- HUD labels ----------------
  const L = (t, o = {}) => { const s = kit.label(scene, t, [0, 0, 0], 1, o); s.visible = false; return s; };
  const lbl = {
    pricey: L('WAY TOO PRICEY', { color: '#ffd34d' }), mt: L('MORTAR + TIMBER'), lime: L('LIMESTONE'), story: L('THE STORY GOES…', { color: '#ffd34d' }),
    insp: L('TAX INSPECTORS'), nomortar: L('NO MORTAR'), ring: L('RING BY RING'), noframe: L('NO FRAME NEEDED'), grav: L('GRAVITY + FRICTION', { color: '#ffd34d' }),
    pull: L('PULL ONE STONE…'), leak: L('LEAKS!', { color: '#8cd0ff' }), shell: L('INNER SHELL'), chian: L('CHIANCARELLE', { color: '#ffd34d' }),
    hot: L('HOT OUTSIDE', { color: '#ffb04d' }), cool: L('COOL INSIDE', { color: '#8cd0ff' }), cold: L('COLD OUTSIDE', { color: '#8cd0ff' }), cozy: L('COZY INSIDE', { color: '#ffb04d' }),
    gutter: L('GUTTER'), cistern: L('CISTERN', { color: '#8cd0ff' }), free: L('FREE BUILDING STONE'),
    n1500: L('1,500+ TRULLI'), unesco: L('WORLD HERITAGE · 1996'), title: L('TRULLI OF ALBEROBELLO'), sub: L('Apulia, Italy'),
  };

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const q0 = new THREE.Quaternion(), tmpV = new THREE.Vector3(), tmpQ = new THREE.Quaternion(), mtx = new THREE.Matrix4(), sclV = new THREE.Vector3();
  const tW0 = T0(5) - 0.05, tW1 = T1(6) - 0.4;
  const tI0 = T0(7) + 0.1, tI1 = T1(7) - 0.3;
  const tO0 = T0(12) + 0.05, tO1 = T0(13) + D(13) * 0.72;
  const tSlab = at(/seals|slab/i, T0(9), T0(9) + 0.5);
  const tPull = at(/pull/i, T0(10), T0(10) + 1.2), tCol = tPull + 0.45;
  const tWinter = at(/winter/i, T0(15), T0(15) + 3.4);
  const tSplash = at(/whiter|walls/i, T0(18), T0(18) + 3.6) - 0.5;
  const cutOn = t => (t >= T0(8) && t < T0(10)) || (t >= T0(11) && t < T0(14)) || (t >= T0(15) && t < T0(17));
  const outerProg = t => clamp((t - tO0) / (tO1 - tO0)) * TR.NR;       // courses laid (fractional)

  // ---------------- timeline ----------------
  on(t => {
    // sun follows the action; golden hour from the reveal
    const fx = t < T0(1) ? -150 : t < T0(5) ? -20 : t >= T0(10) && t < T0(11) ? DSITE.x : t >= T0(14) && t < T0(15) ? 0 : t >= T0(17) && t < T0(18) ? GSITE.x : t >= T0(19) && t < T0(21) ? 0 : 0;
    const fz = t < T0(1) ? ROADZ : t < T0(5) ? 30 : t >= T0(10) && t < T0(11) ? DSITE.z : t >= T0(14) && t < T0(15) ? -50 : t >= T0(19) && t < T0(21) ? -90 : 0;
    focusSun(fx, fz);
    setGolden(prog(t, T0(20) - 0.2, 1.4));
    const cut = cutOn(t);

    // ---- hook: carts, stall
    { const x = -150 - 3.2 * t; cartA.position.set(x, 0, ROADZ + 2.0); cartA.rotation.y = Math.PI; cartA.userData.roll(3.2 * t);
      donkeyA.position.set(x - 3.2, 0, ROADZ + 2.0); donkeyA.rotation.y = Math.PI; donkeyA.userData.walk(t);
      farmerA.position.set(x - 3.0, 0, ROADZ + 3.0); farmerA.position.y = Math.abs(Math.sin(t * 7)) * 0.08;
      [cartA, donkeyA, farmerA].forEach(o => (o.visible = t < T0(1))); }
    seller.rotation.y = Math.sin(t * 3) * 0.4; tag.rotation.z = Math.sin(t * 5) * 0.15;

    // ---- naive house
    naive.visible = t < T0(5);
    const nr = prog(t, T0(1) + 0.1, 1.1, ease.out); nBody.scale.y = Math.max(0.001, nr);
    beams.forEach(({ piv, b, s, n }) => {
      const k = prog(t, T0(1) + 1.1 + n * 0.08, 0.6, ease.back);
      piv.visible = k > 0.01; piv.rotation.x = s * (1 - k) * 1.3;
      const wob = t > T0(2) && t < T0(5) ? Math.sin((t - T0(2)) * 18 + n) * 0.08 * (1 - prog(t, T0(2) + 1.2, 1)) : 0;
      piv.rotation.z = wob; b.material.color.setHex(t > T0(2) && t < T0(3) && Math.sin((t - T0(2)) * 14) > 0 ? 0xd9543c : 0x9a6b42);
    });
    ridge.visible = t > T0(1) + 1.8; naiveWorker.rotation.y = t * 1.5;
    // ---- limestone breaking out of the soil
    rocks.forEach(r => { const k = prog(t, T0(3) + 0.8 + r.d, 0.5, ease.back); r.m.visible = k > 0.01 && t < T0(5); r.m.position.set(r.x, -0.6 + 0.75 * k, r.z); });
    // ---- cart B (two logs) heading east, carriage arriving from the east
    { const x = -40 + 2.6 * (t - T0(3)); cartB.position.set(x, 0, ROADZ + 0.4); cartB.userData.roll(2.6 * t); donkeyB.position.set(x + 3.2, 0, ROADZ + 0.4); donkeyB.userData.walk(t);
      farmerB.position.set(x - 2.3, Math.abs(Math.sin(t * 7)) * 0.08, ROADZ + 0.5); [cartB, donkeyB, farmerB].forEach(o => (o.visible = t >= T0(3) && t < T0(5))); }
    let cx, cz = t < T0(10) ? ROADZ + 2.8 : ROADZ + 1.6, cv = 0;
    if (t < T0(10)) { cx = 35 - 7.5 * Math.max(0, t - T0(4) + 1.2); cv = 7.5; } else { cx = DSITE.x - 6; cv = 0; }
    coach.position.set(cx, 0, cz); coach.rotation.y = Math.PI; coach.visible = (t >= T0(4) - 1 && t < T0(5)) || (t >= T0(10) && t < T0(11));
    coachWheels.forEach(w => (w.rotation.y = -t * cv / 0.55)); horses.forEach(h => h.userData.walk(cv ? t : 0));
    insp.forEach((p, n) => {
      p.visible = coach.visible;
      if (t < T0(10)) { p.position.set(cx + 0.3 - n * 0.9, 1.75, cz + (n ? 0.4 : -0.4)); p.visible = false; }
      else { p.position.set(DSITE.x + 1.2 - n * 1.1, 0, DSITE.z + 7.4 + n * 0.5); p.rotation.y = 0.4 * Math.sin(t * 2 + n); p.position.y = t > tCol + 0.9 ? Math.abs(Math.sin((t - tCol) * 9 + n)) * 0.1 : 0; }
    });
    driver.position.y = 1.75 + Math.abs(Math.sin(t * 8)) * 0.04;

    // ---- hero stones
    const heroOn = t >= T0(5);
    hero.visible = heroOn; pileG.visible = heroOn && t < T0(8);
    HS.wall.forEach((it, i) => {
      const ta = tW0 + wRank[i] / HS.wall.length * (tW1 - tW0);
      if (!heroOn || t < ta || (cut && it.pos.z > 0.05)) { hWall.put(i, null, null, 0); return; }
      const k = prog(t, ta, 0.4, ease.inOut);
      if (k >= 1) { hWall.put(i); return; }
      tmpV.copy(PILE).setY(0.8).lerp(it.pos, k); tmpV.y += Math.sin(k * Math.PI) * 2.6;
      hWall.put(i, tmpV, tmpQ.copy(q0).slerp(it.quat, k));
    });
    HS.inner.forEach((it, i) => {
      const last = it.course === TR.NR - 1;
      const ta = last ? T0(8) + 0.5 + it.j / it.n * 1.8 : tI0 + (it.course + it.j / it.n) / (TR.NR - 1) * (tI1 - tI0);
      if (!heroOn || t < ta || (cut && it.pos.z > 0.05)) { hIn.put(i, null, null, 0); return; }
      const k = prog(t, ta, 0.3, ease.out);
      if (k >= 1) { hIn.put(i); return; }
      tmpV.copy(it.pos); tmpV.y += (1 - k) * 1.6; hIn.put(i, tmpV, it.quat);
    });
    const op = outerProg(t);
    HS.outer.forEach((it, i) => {
      const ta = tO0 + (it.course + it.j / it.n) / TR.NR * (tO1 - tO0);
      if (!heroOn || t < ta || (cut && it.pos.z > 0.05)) { hOut.put(i, null, null, 0); return; }
      const k = prog(t, ta, 0.3, ease.out);
      if (k >= 1) { hOut.put(i); return; }
      tmpV.set(Math.sin(it.th), 0.6, Math.cos(it.th)).multiplyScalar((1 - k) * 1.4).add(it.pos); hOut.put(i, tmpV, it.quat);
    });
    hWall.done(); hIn.done(); hOut.done();
    const sk = prog(t, tSlab, 0.45, ease.in);
    [slabF, slabB].forEach(m => { m.visible = heroOn && t >= tSlab; m.position.y = TR.yTop + (1 - sk) * 5; });
    if (cut) slabF.visible = false;
    floorF.visible = t >= T0(6) && !cut; floorB.visible = t >= T0(6);
    const pk = t < T0(19) + 0.3 ? 0 : prog(t, T0(19) + 0.3, 0.45, ease.back); pin.visible = pk > 0.01; pin.scale.setScalar(Math.max(0.001, pk));
    // builders shuttle stones from the pile
    builders.forEach((b, n) => {
      b.visible = t >= T0(5) && t < T0(8);
      const u = ((t * 0.45 + n * 0.5) % 1), back = u > 0.5, v = back ? (1 - u) * 2 : u * 2;
      const tgt = V3(Math.sin(n * 2.5 + 1) * (TR.Rw + 1.0), 0, Math.cos(n * 2.5 + 1) * (TR.Rw + 1.0));
      b.position.copy(PILE).lerp(tgt, ease.smooth(v)); b.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.08;
      b.lookAt(back ? PILE.x : tgt.x, 0, back ? PILE.z : tgt.z);
    });
    // worker on top of the cone (S8)
    { const k = 9; topWorker.visible = t >= T0(8) && t < T0(9) + 0.3; topWorker.position.set(-0.35, ringY(k) + TR.hr, -ringR(k) - 0.35); topWorker.rotation.y = Math.PI;
      carried.visible = topWorker.visible; carried.position.set(-0.35 + Math.sin(t * 3) * 0.3, ringY(k) + TR.hr + 1.9 + Math.abs(Math.sin(t * 3)) * 0.3, -ringR(k) + 0.25); }
    // timber centering pops in, then flies off
    { const tIn = T0(8) + 0.15, tOut = at(/never/i, T0(8), T0(8) + 1.6);
      centering.forEach((c, n) => { const on = t >= tIn && t < tOut + 1.4; c.m.visible = on; if (!on) return;
        const k = prog(t, tIn + n * 0.04, 0.35, ease.back), lt = Math.max(0, t - tOut);
        c.m.position.copy(c.p0).addScaledVector(c.v, lt).add(V3(0, -4.9 * lt * lt, 0));
        c.m.rotation.set(c.w.x * lt, c.w.y * lt, c.w.z * lt); if (c.q0) { c.m.quaternion.multiplyQuaternions(c.q0, c.m.quaternion); c.m.scale.set(k, c.m.userData.len * k, k); } else c.m.scale.setScalar(Math.max(0.001, k)); }); }
    // gravity / friction arrows (S9)
    arrows.forEach((a, n) => { const k = t >= T0(9) && t < T0(10) ? prog(t, (a.side ? tSlab + 1.2 : tSlab + 0.4) + (n % 3) * 0.12, 0.4, ease.out) : 0; kit.growRod(a.rod, k); a.tip.visible = k > 0.95; });

    // ---- demo trullo: pull one stone, the cone drops into a heap
    demo.visible = t >= T0(10) && t < T0(11);
    if (demo.visible) {
      fallItems.forEach(f => {
        const ts = tCol + f.delay, k = clamp((t - ts) / 0.75);
        if (t < ts) { f.set.put(f.i); return; }
        const kxz = ease.out(k), ky = ease.in(k);
        tmpV.copy(f.it.pos).lerp(f.to, kxz); tmpV.y = lerp(f.it.pos.y, f.to.y, ky) + (k < 1 ? Math.sin(k * Math.PI) * 0.4 : 0);
        f.set.put(f.i, tmpV, tmpQ.copy(f.it.quat).slerp(f.q1, k));
      });
      dIn.done(); dOut.done();
      const yk = prog(t, tPull, 0.45, ease.in), slabP = V3(0, TR.yTop + 0.13, 0).lerp(V3(4.8, 0.2, 3.6), yk); slabP.y += Math.sin(yk * Math.PI) * 1.6;
      dSlab.position.copy(slabP); dSlab.rotation.z = yk * 2.2; dPin.position.copy(slabP).add(V3(0, 0.13, 0)); dPin.rotation.z = yk * 2.6; dPin.visible = true;
      const hand = V3(6.2 - 0.3, 1.3, 4.6 - 0.25);
      const ropeEnd = slabP.clone(); const dv = ropeEnd.clone().sub(hand); rope.position.copy(hand); rope.quaternion.setFromUnitVectors(V3(0, 1, 0), dv.clone().normalize()); rope.scale.set(1, dv.length(), 1);
      puller.position.x = 6.2 + (t > tPull ? 0.6 * prog(t, tPull, 0.3) : 0); puller.rotation.z = t > tPull - 0.4 && t < tPull ? -0.25 : 0;
      dust.forEach(d => { const k = clamp((t - tCol - 0.25) / 1.6); d.m.visible = k > 0 && k < 1; const r = 1 + k * 4; d.m.position.set(Math.sin(d.a) * r, 0.8 + d.h + k * 1.5, Math.cos(d.a) * r); d.m.scale.setScalar(0.6 + k * 1.8); d.m.material.opacity = 0.65 * (1 - k); });
    }
    justRocks.position.set(DSITE.x + 0.4, 3.9, DSITE.z + 7.6); vis(justRocks, t, tCol + 1.2, T0(11)); if (justRocks.visible) pop(justRocks, t, tCol + 1.2);

    // ---- rain: leaks (S11-S12), sheds once the outer skin is on (S13), feeds the cistern (S16)
    const rainOn = (t >= T0(11) && t < T0(14)) || (t >= T0(16) && t < T0(17));
    cloud.visible = rainOn; cloud.position.x = Math.sin(t * 0.4) * 1.5;
    const layers = t >= T0(16) ? TR.NR : op;
    let nr2 = 0;
    drops.forEach((d, i) => {
      let y = 14.5 - ((t * 13 + d.ph * 15) % 15);
      let stopY = 0.05;
      if (d.r < TR.Rw + 0.6) {
        const ko = Math.floor((ringR(0) + 0.6 - d.r) / ((ringR(0) - ringR(TR.NR - 1)) / (TR.NR - 1)));
        if (d.r < 0.85 && t >= tSlab) stopY = TR.yTop + 0.3;
        else if (layers > clamp(ko, 0, TR.NR - 1) + 0.5) stopY = coneOuterY(d.r);
        else if (d.r > TR.Rw - TR.tw && d.r < TR.Rw) stopY = TR.Hw;
        else stopY = d.r < TR.Rw - TR.tw ? 0.12 : 0.05;
      }
      const hide = !rainOn || y < stopY || (cut && d.z > -0.1 && d.r < TR.Rw + 0.7);
      sclV.set(hide ? 0 : 1, hide ? 0 : 1, hide ? 0 : 1);
      mtx.compose(tmpV.set(d.x, y, d.z), q0, sclV); dropM.setMatrixAt(i, mtx);
    });
    dropM.instanceMatrix.needsUpdate = true;
    // runoff beads: down the outer skin and off the eaves (S13), or along the gutter path (S16)
    for (let n = 0; n < 120; n++) {
      let show = false;
      if (t >= T0(13) && t < T0(14) && n < 70) {
        const th = (n % 2 ? 1 : -1) * (1.45 + (n % 7) * 0.09) + Math.PI * (n % 4 < 2 ? 0 : 0.12), u = ((t * 0.55 + n * 0.137) % 1);
        const k = (1 - u) * (TR.NR - 1);
        if (op > (TR.NR - 1 - k) + 1) {
          const r = u < 0.92 ? ringR(k) + 0.6 : ringR(0) + 0.65 + (u - 0.92) * 6, y = u < 0.92 ? ringY(k) + 0.32 : TR.Hw + 0.3 - (u - 0.92) * 30;
          tmpV.set(Math.sin(th) * r, y, Math.cos(th) * r); show = !(cut && tmpV.z > 0.05) && y > 0;
        }
      } else if (t >= T0(16) && t < T0(17) && n < 60) {
        const u = ((t - T0(16)) * 0.32 + n / 60) % 1; tmpV.copy(pathAt(u)); show = true;
      }
      sclV.setScalar(show ? 1 : 0); mtx.compose(tmpV, q0, sclV); runM.setMatrixAt(n, mtx);
    }
    runM.instanceMatrix.needsUpdate = true;
    const pk2 = t >= T0(11) && t < T0(14) ? prog(t, T0(11) + 0.5, 1.6) * (1 - prog(t, T0(13) + 1.5, 2.5)) : 0;
    puddle.visible = pk2 > 0.01; puddle.scale.set(Math.max(0.01, pk2), 1, Math.max(0.01, pk2));

    // ---- section trench + cistern (S16)
    const sec = t >= T0(16) && t < T0(17);
    secG.visible = sec; lid.visible = !sec; gutter.visible = t >= T0(16);
    const lvl = lerp(0.6, 2.3, prog(t, T0(16) + 0.6, D(16) - 0.6, ease.linear));
    water.scale.y = lvl; water.position.y = CIS.y0 + lvl / 2;

    // ---- thermal (S15)
    const therm = t >= T0(15) && t < T0(16), winter = t >= tWinter;
    rays.forEach((r, n) => kit.growRod(r, therm && !winter ? prog(t, T0(15) + 0.2 + n * 0.12, 0.5, ease.out) : 0));
    glow.visible = therm && !winter; glow.material.opacity = 0.35 + 0.2 * Math.sin(t * 6);
    resident.visible = therm; resident.rotation.y = Math.sin(t * 1.5) * 0.6;
    fire.visible = therm && winter; fireLight.intensity = therm && winter ? 6 + Math.sin(t * 20) * 1.5 : 0; fire.scale.y = 1 + Math.sin(t * 17) * 0.25;
    for (let n = 0; n < 160; n++) {
      const show = therm && winter, a = n * 2.399, rr = 3.6 + (n % 9) * 0.6;
      const y = 9 - (((t * 1.6) + n * 0.37) % 9);
      tmpV.set(Math.sin(a) * rr + Math.sin(t * 2 + n) * 0.3, y, Math.cos(a) * rr - 1);
      sclV.setScalar(show && !(tmpV.z > 0 && Math.hypot(tmpV.x, tmpV.z) < TR.Rw + 0.5) ? 1 : 0); mtx.compose(tmpV, q0, sclV); snow.setMatrixAt(n, mtx);
    }
    snow.instanceMatrix.needsUpdate = true;

    // ---- cistern dig (S17)
    dig.visible = t >= T0(17) && t < T0(18);
    if (dig.visible) {
      const lt = t - T0(17);
      pick.rotation.z = -0.4 + Math.sin(lt * 7) * 0.9; digger.position.y = -1.05 + Math.abs(Math.sin(lt * 7)) * 0.08;
      flyers.forEach(f => {
        const ts = 0.1 + f.ph * (D(17) - 0.5), k = clamp((lt - ts) / 0.55);
        f.m.visible = lt > ts;
        tmpV.set(0.3, 0.3, 0).lerp(f.to, ease.out(k)); tmpV.y += Math.sin(k * Math.PI) * 2.2;
        f.m.position.copy(tmpV); f.m.rotation.set(k * 4, f.ry, k * 3);
      });
      const u = (lt * 0.5) % 1, v = u < 0.5 ? u * 2 : (1 - u) * 2;
      carrier.position.set(lerp(3.2, -3.9, ease.smooth(v)), Math.abs(Math.sin(lt * 8)) * 0.08, lerp(1.6, -1.6, ease.smooth(v))); carrier.rotation.y = u < 0.5 ? -2.9 : 0.25;
      carriedStone.visible = u < 0.5; carriedStone.position.copy(carrier.position).add(V3(0, 1.75, 0));
    }

    // ---- town (from the fun part on)
    town.visible = t >= T0(14) && t < T0(15) || t >= T0(19);
    if (town.visible) {
      walkers.forEach(w => { const x = -150 + ((((w.x0 + 150) + w.v * t) % 300) + 300) % 300; w.g.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.06, w.z); w.g.rotation.y = w.v > 0 ? Math.PI / 2 : -Math.PI / 2; });
      tPins.forEach((p, i) => { const ta = T0(19) + 0.8 + p.d / 230 * 4.5; tPinM.userData.setScale(i, t < ta ? 0 : prog(t, ta, 0.4, ease.back)); });
      tPinM.instanceMatrix.needsUpdate = true;
    }

    // ---- Gus: paint gag (S18) and final perch (S21)
    let gusOn = false;
    const white = t >= tSplash + 0.15 && t < T0(19);
    gusMats.forEach(g => (g.o.material = white && g.o !== brush.children[0] ? whiteM : g.m));
    brush.visible = t >= T0(18) && t < tSplash + 0.1;
    pot.visible = t >= T0(18) && t < T0(19);
    pot.rotation.z = prog(t, tSplash - 0.15, 0.25, ease.in) * 1.7;
    if (t >= T0(18) && t < T0(19)) {
      gusOn = true; const k = prog(t, T0(18), 1.1, ease.out);
      const dir0 = V3(Math.sin(GTH), 0, Math.cos(GTH));
      gus.scale.setScalar(1.0); gus.position.copy(GP).addScaledVector(dir0, (1 - k) * 9).add(V3(-(1 - k) * 5, (1 - k) * 5, 0));
      gus.rotation.set(0, GTH + Math.PI * 0.75 + (k > 0.98 ? Math.sin(t * 9) * 0.15 : 0), 0);
      gus.position.y += k > 0.98 && t < tSplash ? Math.abs(Math.sin(t * 9)) * 0.06 : 0;
      gus.userData.flap(t, k < 0.98 || (t > tSplash && t < tSplash + 0.6));
    } else if (t >= T0(21) - 0.05) {
      gusOn = true; const lt = t - T0(21);
      gus.position.copy(GF); gus.position.y += Math.abs(Math.sin(lt * 5)) * 0.05;
      gus.rotation.set(0, -0.55 + Math.sin(lt * 2.4) * 0.2, 0); gus.scale.setScalar(1.2);
      gus.userData.flap(t, Math.sin(lt * 4.2) > 0.55);
    }
    gus.visible = gusOn;
    { const k = prog(t, T0(18) + 1.3, 1.5, ease.out); symbol.visible = t >= T0(18) + 1.3 && t < T0(19); symbol.scale.setScalar(Math.max(0.01, k)); }
    splash.forEach((s, n) => { const lt = t - tSplash; s.m.visible = lt > 0 && lt < 1.1 && t < T0(19); if (s.m.visible) s.m.position.copy(POT).add(V3(0, 0.4, 0)).addScaledVector(s.v, lt).add(V3(0, -4.9 * lt * lt, 0)); });
    oops.position.copy(GP).add(V3(0.25, 1.15, 0.35)); vis(oops, t, tSplash + 0.55, T0(19)); if (oops.visible) pop(oops, t, tSplash + 0.55);

    // ---- HUD labels (top ny 0.7 / bottom ny -0.7, clear of the caption band)
    const TOP = 0.72, BOT = -0.7, H1 = 0.085;
    hudPop(lbl.pricey, t, 3.2, T0(1), 0, TOP, H1);
    hudPop(lbl.mt, t, T0(1) + 0.5, T0(2), 0, TOP, H1);
    hudPop(lbl.lime, t, at(/limestone/i, T0(3), T0(3) + 1.5), T0(4), 0, TOP, H1);
    hudPop(lbl.story, t, T0(4) + 0.3, T0(5), 0, TOP, H1);
    hudPop(lbl.insp, t, at(/inspectors/i, T0(4), T0(4) + 4), T0(5), 0, BOT, H1);
    hudPop(lbl.nomortar, t, at(/mortar/i, T0(6), T0(6) + 1.2), T0(7), 0, TOP, H1);
    hudPop(lbl.ring, t, T0(7) + 0.6, T0(8), 0, TOP, H1);
    hudPop(lbl.noframe, t, at(/frame/i, T0(8), T0(8) + 2), T0(9), 0, TOP, H1);
    hudPop(lbl.grav, t, at(/gravity/i, T0(9), T0(9) + 1.5), T0(10), 0, TOP, H1);
    hudPop(lbl.pull, t, tPull, tCol + 1.15, 0, TOP, H1);
    hudPop(lbl.leak, t, at(/leak/i, T0(11), T0(11) + 0.6), T0(13), 0, TOP, H1);
    hudPop(lbl.shell, t, T0(13) + 0.3, T0(14), 0, TOP, H1);
    hudPop(lbl.chian, t, at(/chiancarelle|called/i, T0(13), T0(13) + 2.5), T0(14), 0, BOT, H1);
    hudPop(lbl.hot, t, T0(15) + 0.4, tWinter, 0, TOP, H1);
    hudPop(lbl.cool, t, at(/cool/i, T0(15), T0(15) + 2.2), tWinter, 0, BOT, H1);
    hudPop(lbl.cold, t, tWinter, T0(16), 0, TOP, H1);
    hudPop(lbl.cozy, t, tWinter + 0.1, T0(16), 0, BOT, H1);
    hudPop(lbl.gutter, t, at(/gutter/i, T0(16), T0(16) + 0.8), T0(17), 0, TOP, H1);
    hudPop(lbl.cistern, t, at(/cistern/i, T0(16), T0(16) + 2.6), T0(17), 0, BOT, H1);
    hudPop(lbl.free, t, at(/first/i, T0(17), T0(17) + 1.8), T0(18), 0, TOP, H1);
    hudPop(lbl.n1500, t, at(/^1$|1,500|,500|fifteen/i, T0(19), T0(19) + 3.4), T0(20), 0, TOP, 0.095);
    hudPop(lbl.unesco, t, at(/1996/i, T0(19), T0(19) + 6.5), T0(20), 0, BOT, 0.08);
    hudPop(lbl.title, t, T0(20) + 0.5, T0(21), 0, TOP, 0.085);
    hudPop(lbl.sub, t, T0(20) + 1.0, T0(21), 0, BOT, 0.07);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast low run down the country road between dry-stone walls, ending at the timber stall
  dir.follow(0, (t, u) => { const x = lerp(-228, -121, u); return { pos: [x, 1.15 + 0.9 * ease.inOut(clamp(u * 1.6 - 0.6)), ROADZ - 3.25 + 2.6 * ease.inOut(clamp(u * 1.6 - 0.6))], look: [x + 9, 0.75 + 0.4 * u, lerp(ROADZ - 4.6, ROADZ + 6.5, ease.inOut(clamp(u * 1.6 - 0.6)))] }; });
  // S1-S2 the naive house goes up
  dir.add({ t0: T0(1), orbit: { center: [NSITE.x, 0, NSITE.z], radius: 17, radius2: 11.5, height: 6.5, height2: 4.2, a0: 0.75, a1: -0.25, lookY: 2.6 }, push: 0, drift: 0 });
  // S3-S4 tracking the log cart along the road, then the inspectors' carriage rolls in
  dir.follow(T0(3), (t, u) => { const x = -40 + 2.6 * (t - T0(3)); return { pos: [x - 10 + 9 * ease.out(clamp(u / 0.4)) + 4.5 * u, 1.8 + 0.4 * u, ROADZ - 3.0], look: [x + 2 + 7 * ease.inOut(u), 1.1, lerp(ROADZ + 7, ROADZ + 2.5, ease.inOut(u))] }; });
  // S5-S6 walls rise stone by stone
  dir.add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 8.5, radius2: 7.6, height: 3.8, height2: 3.0, a0: -0.45, a1: 0.65, lookY: 1.0 }, push: 0, drift: 0 });
  // S7 cone rises ring by ring
  dir.add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 11, radius2: 10, height: 4.2, height2: 9.5, a0: 0.75, a1: 1.85, lookY: 3.2 }, push: 0, drift: 0 });
  // S8-S9 cutaway from the front: each ring holds itself up, slab seals the tip
  dir.follow(T0(8), (t, u) => { const a = 1.4 - 2.8 * u, r = 7.0 - 0.7 * u + 0.6 * Math.sin(u * Math.PI * 2), h = 3.6 + 3.8 * Math.sin(u * Math.PI);
    return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [0, 4.9 - 0.8 * u + 0.2 * Math.sin(u * Math.PI), 0] }; });
  // S10 pull one stone (demo trullo)
  dir.add({ t0: T0(10), orbit: { center: [DSITE.x + 1, 0, DSITE.z + 1.5], radius: 14, radius2: 10, height: 6.0, height2: 3.6, a0: 0.95, a1: 0.15, lookY: 2.3 }, ease: ease.linear, push: 0, drift: 0 });
  // S11-S12 rain leaks through the bare shell
  dir.add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 10, radius2: 7.0, height: 8, height2: 4, a0: 1.0, a1: -0.6, lookY: 3.4 }, ease: ease.linear, push: 0, drift: 0 });
  // S13 outer skin goes on (two layers in section)
  dir.add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 9.6, radius2: 8.4, height: 4.2, height2: 6.8, a0: -0.25, a1: -1.35, lookY: 3.6 }, ease: ease.linear, push: 0, drift: 0 });
  // S14 swoop down a street of cones
  dir.follow(T0(14), (t, u) => { const x = lerp(-62, -36, u); return { pos: [x, 4.6 - 0.5 * u, Z0 - 22 + 7], look: [x + 16, 3.0, Z0 - 22 + 7 - 2.5] }; });
  // S15 thermal cutaway
  dir.add({ t0: T0(15), orbit: { center: [0, 0, -0.4], radius: 7.6, radius2: 6.2, height: 6.0, height2: 3.0, a0: 1.1, a1: -0.65, lookY: 2.6 }, ease: ease.linear, push: 0, drift: 0 });
  // S16 section: gutter -> pipe -> cistern
  dir.add({ t0: T0(16), orbit: { center: [0.8, 0, -1.2], radius: 14, radius2: 10.5, height: 5.0, height2: 1.6, a0: 0.75, a1: -0.45, lookY: 0.2 }, ease: ease.linear, push: 0, drift: 0 });
  // S17 cistern dig
  dir.add({ t0: T0(17), orbit: { center: [GSITE.x + 0.6, 0, GSITE.z], radius: 9.5, radius2: 6.8, height: 5.2, height2: 3.1, a0: 0.55, a1: -0.45, lookY: 0.6 }, push: 0, drift: 0 });
  // S18 Gus paints his symbol
  const GPw = GP.clone();
  dir.add({ t0: T0(18), from: { pos: [GPw.x + 6.5, GPw.y + 2.6, GPw.z + 4.0], look: [GPw.x - 0.2, GPw.y - 0.7, GPw.z] }, to: { pos: [GPw.x - 1.2, GPw.y + 1.6, GPw.z + 4.8], look: [GPw.x - 0.3, GPw.y - 0.55, GPw.z] }, ease: ease.linear, push: 0, drift: 0 });
  // S19 pinnacles pop, sweep up over the whole town
  dir.follow(T0(19), (t, u) => { const k = ease.inOut(u);
    const pos = V3(6, PIN_TOP - 0.6, 7.5).lerp(V3(-30, 36, 28), k); const look = V3(0, PIN_TOP - 0.8, 0).lerp(V3(5, 0, -105), ease.inOut(clamp(u * 1.3)));
    return { pos: [pos.x, pos.y, pos.z], look: [look.x, look.y, look.z] }; });
  // S20 golden-hour reveal over the town
  dir.add({ t0: T0(20), orbit: { center: [0, 0, -95], radius: 125, radius2: 98, height: 44, height2: 30, a0: 0.45, a1: -0.05, lookY: 0 }, push: 0, drift: 0 });
  // S21 Gus on the hero pinnacle; camera pushes in and slides alongside him (never pulls away)
  dir.follow(T0(21), (t, u) => {
    const d = lerp(8.0, 5.8, u), a = lerp(0.45, 0.1, u), e = 0.46, gc = GF.clone().add(V3(0, 0.7, 0));
    const pos = V3(gc.x + Math.sin(a) * Math.cos(e) * d, gc.y + Math.sin(e) * d, gc.z + Math.cos(a) * Math.cos(e) * d);
    const pitch = e - Math.atan(0.54 * Math.tan(25 * Math.PI / 180));
    const look = pos.clone().add(V3(-Math.sin(a) * Math.cos(pitch), -Math.sin(pitch), -Math.cos(a) * Math.cos(pitch)).multiplyScalar(10));
    return { pos: [pos.x, pos.y, pos.z], look: [look.x, look.y, look.z] };
  });
  // "Next?" bubble beside Gus's head (follows the camera's right vector)
  on(t => {
    if (t < T0(21)) { nextB.visible = false; return; }
    camera.updateMatrixWorld(); const r = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 0);
    const head = gus.localToWorld(V3(0.68, 1.2, 0));
    nextB.position.copy(head).addScaledVector(r, 0.4).add(V3(0, -0.15, 0));
    vis(nextB, t, T0(21) + 0.25, 1e9); if (nextB.visible) pop(nextB, t, T0(21) + 0.25);
  });

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(5), T0(12), T0(14), tSlab + 0.4, tCol, tSplash + 0.2, at(/^1$|1,500|,500/, T0(19)), at(/1996/, T0(19)), T0(20) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // camera self-checks: inside a solid, below ground, or view to the subject blocked by the town
  const bad = [], blocked = [];
  for (let t = 0; t < timing.duration; t += 0.2) {
    dir.apply(t); const p = camera.position;
    if (p.y < 0.6 && !(t >= T0(16) && t < T0(17))) bad.push(`${t.toFixed(1)} ground`);
    for (const b of solids) if (b.containsPoint(p)) { bad.push(`${t.toFixed(1)} solid`); break; }
    if (t >= T0(19) && t < T0(19) + 1.5 || t >= T0(21)) {
      town.visible = true; town.updateMatrixWorld(true);
      const f = V3(0, 0, -1).applyQuaternion(camera.quaternion);
      const look = p.clone().addScaledVector(f, t >= T0(21) ? 6 : 8);
      if (!kit.isClear(blockers, [p.x, p.y, p.z], [look.x, look.y, look.z], 0.5)) blocked.push(t.toFixed(1));
    }
  }
  town.visible = false;
  if (bad.length) console.error('camera clearance warnings: ' + bad.join(', '));
  if (blocked.length) console.error('view blocked at: ' + blocked.join(', '));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.0, T0(1) + 0.5, T0(3) + 1.5, T0(4) + 0.3, T0(6) + 0.6, T0(7) + 0.6, T0(9) + 1.2, T0(11) + 0.6, T0(13) + 0.3, T0(15) + 0.4, T0(16) + 0.8, T0(17) + 1.8, T0(19) + 1.0, T0(20) + 0.5, T0(21) + 0.25].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tSlab + 0.45, type: 'thud' }, { t: tCol + 0.6, type: 'thud' }, { t: tSplash, type: 'ding' }, { t: T0(5), type: 'ding' });

  console.error(`trulli: hero ${HS.wall.length}+${HS.inner.length}+${HS.outer.length} stones, town ${tWalls.length} trulli, ${wallBlocks.length} wall stones, ${olT.length} olives`);
  return { director: dir, update: t => { dir.apply(t); updaters.forEach(f => f(t)); }, sfx };
}
