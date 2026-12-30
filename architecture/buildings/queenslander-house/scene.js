// Queenslander house — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. One stylised street: road along x (z 15.5..23.5); hero lot at the origin on the north side, house front faces +z (the street).
// Hero house: core 10 x 8 (x, z), wraparound verandah to x = +-7.2 and z = 6.2, floor on stumps (lift = stump height, 2.8 classic).
import { instBoxes, puffs, folk, withFollow, placeHud, wbox, boardTex, vjTex, corrTex, fretTex, signTex, grassTex, roadTex, hipRoofGeo } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0;
  const T1 = i => (S[i + 1] ? S[i + 1].t0 : END + 1);
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < T1(i) ? w.s : T0(i) + d; };
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < T1(b);
  scene.fog.near = 300; scene.fog.far = 1500;
  camera.near = 0.1; camera.far = 3000; camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const wHeat = wAt(/^heat/i, 0, 2.0), wTerm0 = wAt(/^termite/i, 0, 4.0);
  const wForties = wAt(/^forties|^1840/i, 1, 1.0), wCottage = wAt(/^cottage/i, 1, 2.8);
  const wHot = wAt(/^hot/i, 2, 1.2), wMud = wAt(/^mud/i, 2, 3.0);
  const wLift = wAt(/^lift/i, 3, 1.0), wTwo = wAt(/^two|^2/i, 3, 3.4);
  const wBreeze = wAt(/^breez/i, 4, 0.1), wFlood = wAt(/^flood/i, 4, 2.6);
  const wTerm5 = wAt(/^termite/i, 5, 0.8), wTubes = wAt(/^tube/i, 5, 3.6);
  const wCap = wAt(/^cap/i, 6, 1.8), wSight = wAt(/^sight/i, 6, 3.8);
  const wNail = wAt(/^nail/i, 7, 1.0), wSign7 = wAt(/^sign/i, 7, 2.4);
  const wSign8 = wAt(/^sign/i, 8, 1.5), wAbove = wAt(/^above/i, 8, 2.4);
  const wBakes = wAt(/^bake/i, 9, 1.2), wVer = wAt(/^veranda/i, 9, 3.2);
  const wDown = wAt(/^downpour/i, 10, 0.8), wSteep = wAt(/^steep/i, 10, 2.2), wSheds = wAt(/^shed/i, 10, 3.6);
  const wSingle = wAt(/^single/i, 11, 1.4), wCeil = wAt(/^ceiling/i, 11, 2.9);
  const wFret = wAt(/^fretwork/i, 12, 1.2), wHotAir = wAt(/^hot/i, 12, 2.8), wOut = wAt(/^out/i, 12, 4.4);
  const wLight = wAt(/^light/i, 13, 2.3), wMoved = wAt(/^moved/i, 13, 3.6);
  const wJack = wAt(/^jack/i, 14, 0.4), wTruck = wAt(/^truck/i, 14, 1.4), wDrive = wAt(/^drive/i, 14, 2.4);
  const wHigher = wAt(/^higher/i, 15, 0.9), wRooms = wAt(/^room/i, 15, 2.3);
  const wF1 = wAt(/^forties|^1840/i, 16, 2.0), wStreets = wAt(/^street/i, 16, 4.6);

  // ---------------- materials ----------------
  const mkBoard = (col, seed) => { const t = boardTex(col, seed); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }); };
  const heroBoard = mkBoard('#f6f1e4', 3);
  const vjT = vjTex(); const vjMat = new THREE.MeshStandardMaterial({ map: vjT, roughness: 0.8, side: THREE.DoubleSide });
  const corrRed = (() => { const t = corrTex([178, 62, 48], 9); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }); })();
  const corrSil = (() => { const t = corrTex([200, 206, 210], 11); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }); })();
  const corrGrn = (() => { const t = corrTex([74, 120, 92], 13); return new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, metalness: 0.25, side: THREE.DoubleSide }); })();
  const stumpMat = kit.mat(0x7a5a3a, { roughness: 1 });
  const capMat = kit.mat(0xd8dde2, { metalness: 0.7, roughness: 0.25 });
  const capGlow = kit.mat(0xeef4ff, { metalness: 0.6, roughness: 0.2, emissive: 0xaaccff, emissiveIntensity: 0.6 });
  const trimMat = kit.mat(0xfbf8f0, { roughness: 0.7 });
  const greenTrim = kit.mat(0x2f6a4a, { roughness: 0.7 });
  const deckMat = kit.mat(0xa8784a, { roughness: 0.85 });
  const glassMat = kit.mat(0x2e3e48, { roughness: 0.4 });
  const floorMat = kit.mat(0xb98a58, { roughness: 0.8 });
  const steelMat = kit.mat(0x5a6168, { metalness: 0.5, roughness: 0.5 });
  const jackMat = kit.mat(0xf2b632, { roughness: 0.6 });
  const fretT = fretTex(); const fretMat = new THREE.MeshStandardMaterial({ map: fretT, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  // baluster panel texture (alpha) for verandah rails
  const balT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; for (let k = 0; k < 8; k++) g.fillRect(k * 16 + 5, 0, 6, 64); g.fillRect(0, 0, 128, 8); g.fillRect(0, 56, 128, 8);
    const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const balMat = col => { const t = balT.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, color: col, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }); };

  const solids = [];
  const solid = m => { solids.push(m); return m; };

  // ---------------- ground, street ----------------
  { const gt = grassTex(7); gt.repeat.set(300, 300);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 })); g.rotation.x = -Math.PI / 2; g.receiveShadow = true; scene.add(g); }
  { const rt = roadTex(4); rt.repeat.set(200, 2);
    const r = new THREE.Mesh(new THREE.PlaneGeometry(1600, 8), new THREE.MeshStandardMaterial({ map: rt, roughness: 0.95 })); r.rotation.x = -Math.PI / 2; r.position.set(0, 0.03, 19.5); r.receiveShadow = true; scene.add(r);
    const D = []; for (let x = -800; x < 800; x += 6) D.push({ p: [x, 0.04, 19.5], s: [3, 0.01, 0.18] }); instBoxes(scene, kit.mat(0xf4f0e0), D, false);
    for (const [z, w] of [[13.55, 1.5], [25.45, 1.5]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1600, w), kit.mat(0xd9d4cb)); p.rotation.x = -Math.PI / 2; p.position.set(0, 0.05, z); p.receiveShadow = true; scene.add(p); }
    for (const z of [15.5, 23.5]) kit.box(scene, [1600, 0.15, 0.25], 0xcfc9bd, [0, 0, z]); }
  // picket fences (gap at the hero lot), letterboxes
  { const P = [], Rl = [], fr = rng(3);
    for (const z of [12.5, 26.5]) for (let x = -160; x < 160; x += 0.16) { if (z < 20 && Math.abs(x) < 8) continue; P.push({ p: [x, 0.5, z], s: [0.08, 1.0 + (Math.round(x / 0.16) % 2 ? 0.06 : 0), 0.04] }); }
    for (const z of [12.5, 26.5]) for (const [a, b] of (z < 20 ? [[-160, -8], [8, 160]] : [[-160, 160]])) for (const y of [0.3, 0.8]) Rl.push({ p: [(a + b) / 2, y, z + (z < 20 ? -0.04 : 0.04)], s: [b - a, 0.08, 0.04] });
    instBoxes(scene, kit.mat(0xf8f6f0), P, true); instBoxes(scene, kit.mat(0xf0ece2), Rl, false);
    for (let x = -144; x < 150; x += 24) for (const z of [12.2, 26.8]) { if (z < 20 && Math.abs(x) < 10) continue; const g = new THREE.Group(); g.position.set(x + 5, 0, z); scene.add(g); kit.box(g, [0.1, 1.0, 0.1], 0x6b5236, [0, 0, 0]); kit.box(g, [0.45, 0.32, 0.3], [0xc0392b, 0x2f6a9a, 0xe8c547][Math.floor(fr() * 3)] === 0xc0392b ? 0xb8563a : 0x2f6a9a, [0, 1.0, 0]); } }
  // palms on the nature strips (kept clear of the truck route and the hook path)
  const palmTrunks = [];
  const palm = (x, z, h = 7) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (let k = 0; k < 6; k++) { const m = kit.box(g, [0.36 - k * 0.025, h / 6 + 0.05, 0.36 - k * 0.025], 0x8a7356, [Math.sin(k * 0.5) * 0.08, k * h / 6, 0]); if (k === 0) palmTrunks.push(m); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; const f = kit.box(g, [2.8, 0.06, 0.5], k % 2 ? 0x4f8a3a : 0x5f9a44, [0, 0, 0]); f.position.set(Math.cos(a) * 1.3, h + 0.1, Math.sin(a) * 1.3); f.rotation.set(0, -a, -0.45); }
    return g; };
  for (let x = -146; x < -14; x += 12) { palm(x, 24.1, 6.5 + (x % 5 === 0 ? 1 : 0)); palm(x + 6, 14.9, 7); }
  for (let x = 110; x < 200; x += 12) { palm(x, 24.1, 7); palm(x + 6, 14.9, 7); }
  // jacarandas + mango trees in back yards
  const jac = (x, z, s = 1, col = 0x9b7fd1) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); scene.add(g);
    kit.box(g, [0.4, 3, 0.4], 0x6b5236, [0, 0, 0]); for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 0), kit.mat(col, { roughness: 1 })); m.position.set(Math.cos(k * 1.6) * 1.4, 3.6 + (k % 2) * 0.8, Math.sin(k * 1.6) * 1.4); m.castShadow = true; g.add(m); } return g; };
  { const jr = rng(19); for (let x = -144; x <= 144; x += 24) { jac(x + 9, -11 + jr() * 2, 1 + jr() * 0.3, jr() < 0.5 ? 0x9b7fd1 : 0x5f9a44); jac(x - 8, 50 + jr() * 2, 1 + jr() * 0.3, jr() < 0.5 ? 0x9b7fd1 : 0x6faa55); } }

  // ---------------- Queenslander builder (neighbours + distant) ----------------
  const wallCols = ['#f6f1e4', '#f3e6c4', '#e4eedd', '#f6e1d0', '#e2ecef', '#fbf3d8'];
  const roofMats = [corrRed, corrSil, corrGrn, corrRed, corrSil];
  const neighbourBoards = wallCols.map((c, i) => mkBoard(c, 20 + i));
  const balWhite = balMat(0xffffff);
  const qHouse = (parent, x, z, ry, k, { detail = true, lift = 2.8 } = {}) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g);
    const bm = neighbourBoards[k % neighbourBoards.length], rm = roofMats[k % roofMats.length];
    const w = 9 + (k % 3), d = 8;
    const st = [];
    for (const sx of [-w / 2 - 2, -w / 4, 0, w / 4, w / 2 + 2]) for (const sz of [-d / 2 + 0.2, 0, d / 2 - 0.2, d / 2 + 2.1]) { if (Math.abs(sx) < 0.1 && sz > d / 2) continue; st.push({ p: [sx, lift / 2, sz], s: [0.28, lift, 0.28] }); }
    instBoxes(g, stumpMat, st);
    const body = new THREE.Group(); body.position.y = lift; g.add(body);
    kit.box(body, [w + 4.4, 0.3, d + 2.2], 0, [0, 0, 1.1], { material: deckMat });
    wbox(body, [w, 3.2, d], bm, [0, 0.3, 0], 2);
    for (const sx of [-w / 4, w / 4]) { kit.box(body, [1.3, 1.8, 0.06], 0, [sx, 1.1, d / 2 + 0.01], { material: glassMat }); kit.box(body, [1.7, 0.12, 0.7], 0, [sx, 3.0, d / 2 + 0.35], { material: greenTrim }); }
    kit.box(body, [1.0, 2.2, 0.06], 0, [0, 0.3, d / 2 + 0.01], { material: greenTrim });
    if (detail) {
      const rl = new THREE.Mesh(new THREE.PlaneGeometry(w + 4.2, 0.9), balWhite); rl.material.map.repeat.set((w + 4.2) / 1.0, 1); rl.position.set(0, 0.75, d / 2 + 2.15); g.add(rl); rl.position.y += lift;
      for (const s of [-1, 1]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(d + 2, 0.9), balWhite); sl.rotation.y = Math.PI / 2; sl.position.set(s * (w / 2 + 2.15), lift + 0.75, 1.1); g.add(sl); }
      for (const sx of [-w / 2 - 2, -w / 4, w / 4, w / 2 + 2]) kit.box(body, [0.16, 2.6, 0.16], 0, [sx, 0.3, d / 2 + 2.1], { material: trimMat });
      // front stairs
      for (let i = 0; i < 12; i++) kit.box(g, [1.5, 0.12, 0.3], 0, [0, lift + 0.3 - (i + 1) * (lift + 0.3) / 12.5, d / 2 + 2.3 + i * 0.27], { material: deckMat });
    }
    // verandah roof (skillion) + hip roof
    const vr = new THREE.Mesh(new THREE.BoxGeometry(w + 4.8, 0.06, 2.6), rm); vr.position.set(0, 3.15, d / 2 + 1.2); vr.rotation.x = 0.3; vr.castShadow = true; body.add(vr);
    for (const s of [-1, 1]) { const sv = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, d + 0.2), rm); sv.position.set(s * (w / 2 + 1.2), 3.15, 0); sv.rotation.z = -s * 0.3; sv.castShadow = true; body.add(sv); }
    const roofGeo = hipRoofGeo(w + 0.8, d + 0.8, 3.6); const rf = new THREE.Mesh(roofGeo, rm); rf.position.y = 3.5; rf.castShadow = true; body.add(rf);
    kit.box(body, [0.5, 0.6, 0.5], 0, [0, 3.5 + 3.5, 0], { material: capMat });
    g.userData.box = { x, z, ry, w: w + 4.6, d: d + 4.6, h: lift + 7.2 };
    return g;
  };
  const neighbours = [];
  { let k = 0;
    for (const x of [-120, -96, -72, -48, -24, 24, 48, 72, 96, 120]) neighbours.push(qHouse(scene, x, 0, 0, k++));
    for (const x of [-120, -96, -72, -48, -24, 0, 24, 48, 72, 96, 120]) neighbours.push(qHouse(scene, x, 39, Math.PI, k++)); }
  // hills behind with distant Queenslanders (pop up in S16)
  const distant = [];
  { const hm = new THREE.MeshStandardMaterial({ color: 0x86ac5c, flatShading: true, roughness: 1 }), hr = rng(31);
    for (let n = 0; n < 14; n++) { const x = -330 + n * 52 + hr() * 20, z = -150 - hr() * 120, r = 70 + hr() * 50, h = 22 + hr() * 30;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hm); m.scale.y = h / r; m.position.set(x, 0, z); m.receiveShadow = true; scene.add(m);
      for (let k = 0; k < 5; k++) { const a = hr() * 6.28, rr = r * (0.2 + hr() * 0.55); const px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; const py = h * Math.sqrt(Math.max(0, 1 - (rr / r) ** 2));
        if (hr() < 0.55) { const q = qHouse(scene, px, pz, hr() * 6.28, n + k, { detail: false }); q.position.y = py - 0.5; q.userData.k = distant.length; q.userData.base = 1; distant.push(q); }
        else kit.tree(scene, [px, py - 0.3, pz], 2.5 + hr() * 1.5); } }
    for (let n = 0; n < 10; n++) { const x = -300 + n * 64 + hr() * 20, z = 160 + hr() * 100, r = 80 + hr() * 50, h = 18 + hr() * 25;
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), hm); m.scale.y = h / r; m.position.set(x, 0, z); scene.add(m); }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 22; n++) { const a = cr() * 6.28, dd = 700 + cr() * 500, g = new THREE.Group(); g.position.set(Math.cos(a) * dd, 180 + cr() * 160, Math.sin(a) * dd); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(22 + cr() * 25, 0), cm); m.position.set((k - 1.5) * 30 + cr() * 8, cr() * 10, cr() * 20); m.scale.y = 0.45; g.add(m); } g.lookAt(0, g.position.y, 0); } }
  // extra pop-in street houses for the finale (gaps further out)
  const finaleHouses = [];
  for (const [x, z, ry] of [[-168, 0, 0], [168, 0, 0], [-168, 39, Math.PI], [168, 39, Math.PI], [-192, 0, 0], [192, 0, 0], [-192, 39, Math.PI], [192, 39, Math.PI]]) { const q = qHouse(scene, x, z, ry, finaleHouses.length + 3); finaleHouses.push(q); }
  neighbours.forEach(q => { const b = q.userData.box; const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h - 2.8, b.d), new THREE.MeshBasicMaterial({ visible: false })); m.position.set(b.x, 2.8 + (b.h - 2.8) / 2, b.z + (b.ry ? -1.1 : 1.1)); m.rotation.y = b.ry; scene.add(m); solids.push(m); });

  // =====================================================================
  // HERO HOUSE
  // =====================================================================
  const CW = 10, CD = 8, FL = 0.3, WH = 3.3;           // core size, floor thickness, wall height
  const VX = 7.2, VZ = 6.2;                              // verandah outer edges
  const mover = new THREE.Group(); scene.add(mover);     // body (+ truck while moving)
  const body = new THREE.Group(); mover.add(body);
  solid(kit.box(body, [CW, FL, CD], 0, [0, 0, 0], { material: floorMat }));
  // walls: single skin, 0.08 thick; front wall separate (cutaway)
  const wallT = 0.08;
  const wallSeg = (parent, len, h, holes, mat) => {   // along local x from -len/2..len/2, y 0..h; holes [{a,b,y0,y1}]
    const g = new THREE.Group(); parent.add(g);
    const xs = [-len / 2, ...holes.flatMap(o => [o.a, o.b]), len / 2];
    for (let i = 0; i < xs.length - 1; i += 2) { const a = xs[i], b = xs[i + 1]; if (b - a > 0.01) wbox(g, [b - a, h, wallT], mat, [(a + b) / 2, 0, 0], 2); }
    holes.forEach(o => { const a = o.a, b = o.b; if (o.y0 > 0) wbox(g, [b - a, o.y0, wallT], mat, [(a + b) / 2, 0, 0], 2); if (o.y1 < h) wbox(g, [b - a, h - o.y1, wallT], mat, [(a + b) / 2, o.y1, 0], 2); });
    return g; };
  const winHoles = [{ a: -3.6, b: -2.2, y0: 0.9, y1: 2.5 }, { a: -0.55, b: 0.55, y0: 0, y1: 2.3 }, { a: 2.2, b: 3.6, y0: 0.9, y1: 2.5 }];
  const frontWall = new THREE.Group(); frontWall.position.set(0, FL, CD / 2); body.add(frontWall);
  wallSeg(frontWall, CW, WH, winHoles, heroBoard);
  for (const o of winHoles) { const w = o.b - o.a, cx = (o.a + o.b) / 2;
    if (o.y0 > 0) { kit.box(frontWall, [w, o.y1 - o.y0, 0.03], 0, [cx, o.y0, -0.01], { material: glassMat }); kit.box(frontWall, [w + 0.4, 0.1, 0.8], 0, [cx, o.y1 + 0.2, 0.4], { material: greenTrim }); kit.box(frontWall, [w + 0.2, 0.08, 0.12], 0, [cx, o.y0 - 0.06, 0.06], { material: trimMat }); }
    else kit.box(frontWall, [w, o.y1, 0.04], 0, [cx, 0, -0.02], { material: greenTrim }); }
  const sideWalls = new THREE.Group(); body.add(sideWalls);
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * CW / 2, FL, 0); g.rotation.y = Math.PI / 2; sideWalls.add(g);
    wallSeg(g, CD, WH, [{ a: -2.6, b: -1.2, y0: 0.9, y1: 2.5 }, { a: 1.2, b: 2.6, y0: 0.9, y1: 2.5 }], heroBoard);
    for (const cx of [-1.9, 1.9]) { kit.box(g, [1.4, 1.6, 0.03], 0, [cx, 0.9, 0], { material: glassMat }); kit.box(g, [1.8, 0.1, 0.8], 0, [cx, 2.7, s > 0 ? -0.4 : 0.4], { material: greenTrim }); } }
  { const g = new THREE.Group(); g.position.set(0, FL, -CD / 2); body.add(g); wallSeg(g, CW, WH, [{ a: -3, b: -1.6, y0: 0.9, y1: 2.5 }, { a: 1.6, b: 3, y0: 0.9, y1: 2.5 }], heroBoard); }
  const shell = [frontWall, sideWalls];
  // interior: partitions at x = +-1.3 (VJ single skin, studs and a cross-brace on one face), door + fretwork above
  const interior = new THREE.Group(); body.add(interior);
  const frets = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 1.3, FL, 0); g.rotation.y = Math.PI / 2; interior.add(g);
    // local x runs along world -z (rotated); door centred at local x = -1.2 (world z = +1.2)
    const segs = [[-CD / 2, -1.75], [-0.65, CD / 2]];
    for (const [a, b] of segs) { const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, WH, 0.05), vjMat); m.position.set((a + b) / 2, WH / 2, 0); m.castShadow = m.receiveShadow = true; g.add(m);
      m.geometry = m.geometry.clone(); const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (b - a), uv.getY(i) * WH); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.05), vjMat); top.position.set(-1.2, WH - 0.125, 0); g.add(top);
    const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), fretMat); fr.position.set(-1.2, 2.55 + 0.375, 0); g.add(fr); frets.push(fr);
    kit.box(g, [1.2, 0.08, 0.1], 0, [-1.2, 2.47, 0], { material: deckMat });
    // expressed studs + diagonal brace on the hall face
    for (const x of [-3.4, -2.6, 0.2, 1.4, 2.6, 3.6]) kit.box(g, [0.07, WH, 0.06], 0, [x, 0, s * 0.05], { material: deckMat });
    const br = kit.box(g, [0.07, 3.6, 0.05], 0, [1.6, -0.1, s * 0.06], { material: deckMat }); br.rotation.z = 0.65;
    kit.box(g, [CD, 0.12, 0.06], 0, [0, 1.6, s * 0.06], { material: deckMat }); }
  // furniture
  { kit.box(interior, [2.2, 0.5, 1.6], 0xf2ece0, [-3.3, FL, -1.8]); kit.box(interior, [2.2, 0.9, 0.1], 0x7a5434, [-3.3, FL, -2.65]); kit.box(interior, [1.6, 0.1, 1.0], 0x9a6a3a, [3.2, FL + 0.75, -1.2]);
    for (const [x, z] of [[2.6, -0.4], [3.8, -0.4], [2.6, -2.0], [3.8, -2.0]]) kit.box(interior, [0.4, 0.45, 0.4], 0x7a5434, [x, FL, z]);
    kit.box(interior, [1.6, 0.02, 1.2], 0xc0703a, [0, FL + 0.01, 0.5]); }
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(CW, CD), kit.mat(0xf4efe4, { roughness: 0.9 })); ceiling.rotation.x = Math.PI / 2; ceiling.position.y = FL + WH; body.add(ceiling);
  // roof (hip, corrugated); low pitch until S10
  const roofH = 4.4;
  const roof = new THREE.Mesh(hipRoofGeo(CW + 0.9, CD + 0.9, roofH), corrRed); roof.position.y = FL + WH; roof.castShadow = true; body.add(roof);
  const vent = new THREE.Group(); body.add(vent);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.7, 10), capMat); c.position.y = 0.35; vent.add(c); const h = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.4, 10), capMat); h.position.y = 0.9; vent.add(h); }
  // verandah: decks, posts, rails, skillion roofs
  const ver = { deck: [], posts: [], rails: [], roofs: [] };
  { const balH = balMat(0xffffff);
    const front = kit.box(body, [2 * VX, FL, VZ - CD / 2], 0, [0, 0, (VZ + CD / 2) / 2], { material: deckMat }); ver.deck.push(front);
    for (const s of [-1, 1]) ver.deck.push(kit.box(body, [VX - CW / 2, FL, CD], 0, [s * (VX + CW / 2) / 2, 0, 0], { material: deckMat }));
    const postPts = [[-VX, VZ], [-4.8, VZ], [-2.4, VZ], [2.4, VZ], [4.8, VZ], [VX, VZ], [-VX, 0], [VX, 0], [-VX, -CD / 2], [VX, -CD / 2]];
    for (const [x, z] of postPts) ver.posts.push(kit.box(body, [0.16, WH - 0.4, 0.16], 0, [x, FL, z], { material: trimMat }));
    const railSeg = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0); const m = new THREE.Mesh(new THREE.PlaneGeometry(L, 0.95), balH); m.material.map.repeat.set(L, 1); m.position.set((x0 + x1) / 2, FL + 0.5, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); body.add(m); ver.rails.push(m);
      const tr = kit.box(body, [L, 0.07, 0.12], 0, [(x0 + x1) / 2, FL + 0.95, (z0 + z1) / 2], { material: trimMat }); tr.rotation.y = m.rotation.y; ver.rails.push(tr); };
    railSeg(-VX, VZ, -0.75, VZ); railSeg(0.75, VZ, VX, VZ); for (const s of [-1, 1]) railSeg(s * VX, -CD / 2, s * VX, VZ);
    const vrz = VZ - CD / 2 + 0.6, ang = Math.atan2(0.75, vrz);
    const fr = new THREE.Mesh(new THREE.BoxGeometry(2 * VX + 0.6, 0.05, vrz / Math.cos(ang)), corrSil); fr.material = corrRed; fr.position.set(0, FL + WH - 0.38, CD / 2 + vrz / 2); fr.rotation.x = ang; fr.castShadow = true; body.add(fr); ver.roofs.push(fr);
    for (const s of [-1, 1]) { const sr = new THREE.Mesh(new THREE.BoxGeometry(vrz / Math.cos(ang), 0.05, CD + 0.1), corrRed); sr.position.set(s * (CW / 2 + vrz / 2), FL + WH - 0.38, -0.05); sr.rotation.z = -s * ang; sr.castShadow = true; body.add(sr); ver.roofs.push(sr); }
    kit.box(body, [2 * VX, 0.18, 0.1], 0, [0, FL + WH - 0.75, VZ], { material: trimMat }).userData.ver = true; }
  const verTrim = body.children.filter(c => c.userData.ver);
  // stumps (world group, at the lot); core 15 + verandah 12, ant caps
  const stumpsG = new THREE.Group(); scene.add(stumpsG);
  const stumps = [];
  for (const x of [-4.8, -2.4, 0, 2.4, 4.8]) for (const z of [-3.8, 0, 3.8]) stumps.push({ x, z, ver: false });
  for (const [x, z] of [[-VX + 0.1, -3.8], [-VX + 0.1, 0], [-VX + 0.1, 3.8], [VX - 0.1, -3.8], [VX - 0.1, 0], [VX - 0.1, 3.8], [-VX + 0.1, VZ - 0.1], [-4.8, VZ - 0.1], [-2.4, VZ - 0.1], [2.4, VZ - 0.1], [4.8, VZ - 0.1], [VX - 0.1, VZ - 0.1]]) stumps.push({ x, z, ver: true });
  stumps.forEach(s => { s.m = solid(kit.box(stumpsG, [0.28, 1, 0.28], 0, [s.x, 0, s.z], { material: stumpMat })); s.cap = kit.box(stumpsG, [0.7, 0.05, 0.7], 0, [s.x, 0, s.z], { material: capMat, center: true }); s.steel = kit.box(stumpsG, [0.2, 1, 0.2], 0, [s.x, 0, s.z], { material: steelMat }); });
  const setStumps = (h, { ver = true, caps = 1, steel = false, k = 1 } = {}) => stumps.forEach((s, i) => {
    const vis = h > 0.02 && (ver || !s.ver);
    const kk = typeof k === 'function' ? k(i, s) : k;
    s.m.visible = vis && !steel && kk > 0.01; s.steel.visible = vis && steel && kk > 0.01;
    const hh = Math.max(0.01, h * kk); for (const m of [s.m, s.steel]) { m.scale.y = hh; m.position.y = hh / 2; }
    const ck = typeof caps === 'function' ? caps(i, s) : caps; s.cap.visible = vis && !steel && ck > 0.01 && kk > 0.99; s.cap.scale.setScalar(Math.max(0.01, ck)); s.cap.position.y = h + 0.02; });
  // stairs (to the street side), designed for lift; scaled
  const stairs = new THREE.Group(); scene.add(stairs);
  { for (let i = 0; i < 14; i++) kit.box(stairs, [1.5, 0.08, 0.3], 0, [0, 1 - (i + 1) / 14.5, i / 14], { material: deckMat });
    for (const s of [-1, 1]) { const r = kit.box(stairs, [0.08, 0.08, 1.4], 0, [s * 0.78, 0, 0.5], { material: deckMat, center: true }); r.rotation.x = Math.atan2(1, 1); r.userData.stringer = true; } }
  const setStairs = (lift, vis) => { stairs.visible = vis; const H = lift + FL, run = H * 1.3; stairs.position.set(0, 0, VZ); stairs.scale.set(1, H, run);
    stairs.children.forEach(c => { if (c.userData.stringer) { c.scale.set(1, 1, Math.hypot(H, run) / run / 1.4 * 1.0); c.position.set(c.position.x, 0.5, 0.5); c.rotation.x = Math.atan2(1, 1); } }); };
  // lower storey (S15 built in under)
  const lower = new THREE.Group(); scene.add(lower);
  const lowerMat = mkBoard('#e9e1cf', 40);
  { for (const [w, x, z, ry] of [[CW, 0, CD / 2, 0], [CW, 0, -CD / 2, 0], [CD, -CW / 2, 0, Math.PI / 2], [CD, CW / 2, 0, Math.PI / 2]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; lower.add(g);
      const holes = ry === 0 && z > 0 ? [{ a: -4.2, b: -1.2, y0: 0, y1: 2.6 }, { a: 1.6, b: 3.4, y0: 1.0, y1: 2.4 }] : [{ a: -1, b: 1, y0: 1.0, y1: 2.4 }];
      wallSeg(g, w, 1, holes.map(o => ({ ...o, y0: o.y0 / 4.2, y1: o.y1 / 4.2 })), lowerMat).userData.walls = true;
      for (const o of holes) kit.box(g, [o.b - o.a, (o.y1 - o.y0) / 4.2, 0.03], 0, [(o.a + o.b) / 2, o.y0 / 4.2, 0.03], { material: o.y0 === 0 ? kit.mat(0xd6d0c4) : glassMat }); } }
  // mud puddles (S2), heat shimmer
  const puddles = [];
  for (const [x, z, r] of [[-6.5, 2, 1.6], [5.5, 5, 1.3], [1.5, 6.5, 1.1], [-3, 6, 0.9], [7, -2, 1.2]]) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 18), kit.mat(0x6a4a2a, { roughness: 0.3 })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.06, z); scene.add(m); puddles.push(m); }
  const heatFx = puffs(scene, 40, 0xffa24a, { opacity: 0.35 });
  const dustFx = puffs(scene, 24, 0xc9b08a, { opacity: 0.7 });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(14, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe36a, fog: false })); sunDisc.position.set(70, 110, -160); scene.add(sunDisc);
  const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(24, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffb84a, fog: false, transparent: true, opacity: 0.35, depthWrite: false })); sunHalo.position.copy(sunDisc.position); scene.add(sunHalo);
  // dimension arrow (S3) + ceiling arrow (S11)
  const dimArrow = (parent, col = 0xffd84a) => { const g = new THREE.Group(); parent.add(g); const m = kit.mat(col, { emissive: col, emissiveIntensity: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 8), m); shaft.position.y = 0.5; g.add(shaft);
    for (const [y, r] of [[0.08, Math.PI], [0.92, 0]]) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 10), m); c.position.y = y; c.rotation.z = r; c.userData.tip = true; g.add(c); }
    g.userData.set = h => { g.scale.set(1, Math.max(0.01, h), 1); g.children.forEach(c => { if (c.userData.tip) c.scale.set(1, 1 / Math.max(0.01, h), 1); }); }; return g; };
  const dim = dimArrow(scene); dim.position.set(-8.6, 0, 6.2);
  const dimC = dimArrow(body, 0x9fd0ff); dimC.position.set(-3.6, FL, 1.8);
  // breeze streaks (S4)
  const breeze = []; { const br = rng(55); for (let n = 0; n < 34; n++) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.05, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })); m.userData = { y: 0.3 + br() * 2.2, z: -5 + br() * 12, ph: br() * 30, v: 9 + br() * 4 }; scene.add(m); breeze.push(m); } }
  // flood water (S4)
  const flood = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshStandardMaterial({ color: 0x7a8a78, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.88 })); flood.rotation.x = -Math.PI / 2; scene.add(flood);
  // termites + mud tube (S5-S6) on stump (2.4, 3.8)
  const TS = stumps.find(s => s.x === 2.4 && s.z === 3.8);
  const tube = new THREE.Group(); scene.add(tube);
  const tubeV = kit.box(tube, [0.11, 1, 0.07], 0x8a6038, [0, 0, 0]); const tubeH = kit.box(tube, [0.11, 0.07, 1], 0x8a6038, [0, 0, 0]);
  const termGeo = new THREE.SphereGeometry(0.035, 8, 6); termGeo.scale(1, 1.8, 1);
  const termites = []; for (let n = 0; n < 22; n++) { const m = new THREE.Mesh(termGeo, kit.mat(0xf3e2b8, { roughness: 0.6 })); scene.add(m); termites.push(m); }
  const termHead = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), kit.mat(0x8a4a20));
  termites.forEach(t => { const h = termHead.clone(); h.position.y = 0.06; t.add(h); });
  // Gus gag (S7-S8) at stump (-2.4, 3.8)
  const GS = stumps.find(s => s.x === -2.4 && s.z === 3.8);
  const gus = kit.pigeon(scene, 0.42); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const hammer = new THREE.Group(); gus.add(hammer); hammer.position.set(1.0, 1.15, 0);
  { kit.box(hammer, [0.6, 0.07, 0.07], 0x8a6038, [0.3, 0, 0], { center: true }); kit.box(hammer, [0.14, 0.32, 0.14], 0x555a60, [0.62, 0, 0], { center: true }); }
  const smallSign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.27), new THREE.MeshStandardMaterial({ map: signTex('NO TERMITES', { size: 70 }), roughness: 0.8 })); smallSign.position.set(GS.x, 0.5, GS.z + 0.15); scene.add(smallSign);
  const bigSign = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.46), new THREE.MeshStandardMaterial({ map: signTex('NO PIGEONS', { size: 80, bg: '#ffffff', fg: '#1a1a1a' }), roughness: 0.8 })); bigSign.position.set(GS.x, 1.22, GS.z + 0.155); scene.add(bigSign);
  const owner = folk(kit, scene, 0x2f6a9a, 77, { skin: 0xe0b08a, hair: 0x6a4a2a }); owner.position.set(GS.x + 1.2, 0, GS.z + 0.55); owner.rotation.y = 2.76;
  const ownerHammer = new THREE.Group(); owner.userData.arms[1].add(ownerHammer); ownerHammer.position.set(0.12, -0.7, 0); kit.box(ownerHammer, [0.05, 0.05, 0.4], 0x8a6038, [0, 0, 0.15], { center: true }); kit.box(ownerHammer, [0.12, 0.2, 0.1], 0x555a60, [0, 0, 0.35], { center: true });
  const bubRude = kit.bubble(scene, 'Rude.', [0, 0, 0], 0.32); bubRude.visible = false;
  // rain (S10) + runoff
  const RAIN = 700; const rainM = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.9, 0.025), new THREE.MeshBasicMaterial({ color: 0xcfe4f6, transparent: true, opacity: 0.7 }), RAIN); rainM.frustumCulled = false; scene.add(rainM);
  const rainP = []; { const rr = rng(66); for (let n = 0; n < RAIN; n++) rainP.push([-26 + rr() * 52, rr() * 22, -14 + rr() * 40, rr()]); }
  const runoff = []; for (const [x, z] of [[-6, VZ + 0.45], [-2, VZ + 0.45], [2, VZ + 0.45], [6, VZ + 0.45], [-VX - 0.45, 3], [-VX - 0.45, -1.5], [VX + 0.45, 3], [VX + 0.45, -1.5]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 0.12), new THREE.MeshBasicMaterial({ color: 0xa8d0ee, transparent: true, opacity: 0.6 })); m.position.set(x, 0, z); if (Math.abs(x) > VX) m.rotation.y = Math.PI / 2; body.add(m); runoff.push(m); }
  const _o = new THREE.Object3D();
  // warm air puffs (S12)
  const airFx = puffs(body, 40, 0xff9a4a, { opacity: 0.55, geo: new THREE.IcosahedronGeometry(0.5, 1) });
  // moving gear: jacks, beams, truck (S13-S14)
  const jacks = []; for (const [x, z] of [[-4.8, -3.8], [4.8, -3.8], [-4.8, 3.8], [4.8, 3.8], [-0.6, -3.8], [0.6, 3.8]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); for (let k = 0; k < 6; k++) kit.box(g, [0.9, 0.22, 0.4], 0, [0, k * 0.24, (k % 2) * 0.0], { material: k % 2 ? jackMat : deckMat }).rotation.y = (k % 2) * Math.PI / 2; const ram = kit.box(g, [0.25, 1, 0.25], 0, [0, 1.44, 0], { material: steelMat }); g.userData.ram = ram; jacks.push(g); }
  const beams = []; for (const z of [-2.6, 2.6]) { const b = kit.box(mover, [18, 0.4, 0.35], 0, [0, -0.4, z], { material: steelMat }); beams.push(b); }
  const truck = new THREE.Group(); scene.add(truck);
  { const cab = new THREE.Group(); cab.position.z = 9; truck.add(cab);
    kit.box(cab, [2.5, 2.6, 2.6], 0xe86a3a, [0, 0.8, 0]); kit.box(cab, [2.52, 0.9, 1.0], 0x2d3a46, [0, 2.2, 0.9]); kit.box(cab, [2.6, 0.4, 0.2], 0xd0d0d0, [0, 0.8, 1.35]);
    kit.box(truck, [2.6, 0.35, 15], 0x3a3f47, [0, 0.95, 0.2]); kit.box(truck, [2.4, 0.9, 14], 0x8a6a48, [0, 1.3, 0]);
    for (const z of [-5.8, -4.6, -3.4, 7.8, 10]) for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12), kit.mat(0x222222)); w.rotation.z = Math.PI / 2; w.position.set(s * 1.25, 0.5, z); w.castShadow = true; truck.add(w); } }
  // flags on the load: a plain "wide load" banner (text only)
  const wide = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshStandardMaterial({ map: signTex('WIDE LOAD', { bg: '#ffd84a', fg: '#1a1a1a', border: '#1a1a1a', w: 640, h: 140, size: 90 }), roughness: 0.8, side: THREE.DoubleSide })); wide.position.set(0, 2.2, -7.2); wide.rotation.y = Math.PI; truck.add(wide);

  // ---------------- people + cars ----------------
  const tunics = [0xc0392b, 0x2f6a9a, 0xe8c547, 0x4e8a5a, 0xe0e0e0, 0x9b5fb1, 0xf08a4a];
  const walkers = [];
  for (let k = 0; k < 12; k++) { const f = folk(kit, scene, tunics[k % tunics.length], 300 + k, { skin: [0xe0b08a, 0xa8704a, 0x6a4430][k % 3] }); const south = k % 2 === 0;
    f.userData.z = south ? 25.1 + (k % 4 === 0 ? 0.5 : 0) : 13.3 + (k % 3 === 0 ? 0.5 : 0); f.userData.v = (k % 3 ? 1 : -1) * (1.1 + (k % 4) * 0.15); f.userData.x0 = south ? 2 + k * 6 : (k % 4 === 1 ? -70 + k * 4 : 18 + k * 5); f.userData.span = south ? [0, 80] : (k % 4 === 1 ? [-90, -15] : [15, 90]); walkers.push(f); }
  const under = folk(kit, scene, 0xe8c547, 901, { skin: 0xe0b08a }); // walks under the lifted house in S3
  const fanner = folk(kit, scene, 0xf08a4a, 902, { skin: 0xa8704a }); fanner.position.set(6.5, 0, 9.5); fanner.rotation.y = -2.2;
  const cars = []; for (let k = 0; k < 5; k++) { const c = kit.car(scene, [0, 0, 0], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff][k]); c.userData = { dir: k % 2 ? -1 : 1, ph: k * 61 }; cars.push(c); }

  // ---------------- ending Gus ----------------
  const EP = new THREE.Vector3(-1.75, 0, VZ + 4.3);
  const gusF = kit.pigeon(scene, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  // garden detail near the ending spot
  for (const [x, z, c] of [[-4.5, VZ + 2.0, 0xe85a8a], [-6.0, VZ + 3.2, 0xf2c14e], [3.8, VZ + 2.4, 0xe85a8a], [5.4, VZ + 3.8, 0xffffff]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 0), kit.mat(0x4f8a3a, { roughness: 1 })); b.position.y = 0.55; b.scale.y = 0.75; b.castShadow = true; g.add(b);
    for (let n = 0; n < 6; n++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), kit.mat(c)); f.position.set(Math.cos(n * 1.1) * 0.6, 0.6 + (n % 3) * 0.18, Math.sin(n * 1.1) * 0.6); g.add(f); } }
  { const path = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 6), kit.mat(0xd9cdb4)); path.rotation.x = -Math.PI / 2; path.position.set(0, 0.06, VZ + 3.6 + 3); path.receiveShadow = true; scene.add(path); }

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  const Y = '#ffd84a', RED = '#ff7a5c', BLU = '#9fd0ff';
  hud('HEAT + STORMS', wHeat - 0.1, wTerm0 - 0.1, 0.95, 0.075, { color: RED });
  hud('+ TERMITES', wTerm0 - 0.05, T0(1), 0.95, 0.085, { color: RED });
  hud('1840s', wForties - 0.05, T0(2), 0.95, 0.14, { color: Y });
  hud('HOT + STICKY', wHot - 0.1, wMud - 0.1, 0.95, 0.09, { color: RED });
  hud('MUD', wMud - 0.05, T0(3), 0.95, 0.13, { color: RED });
  hud('2.8 M', wTwo - 0.05, T0(4), 0.95, 0.14, { color: Y });
  hud('BREEZE', wBreeze - 0.05, wFlood - 0.15, 0.95, 0.11, { color: BLU });
  hud('FLOOD FLOWS BELOW', wFlood - 0.1, T0(5), 0.95, 0.065, { color: BLU });
  hud('TERMITES', wTerm5 - 0.1, wTubes - 0.15, 0.95, 0.1, { color: RED });
  hud('MUD TUBES', wTubes - 0.1, T0(6), 0.95, 0.1, { color: RED });
  hud('ANT CAPS', wCap - 0.1, wSight - 0.15, 0.95, 0.1, { color: Y });
  hud('IN PLAIN SIGHT', wSight - 0.1, T0(7), 0.95, 0.08, { color: Y });
  hud('SHADE', wVer - 0.1, T0(10), 0.95, 0.12, { color: Y });
  hud('STEEP ROOF', wSteep - 0.1, T0(11), 0.95, 0.1, { color: Y });
  hud('SINGLE SKIN', wSingle - 0.1, wCeil - 0.15, 0.95, 0.09, { color: Y });
  hud('HIGH CEILINGS', wCeil - 0.1, T0(12), 0.95, 0.085, { color: BLU });
  hud('FRETWORK', wFret - 0.1, wHotAir - 0.15, 0.95, 0.1, { color: Y });
  hud('HOT AIR OUT', wHotAir - 0.1, T0(13), 0.95, 0.09, { color: RED });
  hud('LIGHT + LIFTABLE', wLight - 0.1, T0(14), 0.95, 0.07, { color: Y });
  hud('HOUSE ON THE MOVE', wTruck - 0.1, T0(15), 0.95, 0.065, { color: Y });
  hud('BUILT IN UNDER', wRooms - 0.6, T0(16), 0.95, 0.075, { color: Y });
  hud('1840s – 1940s', wF1 - 0.1, T0(17), 0.95, 0.08, { color: Y });
  hud('QUEENSLANDER HOUSE', T0(17) + 0.2, T0(18), 1.25, 0.085);
  hud('Queensland, Australia', T0(17) + 0.8, T0(18), 0.86, 0.06);

  // =====================================================================
  // animation
  // =====================================================================
  let dir = null;
  const truckPath = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 9), new THREE.Vector3(3, 0, 16.5), new THREE.Vector3(12, 0, 19.5), new THREE.Vector3(40, 0, 19.5), new THREE.Vector3(90, 0, 19.5)]);
  const moveK = t => prog(t, wDrive - 0.5, T1(14) - wDrive + 0.5, k => 0.5 * k * k + 0.5 * k * k * k);
  const H0 = 2.8;
  on(t => {
    // ---------- hero state ----------
    let lift = 0, bodyY = 0, ry = 0, mx = 0, mz = 0;
    // S1 cottage drops; S3 lift; S13 jacks; S14 truck; S15 higher; S16+ classic
    const dropK = prog(t, T0(1) + 0.15, 0.55, ease.in);
    if (t < T0(1)) bodyY = -100;
    else if (t < T0(3)) bodyY = lerp(14, 0, dropK) + (dropK >= 1 ? 0.12 * Math.max(0, Math.sin((t - T0(1) - 0.7) * 14)) * Math.exp(-(t - T0(1) - 0.7) * 6) : 0);
    else if (t < T0(13)) { lift = inS(t, 3) ? H0 * prog(t, wLift - 0.1, Math.max(1.2, wTwo - wLift), ease.inOut) : H0; bodyY = lift; }
    else if (inS(t, 13)) { lift = H0; bodyY = H0 + 0.35 * prog(t, wLight - 0.3, 0.8); }
    else if (inS(t, 14)) { lift = H0; bodyY = H0 + 0.35; }
    else if (inS(t, 15)) { lift = lerp(H0, 4.2, prog(t, wHigher - 0.3, 1.0)); bodyY = lift; }
    else { lift = H0; bodyY = H0; }
    body.position.y = bodyY; mover.visible = t >= T0(1);
    // mover position along truck route (S14)
    if (inS(t, 14)) { const k = moveK(t); if (k > 0) { const p = truckPath.getPointAt(Math.min(1, k)), q = truckPath.getTangentAt(Math.min(1, k)); mx = p.x; mz = p.z; ry = Math.atan2(q.x, q.z); } }
    mover.position.set(mx, 0, mz); mover.rotation.y = ry;
    // stumps
    const capsK = t < T0(6) ? 0 : (i, s) => prog(t, wCap - 0.5 + ((s.x + 8) * 0.03 + (s.z + 4) * 0.02), 0.35, ease.back);
    if (t < T0(3)) setStumps(0);
    else if (t < T0(9)) setStumps(lift, { ver: false, caps: capsK });
    else if (t < T0(13)) setStumps(lift, { ver: true, caps: 1, k: inS(t, 9) ? (i, s) => s.ver ? prog(t, T0(9) + 0.3 + (s.x + 8) * 0.04, 0.35, ease.back) : 1 : 1 });
    else if (inS(t, 13)) setStumps(lift, { caps: 1, k: (i, s) => 1 - prog(t, wMoved - 0.6 + i * 0.02, 0.3, ease.in) });
    else if (inS(t, 14)) setStumps(0);
    else if (inS(t, 15)) setStumps(lift, { steel: true });
    else setStumps(lift, { caps: 1 });
    stumps.forEach(s => { s.cap.material = inS(t, 6) && t > wSight - 0.2 ? capGlow : capMat; });
    // verandah build (S9)
    const hasVer = t >= T0(9);
    const vk = inS(t, 9) ? prog(t, T0(9) + 0.25, 1.0, ease.out) : 1;
    ver.deck.forEach((d, i) => { d.visible = hasVer && vk > 0.01; d.scale.set(i === 0 ? 1 : Math.max(0.01, vk), 1, i === 0 ? Math.max(0.01, vk) : 1); });
    ver.posts.forEach((p, i) => { const k = inS(t, 9) ? prog(t, T0(9) + 0.7 + i * 0.06, 0.35, ease.back) : 1; p.visible = hasVer && k > 0.01; p.scale.y = Math.max(0.01, k); });
    ver.rails.forEach((r, i) => { const k = inS(t, 9) ? prog(t, T0(9) + 1.3 + i * 0.05, 0.35, ease.out) : 1; r.visible = hasVer && k > 0.01; r.scale.y = Math.max(0.01, k); });
    ver.roofs.forEach((r, i) => { const k = inS(t, 9) ? prog(t, wBakes - 0.1 + i * 0.15, 0.6, ease.out) : 1; r.visible = hasVer && k > 0.01; r.position.y = FL + WH - 0.38 + 6 * (1 - k); });
    verTrim.forEach(m => (m.visible = hasVer && vk > 0.9));
    setStairs(lift, hasVer && !inS(t, 13, 14) && !(inS(t, 9) && vk < 0.9));
    // roof pitch: low until S10, steep after
    const rk = t < T0(10) ? 0 : inS(t, 10) ? prog(t, wSteep - 0.3, 1.0, ease.back) : 1;
    roof.scale.y = lerp(0.3, 1, rk);
    vent.visible = t >= T0(12); vent.position.y = FL + WH + roofH - 0.15; vent.position.x = 0; vent.rotation.y = t * 3;
    // cutaway (S11-S12): front wall lifts away
    const cut = inS(t, 11, 12) ? prog(t, T0(11) + 0.1, 0.7, ease.inOut) : 0;
    frontWall.position.y = FL + 9 * cut; frontWall.visible = cut < 0.99;
    interior.visible = inS(t, 11, 12); ceiling.visible = inS(t, 11, 12) || t < T0(11);
    dimC.visible = inS(t, 11) && t > wCeil - 0.2; dimC.userData.set(WH * prog(t, wCeil - 0.2, 0.5, ease.out));
    frets.forEach(f => { f.material.emissive = new THREE.Color(0xffa040); f.material.emissiveIntensity = inS(t, 12) && t > wFret - 0.1 ? 0.25 + 0.15 * Math.sin(t * 8) : 0; });
    // lower storey (S15)
    lower.visible = inS(t, 15) && t > wRooms - 0.9;
    { const k = prog(t, wRooms - 0.9, 1.0, ease.out); lower.children.forEach(g => { g.scale.y = Math.max(0.01, 4.2 * k); }); }
    // moving gear
    const jk = inS(t, 13) ? prog(t, T0(13) + 0.2, 0.5, ease.back) : 0;
    jacks.forEach((j, i) => { j.visible = inS(t, 13) || (inS(t, 14) && t < wTruck + 0.4); j.scale.setScalar(Math.max(0.01, inS(t, 13) ? prog(t, T0(13) + 0.2 + i * 0.08, 0.4, ease.back) : 1)); const ram = j.userData.ram; const top = bodyY - 0.55; ram.scale.y = Math.max(0.05, top - 1.44); ram.position.y = 1.44 + ram.scale.y / 2; });
    beams.forEach((b, i) => { b.visible = inS(t, 13, 14); b.position.x = inS(t, 13) ? lerp(i ? 20 : -20, 0, prog(t, T0(13) + 0.6 + i * 0.2, 0.9, ease.out)) : 0; b.position.y = bodyY - 0.2; });
    truck.visible = inS(t, 14);
    if (inS(t, 14)) { const back = prog(t, T0(14) - 0.1, wTruck - T0(14) + 0.7, ease.out); const k = moveK(t);
      if (k <= 0) { truck.position.set(0, 0, lerp(32, 0, back)); truck.rotation.y = 0; }
      else { truck.position.copy(mover.position); truck.rotation.y = ry; } }
    // flood + breeze (S4)
    const fk = inS(t, 4) ? prog(t, wFlood - 0.2, 1.4, ease.out) : 0;
    flood.visible = fk > 0.001; flood.position.y = -0.1 + 1.6 * fk;
    breeze.forEach(m => { const u = m.userData; m.visible = inS(t, 4); const x = -14 + ((t * u.v + u.ph) % 28); m.position.set(x, u.y + Math.sin(t * 3 + u.ph) * 0.1, u.z); m.material.opacity = 0.85 * (1 - fk * 0.7); });
    // heat + puddles + sun (S2)
    puddles.forEach((p, i) => { const k = inS(t, 2) ? prog(t, wMud - 0.4 + i * 0.1, 0.6, ease.out) : 0; p.visible = k > 0.01; p.scale.setScalar(Math.max(0.01, k)); });
    heatFx.userData.update(t, (i, tt) => { if (!inS(tt, 2)) return null; const u = ((tt * 0.6 + i / 40) % 1); const a = i * 2.4; const r = 5 + (i % 5) * 1.3; return [Math.cos(a) * r, 0.2 + u * 6, Math.sin(a) * r * 0.8 + 1, 0.55 * Math.sin(u * Math.PI)]; });
    sunDisc.visible = sunHalo.visible = inS(t, 2) || inS(t, 9); sunHalo.scale.setScalar(1 + 0.08 * Math.sin(t * 5));
    // dust on cottage landing
    dustFx.userData.update(t, (i, tt) => { const t0 = T0(1) + 0.7; if (tt < t0 || tt > t0 + 1.2) return null; const u = (tt - t0) / 1.2; const a = i / 24 * 6.28; return [Math.cos(a) * (5.5 + u * 4), 0.3 + u * 0.8, Math.sin(a) * (4.5 + u * 4), 0.9 * (1 - u)]; });
    // dimension arrow
    dim.visible = inS(t, 3) && t > wTwo - 0.6; dim.userData.set(Math.max(0.01, bodyY));
    // termites + tube (S5-S6)
    const tOn = inS(t, 5, 6);
    tube.visible = tOn; termites.forEach(m => (m.visible = tOn));
    if (tOn) { const cap = TS.cap.position.y; const tk = inS(t, 5) ? prog(t, wTerm5 + 0.2, (wTubes + 0.8) - wTerm5, ease.linear) : 1; const tv = Math.min(cap - 0.06, cap * tk);
      tubeV.scale.y = Math.max(0.01, tv); tubeV.position.set(TS.x + 0.06, tv / 2, TS.z + 0.175);
      const hk = inS(t, 6) ? prog(t, wCap + 0.2, 1.2, ease.out) : 0; tubeH.visible = hk > 0.01; tubeH.scale.z = Math.max(0.01, 0.16 * hk); tubeH.position.set(TS.x + 0.06, cap - 0.08, TS.z + 0.17 + 0.08 * hk);
      // second tube segment running out under the cap edge and up its rim (visible)
      termites.forEach((m, n) => { const ph = (t * 0.22 + n / termites.length) % 1; let y = ph * tv, z = TS.z + 0.16, x = TS.x - 0.06;
        if (inS(t, 6) && t > wCap + 0.3) { const stuck = n % 3; if (y > cap - 0.3) { y = cap - 0.07 - stuck * 0.015; z = TS.z + 0.2 + stuck * 0.06; x = TS.x - 0.15 + n * 0.014; } }
        m.position.set(x + Math.sin(t * 9 + n) * 0.01, Math.max(0.03, y), z); m.rotation.set(0, 0, 0); }); }
    // ---------- S7-S8 Gus gag ----------
    const gOn = inS(t, 7, 8);
    gus.visible = owner.visible = gOn; smallSign.visible = gOn && t > wSign7 - 0.05; bigSign.visible = inS(t, 8) && t > wSign8 - 0.15; bubRude.visible = false;
    if (gOn) {
      gus.position.set(GS.x + 0.36, 0, GS.z + 0.66); gus.rotation.set(0, 2.1, 0); gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
      if (inS(t, 7)) { hammer.visible = true; const sw = t > wNail - 0.4 ? Math.max(0, Math.sin((t - wNail) * 14)) : 0; hammer.rotation.z = 0.9 * sw; gus.rotation.z = -0.15 * sw; gus.position.y = Math.abs(Math.sin(t * 7)) * 0.02;
        if (t > wSign7 + 0.3) { hammer.rotation.z = 0.6; gus.rotation.z = 0.12; gus.position.y = 0.04 * Math.abs(Math.sin(t * 10)); } }
      else { hammer.visible = false; const look = prog(t, wSign8 + 0.15, 0.35); gus.rotation.z = 0.55 * look; const turn = prog(t, wSign8 + 0.55, 0.3); camera.updateMatrixWorld(); const cl = camera.position.clone().sub(gus.position); gus.rotation.y = lerp(2.1, Math.atan2(-cl.z, cl.x) - 0.9, turn); if (turn > 0.5) gus.rotation.z = 0.05; }
      smallSign.scale.setScalar(Math.max(0.01, prog(t, wSign7 - 0.05, 0.3, ease.back)));
      const bk = prog(t, wSign8 - 0.15, 0.25, ease.in); bigSign.position.y = 1.22 + 0.9 * (1 - bk); bigSign.rotation.z = 0.05 * Math.sin(Math.max(0, t - wSign8) * 30) * Math.exp(-Math.max(0, t - wSign8) * 4);
      owner.userData.walk(t, false); owner.userData.arms[1].rotation.x = 0; owner.userData.arms[1].rotation.z = inS(t, 8) && t < wSign8 + 0.5 ? -1.6 + 0.5 * Math.sin(t * 16) : -0.2; ownerHammer.visible = inS(t, 8);
      owner.position.x = GS.x + 1.2 + (inS(t, 7) ? 0.6 : 0);
      if (inS(t, 8) && t > wSign8 + 0.75) { gus.updateMatrixWorld(); camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubRude.position.set(gus.position.x, gus.position.y + 0.62, gus.position.z).addScaledVector(crt, 0.12); pop(bubRude, t, wSign8 + 0.75); }
    }
    // ---------- rain (S10) ----------
    const rOn = inS(t, 10);
    rainM.visible = rOn;
    if (rOn) { for (let n = 0; n < RAIN; n++) { const p = rainP[n]; const y = 22 - ((t * 24 + p[3] * 22) % 22); _o.position.set(p[0], y, p[2]); _o.rotation.set(0, 0, 0.08); _o.updateMatrix(); rainM.setMatrixAt(n, _o.matrix); } rainM.instanceMatrix.needsUpdate = true; }
    const ro = rOn ? prog(t, wSheds - 0.5, 0.6) : 0;
    runoff.forEach((m, i) => { m.visible = ro > 0.01; const h = (FL + WH - 1.15 + bodyY) * ro; m.scale.y = Math.max(0.01, h); m.position.y = FL + WH - 1.15 - h / 2 + Math.sin(t * 20 + i) * 0.02; });
    // ---------- warm air (S12) ----------
    airFx.userData.update(t, (i, tt) => { if (!inS(tt, 12) || tt < wFret - 0.4) return null; const u = ((tt - wFret) * 0.45 + i / 40) % 1; const k = (u + 1) % 1;
      // rise in the left room, drift through the fretwork (x=-1.3, z=1.2, y~2.9) into the hall, rise to the vent
      let x, y, z; if (k < 0.4) { const a = k / 0.4; x = lerp(-3.6 + (i % 3) * 0.4, -1.8, a); y = FL + lerp(0.8, 2.9, a); z = lerp(1.6 + (i % 4) * 0.4 - 0.8, 1.2, a); }
      else if (k < 0.6) { const a = (k - 0.4) / 0.2; x = lerp(-1.8, -0.4, a); y = FL + 2.9 + a * 0.2; z = 1.2; }
      else { const a = (k - 0.6) / 0.4; x = lerp(-0.4, 0, a); y = FL + lerp(3.1, WH + roofH + 0.4, a); z = lerp(1.2, 0, a); }
      return [x, y, z, 0.32 * Math.sin(Math.min(1, k * 5) * Math.PI / 2)]; });
    // ---------- props ----------
    const peopleOK = !inS(t, 4) || t < wFlood - 0.3;
    walkers.forEach((f, k) => { const [a, b] = f.userData.span; const L = b - a; const s = (((f.userData.x0 - a) + f.userData.v * t) % L + L) % L; f.position.set(a + s, 0, f.userData.z); f.rotation.y = f.userData.v > 0 ? 0 : Math.PI; f.userData.walk(t, true, 7); f.visible = peopleOK && !(inS(t, 14) && f.userData.z < 20); });
    under.visible = inS(t, 3) && t > wTwo - 0.2; { const u = clamp((t - wTwo + 0.2) / 2.5); under.position.set(lerp(-10, 2, u), 0, 1.6); under.rotation.y = 0; under.userData.walk(t, true, 7); }
    fanner.visible = inS(t, 2); if (fanner.visible) { fanner.userData.walk(t, false); fanner.userData.arms[0].rotation.x = -1.2 + 0.5 * Math.sin(t * 18); fanner.userData.arms[0].rotation.z = 1.9; }
    cars.forEach(c => { const d = c.userData.dir; const L = 400; const s = ((c.userData.ph + t * 11) % L) - 200; c.position.set(d * s, 0, d > 0 ? 21.4 : 17.6); c.rotation.y = d > 0 ? 0 : Math.PI; c.visible = !inS(t, 4) && !inS(t, 14); });
    distant.forEach((q, n) => { const ta = wStreets - 1.4 + (n % 12) * 0.12; const k = t < T0(16) ? 1 : prog(t, ta, 0.4, ease.back); q.scale.setScalar(Math.max(0.01, k)); q.visible = !(inS(t, 16) && t < ta); });
    finaleHouses.forEach((q, n) => { const ta = wF1 + n * 0.18; const k = t < T0(16) ? 0 : t >= T0(17) ? 1 : prog(t, ta, 0.4, ease.back); q.visible = k > 0.01; q.scale.setScalar(Math.max(0.01, k)); });
    // ---------- light ----------
    const gk = prog(t, T0(16) + 1.0, 2.2);
    setGolden(gk); stage.hemi.intensity = (1.5 - 0.5 * gk) * (rOn ? 0.7 : 1); sun.intensity = rOn ? 1.0 : 2.6;
    const focus = t < T0(1) ? new THREE.Vector3(-40, 0, 20) : inS(t, 14) ? mover.position.clone() : new THREE.Vector3(0, 2, 2);
    const sd = new THREE.Vector3(80 + 60 * gk, 160 - 100 * gk, 150).normalize();
    sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(sd, 300);
    const ext = t < T0(1) || inS(t, 16, 17) ? 110 : 45;
    if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 700 }); sun.shadow.camera.updateProjectionMatrix(); }

    // ---------- S18 ending Gus ----------
    gusF.visible = t >= T0(18) - 0.05;
    if (dir) dir.apply(t);
    if (gusF.visible) {
      const k = prog(t, T0(18) - 0.05, 0.45, ease.out);
      gusF.position.set(EP.x, lerp(1.4, 0, k), EP.z);
      camera.updateMatrixWorld(); const cl = camera.position.clone().sub(gusF.position); const face = Math.atan2(-cl.z, cl.x);
      gusF.rotation.set(0, face - 1.12, 0);
      if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
      else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
      { const b = Math.max(0, Math.sin(t * 7)) * 0.12; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
    }
    camera.updateMatrixWorld();
    const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    bubNext.visible = false;
    if (t >= T0(18) + 0.35) { const gp = gusF.position.clone(); bubNext.position.copy(gp).addScaledVector(crt, 0.75).add(new THREE.Vector3(0, 0.8, 0)); kit.popScale(bubNext, prog(t, T0(18) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera (follow shots; every shot moves)
  // =====================================================================
  dir = withFollow(new anim.Director(camera));
  // S0 hook: rush along the south footpath between palms and pickets, then swing to the empty lot across the street
  dir.follow(0, (t, u) => { const tb = 3.2; const x = t < tb ? -96 + 26 * t : lerp(-96 + 26 * tb, -10, ease.out(clamp((t - tb) / (T1(0) - tb))));
    const sw = prog(t, tb - 0.3, 1.6, ease.inOut); const y = 1.3 + 3.2 * sw + 0.12 * Math.sin(t * 9) * (1 - sw); const z = 25.3 - 0.3 * sw;
    const look = [lerp(x + 12, 0, sw), lerp(1.4, 2.0, sw), lerp(25.0, 2, sw)]; return { pos: [x, y, z], look }; }, 58);
  // S1 cottage drops onto the lot
  dir.follow(T0(1), (t, u) => { const a = lerp(0.55, 0.2, u); const r = lerp(24, 19, u); return { pos: [Math.sin(a) * r, lerp(5.5, 4.2, u), Math.cos(a) * r], look: [0, 2.0, 0] }; }, 50);
  // S2 heat + mud: low, close, sliding along the front
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(-9, 3, u), 1.4 + 0.6 * u, 11.5], look: [lerp(-4, 3, u), 1.2, 2] }), 52);
  // S3 lift: crane up with the house, side-front three quarter
  dir.follow(T0(3), (t, u) => { const a = lerp(-0.75, -0.45, u); const r = lerp(20, 16, u); return { pos: [Math.sin(a) * r, lerp(1.6, 5, ease.inOut(u)), Math.cos(a) * r], look: [-2, lerp(1.6, 3.4, ease.inOut(u)), 1] }; }, 50);
  // S4 breeze + flood: low side view sliding along the stumps
  dir.follow(T0(4), (t, u) => ({ pos: [lerp(12, 8.6, u), lerp(2.2, 3.0, u), lerp(9.5, 1.5, u)], look: [lerp(0, -3, u), 1.4, lerp(1, -1, u)] }), 55);
  // S5-S6 termites: close on the stump, climbing with the tube, then pull back to see all the caps
  dir.follow(T0(5), (t, u) => { if (t < T0(6)) { const k = (t - T0(5)) / (T0(6) - T0(5)); const y = lerp(0.4, 2.3, ease.inOut(k)); const a = lerp(0.9, -0.5, k); return { pos: [TS.x + Math.sin(a) * 1.5, y + 0.25, TS.z + 0.15 + Math.cos(a) * 1.5], look: [TS.x, y, TS.z] }; }
    const k = (t - T0(6)) / (T0(7) - T0(6)); const sl = prog(t, wCap + 0.3, T0(7) - wCap - 0.3, ease.inOut); const back = prog(t, wSight - 0.3, 1.0, ease.inOut);
    return { pos: [TS.x + lerp(0.7, -4.2, sl), lerp(2.25, 1.9, sl), TS.z + lerp(1.3, 1.9, sl) + 0.5 * back], look: [TS.x + lerp(0, -6.5, sl), 2.65, TS.z] }; }, 52);
  // S7-S8 gag: low, close, beside the stump
  dir.follow(T0(7), (t, u) => { const up = prog(t, wSign8 - 0.4, 0.8, ease.inOut), dn = prog(t, wSign8 + 0.5, 0.6, ease.inOut); const k = (t - T0(7)) / (T1(8) - T0(7));
    return { pos: [GS.x + lerp(-1.5, -0.9, k), lerp(0.75, 1.2, up) - 0.3 * dn, GS.z + lerp(2.6, 2.3, k)], look: [GS.x + 0.25, lerp(0.5, 1.05, up) - 0.4 * dn, GS.z + 0.3] }; }, 50);
  // S9 verandahs build: front three-quarter orbit
  dir.follow(T0(9), (t, u) => { const a = lerp(0.85, 0.35, u); const r = lerp(23, 18, u); return { pos: [Math.sin(a) * r, lerp(6.5, 5.2, u), Math.cos(a) * r + 1], look: [0, 4.2, 1] }; }, 52);
  // S10 rain + steep roof: rising from eave height to above the roof
  dir.follow(T0(10), (t, u) => { const a = lerp(-0.5, -0.15, u); const r = lerp(17, 20, u); return { pos: [Math.sin(a) * r, lerp(5.6, 12.5, ease.inOut(u)), Math.cos(a) * r + 1], look: [0, lerp(6.4, 7.6, u), 0] }; }, 55);
  // S11 cutaway: dolly along the verandah looking into the rooms
  dir.follow(T0(11), (t, u) => ({ pos: [lerp(-4.6, 3.0, u), H0 + FL + 1.65, 5.6], look: [lerp(-3.0, 1.4, u), H0 + FL + lerp(1.4, 2.2, u), -1.5] }), 62);
  // S12 fretwork close: inside the hall looking at the panel, then tilt up to the vent
  dir.follow(T0(12), (t, u) => { const up = prog(t, wOut - 0.9, 1.4, ease.inOut);
    const sw = ease.inOut(u); return { pos: [lerp(1.05, -0.55, sw), H0 + FL + lerp(1.7, 2.4, sw) + 0.25 * up, lerp(5.2, 2.6, sw) + 0.4 * up], look: [-1.3 + 0.9 * up, H0 + FL + 2.9 + 1.1 * up, lerp(1.6, 0.9, sw)] }; }, 60);
  // S13 jacks + beams: low, under the eave line from the side
  dir.follow(T0(13), (t, u) => ({ pos: [lerp(13, 10.5, u), lerp(1.8, 2.6, u), lerp(11, 8, u)], look: [0, 2.2, 0] }), 52);
  // S14 truck: from the street, following the house
  dir.follow(T0(14), (t, u) => { const p = mover.position; return { pos: [p.x * 0.75 - 16 + 10 * u, 5.6, 28.2 - 1.5 * u], look: [p.x * 0.95, 3.2, p.z * 0.9] }; }, 55);
  // S15 jack higher + build under: front three quarter, rising
  dir.follow(T0(15), (t, u) => { const a = lerp(0.6, 0.85, u); const r = lerp(20, 17, u); return { pos: [Math.sin(a) * r, lerp(3.0, 6.0, u), Math.cos(a) * r + 1], look: [0, lerp(3.4, 4.2, u), 0] }; }, 52);
  // S16 finale: crane up over the street, houses popping up
  dir.follow(T0(16), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(10, 12, k), lerp(4, 70, k), lerp(28, 70, k)], look: [lerp(10, -10, k), lerp(4, 0, k), lerp(4, -60, k)] }; }, 58);
  // S17 hero orbit (golden)
  dir.follow(T0(17), (t, u) => { const a = lerp(0.95, 0.15, u); const r = lerp(25, 20, u); return { pos: [Math.sin(a) * r, lerp(4.5, 3.5, u), Math.cos(a) * r + 1], look: [0, lerp(4.8, 4.4, u), 0] }; }, 55);
  // S18 ending: low beside Gus on the front path, sliding alongside
  dir.follow(T0(18), (t, u) => { const a = lerp(0.55, -0.15, u), r = lerp(5.6, 5.4, u), fl = 0.08 * (1 - Math.cos((t - T0(18)) * 4.4)) / 2;
    return { pos: [EP.x + Math.sin(a) * r, 1.75 + fl, EP.z + Math.cos(a) * r], look: [EP.x, 1.95 + fl, EP.z - 0.8] }; }, 50);
  dir.punch([wHeat, wForties, wHot, wMud, wTwo, wFlood, wTubes, wCap, wSight, wSign7, wSign8 + 0.1, wVer, wSteep, wSingle, wFret, wLight, wTruck, wRooms, wF1, T0(17) + 0.2].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: T0(1) + 0.7, type: 'thud' }, { t: wSign7 + 0.1, type: 'thud' }, { t: wSign8, type: 'thud' }, { t: wSign8 + 0.75, type: 'pop' }, { t: wSteep, type: 'ding' }, { t: wMoved - 0.3, type: 'thud' }, { t: T0(18) + 0.35, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity + ending metrics (stderr) ----------------
  {
    const bad = [], box = new THREE.Box3();
    const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    const extra = [...palmTrunks];
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); dir.apply(t); scene.updateMatrixWorld(true); const c = camera.position; let why = '';
      if (c.y < 0.35) why = 'ground';
      if (flood.visible && c.y < flood.position.y + 0.3) why = 'water';
      for (const m of [...solids, ...extra]) { if (!vis(m)) continue; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const lc = m.worldToLocal(c.clone()); const ms = new THREE.Vector3().setFromMatrixScale(m.matrixWorld); box.copy(m.geometry.boundingBox); const e = 0.2; box.min.x -= e / ms.x; box.max.x += e / ms.x; box.min.y -= e / ms.y; box.max.y += e / ms.y; box.min.z -= e / ms.z; box.max.z += e / ms.z; if (box.containsPoint(lc)) { why = 'solid#' + solids.indexOf(m); break; } }
      // hero walls/roof volume (closed except S11-S12 cutaway)
      const lp = mover.worldToLocal(c.clone()); const by = body.position.y;
      if (Math.abs(lp.x) < CW / 2 + 0.2 && Math.abs(lp.z) < CD / 2 + 0.2 && lp.y > by - 0.2 && lp.y < by + FL + WH + roofH * roof.scale.y && mover.visible && !inS(t, 11, 12)) why = 'heroBody';
      if (inS(t, 11, 12) && Math.abs(lp.x) < CW / 2 + 0.2 && Math.abs(lp.z) < CD / 2 + 0.2 && lp.y > by + FL + WH - 0.15) why = 'heroCeiling';
      if (inS(t, 12) && Math.abs(Math.abs(lp.x) - 1.3) < 0.15 && Math.abs(lp.z) < CD / 2) why = 'partition';
      if (lower.visible && Math.abs(lp.x) < CW / 2 + 0.2 && Math.abs(lp.z) < CD / 2 + 0.2 && lp.y < by) why = 'lower';
      if (truck.visible) { const tl = truck.worldToLocal(c.clone()); if (Math.abs(tl.x) < 1.6 && tl.z > -8 && tl.z < 10.5 && tl.y < 3.4) why = 'truck'; }
      for (const s of stumps) if (s.m.visible || s.steel.visible) { const sp = s.m.getWorldPosition(new THREE.Vector3()); if (Math.abs(c.x - sp.x) < 0.35 && Math.abs(c.z - sp.z) < 0.35 && c.y < body.position.y) why = 'stump'; }
      for (const q of [...neighbours, ...finaleHouses]) { if (!q.visible) continue; const ql = q.worldToLocal(c.clone()); if (Math.abs(ql.x) < 8 && ql.z > -4.5 && ql.z < 10.5 && ql.y < 11) why = 'neighbour'; }
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    console.error(bad.length ? 'qh: camera inside geometry at ' + bad.join(' ') : 'qh: camera clear of geometry at all samples');
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(18) + 0.6, T0(18) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); scene.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      const toCam = camera.position.clone().sub(gusF.position); const fwd = new THREE.Vector3(1, 0, 0).applyQuaternion(gusF.quaternion); const turn = THREE.MathUtils.radToDeg(Math.acos(fwd.dot(toCam.setY(0).normalize())));
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`qh ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% turn=${turn.toFixed(0)}deg bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
