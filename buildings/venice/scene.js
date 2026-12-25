// Venice (the city on wooden piles): scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { mergeItems, islandItems, bridgeItems, gondola, barge, vaporetto, rialtoItems, saluteItems, reedItems, house, WALLS, PAVE, STONE } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wordAt = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- lagoon ----------------
  const waterMat = new THREE.MeshStandardMaterial({ color: P.water, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1 });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(3200, 3200), waterMat);
  water.rotation.x = -Math.PI / 2; water.receiveShadow = true; scene.add(water);
  kit.plane(scene, [3200, 3200], 0x6e5c46, [0, -9, 0]);                    // lagoon bed (seen through x-ray water)
  const rM = rng(21);
  const mudMat = kit.mat(0x8a7357);
  const mudInner = new THREE.Group(), mudOuter = new THREE.Group(); scene.add(mudInner, mudOuter);
  const inCity = (x, z) => x > -250 && x < 250 && z > -300 && z < 110;
  for (let k = 0; k < 120; k++) {
    const x = -520 + rM() * 1040, z = -520 + rM() * 820, w = 20 + rM() * 60, d = 14 + rM() * 40;
    if (Math.hypot(x, z - 4) < 40) continue;
    const m = kit.box(inCity(x, z) ? mudInner : mudOuter, [w, 0.5, d], 0, [x, -0.3, z], { material: mudMat }); m.rotation.y = rM() * 3;
  }
  // reeds: clusters along the hook path and around the mudflats
  const reeds = [];
  const reedMesh = (x, z, s) => { const m = mergeItems(reedItems(rM, 12, 2.2 * s), { cast: false }); m.position.set(x, 0, z); scene.add(m); reeds.push({ m, ph: rM() * 6 }); return m; };
  for (let k = 0; k < 70; k++) {                                             // hook corridor: (-75,78) -> (-16,36)
    const u = rM(), side = rM() < 0.5 ? -1 : 1, off = 3 + rM() * 14;
    const x = lerp(-95, -10, u), z = lerp(92, 30, u);
    reedMesh(x + side * off * 0.6, z + side * off * 0.8, 0.8 + rM() * 0.7);
  }
  for (let k = 0; k < 60; k++) { const a = rM() * 6.28, r = 26 + rM() * 30; reedMesh(Math.cos(a) * r, 4 + Math.sin(a) * r * 0.8, 0.8 + rM() * 0.6); }
  // fishermen on the mudflats
  const fishers = [];
  for (const [x, z] of [[-44, 58], [-30, 40], [34, 30]]) {
    kit.box(scene, [9, 0.5, 6], 0, [x, -0.3, z], { material: mudMat });
    const p = kit.person(scene, [x, 0.2, z], 1); const net = kit.rod(p, [0, 1.1, 0], [1.6, 0.2, 1.2], 0.04, 0x6b5a40);
    fishers.push(p);
  }
  // small lagoon boats (early beats)
  const lagoonBoats = [];
  const rB = rng(8);
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [6, 0.7, 1.8], [0x7a5236, 0x3f6d8a, 0xa8402e][n % 3], [0, -0.3, 0]);
    kit.box(g, [1.4, 0.4, 1.6], 0x5a3a26, [-2.8, 0.2, 0]);
    const rower = kit.person(g, [-1.6, 0.3, 0], 1); kit.rod(g, [-1.4, 1.2, 0.2], [-2.6, -0.6, 1.1], 0.05, 0x8a6a4a);
    const wake = kit.box(g, [9, 0.04, 1.4], 0xe8f4fa, [-7, -0.02, 0]); wake.castShadow = false;
    lagoonBoats.push({ g, x0: rB() * 400, z: [64, 50, 82, 24, 120, -40, -70, 150][n], v: [3.5, -3, 4, -3.5, 5, 4, -4, 3][n] });
  }
  lagoonBoats[0].x0 = 0; lagoonBoats[0].v = 2.6;               // the one that crosses the hook shot

  // ---------------- the site chunk (lifts out of the lagoon to show the layers) ----------------
  const LIFT = 16, CW = 42, CD = 32, FZ = 4;            // chunk size; pile field centre z
  const site = new THREE.Group(); scene.add(site);
  const xr = new THREE.MeshStandardMaterial({ color: 0x6f5034, roughness: 0.95, transparent: true, opacity: 1 });
  const carMat = new THREE.MeshStandardMaterial({ color: 0xcfa054, roughness: 0.9, emissive: 0xffb02e, emissiveIntensity: 0 });
  const deepMat = kit.mat(0x7d7a72);
  const layer = (y0, y1, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(CW, y1 - y0, CD), m); b.position.y = (y0 + y1) / 2; b.receiveShadow = true; site.add(b); return b; };
  const mudLayer = layer(-9, 0.25, xr);
  const caranto = layer(-12, -9, carMat);
  layer(-16, -12, deepMat);
  let mudTop;
  // sediment texture: pebbles / shells on the cut faces and lumps on the mud top
  { const r = rng(64), it = [];
    const band = y => y > -9 ? [0x5a4128, 0x8c6c48, 0x4a3522, 0xa08060] : y > -12 ? [0xa87a36, 0xe0b868, 0x8f6a2e] : [0x5f5c56, 0x9a968c];
    for (let k = 0; k < 650; k++) {
      const y = -15.6 + r() * 15.6, cols = band(y), c = cols[Math.floor(r() * cols.length)], sz = 0.18 + r() * 0.32;
      const f = r(); let x, z;
      if (f < 0.55) { x = (r() - 0.5) * CW; z = CD / 2 + 0.05; } else { x = (f < 0.78 ? 1 : -1) * (CW / 2 + 0.05); z = (r() - 0.5) * CD; }
      it.push({ s: [sz, sz * 0.6, sz], p: [x, y, z], c, ry: r() * 3 });
    }
    site.add(mergeItems(it, { cast: false }));
    const top = [];
    for (let k = 0; k < 70; k++) { const sz = 0.8 + r() * 2.2; top.push({ s: [sz, 0.06, sz * (0.6 + r())], p: [(r() - 0.5) * (CW - 3), 0.3, (r() - 0.5) * (CD - 3)], c: [0x6e5538, 0x9a7f5c, 0x7d6446][k % 3], ry: r() * 3 }); }
    mudTop = mergeItems(top, { cast: false }); site.add(mudTop); }
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x8a7357, roughness: 0.95 });
  const skin = new THREE.Mesh(new THREE.BoxGeometry(CW, 0.1, CD), skinMat); skin.position.y = 0.27; skin.receiveShadow = true; site.add(skin);

  // piles: 36 x 36 grid at 1/3 m (= 9 per square metre), driven in a spiral from the edge inward
  const NP = 36, SP = 1 / 3, PL = 10.6;
  const pileGeo = new THREE.CylinderGeometry(0.12, 0.09, PL, 6); pileGeo.translate(0, -PL / 2, 0);
  const pileMat = new THREE.MeshStandardMaterial({ color: 0x8b6238, roughness: 0.85, emissive: 0xfff2d0, emissiveIntensity: 0 });
  const piles = new THREE.InstancedMesh(pileGeo, pileMat, NP * NP); piles.castShadow = true; site.add(piles);
  const pl = [];
  for (let i = 0; i < NP; i++) for (let j = 0; j < NP; j++) {
    const x = -6 + (i + 0.5) * SP, z = FZ - 6 + (j + 0.5) * SP;
    pl.push({ x, z, ring: Math.min(i, j, NP - 1 - i, NP - 1 - j), ang: (Math.atan2(z - FZ, x) + Math.PI * 2.5) % (Math.PI * 2) });
  }
  pl.sort((a, b) => a.ring - b.ring || a.ang - b.ang);
  const pA = T0(5) + 1.0, pDur = T1(6) - 0.5 - pA;
  pl.forEach((p, n) => (p.ts = pA + pDur * Math.pow(n / pl.length, 0.55)));
  const _o = new THREE.Object3D();

  // pile driver (frame + bobbing hammer) and workers
  const driver = new THREE.Group(); site.add(driver);
  kit.box(driver, [0.4, 13, 0.4], 0x6b4a30, [-1.4, 0, 0]); kit.box(driver, [0.4, 13, 0.4], 0x6b4a30, [1.4, 0, 0]);
  kit.box(driver, [3.4, 0.5, 0.5], 0x6b4a30, [0, 13, 0]);
  const hammer = kit.box(driver, [1.6, 1.4, 1.2], 0x3f3f44, [0, 0, 0], { metalness: 0.4 });
  const ropeD = kit.rod(driver, [0, 13, 0], [0, 6, 0], 0.05, 0xd8c8a0);
  const workers = kit.crowd(site, 7, [-10, FZ - 9, 10, FZ - 7], 0.3, 4);
  workers.push(...kit.crowd(site, 5, [8, FZ - 4, 10, FZ + 8], 0.3, 5));
  // log raft arriving
  const raft = new THREE.Group(); scene.add(raft);
  for (let k = 0; k < 9; k++) { const lg = kit.rod(raft, [-6, 0, (k - 4) * 0.62], [6, 0, (k - 4) * 0.62], 0.3, 0x9a7048, { shadow: true }); }
  const rafter = kit.person(raft, [3, 0.3, 0], 1); kit.rod(rafter, [0.3, 1.2, 0], [1.6, -1.5, 0.4], 0.05, 0x6b4a30);
  // stacked trunks on site
  for (let k = 0; k < 10; k++) kit.rod(site, [-17, 0.55 + Math.floor(k / 4) * 0.55, -10 + (k % 4) * 0.62 + (Math.floor(k / 4) % 2) * 0.3], [-17 + 0.01, 0.55 + Math.floor(k / 4) * 0.55, -10 + (k % 4) * 0.62 + 6], 0.28, 0x9a7048, { shadow: true });

  // naive house (S1-S3)
  const naive = new THREE.Group(); site.add(naive);
  const nItems = []; house(nItems, rng(3), [0, 0, 0], 10, 10, 9, 0, 0xc8634a);
  naive.add(mergeItems(nItems)); naive.position.set(0, 0.25, FZ);
  const cracks = [];
  for (const [x, y, r, l] of [[-2.2, 4.5, 0.7, 4], [2.6, 6.2, -0.5, 3.2], [0.4, 2.4, 1.2, 2.6]]) { const c = kit.box(naive, [0.18, l, 0.2], 0x1d1612, [x, y, 5.15], { center: true }); c.rotation.z = r; cracks.push(c); }
  const rings = [];
  for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.RingGeometry(6.5, 7.2, 24), new THREE.MeshBasicMaterial({ color: 0x5c4630, transparent: true, opacity: 0.6 })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.32, FZ); site.add(m); rings.push(m); }
  const glub = kit.bubble(scene, 'Glub!', [0, 0, 0], 2.6); glub.visible = false;

  // rot demo log (S7)
  const logMat = new THREE.MeshStandardMaterial({ color: 0x9a7048, roughness: 0.9 });
  const rotLog = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 7, 10), logMat); rotLog.rotation.z = Math.PI / 2;
  rotLog.position.set(-14, 0.85, 10); rotLog.castShadow = true; site.add(rotLog);
  const shrooms = [];
  const rS = rng(31);
  for (let k = 0; k < 14; k++) {
    const g = new THREE.Group(); site.add(g);
    kit.box(g, [0.14, 0.35, 0.14], 0xf1e8d6, [0, 0, 0]);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(k % 3 ? 0xc89a5a : 0xb5452e)); cap.position.y = 0.33; g.add(cap);
    const a = rS() * Math.PI - Math.PI / 2; g.position.set(-17.2 + rS() * 6.4, 0.85 + Math.cos(a) * 0.5, 10 + Math.sin(a) * 0.55); g.rotation.x = a * 0.8;
    g.userData.t = rS(); g.scale.setScalar(0.001); shrooms.push(g);
  }

  // water layer over the field (S8+), O2 bubbles, minerals
  const wlGeo = new THREE.BoxGeometry(CW, 1.5, CD); wlGeo.translate(0, 0.75, 0);
  const wlMat = new THREE.MeshStandardMaterial({ color: 0x5fa8cf, roughness: 0.3, transparent: true, opacity: 0.35, depthWrite: false });
  const wl = new THREE.Mesh(wlGeo, wlMat); wl.position.y = 0.3; site.add(wl); wl.visible = false;
  const o2 = [];
  const o2Mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, emissive: 0xbfe6ff, emissiveIntensity: 0.4, transparent: true, opacity: 0.9 });
  for (let k = 0; k < 60; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), o2Mat); site.add(m); m.userData = { x: -18 + rS() * 36, z: FZ - 14 + rS() * 24, ph: rS(), h: 4 + rS() * 9 }; o2.push(m); }
  const minerals = [];
  const minMat = new THREE.MeshStandardMaterial({ color: 0xf4f7ff, emissive: 0xffffff, emissiveIntensity: 0.6 });
  for (let k = 0; k < 110; k++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.3), minMat); site.add(m); m.userData = { x: -6 + rS() * 12, z: FZ - 6 + rS() * 12, ph: rS() }; minerals.push(m); }

  // platform: planks, Istrian stone, brick walls, roof (S12-S13)
  const planks = [];
  for (let k = 0; k < 12; k++) planks.push({ m: kit.box(site, [12.6, 0.16, 0.95], 0xa8743f, [0, 0.27, FZ - 5.5 + k]), axis: 'x', k });
  for (let k = 0; k < 12; k++) planks.push({ m: kit.box(site, [0.95, 0.16, 12.6], 0xb98a4f, [-5.5 + k, 0.43, FZ]), axis: 'z', k });
  planks.forEach(p => { p.home = p.m.position.clone(); p.m.visible = false; });
  const stones = [];
  for (let c = 0; c < 3; c++) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const m = kit.box(site, [3.08, 0.64, 3.08], STONE, [-4.65 + i * 3.1, 0.6 + c * 0.66, FZ - 4.65 + j * 3.1]);
    m.userData.home = m.position.clone(); m.userData.n = c * 16 + i * 4 + j; m.visible = false; stones.push(m);
  }
  const STOP = 0.6 + 3 * 0.66;          // top of the stone (local)
  const walls = new THREE.Group(); walls.position.set(0, STOP, FZ); site.add(walls);
  const wItems = [];
  house(wItems, rng(9), [0, 0, 0], 12, 12, 8, 0, 0xb5583e);
  const wallMesh = mergeItems(wItems); walls.add(wallMesh);
  // "bad" brick post standing straight in the water, soaking up damp
  const badPost = kit.box(site, [2.2, 6, 2.2], 0xb5583e, [-12, 0.3, FZ + 4]);
  const dampMat = new THREE.MeshStandardMaterial({ color: 0x2e4f63, roughness: 1, transparent: true, opacity: 0.75 });
  const dampGeo = new THREE.BoxGeometry(2.3, 1, 2.3); dampGeo.translate(0, 0.5, 0);
  const damp = new THREE.Mesh(dampGeo, dampMat); damp.position.set(-12, 0.3, FZ + 4); site.add(damp);
  const drops = [];
  for (let k = 0; k < 22; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), kit.mat(0x3f8fc4, { roughness: 0.2 })); site.add(m); const sdx = k % 4; m.userData = { side: sdx, u: rS() * 12 - 6, ph: rS() }; drops.push(m); }

  // ---------------- the city (appears at S14) ----------------
  const city = new THREE.Group(); scene.add(city);
  const islands = [];
  const XC = [-208, -156, -104, -52, 0, 52, 104, 156, 208];
  const ZS = [80, 40, 0, -40, -80], ZN = [-156, -196, -236, -276];
  const SAL = { x: -208, z: -80 };
  const rC = rng(118);
  for (const x of XC) for (const z of [...ZS, ...ZN]) {
    if (x === 0 && z === 0) continue;              // the site
    const isSal = x === SAL.x && z === SAL.z;
    const g = new THREE.Group(); g.position.set(x, 0, z); city.add(g);
    g.add(mergeItems(islandItems(rC, 42, 32, { houses: !isSal, hMin: 8, hMax: 16 })));
    islands.push({ g, d: Math.hypot(x, z), sal: isSal });
  }
  // the site island's neighbours on its own island (around the finished house)
  const siteHouses = new THREE.Group(); site.add(siteHouses);
  siteHouses.add(mergeItems(islandItems(rng(5), 42, 32, { skip: (cx, cz) => Math.abs(cx) < 10 && cz > -6 }).slice(2)));
  // bridges over the rii
  const bItems = [];
  for (let c = 0; c < XC.length - 1; c++) for (const z of [...ZS, ...ZN]) if (rC() < 0.75) bridgeItems(bItems, [(XC[c] + XC[c + 1]) / 2, z + (rC() - 0.5) * 16], 10, true);
  const allZ = [...ZS, ...ZN].sort((a, b) => b - a);
  for (let r = 0; r < allZ.length - 1; r++) { if (allZ[r] === -80) continue; for (const x of XC) if (rC() < 0.6) bridgeItems(bItems, [x + (rC() - 0.5) * 20, (allZ[r] + allZ[r + 1]) / 2], 8, false); }
  const bridges = mergeItems(bItems); city.add(bridges);
  // Rialto across the Grand Canal (canal z -136..-100)
  const GC = -118, RX = 60;
  const rialto = mergeItems(rialtoItems(36)); rialto.position.set(RX, 0, GC); city.add(rialto);
  const rialtoCrowd = kit.crowd(city, 16, [RX - 6, GC - 12, RX + 6, GC + 12], 0, 12);
  rialtoCrowd.forEach(p => { const u = (p.position.z - GC) / 21; p.position.y = 2.2 + 7 * (1 - u * u); p.position.x = RX + (p.position.x - RX) * 0.5; });
  // Salute
  const salute = mergeItems(saluteItems()); salute.position.set(SAL.x, 0, SAL.z); city.add(salute);
  const SAL_TOP = 44.8;
  // piles under Rialto abutments and under the Salute (shown in x-ray)
  const xPileGeo = new THREE.CylinderGeometry(0.16, 0.12, 8, 5); xPileGeo.translate(0, -4, 0);
  const xPileMat = new THREE.MeshStandardMaterial({ color: 0xa57a4a, roughness: 0.8, emissive: 0xffc070, emissiveIntensity: 0.0 });
  const rPiles = new THREE.InstancedMesh(xPileGeo, xPileMat, 2 * 26 * 8); city.add(rPiles);
  let n = 0; for (const sd of [-1, 1]) for (let i = 0; i < 26; i++) for (let j = 0; j < 8; j++) { _o.position.set(RX - 13 + i + 0.5, -0.4, GC + sd * (21 + 3.5) + (j - 3.5) * 0.9); _o.updateMatrix(); rPiles.setMatrixAt(n++, _o.matrix); }
  const sPiles = new THREE.InstancedMesh(xPileGeo, xPileMat, 40 * 30); city.add(sPiles);
  n = 0; for (let i = 0; i < 40; i++) for (let j = 0; j < 30; j++) { _o.position.set(SAL.x - 20 + i + 0.5, -0.7, SAL.z - 15 + j + 0.5); _o.updateMatrix(); sPiles.setMatrixAt(n++, _o.matrix); }
  rPiles.visible = sPiles.visible = false; rPiles.frustumCulled = sPiles.frustumCulled = piles.frustumCulled = false;
  const salIsland = islands.find(i => i.sal);
  // outer islands ("118 islands")
  const outer = [];
  const rO = rng(77);
  for (let k = 0; k < 40 && outer.length < 30; k++) {
    const a = rO() * Math.PI * 2, r = 330 + rO() * 220, x = Math.cos(a) * r * 1.1, z = -100 + Math.sin(a) * r * 0.8;
    if (z > 300) continue;
    const w = 22 + rO() * 26, d = 18 + rO() * 18;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rO() * 0.6; scene.add(g);
    g.add(mergeItems(islandItems(rO, w, d, { hMin: 7, hMax: 12 }), { cast: false }));
    outer.push({ g, a });
  }
  // a long Giudecca-like strip to the south
  for (let k = 0; k < 5; k++) { const g = new THREE.Group(); g.position.set(-200 + k * 90, 0, 175); scene.add(g); g.add(mergeItems(islandItems(rO, 80, 26), { cast: false })); outer.push({ g, a: 1.5 }); }

  // canal traffic
  const gondolas = [], rG = rng(44);
  const RII = [-182, -130, -78, -26, 26, 78, 130, 182];
  for (let k = 0; k < 14; k++) {
    const g = gondola(kit, city); const xr0 = RII[k % RII.length];
    gondolas.push({ g, mode: 'z', x: xr0 + (rG() < 0.5 ? -1.2 : 1.2), p0: rG() * 300, v: (rG() < 0.5 ? -1 : 1) * (2.2 + rG()) });
  }
  // two on the rio next to the site (hook of S16)
  gondolas.push({ g: gondola(kit, city), mode: 'z', x: 24.8, p0: 40, v: -2.6 });
  gondolas.push({ g: gondola(kit, city), mode: 'z', x: 27.2, p0: 130, v: 2.4 });
  const gcBoats = [];
  for (let k = 0; k < 9; k++) {
    const g = k % 3 === 0 ? vaporetto(kit, city) : k % 3 === 1 ? barge(kit, city, rG) : gondola(kit, city);
    gcBoats.push({ g, z: GC + [-10, 0, 10][k % 3] * (k % 2 ? 1 : -0.9), p0: k * 60, v: (k % 2 ? 1 : -1) * (3 + rG() * 2.5) });
  }
  // Gus's gondola (S17) on the Grand Canal
  const gusBoat = gondola(kit, city); const GBZ = GC + 7, GBV = 1.6, GBX0 = -40;
  const gbx = t => GBX0 + (t - T0(17)) * GBV;
  // walkers on the fondamenta
  const walkers = [];
  for (let k = 0; k < 90; k++) {
    const isl = [XC[k % 9], [...ZS, ...ZN][Math.floor(rG() * 9)]];
    if (isl[0] === 0 && isl[1] === 0) continue;
    const p = kit.person(city, [0, 0.6, 0], 1); walkers.push({ p, x: isl[0], z: isl[1] + (rG() < 0.5 ? -15 : 15), ph: rG() * 40, v: (rG() < 0.5 ? -1 : 1) * (1 + rG() * 0.6) });
  }
  // tide arrows + dirty water patches (S16)
  const tide = new THREE.Group(); scene.add(tide);
  const tideMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  const arrows = [];
  for (let k = 0; k < 10; k++) {
    const a = new THREE.Group(); tide.add(a);
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.15, 0.9), tideMat); b.position.set(1.6, 0.2, s * 1.4); b.rotation.y = s * 0.6; a.add(b); }
    a.userData = { z: GC + ((k % 3) - 1) * 9, p0: k * 26 };
    arrows.push(a);
  }
  const dirtMat = new THREE.MeshBasicMaterial({ color: 0x6d5a35, transparent: true, opacity: 0.6, depthWrite: false });
  const dirt = [];
  for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.6 + rG() * 1.4, 10), dirtMat); m.rotation.x = -Math.PI / 2; scene.add(m); m.userData = { x: RII[k % 8], ph: rG() }; dirt.push(m); }

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gusBub = kit.bubble(scene, 'Sing for me!', [0, 0, 0], 1.5); gusBub.visible = false;
  const gonBub = kit.bubble(scene, 'Ten euros.', [0, 0, 0], 1.5); gonBub.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); nextBub.visible = false;

  // ---------------- labels ----------------
  const L = (txt, h, opt) => { const s = kit.label(scene, txt, [0, 0, 0], h, opt); s.visible = false; return s; };
  const lblMud = L('SOFT MUD', 3.0, { color: '#f3dcc0' });
  const lblCar = L('CARANTO', 3.4, { color: '#ffd27a' });
  const lbl9 = L('≈ 9 PILES PER m²', 2.4);
  const lblO2 = L('NO OXYGEN', 3.0, { color: '#cfeeff' });
  const lblStone = L('ISTRIAN STONE', 2.2);
  const lbl118 = L('118 ISLANDS', 22);
  const lbl12k = L('≈ 12,000 PILES', 9);
  const lbl1m = L('≈ 1,000,000 PILES', 9);
  const title = L('VENICE', 14);
  const sub = L('the city on wooden piles', 6);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showL = (o, t, a, b, pos) => { if (pos) o.position.set(...pos); vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };

  const tRialto = wordAt(/rialto/i, T0(18)) ?? T0(18) + 3.5;
  const t12 = wordAt(/^12|twelve/i, T0(18)) ?? tRialto + 1.4;
  const tDome = (wordAt(/^dome/i, T0(18)) ?? T0(18) + 7.0) - 0.15;
  const t118 = wordAt(/^118|hundred/i, T0(18)) ?? T0(18) + 1.5;
  const tMil = wordAt(/million/i, tDome) ?? tDome + 1.2;

  // ---------------- timeline ----------------
  on(t => {
    const cityOn = t >= T0(14);
    const fx = t < T0(14) ? 0 : t < T0(17) ? 20 : t < T0(18) ? gbx(t) : t < tDome ? 40 : SAL.x;
    const fz = t < T0(14) ? 4 : t < T0(18) ? -60 : SAL.z;
    focusSun(fx, fz);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // reeds sway, lagoon boats
    reeds.forEach(r => { r.m.visible = !cityOn; r.m.rotation.z = Math.sin(t * 2.2 + r.ph) * 0.08; r.m.rotation.x = Math.cos(t * 1.7 + r.ph) * 0.05; });
    lagoonBoats.forEach((b, k) => { const x = -300 + (((b.x0 + b.v * t) % 600) + 600) % 600; b.g.position.set(k === 0 ? -64 + t * b.v * 1.4 : x, 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.visible = !cityOn || k >= 4; b.g.position.y = Math.sin(t * 2 + k) * 0.08; });
    fishers.forEach((p, k) => (p.rotation.y = Math.sin(t * 1.3 + k) * 0.6));
    mudInner.visible = !cityOn;

    // chunk lift (S4-S13)
    const lift = t < T0(4) ? 0 : t < T0(14) ? LIFT * prog(t, T0(4) + 0.15, 1.5, ease.out) : 0;
    site.position.y = lift;
    const xray = t >= T0(4) && t < T0(14) ? prog(t, T0(4) + 1.2, 0.6) : 0;
    xr.opacity = 1 - 0.5 * xray; xr.depthWrite = xray < 0.5;
    carMat.emissiveIntensity = (t >= T0(4) && t < T0(6)) ? 0.35 * (0.5 + 0.5 * Math.sin((t - T0(4)) * 7)) * prog(t, T0(4) + 1.8, 0.4) : 0;
    skinMat.color.set(cityOn ? PAVE : 0x8a7357);
    skin.visible = !(t >= T0(4) && t < T0(14)); mudTop.visible = t < T0(4);        // x-ray: show the mud top through the transparent layer

    // naive house: drop (S1), sink + tilt (S3)
    naive.visible = t >= T0(1) + 0.1 && t < T0(5);
    if (naive.visible) {
      const drop = prog(t, T0(1) + 0.1, 0.7, ease.in), wob = t > T0(1) + 0.8 ? Math.sin((t - T0(1)) * 18) * 0.02 * Math.exp(-(t - T0(1) - 0.8) * 3) : 0;
      const sink = prog(t, T0(3) + 0.2, D(3) - 0.2, ease.inOut);
      naive.position.y = 0.25 + (1 - drop) * 30 - sink * 4.2;
      naive.rotation.z = wob + 0.22 * sink + (t > T0(2) ? Math.sin(t * 9) * 0.012 * (1 - sink) : 0);
      naive.rotation.x = 0.1 * sink;
    }
    cracks.forEach((c, k) => { const s = prog(t, T0(3) + 0.8 + k * 0.6, 0.4, ease.out); c.visible = s > 0.01; c.scale.set(1, Math.max(0.01, s), 1); });
    rings.forEach((m, k) => { const u = ((t - T0(3)) * 0.8 + k / 4) % 1; m.visible = t >= T0(3) && t < T0(4); m.scale.setScalar(1 + u * 1.6); m.material.opacity = 0.6 * (1 - u); });
    showL(glub, t, T0(3) + 1.4, T0(4), [6, 10.5 - prog(t, T0(3), D(3)) * 3, FZ + 6]);

    // layer labels (S4)
    showL(lblMud, t, T0(4) + 1.4, T0(5), [-11, lift + 3.6, CD / 2 + 1]);
    showL(lblCar, t, T0(4) + 2.6, T0(5) + 1.6, [0, lift - 10.5, CD / 2 + 1]);

    // piles
    for (let k = 0; k < pl.length; k++) {
      const p = pl[k], kk = t < p.ts ? -1 : prog(t, p.ts, 0.32, ease.in);
      if (kk < 0 || t >= T0(14)) _o.scale.set(0, 0, 0); else _o.scale.set(1, 1, 1);
      _o.position.set(p.x, 0.27 + (1 - Math.max(0, kk)) * 9, p.z); _o.updateMatrix(); piles.setMatrixAt(k, _o.matrix);
    }
    piles.instanceMatrix.needsUpdate = true;
    piles.visible = t >= pA && t < T0(14);
    // driver follows the pile currently going in (S5 only)
    driver.visible = t >= T0(5) + 0.4 && t < T0(6);
    if (driver.visible) {
      let cur = pl[0]; for (const p of pl) { if (p.ts <= t) cur = p; else break; }
      driver.position.set(cur.x, 0.27, cur.z);
      const ph = ((t - cur.ts) / 0.32);
      hammer.position.y = 2.5 + 8 * Math.abs(Math.cos(Math.min(1, ph) * Math.PI / 2 + t * 4));
    }
    workers.forEach((p, k) => { p.visible = t >= T0(5) && t < T0(14); p.position.y = 0.27 + Math.abs(Math.sin(t * 7 + k)) * 0.15; });
    raft.visible = t >= T0(5) && t < T0(6) + 0.1;
    raft.position.set(-34 + prog(t, T0(5), D(5) + 1, ease.out) * 10, 0.1, 22);
    raft.rotation.y = 0.2 + Math.sin(t) * 0.04;

    // rot log (S7)
    rotLog.visible = t >= T0(5) && t < T0(9);
    const rot = prog(t, T0(7) + 0.2, D(7) + 0.6, ease.inOut);
    logMat.color.setHex(0x9a7048).lerp(new THREE.Color(0x3d3326), rot);
    rotLog.scale.set(1 - 0.45 * rot, 1 - 0.15 * rot, 1); rotLog.position.y = 0.85 - 0.25 * rot;
    shrooms.forEach(g => { g.visible = t >= T0(7) && t < T0(9); if (g.visible) kit.popScale(g, prog(t, T0(7) + 0.15 + g.userData.t * 1.0, 0.35, ease.back)); });

    // water layer (S8+), O2 bubbles bouncing off (S9), minerals (S10)
    wl.visible = t >= T0(8) && t < T0(14);
    wl.scale.y = Math.max(0.01, prog(t, T0(8), 0.8, ease.out));
    o2.forEach(m => { const U = m.userData; m.visible = t >= T0(9) + 0.3 && t < T0(10); if (!m.visible) return;
      const tau = (t - T0(9)) * 0.9 + U.ph; m.position.set(U.x, 2.25 + U.h * Math.abs(Math.cos(Math.PI * tau)), U.z); m.scale.setScalar(1 + 0.35 * Math.exp(-8 * Math.abs(Math.cos(Math.PI * tau)))); });
    showL(lblO2, t, T0(9) + 0.6, T0(10), [0, lift + 15.5, FZ - 2]);
    const hard = prog(t, T0(10) + 0.3, D(10) - 0.5);
    pileMat.color.setHex(0x8b6238).lerp(new THREE.Color(0x8e8c84), hard);
    pileMat.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.25 * Math.max(0, Math.sin((t - T0(10)) * 5)) : 0;
    minerals.forEach(m => { const U = m.userData; m.visible = t >= T0(10) && t < T0(11); if (!m.visible) return; const u = ((t - T0(10)) * 0.55 + U.ph) % 1; m.position.set(U.x, 7 - u * 15, U.z + 0.2); m.rotation.y = t * 3 + U.ph * 6; });

    // platform (S12): planks slide, stone drops
    planks.forEach(p => { const ta = T0(12) + 0.1 + (p.axis === 'x' ? p.k * 0.08 : 1.0 + p.k * 0.08); const k = prog(t, ta, 0.45, ease.out);
      p.m.visible = t >= ta && t < T0(14) + 999; p.m.position.copy(p.home); if (p.axis === 'x') p.m.position.x -= (1 - k) * 26; else p.m.position.z -= (1 - k) * 26; });
    stones.forEach(m => { const ta = T0(12) + 2.1 + m.userData.n * 0.045; const k = prog(t, ta, 0.35, ease.in); m.visible = t >= ta; m.position.copy(m.userData.home); m.position.y += (1 - k) * 10; });
    showL(lblStone, t, T0(13) + 0.4, T0(14), [5, lift + STOP - 2.1, FZ + 8]);
    showL(lbl9, t, T0(6) + 0.4, T0(7), [0, lift + 1.0, FZ - 8.5]);
    // walls (S13) rise; damp climbs the bad post; drops bounce off the stone
    const wk = prog(t, T0(13) + 1.0, 2.6, ease.out);
    walls.visible = t >= T0(13) + 1.0; walls.scale.y = Math.max(0.01, wk);
    badPost.visible = damp.visible = t >= T0(13) && t < T0(14);
    damp.scale.y = Math.max(0.01, 1.5 + 4.2 * prog(t, T0(13) + 0.4, D(13) - 0.6, ease.inOut));
    drops.forEach(m => { const U = m.userData; m.visible = t >= T0(13) && t < T0(14); if (!m.visible) return;
      const u = ((t - T0(13)) * 1.3 + U.ph) % 1, yy = 1.8 + Math.sin(u * Math.PI) * (STOP - 1.95);
      const e = 6.35; const pos = [[U.u, e], [e, U.u], [U.u, -e], [-e, U.u]][U.side]; m.position.set(pos[0], yy, FZ + pos[1]); });

    // city (S14+): islands pop in by distance from the site
    city.visible = cityOn; siteHouses.visible = cityOn;
    islands.forEach(isl => { const ta = T0(14) + 0.15 + isl.d / 330 * 1.9; kit.popScale(isl.g, t < ta ? 0 : prog(t, ta, 0.45, ease.back)); });
    if (cityOn) kit.popScale(siteHouses, prog(t, T0(14) + 0.1, 0.4, ease.back));
    bridges.visible = t >= T0(14) + 1.8;
    outer.forEach((o, k) => { const ta = k >= 30 ? T0(14) + 1.5 : T0(18) + 0.2 + (k / 30) * 2.4; kit.popScale(o.g, t < ta ? 0 : prog(t, ta, 0.5, ease.back)); });
    gondolas.forEach(G => { const z = 100 - (((G.p0 + G.v * t) % 400) + 400) % 400; G.g.position.set(G.x, 0.15, z); G.g.rotation.y = G.v > 0 ? Math.PI / 2 : -Math.PI / 2; G.g.userData.oar.rotation.x = Math.sin(t * 2.5) * 0.25; });
    gcBoats.forEach(B => { const x = -300 + (((B.p0 + B.v * t) % 600) + 600) % 600; B.g.position.set(x, 0.15 + Math.sin(t * 2 + B.p0) * 0.05, B.z); B.g.rotation.y = B.v > 0 ? 0 : Math.PI; });
    walkers.forEach(w => { const u = ((w.ph + w.v * t) % 36 + 36) % 36 - 18; w.p.position.set(w.x + u, 0.6 + Math.abs(Math.sin(t * 8 + w.ph)) * 0.08, w.z); });
    tide.visible = t >= T0(16) && t < T0(18);
    arrows.forEach(a => { const x = 240 - (((a.userData.p0 + (t - T0(16)) * 14) % 260) + 260) % 260; a.position.set(x, 0, a.userData.z); a.rotation.y = Math.PI; });
    dirt.forEach(m => { const U = m.userData, u = ((t - T0(16)) * 0.35 + U.ph) % 1; m.visible = t >= T0(16) && t < T0(17); m.position.set(U.x, 0.12, lerp(-20, -100, u) + (u > 0.85 ? 0 : 0)); if (u > 0.85) { m.position.z = -100 - (u - 0.85) * 120; m.position.x = U.x - (u - 0.85) * 160; } m.material.opacity = 0.6; });

    // Gus's gondola + the gag (S17)
    const gx = t < T0(17) ? GBX0 : gbx(t);
    gusBoat.position.set(gx, 0.15, GBZ); gusBoat.userData.oar.rotation.x = Math.sin(t * 2.5) * 0.25;
    let gusOn = false;
    if (t >= T0(17) - 0.2 && t < T0(18)) {
      gusOn = true; const k = prog(t, T0(17) - 0.2, 1.1, ease.out);
      gus.position.set(gx + 4.6 + lerp(-14, 0, k), 0.75 + lerp(9, 0, k), GBZ + lerp(10, 0, k)); gus.rotation.y = lerp(0.6, Math.PI * 0.62, k); gus.userData.flap(t, k < 0.98);
      if (k >= 0.98) gus.rotation.z = Math.sin(t * 6) * 0.08;
    } else if (t >= T0(19) + 1.4) {
      gusOn = true; const k = prog(t, T0(19) + 1.4, 1.6, ease.out);
      gus.scale.setScalar(3);
      gus.position.set(SAL.x + lerp(40, 0, k), SAL_TOP + lerp(26, 0, k), SAL.z + lerp(-40, 0, k)); gus.rotation.y = lerp(-2.2, -1.9, k) + (k > 0.98 ? Math.sin(t * 2) * 0.2 : 0); gus.userData.flap(t, k < 0.98);
    }
    if (t < T0(19)) gus.scale.setScalar(1.0);
    gus.visible = gusOn;
    showL(gusBub, t, T0(17) + 1.1, T0(17) + 2.3, [gx + 4.8, 3.2, GBZ + 0.4]);
    showL(gonBub, t, T0(17) + 2.3, T0(18), [gx - 3.6, 3.4, GBZ + 0.4]);
    showL(nextBub, t, T0(20) + 0.6, 1e9, [SAL.x + 1.5, SAL_TOP + 4.6, SAL.z - 0.8]);

    // finale (S18): x-ray water, piles glow, counters
    const xw = (t >= tRialto - 0.3 && t < T0(19)) ? prog(t, tRialto - 0.3, 0.5) : 0;
    waterMat.opacity = 1 - 0.55 * xw; waterMat.depthWrite = xw < 0.3;
    rPiles.visible = xw > 0.05 && t < tDome; sPiles.visible = xw > 0.05 && t >= tDome;
    xPileMat.emissiveIntensity = 0.4 * Math.max(0, Math.sin((t - tRialto) * 4));
    salIsland.g.children[0].material.transparent = true;
    salIsland.g.children[0].material.opacity = t >= tDome && t < T0(19) ? 0.45 : 1;
    showL(lbl118, t, t118, tRialto - 0.2, [0, 70, -80]);
    showL(lbl12k, t, t12 - 0.3, tDome, [RX, 26, GC]);
    showL(lbl1m, t, tDome + 0.35, T0(19), [SAL.x, 50, SAL.z]);

    // reveal (S19-S20)
    showL(title, t, T0(19) + 0.5, T0(20), [SAL.x, 88, SAL.z]);
    showL(sub, t, T0(19) + 1.0, T0(20), [SAL.x, 67, SAL.z]);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const LT = LIFT + 0.3;               // top of the lifted chunk
  dir.add({ t0: 0, from: { pos: [-82, 2.2, 84], look: [-44, 1.4, 52] }, to: { pos: [-20, 4.5, 38], look: [0, 2, 6] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(1), from: { pos: [36, 14, 46], look: [0, 4, FZ] }, to: { pos: [13, 5, 22], look: [0, 4, FZ] }, drift: 0.9 })
    .add({ t0: T0(3), from: { pos: [-28, 8, 38], look: [0, 2, FZ] }, to: { pos: [-12, 3.5, 22], look: [0, 1, FZ] }, drift: 0.6 })
    .add({ t0: T0(4), from: { pos: [34, 5, 62], look: [0, 6, 0] }, to: { pos: [-14, 15, 46], look: [0, 9, 2] }, push: 0.04, drift: 0.5 })
    .add({ t0: T0(5), from: { pos: [44, LT + 12, 48], look: [0, LT - 4, FZ] }, to: { pos: [18, LT + 5, 34], look: [0, LT - 3, FZ] }, drift: 0.6 })
    .add({ t0: T0(6), from: { pos: [0, LT + 36, FZ + 22], look: [0, LT, FZ + 1] }, to: { pos: [0, LT + 18, FZ + 10], look: [0, LT, FZ] }, drift: 1.1 })
    .add({ t0: T0(7), from: { pos: [-3, LT + 5, 19], look: [-14, LT + 0.6, 10] }, to: { pos: [-10, LT + 2.5, 15], look: [-14, LT + 0.6, 10] }, push: 0.05, drift: 1.0 })
    .add({ t0: T0(8), from: { pos: [42, LT + 16, 46], look: [0, LT - 2, FZ] }, to: { pos: [10, LT + 6, 28], look: [0, LT, FZ] }, drift: 1.1 })
    .add({ t0: T0(10), from: { pos: [24, LT + 6, 30], look: [0, LT - 4, FZ + 2] }, to: { pos: [4, LT + 1, 21], look: [0, LT - 4, FZ + 2] }, drift: 0.8 })
    .add({ t0: T0(11), from: { pos: [-30, LT + 2.5, 20], look: [0, LT + 0.5, FZ] }, to: { pos: [20, LT + 7, 24], look: [0, LT + 1, FZ] }, push: 0.05, drift: 0.4 })
    .add({ t0: T0(13), from: { pos: [-30, LT + 8, 30], look: [-4, LT + 4, FZ] }, to: { pos: [-12, LT + 5, 26], look: [-4, LT + 4.5, FZ] }, drift: 0.7 })
    .add({ t0: T0(14), from: { pos: [22, 22, 46], look: [0, 6, FZ] }, to: { pos: [150, 150, 210], look: [0, 0, -70] }, push: 0, drift: 0.2 })
    .add({ t0: T0(15), from: { pos: [26, 7, 72], look: [26, 3, 30] }, to: { pos: [26, 10, -50], look: [10, 1, -118] }, push: 0, drift: 0.05 })
    .add({ t0: T0(17), from: { pos: [gbx(T0(17)) + 11, 5, GBZ + 11], look: [gbx(T0(17)) + 1, 1.8, GBZ] }, to: { pos: [gbx(T1(17)) - 3, 3.6, GBZ + 11], look: [gbx(T1(17)) + 0.6, 1.9, GBZ] }, ease: ease.linear, push: 0, drift: 0.3 })
    .add({ t0: T0(18), from: { pos: [250, 175, 230], look: [0, 0, -80] }, to: { pos: [RX + 46, 26, GC + 46], look: [RX, 6, GC] }, push: 0, drift: 0.2 })
    .add({ t0: tDome, from: { pos: [SAL.x + 60, 26, SAL.z - 85], look: [SAL.x, 18, SAL.z] }, to: { pos: [SAL.x + 42, 16, SAL.z - 62], look: [SAL.x, 16, SAL.z] }, push: 0, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [SAL.x + 170, 9, GC], look: [SAL.x, 26, SAL.z] }, to: { pos: [SAL.x + 9, SAL_TOP + 4, SAL.z - 9], look: [SAL.x, SAL_TOP + 2.5, SAL.z] }, push: 0, drift: 0.25 });
  dir.punch([T0(2), wordAt(/^nine|^9/i, T0(6)), T0(8), T0(15), t118, t12, tMil, T0(19) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks for close shots
  const occ = []; city.traverse(o => o.isMesh && !o.isInstancedMesh && occ.push(o));
  [[[gbx(T0(17)) + 11, 5, GBZ + 11], [gbx(T0(17)) + 4.6, 1, GBZ], 'S17a'], [[gbx(T1(17)) - 3, 3.6, GBZ + 11], [gbx(T1(17)) + 4.6, 1, GBZ], 'S17b']]
    .forEach(([a, b, nm]) => { if (!kit.isClear(occ.filter(o => !gusBoat.getObjectById(o.id)), a, b, 0.5)) console.error('blocked shot', nm); });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: T0(3) + 1.4, type: 'pop' }, { t: T0(4) + 1.4, type: 'pop' }, { t: T0(4) + 2.6, type: 'pop' });
  [0, 0.6, 1.3, 2.1, 2.9, 3.6].forEach(d => sfx.push({ t: T0(5) + 1.0 + d, type: 'thud' }));
  sfx.push({ t: T0(6) + 0.4, type: 'pop' }, { t: T0(8), type: 'ding' }, { t: T0(9) + 0.6, type: 'pop' }, { t: T0(12) + 2.2, type: 'thud' }, { t: T0(13) + 0.4, type: 'pop' }, { t: T0(15), type: 'ding' });
  sfx.push({ t: T0(17) + 1.1, type: 'pop' }, { t: T0(17) + 2.3, type: 'pop' }, { t: t118, type: 'pop' }, { t: t12, type: 'pop' }, { t: tDome + 0.35, type: 'pop' }, { t: T0(19) + 0.5, type: 'ding' }, { t: T0(20) + 0.6, type: 'pop' });

  console.error(`venice: ${pl.length} piles, ${islands.length} islands, ${outer.length} outer`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
