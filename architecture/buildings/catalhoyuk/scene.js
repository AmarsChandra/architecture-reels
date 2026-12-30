// Catalhoyuk — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The rooftop town sits on its mound at the origin (cells of CELL m, roofs stepping up the mound).
// Separate sets on the plain, shown only in their sentences: building site + naive village at SA,
// cutaway house at SC (section plane z = 0, camera always at z > 0), mound cross-section at SM (same rule).
import { instBoxes, puffs, folk, withFollow, placeHud, brickTexture, plasterTexture, plainTexture,
  CELL, moundH, townCells, cellAt, topAt } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : END + 1);
  scene.fog.near = 500; scene.fog.far = 3400;
  camera.far = 6000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 150, bottom: -150, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const wNine = wAt(/^(nine|9)/i, 0, 3.4);
  const wDoor1 = wAt(/^door/i, 1, 4.6);
  const wStreet2 = wAt(/^street/i, 2, 4.2), wEats = wAt(/^eats/i, 2, 4.8);
  const wPack = wAt(/^pack/i, 3, 1.5), wDoors3 = wAt(/^doors/i, 3, 5.4), wStreets3 = wAt(/^streets/i, 3, 4.6);
  const wRoofs4 = wAt(/^rooftop/i, 4, 0.5);
  const wInside = wAt(/^inside/i, 5, 3.0);
  const wHole = wAt(/^hole/i, 6, 1.8), wLadder = wAt(/^ladder/i, 6, 3.0);
  const wWin = wAt(/^windows/i, 7, 0.7), wSmoke7 = wAt(/^smoke/i, 7, 3.0);
  const wOven = wAt(/^oven/i, 8, 1.0), wSmoke8 = wAt(/^smoke/i, 8, 2.6);
  const wLadder9 = wAt(/^ladder/i, 9, 1.2), wFamily = wAt(/^family/i, 9, 4.0);
  const wKnock = wAt(/^knock/i, 10, 2.6), wRubble = wAt(/^rubble/i, 10, 4.6);
  const wTop = wAt(/^top/i, 11, 2.0), wBase = wAt(/^base/i, 11, 3.6);
  const wThou = wAt(/^thousand/i, 12, 1.6), w20 = wAt(/^(twenty|20)/i, 12, 4.4), w18 = wAt(/^(eighteen|18)/i, 12, 5.8);
  const w8000 = wAt(/^(eight|8)/i, 13, 2.0), w13 = wAt(/^(thirteen|13)/i, 13, 3.6), wSingle = wAt(/^single/i, 13, 5.4);

  // ---------------- materials ----------------
  const brickTex = brickTexture(4); brickTex.repeat.set(3, 3);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 });
  const brickTexS = brickTexture(7); brickTexS.repeat.set(1.5, 1.5);
  const brickMatS = new THREE.MeshStandardMaterial({ map: brickTexS, roughness: 0.95 });
  const roofTex = plasterTexture(9); roofTex.repeat.set(1, 1);
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.95, color: 0xffffff });
  const whiteTex = plasterTexture(5, '#efe6d4', [170, 150, 120]);
  const whiteMat = new THREE.MeshStandardMaterial({ map: whiteTex, roughness: 0.9 });
  const cutMat = kit.mat(0x5e4330, { roughness: 1 });
  const timber = kit.mat(0x8a6238, { roughness: 0.9 });
  const darkMat = kit.mat(0x1d1510, { roughness: 1 });
  const mudMat = kit.mat(0x6e4e33, { roughness: 0.7 });

  // ---------------- ground + horizon ----------------
  const plainTex = plainTexture(3); plainTex.repeat.set(220, 220);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshStandardMaterial({ map: plainTex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground);
  { // the mound under the town
    const g = new THREE.PlaneGeometry(270, 270, 90, 90); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, moundH(p.getX(i), p.getZ(i)) - 0.15);
    g.computeVertexNormals();
    const t = plainTexture(8); t.repeat.set(30, 30);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, color: 0xd8c09a, roughness: 1 })); m.receiveShadow = true; scene.add(m);
  }
  { // far mountains ring (with one big volcano)
    const mr = rng(21), mm = new THREE.MeshStandardMaterial({ color: 0x9c98a6, flatShading: true, roughness: 1 });
    for (let n = 0; n < 44; n++) {
      const a = n / 44 * Math.PI * 2 + mr() * 0.1, d = 2300 + mr() * 600, h = 140 + mr() * 260 + (n === 7 ? 380 : 0);
      const m = new THREE.Mesh(new THREE.ConeGeometry(h * (1.6 + mr()), h, 6 + Math.floor(mr() * 3)), mm); m.position.set(Math.cos(a) * d, h / 2 - 10, Math.sin(a) * d); m.rotation.y = mr() * 3; scene.add(m);
      if (n === 7) { const cap = new THREE.Mesh(new THREE.ConeGeometry(h * 0.55, h * 0.3, 8), kit.mat(0xf4f1ec, { roughness: 1 })); cap.position.set(m.position.x, h - 10 - h * 0.15 + 2, m.position.z); scene.add(cap); }
    }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 30; n++) { const a = cr() * 6.28, d = 1400 + cr() * 900, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 220 + cr() * 260, Math.sin(a) * d); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + cr() * 35, 0), cm); m.position.set((k - 1.5) * 40 + cr() * 10, cr() * 14, cr() * 30); m.scale.y = 0.5; g.add(m); } g.lookAt(0, g.position.y, 0); }
  }
  // reed clumps and scrub scattered on the plain (instanced)
  { const rr = rng(31), L = [];
    for (let n = 0; n < 900; n++) { const a = rr() * 6.28, d = 135 + rr() * 650, x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (Math.abs(x - 400) < 60 && Math.abs(z) < 60) continue; if (Math.abs(x + 400) < 40 && Math.abs(z) < 30) continue; if (Math.abs(x + 400) < 60 && Math.abs(z + 300) < 60) continue;
      L.push({ p: [x, 0.6, z], s: [0.5 + rr(), 1.2 + rr() * 1.4, 0.5 + rr()], ry: rr() * 3, c: [0x7d8a4a, 0x8c8a52, 0x6c7a40][n % 3] }); }
    instBoxes(scene, kit.mat(0xffffff, { roughness: 1 }), L); }

  // =====================================================================
  // SET A: building site (S0) + naive village (S1-S3) at SA
  // =====================================================================
  const SA = 400;
  const setA = new THREE.Group(); setA.position.set(SA, 0, 0); scene.add(setA);
  // drying bricks in rows (z from -40 to -12), with stacked hacks
  const brickList = [], br = rng(5);
  for (let row = 0; row < 30; row++) for (let k = 0; k < 80; k++) {
    const z = -40 + row * 0.95 + (k % 2) * 0.2, x = -34 + k * 0.6 + br() * 0.05;
    if (row % 4 === 3) { if (k % 6 === 0) for (let h = 0; h < 6; h++) brickList.push({ p: [x + 0.3, 0.09 + h * 0.17, z], s: [0.55, 0.15, 0.32], ry: (h % 2) * 1.57, c: [0xb88d5e, 0xa87e52, 0xc49a68][h % 3] }); continue; }
    brickList.push({ p: [x, 0.08, z], s: [0.5, 0.15, 0.3], ry: br() * 0.08, c: [0xb88d5e, 0x9e7448, 0xc49a68, 0x8e6a44][Math.floor(br() * 4)] });
  }
  instBoxes(setA, kit.mat(0xffffff, { roughness: 0.95 }), brickList);
  // mud pits, straw piles, moulds
  for (const [x, z] of [[-20, -8], [6, -6]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(4, 18), mudMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.03, z); setA.add(m); }
  for (const [x, z] of [[-27, -9], [-12, -5], [14, -8]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.6, 7), kit.mat(0xe0c070, { roughness: 1 })); m.position.set(x, 0.8, z); m.castShadow = true; setA.add(m); }
  const siteFolk = [];
  const fr = rng(12);
  for (let n = 0; n < 34; n++) { const f = folk(kit, setA, [0x8a6a48, 0xb59a6a, 0x6e5a40, 0xa0704a][n % 4], n); const lane = n % 2 ? -40 + Math.floor(fr() * 7) * 3.8 + 3.3 : -11 + fr() * 6;
    f.userData.lane = lane; f.userData.x0 = -34 + fr() * 50; f.userData.v = (fr() > 0.5 ? 1 : -1) * (1 + fr()); siteFolk.push(f); }
  // brick carried by each site worker
  siteFolk.forEach(f => kit.box(f.userData.body, [0.5, 0.15, 0.3], 0xb88d5e, [0.32, 1.0, 0]));
  // a wall course growing at the site edge (hook detail)
  const hookWall = [];
  for (let c = 0; c < 10; c++) for (let k = 0; k < 26; k++) hookWall.push({ p: [-30 + k * 0.6 + (c % 2) * 0.3, 0.09 + c * 0.17, -43.5], s: [0.56, 0.15, 0.35], c: [0xb88d5e, 0xa87e52, 0xc49a68][(k + c) % 3] });
  const hookWallM = instBoxes(setA, kit.mat(0xffffff, { roughness: 0.95 }), hookWall);

  // naive village: 3 rows x 5 houses with streets, doors facing the streets
  const vill = [];
  const VZ = [8, 20, 32], VX = [-16, -8, 0, 8, 16];
  const mkHouse = (parent, w = 5.4, h = 3.0, d = 5.4) => {
    const g = new THREE.Group(); parent.add(g);
    kit.box(g, [w, h, d], 0, [0, 0, 0], { material: brickMatS });
    kit.box(g, [w + 0.05, 0.3, d + 0.05], 0, [0, h, 0], { material: roofMat });
    return g;
  };
  VZ.forEach((z, r) => VX.forEach((x, c) => {
    const g = mkHouse(setA); g.position.set(x, 0, z);
    const door = kit.box(g, [1.0, 1.9, 0.1], 0, [0, 0, 2.72], { material: darkMat });
    const frame = kit.box(g, [1.3, 2.15, 0.06], 0x8a6238, [0, 0, 2.7]);
    vill.push({ g, x, z, r, c, door, frame, k: r * 5 + c });
  }));
  // squeezers: houses that push into the streets (S2)
  const squeeze = [];
  [[-12, 14, -1], [4, 14, 1], [12, 26, 1], [-4, 26, -1], [-16, 26, 1], [16, 14, -1]].forEach(([x, z, s], n) => {
    const g = mkHouse(setA, 4.6, 3.0, 4.2); g.visible = false; squeeze.push({ g, x, z, s, n });
  });
  // street strips (glow red in S2)
  const streetMat = kit.mat(0xd9b48a, { unique: true, roughness: 1, emissive: 0xff2a10, emissiveIntensity: 0 });
  const streets = [14, 26].map(z => { const m = kit.box(setA, [44, 0.05, 6.4], 0, [0, 0, z], { material: streetMat }); m.receiveShadow = true; return m; });
  const villFolk = [];
  for (let n = 0; n < 10; n++) { const f = folk(kit, setA, [0x8a6a48, 0xb59a6a, 0x6e5a40, 0xa0704a][n % 4], n + 30); f.userData.z = n % 2 ? 14 : 26; f.userData.x0 = -20 + n * 4.2; f.userData.v = n % 3 ? 1.2 : -1.2; villFolk.push(f); }
  // packed honeycomb targets for S3: 21 houses into a 5 x 5 grid (minus corners), cells 5.5 m
  const packed = [...vill.map(v => ({ g: v.g, from: [v.x, v.z] })), ...squeeze.map(q => ({ g: q.g, from: [q.x, q.z], sq: true }))];
  const slots = []; for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (!((r === 0 || r === 4) && (c === 0 || c === 4))) slots.push([-11 + c * 5.5, 9 + r * 5.5]);
  packed.forEach((p, n) => { let best = 0, bd = 1e9; slots.forEach((s, k) => { const d = Math.hypot(s[0] - p.from[0], s[1] - p.from[1]); if (d < bd && !s.used) { bd = d; best = k; } }); slots[best].used = true; p.to = slots[best]; });
  const sqTarget = q => [q.x, q.z];

  // =====================================================================
  // TOWN on the mound (origin)
  // =====================================================================
  const GI = 3, GJ = 8, EI = -3, EJ = 9, PI5 = -6, PJ5 = 6;
  const ov = {};
  ov[GI + ',' + GJ] = { ladder: false, open: false, clutter: 0.1 };
  ov[(GI + 1) + ',' + GJ] = { open: false, clutter: 0.1 };
  ov[GI + ',' + (GJ + 1)] = { open: false, clutter: 0.1 };
  ov[(GI - 1) + ',' + GJ] = { open: false, clutter: 0.1, ladder: false };
  ov[EI + ',' + EJ] = { open: false, clutter: 0.1, ladder: false };
  ov[EI + ',' + (EJ + 1)] = { open: false, clutter: 0.1, ladder: false };
  ov[(EI - 1) + ',' + EJ] = { open: false, clutter: 0.1 };
  ov[(EI + 1) + ',' + EJ] = { open: false, clutter: 0.1, ladder: false };
  const cells0 = townCells(ov);
  { const g = cells0.get(GI + ',' + GJ), e = cells0.get((GI + 1) + ',' + GJ); e.roof = g.roof + 1.8; const s = cells0.get(GI + ',' + (GJ + 1)); s.roof = Math.min(s.roof, g.roof); const w = cells0.get((GI - 1) + ',' + GJ); w.roof = g.roof;
    const E = cells0.get(EI + ',' + EJ), Es = cells0.get(EI + ',' + (EJ + 1)); Es.roof = Math.min(Es.roof, E.roof); cells0.get((EI + 1) + ',' + EJ).roof = E.roof; }
  const cells = cells0;
  const town = new THREE.Group(); scene.add(town);
  const wallL = [], roofL = [], hatchL = [], rimL = [], ladL = [], rungL = [], clutL = [], matL = [];
  const cr = rng(77);
  for (const c of cells.values()) {
    if (c.open) { clutL.push({ p: [c.x, moundH(c.x, c.z) + 0.2, c.z], s: [3.5, 0.4, 3.5], c: 0x8a7050 }); continue; }
    const bot = moundH(c.x, c.z) - 3.5, h = c.roof - bot;
    wallL.push({ p: [c.x, bot + h / 2, c.z], s: [CELL - 0.12, h, CELL - 0.12] });
    roofL.push({ p: [c.x, c.roof + 0.1, c.z], s: [CELL - 0.02, 0.22, CELL - 0.02], c: [0xffffff, 0xf2e8d8, 0xe8dcc6, 0xfff4e4][Math.floor(cr() * 4)] });
    const hx = c.x + c.hx, hz = c.z + c.hz;
    rimL.push({ p: [hx, c.roof + 0.25, hz], s: [1.4, 0.14, 1.4], c: 0x9a7a54 });
    hatchL.push({ p: [hx, c.roof + 0.33, hz], s: [1.0, 0.04, 1.0] });
    if (c.ladder) { const ry = c.hx > 0 ? 0 : Math.PI / 2;
      for (const s of [-0.28, 0.28]) ladL.push({ p: [hx + (ry ? 0 : s), c.roof + 0.9, hz + (ry ? s : 0) - 0.25], s: [0.09, 1.9, 0.09], rx: 0.25 });
      for (let k = 0; k < 3; k++) rungL.push({ p: [hx, c.roof + 0.55 + k * 0.45, hz - 0.12 - k * 0.11], s: [ry ? 0.06 : 0.62, 0.06, ry ? 0.62 : 0.06], ry }); }
    // roof clutter: baskets, firewood, drying mats, pots
    if (c.clutter > 0.55) { const ox = c.x - c.hx, oz = c.z - c.hz, k = Math.floor(c.clutter * 100) % 4;
      if (k === 0) clutL.push({ p: [ox, c.roof + 0.55, oz], s: [1.6, 0.7, 0.8], c: 0x8a6238, ry: 0.4 });
      if (k === 1) { matL.push({ p: [ox, c.roof + 0.24, oz], s: [2.2, 0.05, 1.6], c: [0xd9a441, 0xb5552e, 0x7c9a3a][Math.floor(c.clutter * 1000) % 3] }); }
      if (k === 2) for (let q = 0; q < 3; q++) clutL.push({ p: [ox + q * 0.6 - 0.6, c.roof + 0.45, oz], s: [0.45, 0.5, 0.45], c: [0xc9a46c, 0xa06a3c, 0xd6b47c][q] });
      if (k === 3) { clutL.push({ p: [ox, c.roof + 0.9, oz], s: [0.12, 1.4, 0.12], c: 0x6b4a2a }); clutL.push({ p: [ox + 1.2, c.roof + 0.9, oz], s: [0.12, 1.4, 0.12], c: 0x6b4a2a }); clutL.push({ p: [ox + 0.6, c.roof + 1.5, oz], s: [1.4, 0.08, 0.1], c: 0x6b4a2a });
        matL.push({ p: [ox + 0.6, c.roof + 1.2, oz], s: [1.1, 0.55, 0.04], c: [0xe8d6a0, 0xb5552e, 0x5a7a9a][Math.floor(c.clutter * 1000) % 3] }); }
    }
  }
  instBoxes(town, brickMat, wallL);
  instBoxes(town, roofMat, roofL);
  instBoxes(town, kit.mat(0xffffff, { roughness: 0.95 }), rimL);
  instBoxes(town, darkMat, hatchL, false);
  instBoxes(town, timber, ladL); instBoxes(town, timber, rungL);
  instBoxes(town, kit.mat(0xffffff, { roughness: 0.95 }), clutL);
  instBoxes(town, kit.mat(0xffffff, { roughness: 0.95 }), matL);
  const tTop = (x, z, r = 1) => topAt(cells, x, z, r);
  // smoke from a share of hatches
  const smokeHatches = [...cells.values()].filter(c => !c.open && (c.clutter * 7919) % 1 < 0.16 && !(c.i === GI && c.j === GJ) && !(c.i === EI && c.j === EJ));
  const SMN = Math.min(smokeHatches.length * 4, 600);
  const townSmoke = puffs(town, SMN, 0xdcd6cc, { geo: new THREE.IcosahedronGeometry(0.5, 1), opacity: 0.55 });
  // rooftop walkers: walk along rings, height follows the roofs
  const walkers = [];
  for (let n = 0; n < 70; n++) { const f = folk(kit, town, [0x8a6a48, 0xb59a6a, 0x6e5a40, 0xa0704a, 0x7a5a6a, 0xc0a070][n % 6], n + 50, { skin: [0xc98d62, 0xb07a52, 0xd8a070][n % 3] });
    const r = [36, 40, 44, 52, 28, 60, 47][n % 7] + (n % 3) * 0.7, a0 = (n * 2.399) % 6.28; f.userData.r = r; f.userData.a0 = a0; f.userData.v = (n % 2 ? 1 : -1) * (1.1 + (n % 4) * 0.12) / r; walkers.push(f); }
  // carried baskets on some walkers
  walkers.forEach((f, n) => { if (n % 3 === 0) kit.box(f.userData.body, [0.4, 0.35, 0.4], 0xc9a46c, [0, 1.85, 0]); });

  // S5 person stopped at a roof edge, looking around
  const P5c = cells.get(PI5 + ',' + PJ5) || [...cells.values()].find(c => !c.open && Math.hypot(c.x, c.z) > 30 && Math.hypot(c.x, c.z) < 40);
  const p5 = folk(kit, town, 0xb5552e, 3, { hair: 0x2a1a10 });
  const P5 = new THREE.Vector3(P5c.x + 1.8, P5c.roof + 0.21, P5c.z + 2.2);

  // ---------------- Gus gag cell G ----------------
  const G = cells.get(GI + ',' + GJ), GE = cells.get((GI + 1) + ',' + GJ);
  const GH = new THREE.Vector3(G.x + G.hx, G.roof + 0.21, G.z + G.hz);
  const mkLadder = (parent, L = 3.8) => { const g = new THREE.Group(); parent.add(g);
    for (const s of [-0.3, 0.3]) kit.box(g, [0.1, L, 0.1], 0, [s, 0, 0], { material: timber });
    for (let k = 0; k < 7; k++) kit.box(g, [0.66, 0.07, 0.07], 0, [0, 0.35 + k * L / 7.5, 0], { material: timber });
    return g; };
  const gLadder = mkLadder(town);
  const gus = kit.pigeon(town, 0.62); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const fam = [0, 1, 2].map(k => { const f = folk(kit, town, [0x8a6a48, 0xa0704a, 0xb59a6a][k], 90 + k, { hair: [0x2a1a10, 0x5a3a20, 0x3a2a1a][k] }); f.scale.setScalar(k === 2 ? 0.7 : 1); f.visible = false; return f; });
  const bubView = kit.bubble(scene, 'Nice view!', [0, 0, 0], 1.0); bubView.visible = false;
  const bubOops = kit.bubble(scene, 'Oops.', [0, 0, 0], 1.15); bubOops.visible = false;
  const famQ = kit.label(scene, '!?', [0, 0, 0], 0.8, { color: '#ffd84a' }); famQ.visible = false;

  // ---------------- ending Gus at cell E ----------------
  const E = cells.get(EI + ',' + EJ);
  const eLadder = mkLadder(town); eLadder.position.set(E.x + E.hx, E.roof + 0.21 - 1.6, E.z + E.hz); eLadder.rotation.x = -0.22;
  const ehx = E.x + E.hx, ehz = E.z + E.hz;
  { const rim = kit.box(town, [1.4, 0.14, 1.4], 0x9a7a54, [ehx, E.roof + 0.18, ehz]); kit.box(town, [1.0, 0.04, 1.0], 0, [ehx, E.roof + 0.31, ehz], { material: darkMat }); }
  const gusF = kit.pigeon(town, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  const EP = new THREE.Vector3(E.x - E.hx * 0.6, E.roof + 0.21, E.z - E.hz * 0.2 + 0.9);
  // pots + basket beside the ending spot (foreground detail)
  [[-0.9, 0.5, 0xc9a46c, 0.5], [-1.4, -0.3, 0xa06a3c, 0.4], [1.6, -0.8, 0xd6b47c, 0.55]].forEach(([dx, dz, c, s]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.6, s * 0.45, s * 1.1, 9), kit.mat(c)); m.position.set(EP.x + dx, E.roof + 0.21 + s * 0.55, EP.z + dz); m.castShadow = true; town.add(m); });

  // =====================================================================
  // SET C: cutaway house (S6-S8, S10-S11) at SC; section plane z = 0
  // =====================================================================
  const SCx = -400;
  const CY = 3.6;
  const setC = new THREE.Group(); setC.position.set(SCx, CY, 0); scene.add(setC);
  const HW = 5.6, WT = 0.4, HH = 3.2;
  // floor slab + earth under the section
  { const SL = [0x9e7a52, 0x7e5e40, 0xa8845a, 0x8a6a48]; for (let k = 0; k < 4; k++) { const y0 = -CY + k * CY / 4;
      kit.box(setC, [60, CY / 4, 34], 0, [0, y0, -17], { material: kit.mat(SL[k], { roughness: 1 }) });
      kit.box(setC, [60, 0.08, 0.06], 0, [0, y0 + 0.02, 0.03], { material: whiteMat });
      for (let x = -28 + k * 1.3; x < 28; x += 5.6) kit.box(setC, [0.45, CY / 4 - 0.1, 0.08], 0, [x, y0 + 0.05, 0.04], { material: kit.mat(0x5a3e28) }); } }
  const secHouse = (x0, parent, cut = true, h = HH, y0 = 0) => {   // walls of one house (x0 centre), interior z in [-5.2, 0]
    const g = new THREE.Group(); parent.add(g); g.position.set(x0, y0, 0);
    const parts = { walls: [], caps: [], roof: [] };
    parts.walls.push(kit.box(g, [WT, h, 5.6], 0, [-HW / 2 + WT / 2, 0, -2.8], { material: brickMatS }));
    parts.walls.push(kit.box(g, [WT, h, 5.6], 0, [HW / 2 - WT / 2, 0, -2.8], { material: brickMatS }));
    parts.walls.push(kit.box(g, [HW, h, WT], 0, [0, 0, -5.6 + WT / 2], { material: brickMatS }));
    for (const x of [-HW / 2 + WT / 2, HW / 2 - WT / 2]) parts.caps.push(kit.box(g, [WT + 0.02, h, 0.04], 0, [x, 0, 0.0], { material: cutMat }));
    // inner plaster
    parts.walls.push(kit.box(g, [0.04, h - 0.05, 5.2], 0, [-HW / 2 + WT + 0.02, 0, -2.6], { material: whiteMat }));
    parts.walls.push(kit.box(g, [0.04, h - 0.05, 5.2], 0, [HW / 2 - WT - 0.02, 0, -2.6], { material: whiteMat }));
    parts.walls.push(kit.box(g, [HW - 2 * WT, h - 0.05, 0.04], 0, [0, 0, -5.6 + WT + 0.02], { material: whiteMat }));
    return { g, parts };
  };
  const roofWithHole = (parent, y, hx0, hx1, hz0, hz1) => { // slab over x[-2.8,2.8], z[-5.6,0] with a hole
    const g = new THREE.Group(); parent.add(g); g.position.y = y;
    const A = [[-2.8, hx0, -5.6, 0], [hx1, 2.8, -5.6, 0], [hx0, hx1, -5.6, hz0], [hx0, hx1, hz1, 0]];
    for (const [x0, x1, z0, z1] of A) { kit.box(g, [x1 - x0, 0.32, z1 - z0], 0, [(x0 + x1) / 2, 0, (z0 + z1) / 2], { material: roofMat }); }
    kit.box(g, [5.62, 0.32, 0.04], 0, [0, 0, 0.0], { material: cutMat });
    // rim around hole
    for (const [w, d, x, z] of [[hx1 - hx0 + 0.3, 0.15, (hx0 + hx1) / 2, hz0 - 0.07], [hx1 - hx0 + 0.3, 0.15, (hx0 + hx1) / 2, hz1 + 0.07], [0.15, hz1 - hz0, hx0 - 0.07, (hz0 + hz1) / 2], [0.15, hz1 - hz0, hx1 + 0.07, (hz0 + hz1) / 2]]) kit.box(g, [w, 0.14, d], 0x9a7a54, [x, 0.32, z]);
    return g;
  };
  const HX0 = 0.6, HX1 = 1.6, HZ0 = -2.3, HZ1 = -1.3;
  const mid = secHouse(0, setC);
  const midRoof = roofWithHole(setC, HH, HX0, HX1, HZ0, HZ1);
  const hatchLid = kit.box(setC, [1.1, 0.12, 1.1], 0, [1.1, HH + 0.38, -1.8], { material: timber });
  const neigh = [-HW, HW].map((x, k) => { const h = secHouse(x, setC); const r = roofWithHole(setC, HH, -1.6, -0.6, -2.3, -1.3); r.position.x = x;
    // simple fixtures in neighbours
    kit.box(h.g, [1.6, 0.3, 2.2], 0, [k ? 1.0 : -1.0, 0, -3.8], { material: whiteMat });
    kit.box(h.g, [0.7, 0.8, 0.7], 0xc9a46c, [k ? -1.5 : 1.5, 0, -4.6]);
    const l = mkLadder(h.g, 4.4); l.position.set(-1.1, 2.1, -1.2); l.rotation.x = -0.28;
    return { h, r }; });
  // back rows and side neighbours (full blocks, stepped)
  const backL = [];
  for (let i = -4; i <= 4; i++) for (let j = 1; j <= 4; j++) { const hh = 3.5 + ((i * 7 + j * 3) % 3) * 0.9 + j * 0.6; backL.push({ p: [i * HW, hh / 2, -5.6 - (j - 0.5) * HW - 0.05], s: [HW - 0.1, hh, HW - 0.1] }); }
  for (const i of [-4, -3, -2, 2, 3, 4]) { const hh = 3.5 + (Math.abs(i) % 2) * 0.9; backL.push({ p: [i * HW, hh / 2, -2.8], s: [HW - 0.1, hh, 5.6] }); }
  instBoxes(setC, brickMatS, backL);
  instBoxes(setC, roofMat, backL.map(b => ({ p: [b.p[0], b.s[1] + 0.12, b.p[2]], s: [b.s[0] + 0.05, 0.24, b.s[2] + 0.05] })));
  // interior of the middle house
  kit.box(setC, [HW - 2 * WT, 0.05, 5.2], 0, [0, 0, -2.6], { material: whiteMat });
  const plat = [kit.box(setC, [1.7, 0.32, 2.6], 0, [-1.5, 0, -3.7], { material: whiteMat }), kit.box(setC, [1.6, 0.22, 1.8], 0, [-1.5, 0, -1.0], { material: whiteMat })];
  const bins = [[-0.2, -4.85, 0xd6b47c], [0.6, -4.85, 0xc9a46c], [-0.2, -4.2, 0xb88d5e]].map(([x, z, c]) => kit.box(setC, [0.7, 0.9, 0.55], c, [x, 0, z]));
  const pots = [[-1.8, -2.4, 0.3], [-1.3, -2.2, 0.25], [2.0, -4.6, 0.32]].map(([x, z, s]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.7, s * 0.5, s * 1.4, 9), kit.mat(0xa06a3c)); m.position.set(x, 0.32 + s * 0.7, z); m.castShadow = true; setC.add(m); return m; });
  const cLadder = mkLadder(setC, 5.2); const CL_TOP = new THREE.Vector3(1.1, HH + 1.6, -2.0), CL_BOT = new THREE.Vector3(1.1, 0, -0.45);
  { const d = CL_TOP.clone().sub(CL_BOT); cLadder.position.copy(CL_BOT).addScaledVector(d, 0.5); cLadder.rotation.x = -Math.atan2(-d.z, d.y); cLadder.userData.len = d.length(); }
  const cLadderP0 = cLadder.position.clone();
  // hearth fire (S7) and oven (S8+)
  const fire = new THREE.Group(); setC.add(fire); fire.position.set(-0.3, 0.05, -2.6);
  const flames = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.ConeGeometry(0.18 - k * 0.04, 0.6, 6), kit.mat(0xff8a2b, { unique: true, emissive: 0xff5a10, emissiveIntensity: 1.4 })); m.position.set((k - 1) * 0.15, 0.3, 0); fire.add(m); return m; });
  for (let k = 0; k < 5; k++) { const s = kit.box(fire, [0.5, 0.08, 0.08], 0x5a3a20, [0, 0.02, 0]); s.rotation.y = k * 0.63; }
  const oven = new THREE.Group(); setC.add(oven); oven.position.set(1.1, 0.05, -3.0);
  { const d = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xc9a07a)); d.scale.y = 1.05; d.castShadow = true; oven.add(d);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12, 0, Math.PI), kit.mat(0xff7a2a, { unique: true, emissive: 0xff5010, emissiveIntensity: 1.6 })); mouth.position.set(0, 0.02, 0.69); oven.add(mouth); oven.userData.mouth = mouth; }
  const haze = new THREE.Mesh(new THREE.BoxGeometry(HW - 2 * WT - 0.1, 1, 5.1), new THREE.MeshStandardMaterial({ color: 0x8c8c8c, transparent: true, opacity: 0.6, depthWrite: false, roughness: 1 }));
  haze.position.set(0, 0, -2.6); setC.add(haze); haze.visible = false;
  const roomSmoke = puffs(setC, 60, 0xa8a6a2, { geo: new THREE.IcosahedronGeometry(0.5, 1), opacity: 0.7 });
  const cFolk = folk(kit, setC, 0xb5552e, 5, { hair: 0x2a1a10 });
  const cFolk2 = folk(kit, setC, 0x6e5a40, 8); // in a neighbour
  const cFolk3 = folk(kit, setC, 0xa0704a, 11);
  const roofFolk = [0, 1, 2, 3].map(k => folk(kit, setC, [0x8a6a48, 0xb59a6a, 0x7a5a6a, 0xc0a070][k], 60 + k));
  // S10-11: knock down + fill + rebuild
  const KH = 1.2;   // stump height
  const upper = new THREE.Group(); setC.add(upper);   // upper walls of the middle house (the original walls are cut to KH)
  mid.parts.walls.concat(mid.parts.caps).forEach(m => { const h = m.geometry.parameters.height; if (h < 2) return; // split each wall into lower + upper
    const geo = m.geometry.parameters, up = new THREE.Mesh(new THREE.BoxGeometry(geo.width, h - KH, geo.depth), m.material); up.castShadow = up.receiveShadow = true;
    up.position.set(m.position.x, KH + (h - KH) / 2, m.position.z); upper.add(up);
    m.userData.full = h; m.userData.lo = KH; });
  const setLow = k => mid.parts.walls.concat(mid.parts.caps).forEach(m => { if (!m.userData.full) return; const h = k ? m.userData.lo : m.userData.full; m.scale.y = h / m.userData.full; m.position.y = h / 2; });
  setLow(false); upper.visible = false;
  const rubL = [], rr2 = rng(17);
  for (let n = 0; n < 420; n++) { const y = (n / 420) * (KH - 0.1) + 0.1; rubL.push({ p: [(rr2() - 0.5) * 4.6, y, -0.2 - rr2() * 5.0], s: [0.3 + rr2() * 0.5, 0.2 + rr2() * 0.3, 0.3 + rr2() * 0.5], ry: rr2() * 3, rx: rr2() * 0.4, c: [0x9e7448, 0xb88d5e, 0x8a6a48, 0xc8a57a][n % 4] }); }
  const rubble = instBoxes(setC, kit.mat(0xffffff, { roughness: 1 }), rubL); rubble.count = 0;
  const rubFace = kit.box(setC, [HW - 2 * WT, KH, 0.05], 0, [0, 0, 0.0], { material: kit.mat(0x8a6a48, { roughness: 1 }) }); rubFace.visible = false;
  const fallBits = puffs(setC, 50, 0xa07a50, { geo: new THREE.BoxGeometry(0.5, 0.35, 0.5) });
  const dust = puffs(setC, 40, 0xcbb490, { opacity: 0.6 });
  // new house on top
  const nh = secHouse(0, setC, true, HH, KH); nh.g.visible = false;
  const nhRoof = roofWithHole(setC, KH + HH, HX0, HX1, HZ0, HZ1); nhRoof.visible = false;
  const nhFloor = kit.box(nh.g, [HW - 2 * WT, 0.06, 5.2], 0, [0, 0, -2.6], { material: whiteMat });
  const nhLadder = mkLadder(setC, 4.8); nhLadder.visible = false;
  const nhFolk = folk(kit, setC, 0x7a5a6a, 21);

  // =====================================================================
  // SET M: mound cross-section (S12) at SM; section plane z = 0
  // =====================================================================
  const SMx = -400, SMz = -300;
  const setM = new THREE.Group(); setM.position.set(SMx, 0, SMz); scene.add(setM);
  const NL = 18, LH = 20 / NL;
  const halfW = y => 24 * Math.sqrt(Math.max(0.05, 1 - y / 24));
  const layers = [];
  const cLo = new THREE.Color(0x5e4430), cHi = new THREE.Color(0xc9a57a);
  for (let k = 0; k < NL; k++) {
    const g = new THREE.Group(); setM.add(g); const y0 = k * LH, hw = halfW(y0 + LH);
    const lr = rng(100 + k), lc = cLo.clone().lerp(cHi, k / (NL - 1));
    kit.box(g, [2 * hw, LH, 40], 0, [0, y0, -20], { material: kit.mat(lc.getHex(), { roughness: 1 }) });
    // section face: rooms (rubble fill) between wall stumps, plaster floor line under each room
    const off = ((k * 2.3) % 5.6) - 2.8;
    for (let x = -hw + off; x < hw; x += 5.6) {
      const x0 = Math.max(-hw + 0.2, x), x1 = Math.min(hw - 0.2, x + 5.6); if (x1 - x0 < 1) continue;
      const fill = lc.clone().offsetHSL(0, -0.04, (k % 2 ? 0.12 : 0.02) + (lr() - 0.5) * 0.06);
      kit.box(g, [x1 - x0 - 0.6, LH - 0.2, 0.08], 0, [(x0 + x1) / 2, y0 + 0.12, 0.05], { material: kit.mat(fill.getHex(), { roughness: 1 }) });
      kit.box(g, [x1 - x0 - 0.6, 0.1, 0.12], 0, [(x0 + x1) / 2, y0 + 0.08, 0.07], { material: whiteMat });
      if (x > -hw) kit.box(g, [0.45, LH - 0.25, 0.14], 0, [x0, y0 + 0.12, 0.07], { material: kit.mat(0x4a3220) });
    }
    g.userData = { y0 }; g.visible = false; layers.push(g);
  }
  // living houses on top of the stack
  const topG = new THREE.Group(); setM.add(topG); topG.visible = false;
  { const hw = halfW(20); const L = [];
    for (let x = -hw + 2.8; x < hw - 2; x += 5.6) for (let z = -2.8; z > -38; z -= 5.6) { const h = 3 + ((Math.round(x) + Math.round(z)) % 2 ? 0.9 : 0); L.push({ p: [x, 20 + h / 2, z], s: [5.5, h, 5.5] }); }
    instBoxes(topG, brickMatS, L); instBoxes(topG, roofMat, L.map(b => ({ p: [b.p[0], b.p[1] + b.s[1] / 2 + 0.1, b.p[2]], s: [5.55, 0.2, 5.55] })));
    instBoxes(topG, darkMat, L.map((b, n) => ({ p: [b.p[0] + (n % 2 ? 1.2 : -1.2), b.p[1] + b.s[1] / 2 + 0.22, b.p[2] + 1.2], s: [1, 0.04, 1] })), false); }
  const topFolk = [0, 1, 2].map(k => folk(kit, topG, [0x8a6a48, 0xb5552e, 0xc0a070][k], 70 + k));
  topFolk.forEach((f, k) => f.position.set(-6 + k * 5, 23.22 - (k % 2 ? 0 : 0.9) + (k === 1 ? 0.9 : 0), -1.5));
  // dimension rod 20 m on the right
  const dimMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 });
  const dimX = 26;
  const dim20 = kit.rod(setM, [dimX, 0, 3], [dimX, 20, 3], 0.35, 0, { material: dimMat }); dim20.visible = false;
  const dimEnds = [0, 20].map(y => { const m = kit.box(setM, [2.4, 0.35, 0.35], 0, [dimX, y - 0.17, 3], { material: dimMat }); m.visible = false; return m; });
  const mFolk = folk(kit, setM, 0x8a6a48, 77); mFolk.position.set(4, 0, 3); mFolk.rotation.y = -Math.PI / 2 - 0.4;

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('9,000 YEARS AGO', wNine - 0.1, T0(1), 0.95, 0.1);
  hud('STREETS', wDoor1 - 1.2, T0(2), 0.95, 0.12);
  hud('WASTED SPACE', wEats - 0.1, T0(3), 0.95, 0.1, { color: '#ff7a5c' });
  hud('NO STREETS', wStreets3 - 0.1, T0(4), 0.95, 0.12, { color: '#ffd84a' });
  hud('ROOFTOP STREETS', wRoofs4 - 0.1, T0(5), 0.95, 0.09);
  hud('LADDER', wLadder - 0.1, T0(7), 0.95, 0.12);
  hud('NO WINDOWS', wWin - 0.1, T0(8), 0.95, 0.11, { color: '#ff7a5c' });
  hud('OVEN', wOven - 0.1, T0(9), 0.95, 0.13, { color: '#ffd84a' });
  hud('FILL IT IN', wRubble - 0.3, T0(11), 0.95, 0.11);
  hud('BUILT ON TOP', wTop - 0.1, T0(12), 0.95, 0.1, { color: '#ffd84a' });
  hud('1,000+ YEARS', wThou - 0.1, w20 - 0.15, 0.95, 0.1);
  hud('20 m', w20 - 0.1, w18 - 0.15, 0.95, 0.17);
  hud('18 LAYERS', w18 - 0.1, T0(13), 0.95, 0.11, { color: '#ffd84a' });
  hud('8,000 PEOPLE', w8000 - 0.1, w13 - 0.15, 0.95, 0.1);
  hud('13 HECTARES', w13 - 0.1, T0(14), 0.95, 0.1, { color: '#ffd84a' });
  hud('ÇATALHÖYÜK', T0(14) + 0.3, T0(15), 1.25, 0.1);
  hud('Konya plain, Türkiye', T0(14) + 0.9, T0(15), 0.88, 0.065);
  const redX = kit.label(scene, 'X', [0, 0, 0], 4, { color: '#ff3b30' }); redX.visible = false;
  const qMark = kit.label(scene, '?', [0, 0, 0], 1.2, { color: '#ffd84a' }); qMark.visible = false;

  // =====================================================================
  // animation
  // =====================================================================
  let dir = null;
  const tmpV = new THREE.Vector3();
  on(t => {
    const si = S.findIndex((s, i) => t >= s.t0 && (!S[i + 1] || t < S[i + 1].t0));
    setA.visible = t < T0(4);
    town.visible = (t >= T0(4) && t < T0(6)) || (t >= T0(9) && t < T0(10)) || t >= T0(13);
    setC.visible = (t >= T0(6) && t < T0(9)) || (t >= T0(10) && t < T0(12));
    setM.visible = t >= T0(12) && t < T0(13);
    setGolden(prog(t, T0(13) + 0.2, 2.5));
    // sun follows the active set
    const tgt = setA.visible ? [SA, 0, 10] : setC.visible ? [SCx, CY, -3] : setM.visible ? [SMx, 8, SMz] : t < T0(13) ? (t >= T0(9) ? [G.x, G.roof, G.z] : [0, 12, 30]) : [0, 10, 20];
    const gk = prog(t, T0(13) + 0.2, 2.5);
    sun.target.position.set(...tgt); sun.position.set(tgt[0] + 120 + 100 * gk, tgt[1] + 200 - 110 * gk, tgt[2] + 140);
    const big = !setC.visible && !setA.visible && t >= T0(13);
    const ext = big ? 150 : setM.visible ? 80 : 60;
    if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext }); sun.shadow.camera.updateProjectionMatrix(); }

    // ---------- SET A ----------
    if (setA.visible) {
      siteFolk.forEach((f, n) => { const span = 50, x = -34 + (((f.userData.x0 + 34 + f.userData.v * t) % span) + span) % span; f.position.set(x, 0, f.userData.lane); f.rotation.y = f.userData.v > 0 ? 0 : Math.PI; f.userData.walk(t, true, 8); f.visible = t < T0(1); });
      hookWallM.count = Math.floor(hookWall.length * (0.35 + 0.65 * prog(t, 0, T0(1), ease.linear)));
      // naive houses pop up S1
      vill.forEach(v => { const ta = T0(1) + 0.2 + v.k * 0.17; const k = t < ta ? 0 : prog(t, ta, 0.5, ease.back); v.g.scale.set(1, Math.max(0.001, k), 1); v.g.visible = t >= ta;
        const dk = t < T0(3) ? 1 : 1 - prog(t, wDoors3 - 0.2, 0.5); v.door.scale.setScalar(Math.max(0.001, dk) * (1 + 0.25 * Math.max(0, Math.sin((t - wDoor1) * 10)) * (t > wDoor1 && t < wDoor1 + 1 ? 1 : 0))); v.frame.scale.copy(v.door.scale); v.door.visible = v.frame.visible = dk > 0.01; });
      streetMat.emissiveIntensity = t >= wStreet2 - 0.2 && t < T0(3) ? 0.35 + 0.35 * Math.sin((t - wStreet2) * 9) : 0;
      streets.forEach(s => (s.visible = t < T0(3) + 1.6));
      // squeezers slide into the streets
      squeeze.forEach(q => { const ta = T0(2) + 0.4 + q.n * 0.45; q.g.visible = t >= ta; if (!q.g.visible) return; const k = prog(t, ta, 0.8, ease.out); q.g.position.set(q.x + q.s * 30 * (1 - k), 0, q.z); });
      // S3: pack
      if (t >= T0(3)) packed.forEach((p, n) => { const k = prog(t, wPack - 0.1 + (n % 7) * 0.06, 1.6, ease.inOut); const fx = p.sq ? p.from[0] : p.from[0], fz = p.from[1];
        p.g.position.set(lerp(fx, p.to[0], k), 0, lerp(fz, p.to[1], k)); p.g.scale.set(lerp(1, p.sq ? 5.42 / 4.6 : 5.42 / 5.4, k), 1, lerp(1, p.sq ? 5.42 / 4.2 : 5.42 / 5.4, k)); });
      villFolk.forEach((f, n) => { f.visible = t >= T0(1) + 1 && t < T0(3) + 1.0; const x = -22 + (((f.userData.x0 + 22 + f.userData.v * t) % 44) + 44) % 44; f.position.set(x, 0, f.userData.z + (n % 2 ? 1 : -1)); f.rotation.y = f.userData.v > 0 ? 0 : Math.PI; f.userData.walk(t, true, 7);
        if (t >= T0(2) + 0.4) { const k = prog(t, T0(2) + 0.6 + n * 0.1, 0.6); f.position.y = 0; f.rotation.y += k * Math.PI; } });
    }
    // ---------- TOWN ----------
    if (town.visible) {
      let k = 0;
      townSmoke.userData.update(t, (i, tt) => { const c = smokeHatches[Math.floor(i / 4) % smokeHatches.length]; if (!c) return null; const ph = ((tt * 0.35 + (i % 4) * 0.25 + c.clutter * 3) % 1);
        return [c.x + c.hx + Math.sin(ph * 5 + i) * 0.3 + ph * 1.8, c.roof + 0.5 + ph * 5, c.z + c.hz + ph * 0.9, (0.25 + ph * 0.8) * (1 - ph * ph)]; });
      walkers.forEach((f, n) => { const a = f.userData.a0 + f.userData.v * t, x = Math.cos(a) * f.userData.r, z = Math.sin(a) * f.userData.r, c = cellAt(cells, x, z);
        const near = c && !c.open && Math.hypot(x - c.x - c.hx, z - c.z - c.hz) > 1.1;
        f.visible = !!near; if (!near) return; f.position.set(x, c.roof + 0.21, z); f.rotation.y = -a + (f.userData.v > 0 ? -Math.PI / 2 : Math.PI / 2) + Math.PI / 2 * 0; f.rotation.y = Math.atan2(-(f.userData.v > 0 ? Math.cos(a) : -Math.cos(a)), (f.userData.v > 0 ? -Math.sin(a) : Math.sin(a)));
        f.userData.walk(t, true, 7); });
      // S5 person at a roof edge
      p5.visible = t >= T0(5) && t < T0(6);
      if (p5.visible) { p5.position.copy(P5); p5.rotation.y = 0.6 * Math.sin((t - T0(5)) * 2.2) - 0.8; p5.userData.walk(t, false); p5.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * 0.5 * prog(t, wInside - 0.4, 0.4))); }
      qMark.visible = false;
      if (t >= wInside - 0.3 && t < T0(6)) { qMark.position.set(P5.x, P5.y + 2.4 + Math.sin(t * 6) * 0.08, P5.z); pop(qMark, t, wInside - 0.3); }

      // S9 gag
      const g0 = T0(9), gOn = t >= g0 && t < T0(10);
      gus.visible = gOn; fam.forEach(f => (f.visible = false));
      // ladder state
      const lOut = prog(t, g0 + 0.5, 1.2, ease.inOut), lMove = prog(t, g0 + 1.7, 0.8, ease.inOut);
      { const baseY = G.roof + 0.21, L = 3.8;
        const inHatch = new THREE.Vector3(GH.x, baseY - 1.9 + 1.5, GH.z);               // centre when sitting in the hatch (top pokes 1.5 m above)
        const pulled = new THREE.Vector3(GH.x, baseY + L / 2 + 0.6, GH.z);
        const leanBot = new THREE.Vector3(G.x + CELL / 2 - 1.3, baseY, GH.z), leanTop = new THREE.Vector3(G.x + CELL / 2 - 0.05, GE.roof + 0.6, GH.z);
        const lean = leanBot.clone().add(leanTop).multiplyScalar(0.5), ang = Math.atan2(leanTop.x - leanBot.x, leanTop.y - leanBot.y);
        const useLean = t >= g0 && t < T0(10);
        const pA = inHatch.clone().lerp(pulled, lOut), pB = pA.clone().lerp(lean, lMove);
        gLadder.position.copy(useLean ? pB : inHatch); gLadder.rotation.order = 'ZYX'; gLadder.rotation.set(0, Math.PI / 2, useLean ? -ang * lMove : 0);
        gLadder.userData.top = new THREE.Vector3(0, L / 2, 0);
        if (gOn) {
          gus.userData.flap(t, false); gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
          const lt = gLadder.localToWorld(new THREE.Vector3(0, 1.7, 0));
          const hop = prog(t, g0 + 2.6, 0.6, ease.inOut);
          if (t < g0 + 0.5) { gus.position.set(GH.x - 0.9, baseY, GH.z + 0.3); gus.rotation.set(0, 0.2, Math.max(0, Math.sin((t - g0) * 12)) * 0.3); }
          else if (t < g0 + 2.6) { // tugging: walking backward holding the top rung (flutter while lifting)
            gus.position.set(lt.x - 0.75, Math.max(baseY, lt.y - 1.05), lt.z); gus.rotation.set(0, 0, -0.15);
            if (t < g0 + 1.7) { gusWings.forEach(w => w.scale.set(1, 1, 1)); gus.userData.flap(t, true); } }
          else { const top = leanTop.clone().add(new THREE.Vector3(-0.25, 0.25, 0)); const from = new THREE.Vector3(lt.x - 0.75, Math.max(baseY, lt.y - 1.05), lt.z);
            gus.position.lerpVectors(from, top, hop); gus.position.y += Math.sin(hop * Math.PI) * 1.2; gus.rotation.set(0, t > wFamily + 0.4 ? -2.4 : -0.6, 0);
            if (hop < 0.98) { gusWings.forEach(w => w.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else gus.position.y += Math.abs(Math.sin(t * 4)) * 0.03; }
        }
        // family peeks from the hatch
        if (gOn && t >= wFamily - 0.3) fam.forEach((f, k) => { f.visible = true; const r = prog(t, wFamily - 0.3 + k * 0.2, 0.4, ease.back);
          f.position.set(GH.x + (k - 1) * 0.3, baseY - 1.75 + 0.75 * r + (k === 2 ? 0.45 : 0), GH.z + (k - 1) * 0.12); f.rotation.y = -Math.PI / 2 + (k - 1) * 0.35; f.userData.walk(t, false);
          f.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * (2.4 + 0.4 * Math.sin(t * 10 + k)))); });
      }
      bubView.visible = bubOops.visible = famQ.visible = false;
      if (gOn) { camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        if (t >= g0 + 3.0 && t < wFamily + 0.4) { bubView.position.copy(gus.position).addScaledVector(crt, 0.4).add(new THREE.Vector3(0, 1.0, 0)); pop(bubView, t, g0 + 3.0); }
        if (t >= wFamily + 0.5) { bubOops.position.copy(gus.position).addScaledVector(crt, 0.4).add(new THREE.Vector3(0, 1.0, 0)); pop(bubOops, t, wFamily + 0.5); }
        if (t >= wFamily) { famQ.position.set(GH.x, G.roof + 1.55, GH.z); pop(famQ, t, wFamily); } }

      // ending Gus at E, turned ~64 deg from the camera
      gusF.visible = t >= T0(15) - 0.05;
      if (gusF.visible) {
        const k = prog(t, T0(15) - 0.05, 0.45, ease.out);
        gusF.position.set(EP.x, EP.y + lerp(1.6, 0, k), EP.z);
        const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
        gusF.rotation.set(0, face - 1.12, 0);
        if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
        else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
        { const b = Math.max(0, Math.sin(t * 7)) * 0.12; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
      }
    }
    // ---------- SET C ----------
    if (setC.visible) {
      const s6 = T0(6);
      // hatch lid slides off at "hole"
      const lid = prog(t, wHole - 0.2, 0.6, ease.inOut); hatchLid.position.set(1.1 - 1.6 * lid, HH + 0.38 + 0.25 * Math.sin(lid * Math.PI), -1.8);
      hatchLid.visible = t < T0(10);
      // ladder drops through the hole
      const ld = t < T0(7) ? prog(t, wLadder - 0.6, 0.7, ease.out) : 1;
      cLadder.position.copy(cLadderP0).add(new THREE.Vector3(0, 4 * (1 - ld), -0.9 * (1 - ld))); cLadder.visible = t >= wLadder - 0.6 && t < wKnock + 0.2;
      // person climbs down, walks to the fire/oven
      cFolk.visible = t < wKnock;
      { const dn = prog(t, wLadder + 0.4, 1.6, ease.inOut); const top = new THREE.Vector3(1.1, HH + 0.4, -1.95 + 0.4), bot = new THREE.Vector3(1.1, 0.05, -0.1);
        if (t < wLadder + 0.4) { cFolk.position.set(1.1 - 3.5 * (1 - prog(t, s6, wLadder + 0.4 - s6, ease.out)), HH + 0.37, -1.1); cFolk.rotation.y = 0; cFolk.userData.walk(t, true, 7); }
        else if (t < T0(7)) { cFolk.position.lerpVectors(top, bot, dn); cFolk.rotation.y = Math.PI / 2; cFolk.userData.walk(t, dn < 1, 9); if (dn >= 1) { cFolk.rotation.y = Math.PI / 2 + 1.5 * prog(t, wLadder + 2.0, 0.5); } }
        else if (t < T0(8)) { cFolk.position.set(0.5, 0.05, -2.2); cFolk.rotation.y = Math.PI * 0.9; cFolk.userData.walk(t, false); cFolk.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * (1.2 + 0.5 * Math.sin(t * 9)))); }
        else if (t < T0(9)) { cFolk.position.set(0.1, 0.05, -2.4); cFolk.rotation.y = 0.2; cFolk.userData.walk(t, false); cFolk.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * 0.3)); }
        else { cFolk.position.set(-0.8, 0.37, -3.6); cFolk.rotation.y = 0.5; cFolk.userData.walk(t, false); } }
      cFolk2.position.set(-HW - 0.6, 0.32, -3.6); cFolk2.rotation.y = 0.9; cFolk2.userData.walk(t, false); cFolk2.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * (0.3 + 0.2 * Math.sin(t * 3))));
      cFolk3.position.set(HW + 0.2, 0.05, -2.6 + Math.sin(t * 0.8) * 1.2); cFolk3.rotation.y = Math.cos(t * 0.8) > 0 ? -Math.PI / 2 : Math.PI / 2; cFolk3.userData.walk(t, true, 7);
      roofFolk.forEach((f, k) => { const x = -14 + ((k * 7 + t * 1.2 * (k % 2 ? 1 : -1)) % 28 + 28) % 28; f.position.set(x, (Math.abs(x) < 8 ? HH + 0.33 : 3.5 + 0.9 * (Math.abs(Math.round(x / HW)) % 2)) + 0.0, -8.4 - k * 0.6); f.rotation.y = k % 2 ? 0 : Math.PI; f.userData.walk(t, true, 7);
        f.visible = !(Math.abs(x) < 8.4); });
      // S7: hearth fire + haze filling from the ceiling
      fire.visible = t >= T0(7) && t < T0(8) + 1.2; flames.forEach((f, k) => { f.scale.set(1, 0.7 + 0.4 * Math.abs(Math.sin(t * 13 + k * 2)), 1); });
      if (t >= T0(8)) fire.scale.setScalar(Math.max(0.001, 1 - prog(t, T0(8) + 0.2, 0.8)));
      else fire.scale.setScalar(1);
      const hz = t < T0(8) ? prog(t, T0(7) + 0.2, T0(8) - T0(7) - 0.2, ease.out) : 1 - prog(t, wSmoke8 - 0.3, 1.4);
      haze.visible = hz > 0.01 && t < T0(9); haze.scale.y = Math.max(0.01, hz * (HH - 0.1)); haze.position.y = HH - haze.scale.y / 2;
      oven.visible = t >= wOven - 0.15 && t < wRubble + 0.6; pop(oven, t, wOven - 0.15, 0.45); oven.userData.mouth.material.emissiveIntensity = 1.2 + 0.5 * Math.sin(t * 11);
      roomSmoke.userData.update(t, (i, tt) => {
        if (tt >= T0(7) && tt < T0(8)) { if (i >= 30) return null; const ph = ((tt * 0.4 + i / 30) % 1); return [-0.3 + Math.sin(i * 2.1 + tt) * (0.3 + ph * 1.8), 0.6 + ph * (HH - 0.9), -2.6 + Math.cos(i * 1.3 + tt) * (0.3 + ph * 1.6), 0.25 + ph * 0.45]; }
        if (tt >= wOven && tt < T0(9)) { const ph = ((tt * 0.55 + i / 60) % 1); const y = 1.0 + ph * 8; const zz = y < HH ? -3.0 + (y - 1.0) / (HH - 1.0) * 1.2 : -1.8;
          return [1.1 + Math.sin(i * 1.7 + tt * 2) * 0.15 * (1 + ph * 4) + Math.max(0, y - HH) * 0.25, y, zz + Math.max(0, y - HH) * 0.1, (0.16 + ph * 0.6) * (1 - ph * ph * 0.8)]; }
        return null; });
      // S10 knock down + fill
      const kd = prog(t, wKnock - 0.15, 0.6, ease.in);
      const down = t >= wKnock - 0.15;
      setLow(down); upper.visible = false; midRoof.visible = !down || t >= T0(12);
      if (down && t < T0(12)) midRoof.visible = false;
      plat.forEach(p => (p.visible = t < wRubble + 0.4)); bins.forEach(b => (b.visible = t < wRubble + 0.7)); pots.forEach(p => (p.visible = t < wRubble + 0.3));
      fallBits.userData.update(t, (i, tt) => { if (tt < wKnock - 0.15 || tt > wKnock + 1.1 || tt >= T0(11)) return null; const u = clamp((tt - wKnock + 0.15) / 1.0); const side = i % 3, a = (i * 0.618) % 1;
        const x0 = side === 0 ? -2.6 : side === 1 ? 2.6 : (a - 0.5) * 5, z0 = side === 2 ? -5.4 : -a * 5.4; const yy = 1.6 + (i % 5) * 0.35 + 0 - 9 * u * u;
        return [x0 * (1 - 0.4 * u), Math.max(0.3, yy), z0 * (1 - 0.2 * u) - 0.2, 0.9]; });
      dust.userData.update(t, (i, tt) => { if (tt < wKnock || tt > wKnock + 2.2 || tt >= T0(11)) return null; const u = (tt - wKnock) / 2.2; return [Math.sin(i * 2.3) * (1 + u * 3), 0.5 + u * 3 + (i % 4) * 0.3, -2.6 + Math.cos(i * 1.7) * (1 + u * 2), (0.5 + u) * (1 - u) * 1.6]; });
      rubble.count = t < T0(10) ? 0 : Math.floor(rubL.length * prog(t, wRubble - 0.6, 1.4, ease.out));
      rubFace.visible = rubble.count > rubL.length * 0.98; rubFace.position.y = 0;
      // S11 new house rises on the stumps
      const nk = prog(t, T0(11) + 0.1, 1.5, ease.out);
      nh.g.visible = t >= T0(11); nh.g.scale.y = Math.max(0.01, nk); nh.g.position.y = KH;
      nhRoof.visible = t >= T0(11) + 1.4; nhRoof.position.y = KH + HH + 3 * (1 - prog(t, T0(11) + 1.4, 0.5, ease.out));
      nhLadder.visible = t >= T0(11) + 1.9; if (nhLadder.visible) { const lk = prog(t, T0(11) + 1.9, 0.6, ease.out); nhLadder.position.set(1.1, KH + 2.1 + 2 * (1 - lk), -1.2); nhLadder.rotation.x = -0.28; }
      nhFolk.visible = t >= T0(11) + 2.2; if (nhFolk.visible) { const wk = prog(t, T0(11) + 2.2, 1.3, ease.linear); nhFolk.position.set(-2.0 + 2.6 * wk, KH + HH + 0.33, -1.0); nhFolk.rotation.y = 0; nhFolk.userData.walk(t, wk < 1, 7); }
    }
    // ---------- SET M ----------
    if (setM.visible) {
      layers.forEach((g, k) => { const ta = T0(12) + 0.15 + k * 0.26; g.visible = t >= ta; if (!g.visible) return; const d = prog(t, ta, 0.3, ease.in); g.position.y = 3 * (1 - d); });
      topG.visible = t >= T0(12) + 0.15 + NL * 0.26; topG.position.y = 3 * (1 - prog(t, T0(12) + 0.15 + NL * 0.26, 0.3, ease.in));
      topFolk.forEach((f, k) => f.userData.walk(t, false));
      const dk = prog(t, w20 - 0.15, 0.6, ease.out); dim20.visible = t >= w20 - 0.15; if (dim20.visible) kit.growRod(dim20, dk); dimEnds.forEach((e, k) => (e.visible = t >= w20 - 0.15 + k * 0.5));
      mFolk.userData.walk(t, false);
    }

    if (dir) dir.apply(t);
    // red X over the street (S2)
    redX.visible = false;
    if (t >= wEats + 0.1 && t < T0(3)) { placeHud(camera, redX, 0, -0.95, 0.28, prog(t, wEats + 0.1, 0.3, ease.back)); }
    bubNext.visible = false;
    if (t >= T0(15) + 0.35) { camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(crt, 0.75).add(new THREE.Vector3(0, 0.75, 0)); kit.popScale(bubNext, prog(t, T0(15) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera
  // =====================================================================
  dir = withFollow(new Director(camera));
  // S0 hook: fast low skim along the drying-brick rows, workers crossing
  dir.follow(0, (t, u) => { const x = SA - 34 + 42 * (0.55 * ease.out(u) + 0.45 * u), z = -31.5 + 1.0 * Math.sin(u * 3);
    return { pos: [x, 0.95 + 0.7 * u, z], look: [x + 7, 0.1, z - 2.5 - 2 * u] }; });
  dir.add({ t0: T0(1), from: { pos: [SA - 28, 11, 46], look: [SA - 2, 0, 20] }, to: { pos: [SA + 4, 8, 44], look: [SA + 2, 1, 20] }, push: 0.1, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [SA + 30, 7, 20], look: [SA + 4, 1.5, 20] }, to: { pos: [SA + 24, 9, 29], look: [SA - 4, 1.0, 20] }, push: 0.08, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [SA + 20, 8, 42], look: [SA, 0.5, 20] }, to: { pos: [SA + 14, 21, 50], look: [SA, 0, 20] }, push: 0.05, drift: 0.25 });
  // S4 rooftop skim along a ring
  const R4 = 42;
  const ringY = (() => { let m = 0; for (let a = 0.6; a < 2.2; a += 0.01) m = Math.max(m, tTop(Math.cos(a) * R4, Math.sin(a) * R4, 2.2)); return m; })();
  dir.follow(T0(4), (t, u) => { const a = 0.75 + 1.1 * u; return { pos: [Math.cos(a) * R4, ringY + 1.3, Math.sin(a) * R4], look: [Math.cos(a + 0.35) * (R4 - 4), ringY - 1.4, Math.sin(a + 0.35) * (R4 - 4)] }; });
  // S5 orbit the person at the roof edge
  { const y5 = Math.max(tTop(P5.x, P5.z, 4), P5.y + 1.5);
    dir.add({ t0: T0(5), orbit: { center: [P5.x, P5.y + 1.0, P5.z], radius: 6.5, radius2: 5.2, height: y5 - P5.y + 1.2, height2: y5 - P5.y + 0.6, a0: 0.6, a1: 1.4, lookY: 0.3 }, push: 0, drift: 0 }); }
  // S6-S8 cutaway
  dir.add({ t0: T0(6), from: { pos: [SCx + 7, 6.5 + CY, 13], look: [SCx + 0.8, 2.0 + CY, -2] }, to: { pos: [SCx + 3.2, 3.8 + CY, 7.6], look: [SCx + 0.6, 1.4 + CY, -2] }, push: 0, drift: 0.2 })
    .add({ t0: T0(7), from: { pos: [SCx - 5, 2.6 + CY, 8.5], look: [SCx - 0.3, 1.2 + CY, -2.6] }, to: { pos: [SCx - 1.5, 2.4 + CY, 5.2], look: [SCx, 1.3 + CY, -2.6] }, push: 0, drift: 0.15 })
    .add({ t0: T0(8), from: { pos: [SCx + 4.2, 1.8 + CY, 6.2], look: [SCx + 1.1, 1.0 + CY, -2.4] }, to: { pos: [SCx + 3.8, 6.8 + CY, 7.4], look: [SCx + 1.1, 4.6 + CY, -2.0] }, push: 0, drift: 0.2 });
  // S9 gag at cell G (camera on the outer, lower side)
  { const cy = Math.max(tTop(G.x - 1, G.z + 7.5, 1.5), tTop(G.x + 1, G.z + 6, 1.5), G.roof + 1.2) + 0.9;
    dir.add({ t0: T0(9), from: { pos: [G.x - 1.2, cy + 0.2, G.z + 6.4], look: [G.x + 0.9, G.roof + 0.9, G.z + 0.2] }, to: { pos: [G.x + 0.9, cy + 0.4, G.z + 5.2], look: [G.x + 1.5, G.roof + 1.3, G.z + 0.2] }, push: 0, drift: 0.12 }); }
  // S10-S11 cutaway again
  dir.add({ t0: T0(10), from: { pos: [SCx + 9, 5.5 + CY, 14], look: [SCx, 0.6 + CY, -2.6] }, to: { pos: [SCx + 4.5, 4.2 + CY, 9.5], look: [SCx, 0.8 + CY, -2.6] }, push: 0, drift: 0.2 })
    .add({ t0: T0(11), from: { pos: [SCx - 7, 3.2 + CY, 11.5], look: [SCx, 2.2 + CY, -2.6] }, to: { pos: [SCx - 4, 8.5 + CY, 11], look: [SCx, 4.0 + CY, -2.6] }, push: 0, drift: 0.15 });
  // S12 mound section: crane up with the stack
  dir.follow(T0(12), (t, u) => { const k = ease.inOut(u); return { pos: [SMx + 20 - 12 * u, 4 + 16 * k, SMz + 52 - 8 * u], look: [SMx + 2, 4 + 12 * k, SMz] }; });
  // S13 golden sweep over the rooftops
  dir.add({ t0: T0(13), from: { pos: [-70, 34, 118], look: [-10, 14, 20] }, to: { pos: [55, 38, 112], look: [5, 16, 10] }, push: 0.12, drift: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 6, 0], radius: 200, radius2: 175, height: 70, height2: 58, a0: -0.25, a1: 0.15, lookY: 12 }, push: 0, drift: 0 });
  // S15 ending: slide alongside Gus at constant distance (outer side)
  const EYc = EP.y;
  dir.follow(T0(15), (t, u) => { const a = lerp(0.55, -0.25, u), r = lerp(5.6, 5.3, u), fl = 0.2 * (1 - Math.cos((t - T0(15)) * 4.4)) / 2;
    return { pos: [EP.x + Math.sin(a) * r, EYc + 1.25 + fl, EP.z + Math.cos(a) * r], look: [EP.x, EYc + 2.05 + fl, EP.z] }; });
  dir.punch([wNine, wEats, wStreets3, wRoofs4, wInside, wLadder, wOven, wFamily + 0.5, wKnock, wTop, w20, w18, w8000, w13, T0(14) + 0.3].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  for (let k = 0; k < NL; k += 3) sfx.push({ t: T0(12) + 0.45 + k * 0.26, type: 'thud' });
  sfx.push({ t: wEats + 0.1, type: 'thud' }, { t: wKnock, type: 'thud' }, { t: wHole, type: 'pop' }, { t: wOven, type: 'ding' }, { t: T0(9) + 3.0, type: 'pop' }, { t: wFamily + 0.5, type: 'pop' }, { t: T0(15) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity ----------------
  {
    const bad = [];
    for (let t = 0; t < END; t += 0.1) {
      dir.apply(t); const c = camera.position; let why = '';
      if (t < T0(4)) { const lx = c.x - SA, lz = c.z; if (c.y < 0.6) why = 'ground';
        for (const v of vill) if (Math.abs(lx - v.x) < 3.5 && Math.abs(lz - v.z) < 3.5 && c.y < 3.6) why = 'house'; }
      else if (t < T0(6) || (t >= T0(9) && t < T0(10)) || t >= T0(13)) { if (c.y < tTop(c.x, c.z, 1.0) + 0.5) why = 'town'; }
      else if (t < T0(12)) { if (c.z < 0.5) why = 'section'; }
      else if (t < T0(13)) { if (c.z - SMz < 1) why = 'mound-section'; }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('catalhoyuk: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(15) + 0.6, T0(15) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27 * 1.0; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`catalhoyuk ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
