// Battersea Power Station, London — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Station centred on the origin on the south bank: Station A = west half (x<0), Station B = east half (x>0).
// Wash towers + chimneys at the four corners (x = ±45, z = ±35). Promenade z 44..66, river wall at z = 66,
// Thames z 68..200 (jetty z 70..79, colliers dock at z = 88), north-bank road z ≈ 210 (hook), terraces south.
import { withFollow, brickTex, decoTex, winTex, shedTex, glassTex, worldBox, flutedGeo, noteMesh, collier, bus } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const tw = (re, i, dflt) => { const w = W.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05); return w ? w.s : dflt; };

  // ---------------- materials ----------------
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex(), roughness: 0.9 });
  const decoMat = new THREE.MeshStandardMaterial({ map: decoTex(), roughness: 0.9 });
  const litMat = new THREE.MeshStandardMaterial({ map: decoTex(), emissiveMap: winTex(), emissive: new THREE.Color(0xffc46a), emissiveIntensity: 0, roughness: 0.9 });
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xc07a55, transparent: true, opacity: 0.14, depthWrite: false, roughness: 0.9 });
  const roofMat = kit.mat(0x5a4a42);
  const arr = m => [m, m, roofMat, roofMat, m, m];
  const BR = arr(brickMat), DE = arr(decoMat), LIT = arr(litMat), GH = [ghostMat, ghostMat, ghostMat, ghostMat, ghostMat, ghostMat];
  const chimMat = kit.mat(0xf1ede4, { unique: true, roughness: 0.7 });
  const chimNew = kit.mat(0xfbf9f4, { unique: true, roughness: 0.6 });
  const steelMat = kit.mat(0x37556e, { roughness: 0.6, metalness: 0.3 });
  const coalMat = kit.mat(0x1b1b1e, { roughness: 0.5 }); coalMat.flatShading = true;
  const shedMat = new THREE.MeshStandardMaterial({ map: shedTex(), roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({ map: glassTex(), roughness: 0.4, metalness: 0.1 });
  const noteMat = kit.mat(0x1a1a1f, { emissive: 0x1a1a1f, emissiveIntensity: 0.2 });
  const smokeMat = kit.mat(0xf4f4f2, { transparent: true, opacity: 0.85, unique: true });
  const darkSmokeMat = kit.mat(0x55585e, { transparent: true, opacity: 0.85, unique: true });
  const hazeMat = kit.mat(0xd9c64a, { transparent: true, opacity: 0.55, unique: true, emissive: 0x8a7a10, emissiveIntensity: 0.3 });
  const waterDropMat = kit.mat(0x5fb4ff, { emissive: 0x2a7fd0, emissiveIntensity: 0.6 });

  // ---------------- world ----------------
  kit.plane(scene, [2400, 1100], P.grass, [0, -0.06, 68 - 550]);           // south bank
  kit.plane(scene, [2400, 1000], P.grass, [0, -0.06, 200 + 500]);          // north bank
  kit.water(scene, [2400, 140], [0, -1.6, 134]);
  kit.box(scene, [2400, 1.8, 2], 0xcfc6b5, [0, -1.6, 67.5]);                 // embankment edge (south)
  kit.box(scene, [2400, 1.8, 2], 0xcfc6b5, [0, -1.6, 200.5]);                // embankment edge (north)
  kit.plane(scene, [260, 116], 0xd9d2c4, [0, -0.02, -14]);                   // station yard
  kit.plane(scene, [2400, 22], 0xe2dccf, [0, -0.01, 55]);                    // riverside promenade
  const wallGus = kit.box(scene, [2400, 1.2, 2.0], 0xbfb5a2, [0, 0, 66]);   // river wall (Gus stands on it)
  void wallGus;
  kit.plane(scene, [2400, 12], 0x6d6f73, [0, 0.0, -80]);                     // south road
  kit.plane(scene, [2400, 14], 0x6d6f73, [0, 0.0, 212]);                     // north road (hook)
  kit.plane(scene, [2400, 8], 0xd6cfc1, [0, 0.01, 223]);                     // north pavement
  kit.city(scene, [-420, -330, 420, -150], { seed: 11, minH: 10, maxH: 40, cell: 24, fill: 0.85 });
  kit.city(scene, [-420, -150, -130, 40], { seed: 12, minH: 8, maxH: 36, cell: 24, fill: 0.8 });
  kit.city(scene, [130, -150, 420, 40], { seed: 13, minH: 8, maxH: 36, cell: 24, fill: 0.8 });
  kit.city(scene, [-420, 232, 420, 520], { seed: 14, minH: 12, maxH: 48, cell: 24, fill: 0.85 });
  // terraced houses south of the road
  const houses = new THREE.Group(); scene.add(houses);
  const roofGeo = new THREE.CylinderGeometry(5.2, 5.2, 7.2, 3); roofGeo.rotateZ(Math.PI / 2);
  const hCols = [0xd9c7a8, 0xc9a98a, 0xe3d6bf, 0xbf9478, 0xd4b896];
  for (const z of [-96, -122]) for (let x = -170, n = 0; x <= 170; x += 7.4, n++) {
    kit.box(houses, [7.2, 6, 9], hCols[n % 5], [x, 0, z]);
    const r = new THREE.Mesh(roofGeo, kit.mat(0x6e4a3e)); r.position.set(x, 7.2, z); r.scale.set(1, 0.42, 1); r.castShadow = true; houses.add(r);
    kit.box(houses, [1.2, 2.2, 0.2], 0x3a3d42, [x, 0, z + (z > -110 ? 4.6 : -4.6)]);
  }
  // promenade trees + lamp posts, north-bank trees + lamp posts (hook)
  const rT = rng(5);
  for (let x = -300; x <= 300; x += 16) kit.tree(scene, [x + rT() * 3, 0, 47 + rT() * 2], 1.3 + rT() * 0.4);
  for (let x = -600; x <= 600; x += 13) { kit.tree(scene, [x + rT() * 3, 0, 226 + rT() * 2], 1.5 + rT() * 0.5); }
  for (let x = -600; x <= 600; x += 9) { kit.box(scene, [0.35, 6.5, 0.35], 0x2f3338, [x, 0, 204.6]); kit.box(scene, [1.6, 0.35, 0.5], 0x2f3338, [x + 0.6, 6.5, 204.6]); }

  // traffic: north-bank buses + cars (hook), south road cars
  const nBus = []; for (let n = 0; n < 14; n++) nBus.push({ g: bus(kit, scene), x0: n * 36, lane: n % 2 });
  const nCars = []; for (let n = 0; n < 18; n++) nCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], 0), x0: n * 27 + 13, lane: n % 2 });
  const sCars = []; for (let n = 0; n < 22; n++) sCars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % 7], 0), x0: n * 31, lane: n % 2 });
  // pedestrians
  const walkers = []; const rW = rng(17);
  for (let n = 0; n < 60; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 1), x0: rW() * 240, z: 50 + rW() * 13, v: (rW() > 0.5 ? 1 : -1) * (0.9 + rW() * 0.8) });
  const nWalk = []; for (let n = 0; n < 50; n++) nWalk.push({ p: kit.person(scene, [0, 0, 0], 1), x0: rW() * 300, z: 220.5 + rW() * 4.5, v: (rW() > 0.5 ? 1 : -1) * (1 + rW()) });
  const sWalk = []; for (let n = 0; n < 40; n++) sWalk.push({ p: kit.person(scene, [0, 0, 0], 1), x0: rW() * 200, z: -88 + rW() * 3, v: (rW() > 0.5 ? 1 : -1) * (1.2 + rW()) });

  // ---------------- naive version: shed + skinny pipes ----------------
  const shed = new THREE.Group(); scene.add(shed);
  const shedBox = new THREE.Mesh(worldBox(70, 18, 50, 0, 10), [shedMat, shedMat, kit.mat(0x7d848b), kit.mat(0x7d848b), shedMat, shedMat]); shedBox.castShadow = shedBox.receiveShadow = true; shed.add(shedBox);
  const pipes = []; const rP = rng(9);
  for (let n = 0; n < 14; n++) {
    const x = -30 + (n % 7) * 10 + rP() * 2, z = n < 7 ? -12 : 12, h = 16 + rP() * 18;
    const m = kit.rod(shed, [x, 18, z], [x, 18 + h, z], 0.7, 0x6c7178, { shadow: true }); m.userData.top = new THREE.Vector3(x, 18 + h, z); m.userData.k = rP(); pipes.push(m);
  }
  // coal heap (S2) and conveyor cubes
  const HEAP = new THREE.Vector3(56, 0, 24);
  const heap = []; const rH = rng(21);
  for (let n = 0; n < 150; n++) {
    const r = 10 * Math.sqrt(rH()), a = rH() * Math.PI * 2, h = Math.max(0.4, 8 * (1 - r / 10)) * (0.6 + 0.4 * rH());
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + rH() * 0.6, 0), coalMat); m.castShadow = true; scene.add(m);
    heap.push({ m, p: new THREE.Vector3(HEAP.x + Math.cos(a) * r, h, HEAP.z + Math.sin(a) * r), d: rH() * 3.2, s: rH() });
  }
  const belt = [];
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 0), coalMat); scene.add(m); belt.push(m); }
  const BELT_A = new THREE.Vector3(18, 1.6, 73), BELT_HEAP = new THREE.Vector3(52, 7, 30), BELT_STN = new THREE.Vector3(-22, 14, 41);
  const beltBox = (a, b) => { const len = a.distanceTo(b), m = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, len), kit.mat(0x4b4f55)); m.position.copy(a).add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, -0.9, 0)); m.lookAt(b.clone().add(new THREE.Vector3(0, -0.9, 0))); m.castShadow = true; scene.add(m); return m; };
  const beltHeapM = beltBox(BELT_A, BELT_HEAP), beltStnM = beltBox(BELT_A, BELT_STN);

  // ---------------- river: jetty, cranes, colliers ----------------
  kit.box(scene, [150, 1.2, 9], 0x8d8478, [0, -0.6, 74.5]);
  for (let x = -72; x <= 72; x += 8) kit.box(scene, [0.8, 2, 0.8], 0x5a5148, [x, -2.4, 78.5]);
  const cranes = [-30, 10, 45].map(x => kit.crane(scene, [x, 75], 20, 14));
  const ships = [collier(kit, scene, coalMat), collier(kit, scene, coalMat), collier(kit, scene, coalMat)];

  // ---------------- the station ----------------
  const halves = [];
  function makeHalf(sx) {
    const H = { layers: [], towers: [], fins: [], crown: [], chims: [] };
    const xc = sx * 25;
    for (let k = 0; k < 12; k++) {
      const m = new THREE.Mesh(worldBox(50, 3.5, 80, k * 3.5), BR); m.castShadow = m.receiveShadow = true;
      m.position.set(xc, k * 3.5, 0); m.userData = { k, kind: 'block' }; scene.add(m); H.layers.push(m);
    }
    for (const z of [-35, 35]) {
      const tw = [];
      for (let k = 0; k < 15; k++) {
        const m = new THREE.Mesh(worldBox(14, 3.4, 14, k * 3.4), BR); m.castShadow = m.receiveShadow = true;
        m.position.set(sx * 45, k * 3.4, z); m.userData = { k, kind: 'tower' }; scene.add(m); tw.push(m);
      }
      H.towers.push(tw);
      for (const [dx, dz] of [[-7, -7], [7, -7], [7, 7], [-7, 7]]) { const f = kit.box(scene, [1.6, 51.5, 1.6], 0xc47a55, [sx * 45 + dx, 0, z + dz]); f.userData.h = 51.5; H.fins.push(f); }
      // chimney: pedestal (two steps) + fluted column group (origin at y = 56) with two shaft rings
      const ped = new THREE.Group(); ped.position.set(sx * 45, 51, z); scene.add(ped);
      kit.box(ped, [11, 2.5, 11], 0xe9e4da, [0, 0, 0], { material: chimMat }); kit.box(ped, [9, 2.5, 9], 0, [0, 2.5, 0], { material: chimMat });
      const col = new THREE.Group(); col.position.set(sx * 45, 56, z); scene.add(col);
      const shaft = new THREE.Mesh(flutedGeo(3.6, 3.0, 45, 20), chimMat); shaft.castShadow = true; col.add(shaft);
      for (const y of [38.5, 41.5]) { const r = new THREE.Mesh(new THREE.TorusGeometry(3.12, 0.35, 6, 32), chimMat); r.rotation.x = Math.PI / 2; r.position.y = y; col.add(r); }
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.6, 24), kit.mat(0x111114)); mouth.rotation.x = -Math.PI / 2; mouth.position.y = 44.6; col.add(mouth);
      H.chims.push({ ped, col, shaft, rings: col.children.slice(1, 3), top: new THREE.Vector3(sx * 45, 101, z), x: sx * 45, z });
    }
    // Art Deco crown: stepped parapet blocks along north and south edges
    for (const z of [-40.2, 40.2]) for (let k = 0; k < 6; k++) { const b = kit.box(scene, [5, 3 + (k % 2) * 2, 1.2], 0xc47a55, [xc - 20 + k * 8, 42, z]); H.crown.push(b); }
    return H;
  }
  const A = makeHalf(-1), B = makeHalf(1);
  halves.push(A, B);
  const allChims = [...A.chims, ...B.chims];
  // steel frame of Station A (S5)
  const frame = new THREE.Group(); scene.add(frame);
  for (let x = -50; x <= 0; x += 10) for (const z of [-40, -20, 0, 20, 40]) kit.box(frame, [0.9, 42, 0.9], 0, [x, 0, z], { material: steelMat });
  for (let y = 10.5; y <= 42; y += 10.5) {
    for (const z of [-40, 0, 40]) kit.box(frame, [50, 0.7, 0.7], 0, [-25, y, z], { material: steelMat });
    for (let x = -50; x <= 0; x += 10) kit.box(frame, [0.7, 0.7, 80], 0, [x, y, 0], { material: steelMat });
  }
  // wash tower internals (S9 x-ray): spray rings, water drops, sulphur haze turning clean
  const WT = A.chims[1];       // north-west tower (x=-45, z=35)
  const sprays = [12, 24, 36, 46].map(y => { const r = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.3, 6, 24), kit.mat(0x8e959c)); r.rotation.x = Math.PI / 2; r.position.set(WT.x, y, WT.z); scene.add(r); return r; });
  const drops = []; const rD = rng(33);
  for (let n = 0; n < 90; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 4), waterDropMat); scene.add(m); drops.push({ m, a: rD() * Math.PI * 2, r: rD() * 5, ph: rD(), lvl: Math.floor(rD() * 4) }); }
  const washPuffs = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), kit.mat(0xd9c64a, { unique: true, transparent: true, opacity: 0.8 })); scene.add(m); washPuffs.push(m); }
  // smoke puffs from chimneys and pipes
  const puffs = []; for (let n = 0; n < 72; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), smokeMat); scene.add(m); puffs.push(m); }
  const dpuffs = []; for (let n = 0; n < 56; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), darkSmokeMat); scene.add(m); dpuffs.push(m); }
  const haze = []; const rZ = rng(41);
  for (let n = 0; n < 46; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), hazeMat); scene.add(m); haze.push({ m, src: n % 2, d: rZ() * 2.4, s: 4 + rZ() * 5, dx: (rZ() - 0.5) * 120, dz: rZ() * 40 }); }
  const rod101 = kit.rod(scene, [60, 0, 49], [60, 101, 49], 0.5, 0xff4a2e, { emissive: 0xff4a2e, emissiveIntensity: 0.4, unique: true });
  // decay: weeds/trees sprouting round the shell (S13); new blocks (S15)
  const weeds = []; const rWd = rng(51);
  for (let n = 0; n < 34; n++) { const a = n / 34 * Math.PI * 2; const g = kit.tree(scene, [Math.cos(a) * (62 + rWd() * 10), 0, Math.sin(a) * (48 + rWd() * 6)], 1.4 + rWd() * 0.8); weeds.push(g); }
  const rigs = allChims.map(c => { const r = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.6, 6, 28), kit.mat(0xf2b632)); r.rotation.x = Math.PI / 2; r.position.set(c.x, 101, c.z); scene.add(r); return r; });
  const newBlocks = [[-98, -30, 20, 44, 26], [-104, 18, 18, 30, 22], [98, -34, 22, 52, 26], [104, 16, 18, 34, 22], [-30, -66, 34, 22, 14], [30, -66, 34, 26, 14]].map(([x, z, w, h, d]) => {
    const m = new THREE.Mesh(worldBox(w, h, d, 0, 8), [glassMat, glassMat, kit.mat(0xd9d4cb), kit.mat(0xd9d4cb), glassMat, glassMat]); m.castShadow = m.receiveShadow = true; m.position.set(x, 0, z); scene.add(m); return m;
  });
  const visitors = []; for (let n = 0; n < 40; n++) visitors.push(kit.person(scene, [0, 0, 0], 1));

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.25);
  const GG = new THREE.Vector3(A.chims[1].x + 2.05, 101.0, A.chims[1].z + 2.05);   // on the rim of the NW chimney
  const notes = []; const rN = rng(61);
  for (let n = 0; n < 18; n++) { const g = noteMesh(noteMat, 1.0 + rN() * 0.5); scene.add(g); notes.push({ g, d: n * 0.17, dx: (rN() - 0.5) * 40, dz: 14 + rN() * 16, spin: rN() * 4 - 2 }); }
  const fans = []; const rF = rng(71);
  for (let n = 0; n < 26; n++) fans.push({ p: kit.person(scene, [0, 0, 0], 1), x: -62 + rF() * 34, z: 49 + rF() * 13, ph: rF() * 6 });
  const tootB = kit.bubble(scene, 'TOOOT!', [0, 0, 0], 1.5);
  const loudB = kit.bubble(scene, 'TOO LOUD!', [0, 0, 0], 5.5);
  const gusTop = kit.pigeon(scene, 1.9);
  const GT = new THREE.Vector3(14, 1.2, 66);
  const nextB = kit.bubble(scene, 'Next?', [0, 0, 0], 1.8);

  // ---------------- labels (HUD-placed in the upper frame) ----------------
  const L = (txt, h = 3.6, color) => { const s = kit.label(scene, txt, [0, 0, 0], h, color ? { color } : {}); s.visible = false; return s; };
  const lblEye = L('SMOKY EYESORE?', 3.8, '#ffd27a');
  const lblCoal = L('1,000,000 t / YEAR', 3.3), lblRiver = L('BY RIVER', 4.2), lblTin = L('TIN BOX?', 4.6, '#ffd27a');
  const lblBricks = L('6,000,000 BRICKS', 3.4), lblDeco = L('ART DECO', 4.4);
  const lblCol = L('FLUTED COLUMNS', 3.6), lblTemple = L('TEMPLE OF POWER', 3.4, '#ffd27a');
  const lblSul = L('SULPHUR!', 4.6, '#ffe45a');
  const lblWash = L('WASH TOWER', 4.0), lblOut = L('SULPHUR OUT', 3.6, '#bfe8ff');
  const lblA = L('STATION A', 3.2), lblB = L('STATION B', 3.2, '#ffd27a');
  const lbl1955 = L('1955', 5.0), lbl101 = L('101 m', 4.8);
  const lbl1983 = L('1983', 5.0), lblRe = L('REBUILT', 4.4, '#ffd27a');
  const lblUse = L('HOMES · SHOPS · OFFICES', 2.9);
  const title = L('BATTERSEA POWER STATION', 2.95), sub = L('London · 1929–1955', 2.4);
  const huds = [];
  const hud = (o, a, b, y = 0.55, x = 0) => huds.push({ o, a, b, y, x });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showAt = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const grow = (m, k, h) => { m.visible = k > 0.001; m.scale.y = Math.max(0.001, k); if (h != null) m.position.y = h * 0 ; };

  // ---------------- timeline ----------------
  const wSmoky = tw(/smoky/i, 0, T0(0) + 3.2);
  const wMillion = tw(/million/i, 2, T0(2) + 1.6), wThames = tw(/thames/i, 3, T0(3) + 1.8), wTin = tw(/tin/i, 4, T0(4) + 2.4);
  const wSix = tw(/six|^6/i, 5, T0(5) + 2.4), wArt = tw(/^art/i, 6, T0(6) + 2.6);
  const wFluted = tw(/fluted/i, 7, T0(7) + 2.0), wTemple = tw(/temple/i, 7, T0(7) + 3.8);
  const wSul = tw(/sul/i, 8, T0(8) + 1.0);
  const wWash = tw(/wash/i, 9, T0(9) + 1.2), wScrub = tw(/scrub/i, 9, T0(9) + 3.2);
  const wStA = tw(/^a[,.]?$/i, 10, T0(10) + 2.4), wStB = tw(/^b[,.]?$/i, 10, T0(10) + 3.4);
  const w1955 = tw(/1955|nineteen/i, 11, T0(11) + 1.6), w101 = tw(/hundred/i, 11, T0(11) + 3.0);
  const wPlay = tw(/play/i, 12, T0(12) + 2.2), wLoud = tw(/covers|riverbank/i, 12, T0(12) + 3.6);
  const w1983 = tw(/1983|nineteen/i, 13, T0(13) + 1.6);
  const wDown = tw(/down/i, 14, T0(14) + 2.2), wSame = tw(/same/i, 14, T0(14) + 4.0);
  const wHomes = tw(/homes/i, 15, T0(15) + 1.8);
  hud(lblEye, wSmoky - 0.15, T0(1), 0.6);
  hud(lblCoal, wMillion - 0.1, T0(3), 0.6);
  hud(lblRiver, wThames - 0.1, T0(4), 0.6);
  hud(lblTin, wTin - 0.1, T0(5), 0.6);
  hud(lblBricks, wSix - 0.1, T0(6), 0.6);
  hud(lblDeco, wArt - 0.1, T0(7), 0.6);
  hud(lblCol, wFluted - 0.1, T0(8), 0.64); hud(lblTemple, wTemple - 0.1, T0(8), 0.38);
  hud(lblSul, wSul - 0.1, T0(9), 0.6);
  hud(lblWash, wWash - 0.1, T0(10), 0.64); hud(lblOut, wScrub - 0.1, T0(10), 0.38);
  hud(lblA, wStA - 0.1, T0(11), 0.6, -0.45); hud(lblB, wStB - 0.1, T0(11), 0.6, 0.45);
  hud(lbl1955, w1955 - 0.1, T0(12), 0.64); hud(lbl101, w101 - 0.1, T0(12), 0.38);
  hud(loudB, wLoud, T0(13), 0.5, -0.3);
  hud(lbl1983, w1983 - 0.1, T0(14), 0.6);
  hud(lblRe, wSame - 0.6, T0(15), 0.6);
  hud(lblUse, wHomes - 0.1, T0(16), 0.6);
  hud(title, T0(16) + 0.3, T0(17), 0.64); hud(sub, T0(16) + 0.8, T0(17), 0.4);

  const aLayer = (H, m) => m.userData.kind === 'block' ? (H === A ? T0(5) + 0.9 + m.userData.k * 0.2 : wStB + m.userData.k * 0.1) : (H === A ? T0(5) + 0.9 + m.userData.k * 0.16 : wStB + m.userData.k * 0.08);
  const decoAt = (H, m) => H === A ? T0(6) + 0.3 + m.userData.k * 0.13 : -1;
  const chimGrow = (H, n) => H === A ? T0(7) + 0.1 + n * 0.3 : wStB + 1.3 + n * 0.3;
  const runA = T0(7) + 1.8, runB = wStB + 2.6, stopAll = T0(13) + 0.8;
  const tDecay0 = T0(13) + 0.8, tLit = T0(15) + 0.4;

  on(t => {
    setGolden(prog(t, T0(16) - 0.2, 1.4));
    // traffic
    nBus.forEach(o => { const d = o.lane ? -1 : 1, x = -300 + (((o.x0 + t * 13 * d) % 600) + 600) % 600; o.g.position.set(x, 0, o.lane ? 209 : 215); o.g.rotation.y = d > 0 ? 0 : Math.PI; });
    nCars.forEach(o => { const d = o.lane ? -1 : 1, x = -300 + (((o.x0 + t * 16 * d) % 600) + 600) % 600; o.c.position.set(x, 0, o.lane ? 209 : 215); o.c.rotation.y = d > 0 ? 0 : Math.PI; });
    const hurry = t >= T0(8) && t < T0(9) ? 2.6 : 1;
    sCars.forEach(o => { const d = o.lane ? 1 : -1, x = -340 + (((o.x0 + t * 12 * d) % 680) + 680) % 680; o.c.position.set(x, 0, o.lane ? -77 : -83); o.c.rotation.y = d > 0 ? 0 : Math.PI; });
    walkers.forEach((o, n) => { const x = -120 + (((o.x0) + t * o.v * 1.2) % 240 + 240) % 240; o.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.1, o.z); o.p.visible = !(t >= T0(12) && t < T0(13) && x < -25 && x > -66) && !(t >= T0(17) && Math.abs(x - GT.x) < 12); });
    nWalk.forEach((o, n) => { const x = -150 + (((o.x0) + t * o.v * 1.3) % 300 + 300) % 300; o.p.position.set(x, Math.abs(Math.sin(t * 7 + n)) * 0.1, o.z); });
    sWalk.forEach((o, n) => { const x = -100 + (((o.x0) + t * o.v * 1.3 * hurry) % 200 + 200) % 200; o.p.position.set(x, Math.abs(Math.sin(t * 9 + n)) * 0.12 * hurry, o.z); });

    // naive shed + pipes (S1..S4)
    const shedOn = t >= T0(1) && t < T0(5) + 0.5;
    shed.visible = shedOn;
    if (shedOn) {
      const g = prog(t, T0(1) + 0.1, 0.7, ease.back), big = prog(t, T0(4) + 0.4, 1.6, ease.inOut), gone = prog(t, T0(5) + 0.05, 0.4, ease.in);
      shed.scale.set(lerp(1, 1.55, big) * (1 - gone * 0.999), Math.max(0.001, g) * lerp(1, 2.3, big) * (1 - gone * 0.999), lerp(1, 1.6, big) * (1 - gone * 0.999));
      pipes.forEach(m => { const k = prog(t, T0(1) + 0.9 + m.userData.k * 1.6, 0.5, ease.back); m.visible = k > 0.01; m.scale.y = Math.max(0.001, m.userData.len * k); });
    }
    dpuffs.forEach((m, n) => {
      const pipe = pipes[n % pipes.length], life = 2.6, ph = ((t + n * 0.37) % life) / life;
      m.visible = shedOn && t > T0(1) + 1.8 && pipe.visible;
      if (!m.visible) return;
      const top = pipe.userData.top.clone().multiply(shed.scale);
      m.position.set(top.x + ph * 6, top.y + ph * 10, top.z - ph * 8); m.scale.setScalar(0.8 + ph * 2.6);
    });
    // coal heap falls in (S2), stays through S4
    heap.forEach(o => {
      const a = T0(2) + 0.2 + o.d, k = prog(t, a, 0.6, ease.in);
      o.m.visible = t >= a && t < T0(5);
      if (!o.m.visible) return;
      o.m.position.set(o.p.x, lerp(70, o.p.y, k), o.p.z); o.m.rotation.set(t * 3 * (1 - k) + o.s * 6, o.s * 4, 0);
    });
    // river traffic
    const shipsOn = t >= T0(3) - 0.05 && t < T0(13);
    ships.forEach((g, n) => {
      g.visible = shipsOn || (n === 2 && t < T0(13));
      if (n < 2) {
        const k = prog(t, T0(3), n ? 4.0 : 3.4, ease.out);
        g.position.set(lerp(n ? -330 : -230, n ? 38 : -18, k), 0, 88);
      } else g.position.set(-400 + ((t * 9) % 800), 0, 132);
      g.rotation.z = Math.sin(t * 1.3 + n) * 0.015;
    });
    cranes.forEach((c, n) => { const sw = 0.5 + 0.5 * Math.sin(t * 1.6 + n * 1.3); c.aim(c.group.position.x + 1, lerp(4, 9, sw), lerp(74, 88, sw)); c.group.visible = t < T0(12); });
    // conveyor
    const beltOn = t >= T0(3) + 2.0 && t < stopAll;
    const toHeap = t < T0(5);
    beltHeapM.visible = t >= T0(3) && t < T0(5); beltStnM.visible = t >= T0(5) && t < T0(13);
    belt.forEach((m, n) => {
      m.visible = beltOn;
      if (!beltOn) return;
      const f = ((t * 0.35 + n / belt.length) % 1), B2 = toHeap ? BELT_HEAP : BELT_STN;
      m.position.copy(BELT_A).lerp(B2, f); m.rotation.set(t + n, t * 2, 0);
    });

    // steel frame (S5) under the bricks
    frame.visible = t >= T0(5) + 0.05 && t < T0(7);
    frame.scale.y = Math.max(0.001, prog(t, T0(5) + 0.05, 0.6, ease.out));
    // brick layers + towers
    for (const H of halves) {
      const setMat = (m, mats) => { if (m.material !== mats) m.material = mats; };
      const each = m => {
        const a = aLayer(H, m), k = prog(t, a, 0.35, ease.back);
        m.visible = t >= a; m.scale.y = Math.max(0.001, k);
        let mats = H === A ? (t >= decoAt(H, m) ? DE : BR) : DE;
        if (t >= tLit) mats = LIT;
        if (m.userData.kind === 'tower' && H === A && m.parentTower === 1 && t >= T0(9) && t < T0(10)) mats = GH;
        setMat(m, mats);
      };
      H.layers.forEach(each);
      H.towers.forEach((tw, ti) => tw.forEach(m => { m.parentTower = ti; each(m); }));
      const finA = H === A ? T0(6) + 1.0 : wStB + 1.0;
      H.fins.forEach((f, n) => { const k = prog(t, finA + (n % 4) * 0.08, 0.5, ease.out); f.visible = k > 0.001 && !(H === A && n >= 4 && t >= T0(9) && t < T0(10)); f.scale.y = Math.max(0.001, k); f.position.y = 51.5 * k / 2; });
      H.crown.forEach((b, n) => { const k = prog(t, finA + 0.5 + n * 0.06, 0.4, ease.back); b.visible = k > 0.001; b.scale.setScalar(Math.max(0.001, k)); });
      H.chims.forEach((c, n) => {
        const a = chimGrow(H, n), k = prog(t, a, 1.6, ease.out);
        c.ped.visible = t >= a; c.ped.scale.setScalar(Math.max(0.001, prog(t, a, 0.4, ease.back)));
        // rebuild (S14): column comes down ring by ring, then back up in fresh concrete
        const gi = allChims.indexOf(c), dn0 = T0(14) + 0.2 + gi * 0.12, up0 = wDown + 0.2 + gi * 0.12;
        const down = prog(t, dn0, 1.1, ease.inOut), up = prog(t, up0, 1.4, ease.inOut);
        const rk = t < up0 ? 1 - 0.88 * down : 0.12 + 0.88 * up;
        c.col.visible = t >= a; c.col.scale.set(1, Math.max(0.001, k * rk), 1);
        const mat = t >= up0 ? chimNew : chimMat;
        if (c.shaft.material !== mat) { c.shaft.material = mat; c.rings.forEach(r => (r.material = mat)); }
        const rig = rigs[gi]; rig.visible = t >= dn0 - 0.2 && t < up0 + 2.0;
        if (rig.visible) rig.position.y = 56 + 45 * Math.max(0.001, rk) + 0.4;
        // Gus toot: shaft quivers
        const q = t >= wPlay && t < T0(13) && gi === 1 ? 1 + Math.sin(t * 60) * 0.025 * (1 - prog(t, wPlay, 2.5)) : 1;
        c.col.scale.x = q; c.col.scale.z = q;
      });
    }
    // decay tint (S13), restored when lit (S15)
    const dk = t < tLit ? prog(t, tDecay0, 1.6) : 0;
    const tint = new THREE.Color(0xffffff).lerp(new THREE.Color(0x8c8a86), dk);
    brickMat.color.copy(tint); decoMat.color.copy(tint);
    chimMat.color.setHex(0xf1ede4).lerp(new THREE.Color(0x8e887d), dk);
    litMat.emissiveIntensity = t >= tLit ? 0.9 * prog(t, tLit, 1.0) + 0.1 * Math.sin(t * 3) : 0;
    weeds.forEach((g, n) => { const a = tDecay0 + 0.3 + (n % 11) * 0.12, k = t < T0(15) ? prog(t, a, 0.6, ease.back) : 1 - prog(t, T0(15), 0.5); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.001, k * (1.4 + (n % 3) * 0.3))); });
    // chimney smoke while running
    const active = allChims.filter((c, i) => (i < 2 ? t >= runA : t >= runB) && t < stopAll);
    puffs.forEach((m, n) => {
      const c = active[n % Math.max(1, active.length)];
      m.visible = !!c && !(t >= T0(8) && t < T0(9)) && !(t >= T0(12) && t < T0(13));
      if (!m.visible) return;
      const life = 3.0, ph = ((t + n * 0.53) % life) / life;
      m.position.set(c.x + ph * 5 + Math.sin(n) * 1.2, 102 + ph * 16, c.z - ph * 9); m.scale.setScalar(1.1 + ph * 3.0);
    });
    // sulphur haze (S8): drifts off the chimneys and settles over the terraces
    haze.forEach(o => {
      const a = T0(8) + o.d * 0.6, k = prog(t, a, 2.6, ease.inOut);
      o.m.visible = t >= a && t < T0(9);
      if (!o.m.visible) return;
      const c = A.chims[o.src];
      o.m.position.set(lerp(c.x, -10 + o.dx * 0.8, k), lerp(103, 14 + o.s, k), lerp(c.z, -100 + o.dz * 0.3, k)); o.m.scale.setScalar(o.s * (0.5 + 0.8 * k));
    });
    // wash tower x-ray (S9)
    const xray = t >= T0(9) && t < T0(10);
    sprays.forEach(r => (r.visible = xray));
    drops.forEach((o, n) => {
      o.m.visible = xray; if (!xray) return;
      const y0 = [12, 24, 36, 46][o.lvl], f = ((t * 1.4 + o.ph) % 1);
      o.m.position.set(WT.x + Math.cos(o.a) * o.r, y0 - f * 11, WT.z + Math.sin(o.a) * o.r);
    });
    washPuffs.forEach((m, n) => {
      m.visible = xray; if (!xray) return;
      const f = ((t - T0(9)) * 0.32 + n / washPuffs.length) % 1, y = lerp(2, 112, f);
      m.position.set(WT.x + Math.sin(n * 2.3 + t) * 2.5, y, WT.z + Math.cos(n * 1.7 + t) * 2.5);
      const clean = clamp((y - 10) / 36);
      m.material.color.setHex(0xd9c64a).lerp(new THREE.Color(0xffffff), clean); m.material.opacity = y > 101 ? 0.85 : 0.75;
      m.scale.setScalar(y > 101 ? 1.4 + (y - 101) * 0.22 : 1.0);
    });
    kit.growRod(rod101, t >= T0(11) && t < T0(12) ? prog(t, w101 - 0.4, 0.8, ease.out) : 0);
    // new blocks + visitors (S15)
    newBlocks.forEach((m, n) => { const k = prog(t, T0(15) + 0.2 + n * 0.25, 0.6, ease.back); m.visible = k > 0.001; m.scale.y = Math.max(0.001, k); });
    visitors.forEach((p, n) => {
      p.visible = t >= T0(15);
      if (!p.visible) return;
      const f = ((t - T0(15)) * 0.12 + n / visitors.length) % 1, lane = (n % 8) - 3.5;
      p.position.set(-40 + lane * 9 + Math.sin(n) * 2, Math.abs(Math.sin(t * 7 + n)) * 0.1, lerp(64, 41, f));
    });

    // Gus gag (S12): lands on the chimney rim, blows, notes blast out to the riverbank
    const g0 = T0(12), inGag = t >= g0 && t < T0(13);
    gus.visible = inGag;
    if (inGag) {
      const k = prog(t, g0, 1.1, ease.out);
      gus.position.set(lerp(GG.x + 10, GG.x, k), lerp(GG.y + 6, GG.y, k) + (k > 0.98 ? Math.abs(Math.sin(t * 8)) * 0.06 : 0), lerp(GG.z + 8, GG.z, k));
      gus.rotation.y = 3 * Math.PI / 4 + (k < 0.98 ? 0.5 : 0);
      const blow = t >= wPlay - 0.3 ? Math.min(1, (t - wPlay + 0.3) / 0.3) : 0;
      gus.rotation.z = -0.55 * blow + (blow ? Math.sin(t * 18) * 0.06 : 0);
      gus.scale.setScalar(1.25 * (1 + (blow ? 0.08 * Math.max(0, Math.sin((t - wPlay) * 10)) : 0)));
      gus.userData.flap(t, k < 0.98);
    }
    showAt(tootB, t, wPlay, T0(13));
    if (tootB.visible) tootB.position.set(GG.x + 0.3, GG.y + 3.4, GG.z + 0.8);
    notes.forEach(o => {
      const a = wPlay + o.d, f = clamp((t - a) / 2.6);
      o.g.visible = inGag && t >= a;
      if (!o.g.visible) return;
      const c = WT.top;
      o.g.position.set(c.x + o.dx * f, c.y + 2 + 16 * Math.sin(f * Math.PI * 0.7) - 70 * f * f, c.z + o.dz * f * 1.1);
      o.g.rotation.set(0, Math.PI / 4, Math.sin(t * 6 + o.spin) * 0.4);
      o.g.scale.setScalar(1 + f * 1.4);
    });
    fans.forEach((o, n) => {
      o.p.visible = inGag;
      if (!inGag) return;
      const jump = t >= wLoud - 0.4 ? Math.abs(Math.sin((t + o.ph) * 9)) * 0.9 : 0;
      o.p.position.set(o.x + (t >= wLoud ? Math.sin(t * 5 + n) * 0.6 : 0), jump, o.z);
    });

    // final Gus (S17) on the river wall
    gusTop.visible = t >= T0(16) + 1.2;
    if (gusTop.visible) {
      const k = prog(t, T0(16) + 1.2, 1.6, ease.out);
      gusTop.position.set(GT.x + lerp(-20, 0, k), GT.y + lerp(14, 0, k) + (k > 0.98 ? Math.abs(Math.sin(t * 6)) * 0.12 : 0), GT.z + lerp(-14, 0, k));
      gusTop.rotation.y = lerp(0.6, -0.35, k) + (k > 0.98 ? Math.sin(t * 2.2) * 0.15 : 0);
      gusTop.userData.flap(t, k < 0.98 || (t > T0(17) + 0.1 && t < T0(17) + 0.9));
    }
    showAt(nextB, t, T0(17) + 0.4, 1e9);
    huds.forEach(h => showAt(h.o, t, h.a, h.b));
  });
  void grow; void D;

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const V3 = (a) => new THREE.Vector3(...a);
  const blend = (p0, p1, k) => p0.map((v, i) => lerp(v, p1[i], k));
  dir.follow(0, (t, u) => { const x = lerp(-140, 30, u); return { pos: [x, 2.4, 203.2], look: [x + 26, 4.2, 214] }; })                                        // S0 hook: racing along the north bank past buses
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 92, radius2: 70, height: 34, height2: 24, a0: 0.55, a1: 1.15, lookY: 20 }, push: 0 })              // S1 naive shed + pipes
    .add({ t0: T0(2), from: { pos: [84, 9, 62], look: [54, 8, 22] }, to: { pos: [74, 24, 54], look: [52, 6, 22] }, push: 0.05 })                              // S2 coal heap
    .follow(T0(3), (t, u) => { const k = prog(t, T0(3), 3.4, ease.out), sx = lerp(-230, -18, k); return { pos: [sx - 22 + u * 10, 8 + u * 4, 108 - u * 4], look: [sx + 16, 4, 84] }; })   // S3 colliers
    .add({ t0: T0(4), from: { pos: [96, 3, 62], look: [0, 22, 0] }, to: { pos: [82, 5, 58], look: [0, 42, 0] }, push: 0.04 })                     // S4 tin box
    .follow(T0(5), (t, u) => ({ pos: [lerp(22, -4, u), lerp(7, 56, ease.inOut(u)), lerp(74, 70, u)], look: [-25, lerp(12, 38, ease.inOut(u)), 0] }))     // S5+S6 bricks, then Art Deco
    .follow(T0(7), (t, u) => { const a = lerp(0.2, 1.4, u), r = lerp(24, 20, u), y = lerp(40, 92, ease.inOut(u)); return { pos: [-45 + Math.sin(a) * r, y, 35 + Math.cos(a) * r], look: [-45, y + 10, 35] }; })            // S7 fluted columns
    .add({ t0: T0(8), from: { pos: [-4, 26, -146], look: [-30, 40, -30] }, to: { pos: [-18, 30, -152], look: [-28, 26, -60] }, push: 0.04 })                   // S8 sulphur over the terraces
    .follow(T0(9), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-14, -18, k), lerp(6, 92, k), lerp(64, 70, k)], look: [-45, lerp(18, 98, k), 35] }; })   // S9 wash tower x-ray
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 150, radius2: 128, height: 36, height2: 58, a0: -0.3, a1: 0.25, lookY: 46 }, push: 0 })         // S10 two halves
    .follow(T0(11), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(84, 76, k), lerp(8, 104, k), lerp(78, 70, k)], look: [45, lerp(40, 97, k), 35] }; })    // S11 101 m
    .follow(T0(12), (t, u) => {                                                                                                                                 // S12 Gus toots
      const th = lerp(0.2, 0.75, Math.min(1, u / 0.5)), near = [GG.x + Math.sin(th) * 8, GG.y + 2.4, GG.z + Math.cos(th) * 8], nearL = [GG.x, GG.y + 2.1, GG.z];
      const far = [-30, 4, 76], farL = [-46, 22, 52], k = ease.inOut(clamp((u - 0.5) / 0.4));
      return { pos: blend(near, far, k), look: blend(nearL, farL, k) };
    })
    .follow(T0(13), (t, u) => { const a = lerp(0.3, -0.35, u), r = lerp(150, 122, u); return { pos: [Math.sin(a) * r, lerp(16, 44, ease.inOut(u)), Math.cos(a) * r], look: [0, lerp(40, 56, u), 0] }; })   // S13+S14 decay, rebuild
    .follow(T0(15), (t, u) => { const x = lerp(-58, 6, u); return { pos: [x, 5, 62], look: [x + 18, 22, 18] }; })                                       // S15 homes, shops, offices
    .add({ t0: T0(16), from: { pos: [46, 3, 112], look: [0, 30, 0] }, to: { pos: [26, 44, 124], look: [0, 62, 0] }, push: 0.04 })                            // S16 reveal
    .follow(T0(17), (t, u) => {                                                                                                                                 // S17 Gus CTA
      const d = lerp(22, 16.5, u), a = lerp(0.95, 0.5, u), c = new THREE.Vector3(GT.x, GT.y + 1.15, GT.z);
      return { pos: [c.x + Math.sin(a) * d, c.y + 0.6, c.z + Math.cos(a) * d], look: [c.x, c.y + 0.31 * d, c.z] };
    });
  void V3;
  dir.punch([wSmoky, wMillion, wTin, wSix, wArt, wTemple, wSul, wScrub, wStB, w1955, w101, wPlay, w1983, wSame, wHomes, T0(16) + 0.3].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [wSmoky, wMillion, wThames, wTin, wSix, wArt, wFluted, wTemple, wSul, wWash, wScrub, wStA, wStB, w1955, w101, wPlay, wLoud, w1983, wSame, wHomes, T0(16) + 0.3, T0(17) + 0.4].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.2, type: 'thud' }, { t: T0(5) + 1.0, type: 'thud' }, { t: wStB + 0.3, type: 'thud' }, { t: wPlay, type: 'ding' }, { t: wPlay + 0.5, type: 'ding' }, { t: wSame, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // HUD placement: labels ride in front of the camera in the upper frame; Next? sits beside final Gus's head.
  const fwd = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3();
  const placeHud = t => {
    dir.apply(t); camera.updateMatrixWorld(); camera.getWorldDirection(fwd);
    up.setFromMatrixColumn(camera.matrixWorld, 1); right.setFromMatrixColumn(camera.matrixWorld, 0);
    const tanH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanV = tanH * 16 / 9, Dd = 40;
    huds.forEach(h => { if (!h.o.visible) return; h.o.position.copy(camera.position).addScaledVector(fwd, Dd).addScaledVector(up, h.y * Dd * tanV).addScaledVector(right, h.x * Dd * tanH); });
    if (nextB.visible) nextB.position.copy(gusTop.position).add(new THREE.Vector3(0, 2.4, 0)).addScaledVector(right, 1.7);
  };
  return { director: dir, update: t => { updaters.forEach(f => f(t)); placeHud(t); }, sfx };
}
