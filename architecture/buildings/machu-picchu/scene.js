// Machu Picchu — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { NT, TD, TH, TZ0, tx0, tx1, tTop, RIVER_R, TRAIN_R, heightAt, buildTerrain, inst, reinst, incaHouse, trapGeo, llama, tube, segBox } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const world = new THREE.Group(); scene.add(world);           // everything lives here (so earthquakes can shake it)

  // ---------------- materials ----------------
  // ashlar texture (granite blocks with dark joints)
  const ashlarTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(9);
    g.fillStyle = '#5b5549'; g.fillRect(0, 0, 512, 512);
    let y = 0;
    while (y < 512) {
      const h = 40 + Math.floor(r() * 30); let x = -Math.floor(r() * 60);
      while (x < 512) { const w = 60 + Math.floor(r() * 80), v = 190 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${v},${v - 6},${v - 18})`; g.fillRect(x + 3, y + 3, w - 6, Math.min(h, 512 - y) - 6); x += w; }
      y += h;
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  })();
  const M = {
    stone: new THREE.MeshStandardMaterial({ color: 0xffffff, map: ashlarTex, roughness: 0.92 }),
    wallStone: kit.mat(0xb9b2a2), terraceTop: kit.mat(0x8cc46a), dark: kit.mat(0x2a241e), thatch: kit.mat(0xc79a4c),
    water: kit.mat(0x58b6e6, { roughness: 0.2, emissive: 0x2a86c4, emissiveIntensity: 0.35 }),
    doorGeo: trapGeo(1.1, 0.8, 1.9, 0.08), nicheGeo: trapGeo(0.6, 0.45, 0.8, 0.08),
  };
  M.doorGeo.translate(0, 0, 0);

  // ---------------- terrain, river, valley ----------------
  const terrain = buildTerrain(world);
  const terrMat = terrain.material;
  kit.water(world, [1100, 1100], [0, -121, 0]);
  const rT = rng(21);
  // cloud-forest trees (instanced), kept off the town, the terraces, the road and the river
  const road = [];
  { const zs = [-134, -121, -108, -95, -82, -69, -56, -43, -30, -22];
    zs.forEach((z, i) => road.push([i === zs.length - 1 ? -8 : (i % 2 ? 38 : -38), z])); }
  const roadPts = [];
  for (let i = 0; i < road.length - 1; i++) for (let s = 0; s < 8; s++) {
    const [ax, az] = road[i], [bx, bz] = road[i + 1], x = lerp(ax, bx, s / 8), z = lerp(az, bz, s / 8);
    roadPts.push(V3(x, heightAt(x, z) + 0.45, z));
  }
  roadPts.push(V3(road.at(-1)[0], 0.3, road.at(-1)[1]));
  const nearRoad = (x, z) => roadPts.some(p => Math.abs(p.x - x) < 7 && Math.abs(p.z - z) < 7);
  const trees = [];
  for (let n = 0; n < 5200; n++) {
    const x = -470 + rT() * 940, z = -470 + rT() * 940, h = heightAt(x, z), r = Math.hypot(x, z);
    if (Math.abs(r - RIVER_R) < 22 || h > 105 || h < -120) continue;
    if (x > -84 && x < 78 && Math.abs(z) < 26) continue;
    if (x > -68 && x < 64 && z > 16 && z < 96) continue;
    if (Math.abs(r - TRAIN_R) < 6) continue;
    if (x > -60 && x < 60 && z < -18 && z > -140 && nearRoad(x, z)) continue;
    const s = 1 + rT() * 1.6;
    trees.push({ p: [x, h + 1.2 * s, z], s: [s, s * 1.3, s], r: rT() * 6, c: [0x4f9a4a, 0x3d8040, 0x5faa52, 0x2f6e3a][n % 4] });
  }
  const forest = inst(world, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 0.9 }), trees, new THREE.IcosahedronGeometry(1.7, 0));
  // the trees on the ridge before you clear it (S0) — they shrink away in S1
  const ridgeTrees = [];
  for (let n = 0; n < 420; n++) {
    const x = -80 + rT() * 152, z = -24 + rT() * 115;
    if (z > 20 && (x < -64 || x > 60)) continue;
    const s = 1 + rT() * 1.3;
    ridgeTrees.push({ p: [x, heightAt(x, z) + 1.2 * s, z], s: [s, s * 1.3, s], r: rT() * 6, c: [0x4f9a4a, 0x3d8040, 0x5faa52][n % 3], d: rT() });
  }
  const ridgeTreeM = inst(world, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }), ridgeTrees, new THREE.IcosahedronGeometry(1.7, 0));

  // bus road up the north slope + buses
  const roadG = new THREE.Group(); world.add(roadG);
  for (let i = 0; i < roadPts.length - 1; i++) segBox(roadG, roadPts[i], roadPts[i + 1], 3.2, 0.3, kit.mat(0xa59c8a));
  const segLen = []; let roadLen = 0; for (let i = 0; i < roadPts.length - 1; i++) { const l = roadPts[i].distanceTo(roadPts[i + 1]); segLen.push(l); roadLen += l; }
  const roadAt = s => { s = ((s % roadLen) + roadLen) % roadLen; for (let i = 0; i < segLen.length; i++) { if (s <= segLen[i]) return { p: roadPts[i].clone().lerp(roadPts[i + 1], s / segLen[i]), d: roadPts[i + 1].clone().sub(roadPts[i]) }; s -= segLen[i]; } return { p: roadPts.at(-1).clone(), d: V3(1, 0, 0) }; };
  const buses = [0, 1, 2].map(n => {
    const g = new THREE.Group(); world.add(g);
    kit.box(g, [2.5, 2.4, 10], 0xf3f1ea, [0, 0.4, 0]); kit.box(g, [2.55, 0.9, 9.6], 0x2f4d3a, [0, 1.6, 0.1]); kit.box(g, [2.6, 0.4, 10.1], 0x3b8f5a, [0, 0.5, 0]);
    return { g, s0: n * roadLen / 3, v: n % 2 ? 7 : -7 };
  });
  // train along the Urubamba
  const trainCars = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); world.add(g);
    kit.box(g, [3, 3.2, 12], n === 0 ? 0x1f3f7a : 0x2f5fa8, [0, 0.5, 0]); kit.box(g, [3.05, 0.6, 12.05], 0xf2c14e, [0, 1.7, 0]); kit.box(g, [3.1, 0.8, 12.1], 0x8fc0e8, [0, 2.4, 0]);
    trainCars.push(g);
  }
  for (let a = 0; a < 96; a++) { const a0 = a / 96 * Math.PI * 2, a1 = (a + 1) / 96 * Math.PI * 2;
    segBox(world, V3(Math.cos(a0) * TRAIN_R, -115.7, Math.sin(a0) * TRAIN_R), V3(Math.cos(a1) * TRAIN_R, -115.7, Math.sin(a1) * TRAIN_R), 3.2, 0.3, kit.mat(0x6b6257)); }
  // Aguas Calientes, the town down by the river
  { const r = rng(4), g = new THREE.Group(); world.add(g);
    for (let n = 0; n < 140; n++) { const a = -2.05 + r() * 0.5, rr = 292 + r() * 24, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      if (heightAt(x, z) > -110) continue;
      const h = 4 + r() * 10; kit.box(g, [5 + r() * 4, h, 5 + r() * 4], [0xf1e4cf, 0xe6c9a8, 0xd9d2c4, 0xf4f1ea, 0xc96f53][n % 5], [x, -116.5, z]); } }
  // clouds clinging to the peaks (drifting)
  const clouds = [];
  const cloudM = kit.mat(0xffffff, { transparent: true, opacity: 0.85, unique: true });
  [[150, 70, 40], [190, 40, -50], [-230, 120, 40], [-300, 90, -80], [260, 30, 160], [-120, 60, 230], [60, 50, -260]].forEach(([x, y, z], n) => {
    const g = new THREE.Group(); g.position.set(x, y, z); world.add(g);
    for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(7 + rT() * 6, 0), cloudM); m.position.set((k - 2.5) * 8, rT() * 4, rT() * 8); g.add(m); }
    clouds.push({ g, x, z, n });
  });

  // ---------------- terraces (+z slope) ----------------
  const terr = [];
  const SX0 = 46, SX1 = 56;                         // sectioned part of terraces 1..5
  for (let k = 0; k < NT; k++) {
    const g = new THREE.Group(); world.add(g);
    const zb = TZ0 + k * TD, zf = zb + TD, top = tTop(k), bot = top - TH - 5;
    const x0 = tx0(k), x1 = k >= 1 && k <= 5 ? SX0 : tx1(k);
    const wall = kit.box(g, [x1 - x0, top - bot, TD], 0, [(x0 + x1) / 2, bot, zb + TD / 2], { material: M.wallStone });
    kit.box(g, [x1 - x0 - 0.6, 0.15, TD - 0.7], 0, [(x0 + x1) / 2, top, zb + TD / 2 - 0.3], { material: M.terraceTop });
    let cover = null;
    if (k >= 1 && k <= 5) {
      cover = new THREE.Group(); g.add(cover);
      kit.box(cover, [SX1 - SX0, top - bot, TD], 0, [(SX0 + SX1) / 2, bot, zb + TD / 2], { material: M.wallStone });
      kit.box(cover, [SX1 - SX0 - 0.3, 0.15, TD - 0.7], 0, [(SX0 + SX1) / 2, top, zb + TD / 2 - 0.3], { material: M.terraceTop });
    }
    terr.push({ g, k, zb, zf, top, x0, x1: tx1(k), cover });
  }
  // crop rows on the terraces
  const crops = [];
  terr.forEach(T => { for (let x = T.x0 + 2; x < T.x1 - 2; x += 1.6) if ((x + T.k * 7) % 11 > 2) crops.push({ p: [x, T.top + 0.5, T.zb + 1.6], s: [0.5, 0.8, 0.5], c: T.k % 3 ? 0x6fae4a : 0xd8b64a }); });
  const cropM = inst(world, new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }), crops, new THREE.ConeGeometry(0.6, 1, 5));
  // drain holes in every terrace wall + water spouts out of them
  const holes = [];
  terr.forEach(T => { for (let x = T.x0 + 3 + (T.k % 2) * 3; x < T.x1 - 2; x += 6.5) holes.push({ p: [x, T.top - TH + 0.4, T.zf + 0.02], s: [0.5, 0.45, 0.12], k: T.k }); });
  const holeM = inst(world, M.dark, holes, null, false);
  const spoutList = holes.map(h => ({ p: [h.p[0], h.p[1] - 0.15, h.p[2] + 0.45], s: [0.34, 0.34, 1.7], rx: 0.9, k: h.k }));
  const spouts = inst(world, M.water, spoutList, null, false);
  const dropsOut = inst(world, M.water, holes.map(h => ({ p: h.p, s: [0.16, 0.16, 0.16], k: h.k })), new THREE.SphereGeometry(1.6, 6, 4), false);

  // the cutaway section: layers inside terraces 1..5 (x 46..56)
  const LAY = [{ n: 'BIG STONES', h: 1.1, c: 0x8b857a }, { n: 'GRAVEL', h: 0.8, c: 0xa9a295 }, { n: 'SAND', h: 0.55, c: 0xe2cf9c }, { n: 'TOPSOIL', h: 0.57, c: 0x5a3e28 }];
  const layerGroups = LAY.map(() => { const g = new THREE.Group(); world.add(g); g.visible = false; return g; });
  const sectionBase = new THREE.Group(); world.add(sectionBase); sectionBase.visible = false;
  const rS = rng(77), bigList = [], gravList = [];
  for (let k = 1; k <= 5; k++) {
    const T = terr[k], base = T.top - TH, zb = T.zb, zf = T.zf - 0.9;
    kit.box(sectionBase, [SX1 - SX0, 5, TD], 0x6e5a45, [(SX0 + SX1) / 2, base - 5, zb + TD / 2]);              // subsoil
    kit.box(sectionBase, [SX1 - SX0, TH + 0.2, 0.9], 0, [(SX0 + SX1) / 2, base, T.zf - 0.45], { material: M.wallStone });   // retaining wall
    let y = base;
    LAY.forEach((L, li) => {
      kit.box(layerGroups[li], [SX1 - SX0 - 0.3, L.h, zf - zb], L.c, [(SX0 + SX1) / 2 - 0.15, y, (zb + zf) / 2]);
      if (li === 0) for (let z = zb + 0.45; z < zf - 0.3; z += 0.85) for (let yy = y + 0.4; yy < y + L.h; yy += 0.7) bigList.push({ p: [SX1 - 0.05, yy, z + (rS() - 0.5) * 0.2], s: [0.42, 0.38, 0.42], r: rS() * 3, rx: rS() * 3, li, k });
      if (li === 1) for (let z = zb + 0.15; z < zf - 0.1; z += 0.27) for (let yy = y + 0.12; yy < y + L.h; yy += 0.24) gravList.push({ p: [SX1 + 0.02, yy, z + (rS() - 0.5) * 0.08], s: [0.12, 0.11, 0.12], r: rS() * 3, rx: rS() * 3, li, k });
      if (li === 3) for (let z = zb + 0.6; z < zf - 0.3; z += 0.9) kit.box(layerGroups[li], [0.4, 0.6, 0.4], 0x6fae4a, [SX1 - 0.6, y + L.h, z]);
      L.y = L.y || []; L.y[k] = y; y += L.h;
    });
  }
  const bigM = inst(layerGroups[0], kit.mat(0x7c766b), bigList, new THREE.DodecahedronGeometry(1, 0));
  const gravM = inst(layerGroups[1], kit.mat(0x8f887c), gravList, new THREE.IcosahedronGeometry(1, 0), false);
  const layerLabels = LAY.map((L, li) => kit.label(world, L.n, [SX1 + 2.5, terr[2].top + 2.6, terr[2].zb + 1.6], 1.15));
  // water drops through the section (S8)
  const secDrops = [];
  for (let n = 0; n < 26; n++) {
    const k = 1 + (n % 5), T = terr[k];
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M.water); m.visible = false; world.add(m);
    secDrops.push({ m, k, z: T.zb + 0.4 + ((n * 0.37) % 1) * (TD - 1.6), d: (n * 0.61) % 3.2 });
  }

  // ---------------- naive version (S1-S3): houses on the bare slope ----------------
  const naive = [];
  const rN = rng(3);
  for (let n = 0; n < 11; n++) {
    const x = -34 + (n % 6) * 13 + rN() * 3, z = 30 + Math.floor(n / 6) * 16 + rN() * 4, y = heightAt(x, z - 2);
    const g = new THREE.Group(); world.add(g); g.position.set(x, y, z);
    kit.box(g, [6, 4, 5], 0x8f877a, [0, -4, 0]);
    incaHouse(g, M, [0, 0, 0], rN() * 0.4 - 0.2);
    g.visible = false; naive.push({ g, x, y, z, d: rN() });
  }
  const mudMat = kit.mat(0x4f8f48, { unique: true });
  const mud = new THREE.Mesh(new THREE.BoxGeometry(92, 1.2, 46), mudMat); mud.castShadow = mud.receiveShadow = true;
  const slopeA = Math.atan(0.72); mud.rotation.x = slopeA; mud.position.set(0, -0.72 * (45 - 20) + 0.1, 45); world.add(mud); mud.visible = false;
  const slideDir = V3(0, -0.72, 1).normalize();
  const workers = kit.crowd(world, 18, [-40, -12, 40, 12], 0, 5);
  const carryStones = workers.map(p => kit.box(p, [0.5, 0.4, 0.4], 0x9c958a, [0, 1.25, 0.35]));

  // rain + storm clouds (S2-S3, S8)
  const rainList = []; const rR = rng(8);
  for (let n = 0; n < 900; n++) rainList.push({ p: [rR(), rR(), rR()], s: [0.06, 1.6, 0.06], ph: rR() });
  const rain = inst(world, kit.mat(0xbfe0f5, { transparent: true, opacity: 0.75 }), rainList, null, false);
  const storm = [];
  for (let n = 0; n < 7; n++) { const g = new THREE.Group(); world.add(g); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(6 + rR() * 5, 0), kit.mat(0x7d8590)); m.position.set((k - 2) * 7, rR() * 3, rR() * 6); g.add(m); } g.visible = false; storm.push(g); }
  const lblRain = kit.label(world, '≈ 2 m RAIN / YEAR', [0, 24, 40], 5);

  // ---------------- the town on the saddle ----------------
  const houses = [];
  const rH = rng(1450);
  const freeZone = (x, z) => (x > -18 && x < 22) || (x > -56 && x < -41 && z > -2) || (x < -64 && z > 1 && z < 15) || (x > -24 && x < -12);
  for (let x = -76; x <= 66; x += 8.6) for (const z of [-14, -7, 0, 7, 14]) {
    const xx = x + (rH() - 0.5) * 1.6, zz = z + (rH() - 0.5) * 1;
    if (freeZone(xx, zz) || rH() < 0.12) continue;
    const rot = rH() < 0.5 ? 0 : Math.PI;
    const g = incaHouse(world, M, [xx, 0, zz], rot + (rH() - 0.5) * 0.08, 5 + rH() * 1.2, 3.8, 2.4 + rH() * 0.5);
    houses.push({ g, x: xx, z: zz, d: rH() });
  }
  // foundations + rubble drainage under the town (60% underground beat)
  const under = new THREE.Group(); world.add(under); under.visible = false;
  houses.forEach(h => kit.box(under, [6.6, 4.5, 5], 0x8a8478, [h.x, -4.6, h.z]));
  const rub = []; for (let n = 0; n < 1100; n++) { const x = -78 + rR() * 148, z = -19 + rR() * 38; rub.push({ p: [x, -0.6 - rR() * 3.4, z], s: [0.5 + rR() * 0.5, 0.4 + rR() * 0.4, 0.5 + rR() * 0.5], r: rR() * 3, rx: rR() }); }
  inst(under, kit.mat(0x9d968a), rub, new THREE.DodecahedronGeometry(1, 0), false);
  for (const z of [-17, -3, 11]) kit.box(under, [150, 0.5, 0.8], 0x58b6e6, [-4, -4.4, z]);
  const lbl60 = kit.label(world, '≈ 60% UNDERGROUND', [0, 5.5, -12], 3);
  const nTown0 = world.children.length;
  // main plaza
  kit.box(world, [34, 0.12, 26], 0xa6d77f, [2, 0, 0]);

  // temple with the ashlar wall (S11-S12): individual granite blocks
  const TZ = -17, blocks = []; let backing;
  { const r = rng(12); let y = 0; backing = kit.box(world, [17, 4.6, 1], 0, [0, 0, TZ - 0.3], { material: kit.mat(0x9a9384, { unique: true }) });
    for (let row = 0; row < 6; row++) { const h = 0.62 + r() * 0.2; let x = -8;
      while (x < 8) { const w = Math.min(8 - x, 0.9 + r() * 1.1); const v = 0.68 + r() * 0.32;
        const m = kit.box(world, [w - 0.08, h - 0.08, 0.9], 0, [x + w / 2, y, TZ + 0.2], { material: kit.mat(new THREE.Color(0.86 * v, 0.83 * v, 0.76 * v).getHex()) });
        blocks.push({ m, x: x + w / 2, y: y + h / 2, row, ph: r() * 6, sx: (r() - 0.5) * 2.4, dz: 1 + r() * 1.5 }); x += w; }
      y += h; }
    kit.box(world, [1.2, 4.4, 4.5], 0xb7b0a0, [-8.6, 0, TZ + 2]); kit.box(world, [1.2, 4.4, 4.5], 0xb7b0a0, [8.6, 0, TZ + 2]); }
  const knife = new THREE.Group(); world.add(knife);
  kit.box(knife, [0.05, 0.42, 2.0], 0xf4f8fb, [0, -0.21, -1.0], { emissive: 0x666a70, emissiveIntensity: 0.4 });
  kit.box(knife, [0.2, 0.5, 1.1], 0x6b4a2f, [0, -0.25, 0.55]);
  knife.visible = false;
  const lblMortar = kit.label(world, 'NO MORTAR', [0, 4.75, TZ + 1.5], 1.3);

  // the hall with trapezoid door + windows (S13): faces +x onto the plaza
  const HX = -14.6;
  const hall = new THREE.Group(); hall.position.set(HX, 0, 0); world.add(hall);
  const shp = new THREE.Shape(); shp.moveTo(-6, 0); shp.lineTo(6, 0); shp.lineTo(5.8, 4.6); shp.lineTo(-5.8, 4.6); shp.lineTo(-6, 0);
  const trap = (u, v, wb, wt, h) => { const p = new THREE.Path(); p.moveTo(u - wb / 2, v); p.lineTo(u + wb / 2, v); p.lineTo(u + wt / 2, v + h); p.lineTo(u - wt / 2, v + h); p.lineTo(u - wb / 2, v); return p; };
  const OPEN = [[0, 0, 1.5, 1.05, 2.6], [-3.6, 1.3, 1.1, 0.78, 1.4], [3.6, 1.3, 1.1, 0.78, 1.4]];
  OPEN.forEach(o => shp.holes.push(trap(...o)));
  const hallGeo = new THREE.ExtrudeGeometry(shp, { depth: 1, bevelEnabled: false }); hallGeo.translate(0, 0, -1);
  const hallTex = ashlarTex.clone(); hallTex.needsUpdate = true; hallTex.repeat.set(1 / 5, 1 / 3);
  const hallWall = new THREE.Mesh(hallGeo, new THREE.MeshStandardMaterial({ map: hallTex, roughness: 0.92 })); hallWall.castShadow = hallWall.receiveShadow = true;
  hallWall.rotation.y = Math.PI / 2; hallWall.rotation.z = 0; hall.add(hallWall);
  { const back = kit.box(hall, [6, 4.4, 12], 0x6f685c, [-4, 0, 0]); back.material = M.stone;
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry((() => { const s = new THREE.Shape(); s.moveTo(-4.4, 0); s.lineTo(4.4, 0); s.lineTo(0, 3.6); s.lineTo(-4.4, 0); return s; })(), { depth: 13, bevelEnabled: false }), M.thatch);
    roof.position.set(-3.6, 4.5, -6.5); roof.castShadow = true; hall.add(roof);
    kit.box(hall, [5.6, 0.1, 11.4], 0x2a241e, [-3.6, 0.05, 0]); }
  const outline = [];
  const doorPts = [[0.75, 0], [0.525, 2.6], [-0.525, 2.6], [-0.75, 0]];        // (u, v) of the door outline
  const om = kit.mat(0xff6b3d, { emissive: 0xff6b3d, emissiveIntensity: 0.8 });
  const uv2w = ([u, v]) => [HX + 0.12, v, -u];
  for (let i = 0; i < 3; i++) outline.push(kit.rod(world, uv2w(doorPts[i]), uv2w(doorPts[i + 1]), 0.09, 0, { material: om }));
  for (const o of OPEN.slice(1)) { const [u, v, wb, wt, h] = o; const P = [[u + wb / 2, v], [u + wt / 2, v + h], [u - wt / 2, v + h], [u - wb / 2, v], [u + wb / 2, v]];
    for (let i = 0; i < 4; i++) outline.push(kit.rod(world, uv2w(P[i]), uv2w(P[i + 1]), 0.07, 0, { material: om })); }
  const lblTrap = kit.label(world, 'LEANS INWARD', [HX + 1, 4.0, 0], 1.1);

  // ---------------- water: spring, channel, sixteen fountains ----------------
  const spring = V3(-150, heightAt(-150, -12) + 0.3, -12);
  kit.box(world, [5, 0.5, 4], 0x8d877b, [spring.x, spring.y - 0.4, spring.z]);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.2, 14), M.water); pool.position.copy(spring).add(V3(0, 0.15, 0)); world.add(pool);
  for (let n = 0; n < 9; n++) { const a = n / 9 * 6.28; const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), kit.mat(0x8d877b)); m.position.set(spring.x + Math.cos(a) * 2.1, spring.y + 0.1, spring.z + Math.sin(a) * 2.1); m.castShadow = true; world.add(m); }
  const chanCtl = [[-150, -12], [-136, -8], [-120, -4], [-104, 0], [-90, 3], [-78, 6], [-64, 9], [-50, 12], [-48, 19.8]];
  const chanPts = []; for (let i = 0; i < chanCtl.length - 1; i++) for (let s = 0; s < 6; s++) { const x = lerp(chanCtl[i][0], chanCtl[i + 1][0], s / 6), z = lerp(chanCtl[i][1], chanCtl[i + 1][1], s / 6); chanPts.push(V3(x, Math.max(heightAt(x, z), 0) + 0.35, z)); }
  chanPts.push(V3(-48, 0.35, 21));
  for (let i = 0; i < chanPts.length - 1; i++) segBox(world, chanPts[i], chanPts[i + 1], 1.0, 0.5, kit.mat(0x9a9384));
  const chanWater = tube(world, chanPts.map(p => [p.x, p.y + 0.3, p.z]), 0.24, M.water, 220);
  const ripples = [];
  for (let n = 0; n < 30; n++) { const m = kit.box(world, [0.5, 0.12, 0.9], 0xe8f7ff, [0, 0, 0], { center: true }); m.visible = false; ripples.push(m); }
  const FX = -48, fount = [];
  for (let i = 0; i < 16; i++) {
    const T = terr[i], zc = T.zb + 1.7, y = T.top;
    const g = new THREE.Group(); g.position.set(FX, y, zc); world.add(g);
    kit.box(g, [1.6, 1.5, 0.35], 0xa29b8c, [0, 0, -0.95]);              // back slab with spout
    kit.box(g, [1.5, 0.45, 1.1], 0xa29b8c, [0, 0, 0]);                  // basin
    const wat = kit.box(g, [1.3, 0.12, 0.9], 0, [0, 0.4, 0], { material: M.water }); wat.visible = false;
    const jet = kit.rod(g, [0, 1.25, -0.75], [0, 0.45, -0.1], 0.16, 0, { material: M.water }); jet.visible = false;
    kit.box(g, [0.5, 0.14, T.zf - zc - 0.5], 0x9a9384, [0, 0.05, (T.zf - zc) / 2 + 0.3]);
    const fall = kit.rod(world, [FX, y + 0.15, T.zf + 0.16], [FX, y - TH + 1.4, T.zf + 0.16], 0.24, 0, { material: M.water }); fall.visible = false;
    for (let s = 0; s < 4; s++) kit.box(world, [1.4, 0.3, 0.42], 0xb3ac9c, [FX + 2.2, y - (s + 1) * TH / 4, T.zf + 0.21 + s * 0.42]);   // steps
    fount.push({ g, wat, jet, fall, y, zc, zf: T.zf });
  }
  const townObjs = world.children.slice(nTown0).filter(o => !o.isSprite);
  const lbl16 = kit.label(world, '16 FOUNTAINS', [FX, 4, 22], 2.2);
  const lbl130 = kit.label(world, '≈ 130 DRAIN HOLES', [-2, -26, 66], 3);

  // ---------------- faults (S10) ----------------
  const faultMat = kit.mat(0xff3b2e, { emissive: 0xff2a1a, emissiveIntensity: 0.9 });
  const fA = [], fB = [];
  for (let x = -420; x <= 420; x += 14) { const zA = -150 + 22 * Math.sin(x / 85), zB = 168 + 18 * Math.sin(x / 70 + 1); fA.push([x, heightAt(x, zA) + 1.5, zA]); fB.push([x, heightAt(x, zB) + 1.5, zB]); }
  const faults = [tube(world, fA, 2.6, faultMat, 300), tube(world, fB, 2.6, faultMat, 300)];
  const lblFaultA = kit.label(world, 'FAULT LINE', [-40, heightAt(-40, -150 + 22 * Math.sin(-40 / 85)) + 34, -150 + 22 * Math.sin(-40 / 85)], 38);
  const lblFaultB = kit.label(world, 'FAULT LINE', [-40, heightAt(-40, 168 + 18 * Math.sin(-40 / 70 + 1)) + 26, 168 + 18 * Math.sin(-40 / 70 + 1)], 30);

  // ---------------- today (S18+): llamas + visitors ----------------
  const llamas = [];
  for (let n = 0; n < 9; n++) { const k = 1 + (n * 2) % 10, T = terr[k]; const l = llama(world, [0xf2ebdd, 0x8a6446, 0xe9dcc6][n % 3]); l.visible = false; llamas.push({ l, k, x0: T.x0 + 8 + ((n * 23) % (T.x1 - T.x0 - 16)), z: T.zb + 2.2, v: n % 2 ? 0.8 : -0.7 }); }
  const visitors = kit.crowd(world, 40, [-60, -12, 60, 12], 0, 33);
  visitors.forEach((p, n) => { p.userData.c = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][n % 4]; p.children[0].material = kit.mat(p.userData.c); p.visible = false; });
  const lblStill = kit.label(world, 'STILL STANDING', [0, 22, 18], 6);

  // Gus + guard wall he ends on + titles
  kit.box(world, [7, 1.6, 1.2], 0, [-71, 0, 8], { material: M.stone });
  const gus = kit.pigeon(world, 1.1); gus.visible = false;
  const wheee = kit.bubble(world, 'Wheee!', [0, 0, 0], 1.6); wheee.visible = false;
  const next = kit.bubble(world, 'Next?', [-70.6, 3.3, 8], 1.1); next.visible = false;
  const title = kit.label(world, 'MACHU PICCHU', [10, 50, 0], 13);
  const sub = kit.label(world, 'Peru · c. 1450', [10, 26, 0], 7.5);

  [layerLabels, [lblRain, lbl60, lblMortar, lblTrap, lbl16, lbl130, lblFaultA, lblFaultB, lblStill, title, sub]].flat().forEach(o => (o.visible = false));
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showLbl = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const tStones = at(/^big|^stones/i, T0(7), T0(7) + 0.2), tGravel = at(/gravel/i, T0(7), T0(7) + 1.6), tSand = at(/sand/i, T0(7), T0(7) + 2.8), tSoil = at(/topsoil/i, T0(7), T0(7) + 3.8);
  const layerT = [tStones, tGravel, tSand, tSoil];
  const tQuake = at(/earthquake/i, T0(10), T0(10) + 2.6);
  const tKnife = at(/knife/i, T0(11), T0(11) + 2.5);
  const tDance = at(/dance/i, T0(12), T0(12) + 1.5);
  const tLand = T0(17) + 1.2;
  // Gus path down the fountain chain: s in [0, 15]
  const chainPos = s => { const i = Math.min(14, Math.floor(s)), f = s - i, A = fount[i], B = fount[i + 1];
    const p = V3(FX, lerp(A.y, B.y, f) + 0.55, lerp(A.zc, B.zc, f));
    if (f > 0.25 && f < 0.85) p.y += 0; else if (f <= 0.25) p.y = A.y + 0.55; p.y += Math.sin(Math.PI * clamp((f - 0.15) / 0.7)) * 0.6; return p; };

  // ---------------- timeline ----------------
  on(t => {
    townObjs.forEach(o => (o.visible = t >= T0(5) + 1.0));
    focusSun(t < T0(10) || t >= T0(11) ? 0 : 0, 20);
    setGolden(prog(t, T0(18) + 2.5, 3.5));
    // shake (faults + dancing stones)
    const q1 = t >= tQuake && t < T0(11) ? 4 * Math.sin(Math.PI * clamp((t - tQuake) / (T0(11) - tQuake))) : 0;
    const q2 = t >= T0(12) && t < T1(12) ? 0.07 * Math.sin(Math.PI * clamp((t - T0(12)) / (D(12) * 0.8))) : 0;
    const q = q1 + q2;
    world.position.set(Math.sin(t * 41) * q, Math.sin(t * 53) * q * 0.4, Math.cos(t * 37) * q * 0.7);

    // valley life
    buses.forEach(b => { const R = roadAt(b.s0 + b.v * t); b.g.position.copy(R.p); b.g.lookAt(R.p.clone().add(R.d)); });
    trainCars.forEach((g, n) => { const a = 1.42 + t * 0.045 - n * 0.0445; const x = Math.cos(a) * TRAIN_R, z = Math.sin(a) * TRAIN_R; g.position.set(x, -116, z); g.rotation.y = -a; });
    clouds.forEach(c => { c.g.position.x = c.x + Math.sin(t * 0.2 + c.n) * 12; c.g.position.z = c.z + t * 1.2; });

    // S0 forest on the ridge -> S1 cleared
    reinst(ridgeTreeM, (o, i, d) => { const k = 1 - prog(t, T0(1) + o.d * 1.6, 0.4); if (k <= 0.001) return false; d.scale.multiplyScalar(k); });

    // workers (S1, S4-S5)
    const wOn = (t >= T0(1) && t < T0(2)) || (t >= T0(4) && t < T0(6));
    workers.forEach((p, n) => { p.visible = wOn; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const ph = (t * (0.18 + (n % 4) * 0.03) + n * 0.37) % 1, tri = Math.abs(ph * 2 - 1);
      p.position.x = x0 + (tri - 0.5) * 10; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; p.rotation.y = ph < 0.5 ? 0 : Math.PI; carryStones[n].visible = ph < 0.5; });

    // S1-S3 naive houses + landslide
    const slide = prog(t, T0(3) + 1.9, D(3) - 1.6, ease.in);
    naive.forEach((h, n) => {
      h.g.visible = t >= T0(1) + 0.4 && t < T0(4);
      if (h.g.visible) { const k = prog(t, T0(1) + 0.5 + h.d * 2.2, 0.5, ease.back); h.g.scale.setScalar(Math.max(0.01, k));
        const s = slide * (22 + h.d * 18); h.g.position.set(h.x, h.y, h.z).addScaledVector(slideDir, s); h.g.rotation.z = slide * (h.d - 0.5) * 0.9; h.g.rotation.x = slide * 0.5; }
    });
    mud.visible = t >= T0(3) && t < T0(4);
    mudMat.color.setHex(0x4f8f48).lerp(new THREE.Color(0x6b4b30), prog(t, T0(3) + 0.4, 1.4));
    mud.position.set(0, -0.72 * 25 + 0.1, 45).addScaledVector(slideDir, slide * 26);
    // rain
    const rainOn = t >= T0(2) && t < T0(4) ? 1 : t >= T0(8) && t < T0(9) ? 2 : 0;
    rain.visible = rainOn > 0;
    if (rainOn) { const C = rainOn === 1 ? [0, 0, 45, 110, 50, 60] : [SX1 - 4.5, terr[3].top + 3.5, terr[3].zb + 2, 8, 9, 14];
      reinst(rain, (o, i, d) => { d.position.set(C[0] + (o.p[0] - 0.5) * C[3], C[1] + C[4] * (1 - ((o.p[1] + t * 1.3 + o.ph) % 1)) - C[4] * 0.3, C[2] + (o.p[2] - 0.5) * C[5]); }); }
    storm.forEach((g, n) => { g.visible = t >= T0(2) - 0.05 && t < T0(4); const k = prog(t, T0(2) - 0.1, 1.6, ease.out); g.position.set(-60 + n * 20 + (1 - k) * 60, 34 + (n % 3) * 5, 20 + (n % 2) * 30 - (1 - k) * 10); });
    showLbl(lblRain, t, at(/^two/i, T0(3), T0(3) + 1) ?? T0(3) + 1, T0(4));

    // terrain x-ray: S4 (build down) and S9 (60% underground)
    const xr = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.5) : 0;
    forest.visible = xr < 0.2; roadG.visible = xr < 0.2;
    holeM.visible = t >= T0(5) + 1.0;
    terrMat.opacity = 1 - 0.72 * xr; terrMat.depthWrite = xr < 0.3;

    // S4-S5 terraces rise from underground, one by one
    terr.forEach(T => {
      const vis = t >= T0(4);
      T.g.visible = vis;
      const a = prog(t, T0(4) + 0.05 + T.k * 0.03, 0.9, ease.out) * 0.82, b = prog(t, T0(5) + 0.1 + T.k * (D(5) * 0.6 / NT), 0.55, ease.back);
      T.g.position.y = -12 * (1 - Math.max(a, b));
      if (T.cover) T.cover.visible = t < T0(6) + 0.3;
    });
    const tgOn = t >= T0(5);
    reinst(cropM, (o, i, d) => { const k = prog(t, T0(5) + 1.5 + (o.p[2] - 20) * 0.02, 0.4, ease.back); if (!tgOn || k < 0.01) return false; d.scale.multiplyScalar(k); d.rotation.z = Math.sin(t * 2 + o.p[0]) * 0.08; });
    houses.forEach(h => { const k = prog(t, T0(5) + 1.2 + h.d * 1.8, 0.45, ease.back); h.g.visible = t >= T0(5) + 1.2 && k > 0.01; h.g.scale.setScalar(Math.max(0.01, k)); });

    // S6-S7 cutaway layers drop in
    sectionBase.visible = t >= T0(6) + 0.2 && t < T0(9);
    layerGroups.forEach((g, li) => { const ta = layerT[li] - 0.15; g.visible = sectionBase.visible && t >= ta; g.position.y = 7 * (1 - prog(t, ta, 0.55, ease.out)); });
    if (t >= T0(9) || t < T0(6)) layerGroups.forEach(g => (g.visible = false));
    layerLabels.forEach((l, li) => { const a = layerT[li], b = li < 3 ? layerT[li + 1] : T0(8); showLbl(l, t, a, b);
      l.position.set(SX1 + 2.4, LAY[li].y[2] + LAY[li].h / 2 + 0.3, terr[2].zb + 1.4); });
    // S8 drops through the layers and out of the drain hole
    secDrops.forEach(dp => {
      const T = terr[dp.k], base = T.top - TH, u = t - T0(8) - dp.d;
      dp.m.visible = t >= T0(8) && t < T0(9) && u > 0;
      if (!dp.m.visible) return;
      const cyc = u % 3.2;
      let y, z = dp.z;
      if (cyc < 0.3) y = T.top + 3 - cyc / 0.3 * 3;
      else if (cyc < 2.0) y = T.top - (cyc - 0.3) / 1.7 * (TH - 0.35);
      else if (cyc < 2.6) { y = base + 0.35; z = lerp(dp.z, T.zf + 0.2, (cyc - 2.0) / 0.6); }
      else { z = T.zf + 0.2 + (cyc - 2.6) * 1.2; y = base + 0.35 - (cyc - 2.6) ** 2 * 9; }
      dp.m.position.set(SX1 + 0.25, y, z);
    });

    // S9 underground
    under.visible = t >= T0(9) && t < T0(10);
    showLbl(lbl60, t, at(/^60/, T0(9), T0(9) + 1.2), T0(10));

    // S10 faults
    const fk = prog(t, T0(10) + 0.5, 1.6, ease.out);
    faults.forEach((f, n) => { f.userData.grow(t >= T0(10) && t < T0(11) ? clamp(fk * 1.15 - n * 0.15) : 0); });
    faultMat.emissiveIntensity = 0.7 + 0.5 * Math.sin(t * 10);
    showLbl(lblFaultA, t, T0(10) + 1.2, T0(11)); showLbl(lblFaultB, t, T0(10) + 1.6, T0(11));

    backing.material.color.setHex(t >= T0(11) && t < T0(13) ? 0x3a352e : 0x9a9384);
    // S11-S12 ashlar blocks: slide together, knife fails, then dance
    const env = t >= T0(12) && t < T0(13) ? Math.sin(Math.PI * clamp((t - T0(12) + 0.1) / (D(12) * 0.85))) : 0;
    blocks.forEach((b, n) => {
      const k = prog(t, T0(11) + 0.2 + b.row * 0.18 + (b.ph / 6) * 0.5, 0.9, ease.out);
      const off = t >= T0(11) && t < T0(12) ? 1 - k : 0;
      b.m.position.set(b.x + b.sx * off, b.y + off * 0.6 * b.row, TZ + 0.2 + b.dz * off);
      if (env > 0) { b.m.position.y += Math.max(0, Math.sin(t * 17 + b.ph)) * 0.16 * env * (1 + b.row * 0.25); b.m.rotation.z = Math.sin(t * 13 + b.ph) * 0.05 * env; } else b.m.rotation.z = 0;
    });
    knife.visible = t >= tKnife - 0.2 && t < T0(12);
    if (knife.visible) { const k = prog(t, tKnife - 0.2, 0.7, ease.out), bounce = t > tKnife + 0.5 ? Math.abs(Math.sin((t - tKnife - 0.5) * 9)) * 0.25 * Math.max(0, 1 - (t - tKnife - 0.5)) : 0;
      const jx = blocks.find(b => b.row === 3)?.x ?? 0; const dd = lerp(3, 0.05, k) + bounce; knife.position.set(-0.85 + 1.57 + 0.78 * dd, 2.2, TZ + 0.65 + 1.24 + 0.62 * dd); knife.rotation.y = 0.9; knife.rotation.z = Math.sin(t * 30) * 0.02 * (t > tKnife + 0.5); }
    showLbl(lblMortar, t, T0(11) + 1.3, T0(12));

    // S13 trapezoid outlines
    outline.forEach((r, n) => { const k = prog(t, T0(13) + 0.4 + n * 0.12, 0.35); r.visible = t >= T0(13) && t < T0(14) && k > 0.01; if (r.visible) kit.growRod(r, k); });
    om.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 8);
    showLbl(lblTrap, t, at(/trapezoid/i, T0(13), T0(13) + 2.5), T0(14));

    // S14-S17 water: channel fills, fountains light up in a chain, drain holes spout
    chanWater.userData.grow(t >= T0(14) ? prog(t, T0(14) + 0.2, D(14) + 0.9, ease.linear) : 0);
    const chanFull = t >= T0(14) + D(14) + 1.1;
    ripples.forEach((m, n) => { m.visible = t >= T0(14) + 0.3; if (!m.visible) return; const u = ((t * 0.09 + n / ripples.length) % 1), fi = u * (chanPts.length - 1), i = Math.floor(fi);
      if (u > prog(t, T0(14) + 0.2, D(14) + 0.9, ease.linear)) { m.visible = false; return; }
      const p = chanPts[i].clone().lerp(chanPts[Math.min(i + 1, chanPts.length - 1)], fi - i); m.position.set(p.x, p.y + 0.55, p.z); m.lookAt(chanPts[Math.min(i + 1, chanPts.length - 1)].clone().setY(p.y + 0.55)); });
    const chainT = i => T0(15) + 0.3 + i * (D(15) - 0.8) / 16;
    fount.forEach((f, i) => { const on = chanFull && t >= chainT(i); f.wat.visible = on; f.jet.visible = on; if (on) kit.growRod(f.jet, prog(t, chainT(i), 0.25));
      f.fall.visible = on && t >= chainT(i) + 0.15 && i < 15; if (f.fall.visible) kit.growRod(f.fall, prog(t, chainT(i) + 0.15, 0.2));
      f.wat.scale.set(1, 1 + 0.6 * Math.sin(t * 14 + i), 1); });
    const lit = clamp(Math.floor((t - T0(15) - 0.3) / ((D(15) - 0.8) / 16)), 0, 15);
    showLbl(lbl16, t, at(/^16/, T0(15), T0(15) + 2.5), T0(16));
    const spOn = t >= T0(16) + 0.3 && t < T0(19);
    reinst(spouts, (o, i, d) => { if (!spOn) return false; const k = prog(t, T0(16) + 0.3 + (o.k / 16) * 1.4 + (i % 5) * 0.05, 0.3); if (k < 0.01) return false; d.scale.z *= k * (0.9 + 0.2 * Math.sin(t * 20 + i)); });
    reinst(dropsOut, (o, i, d) => { if (!spOn || t < T0(16) + 0.6 + (o.k / 16) * 1.4) return false; const u = (t * 1.6 + i * 0.37) % 1; d.position.set(o.p[0], o.p[1] - 0.3 - u * u * 2.4, o.p[2] + 0.6 + u * 0.9); });
    showLbl(lbl130, t, at(/^130/, T0(16), T0(16) + 1.8), T0(17));

    // S18 today: llamas + visitors
    const today = t >= T0(18);
    llamas.forEach((L, n) => { L.l.visible = today; const T = terr[L.k], span = T.x1 - T.x0 - 12; const x = T.x0 + 6 + ((((L.x0 - T.x0 - 6) + L.v * (t - T0(18))) % span) + span) % span;
      L.l.position.set(x, T.top + 0.1, L.z); L.l.rotation.y = L.v > 0 ? 0 : Math.PI; L.l.userData.legs.forEach((g, j) => (g.rotation.z = Math.sin(t * 6 + j * 1.6 + n) * 0.3)); });
    visitors.forEach((p, n) => { p.visible = today; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = -60 + (((x0 + 60) + t * (1 + (n % 4) * 0.35) * (n % 2 ? 1 : -1)) % 120 + 120) % 120; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.1; });
    showLbl(lblStill, t, at(/stand/i, T0(18), T0(18) + 3.5) - 0.4, T0(19));

    // Gus: S17 bath + flush, S20 lands on the guard wall
    let gOn = false; wheee.visible = false;
    if (t >= T0(15) && t < T0(16)) { const sF = clamp((t - T0(15) - 0.3) / ((D(15) - 0.8) / 16) - 1.2, 0, 15.5), i = Math.min(14, Math.floor(sF)), f = clamp(sF - i), A = fount[i], B = fount[i + 1];
      const F = V3(FX, lerp(A.y, B.y, f), lerp(A.zc, B.zc, f)); camera.position.copy(F).add(V3(8 - 2 * f, 9, -4)); camera.lookAt(F.x - 0.5, F.y - 2, F.z + 4); lbl16.position.copy(F).add(V3(0.5, 3.2, 7)); }
    if (t >= T0(17) && t < T0(18)) {
      gOn = true; const f0 = fount[0];
      if (t < tLand) { const k = prog(t, T0(17), tLand - T0(17), ease.out); gus.position.set(FX + lerp(14, 0, k), f0.y + 0.5 + lerp(10, 0, k), f0.zc + lerp(-8, 0, k)); gus.rotation.set(0, Math.PI / 2, 0); gus.userData.flap(t, k < 0.97); }
      else { const s = 15 * prog(t, tLand + 0.6, T0(18) - tLand - 0.75, ease.inOut); const p = chainPos(s); gus.position.copy(p);
        gus.rotation.set(t > tLand + 0.6 ? (t * 7) % 6.28 : 0, Math.PI / 2, Math.sin(t * 9) * 0.4); gus.userData.flap(t, t > tLand + 0.6);
        wheee.visible = t > tLand + 1.0; if (wheee.visible) { wheee.position.copy(p).add(V3(0, 1.6, 0)); pop(wheee, t, tLand + 1.0); } }
    } else if (t >= T0(20) - 0.6) {
      gOn = true; const k = prog(t, T0(20) - 0.6, 1.3, ease.out);
      gus.position.set(-71 + lerp(-12, 0.3, k), 1.6 + lerp(9, 0, k), 8 + lerp(10, 0, k)); gus.rotation.set(0, lerp(-0.6, -0.2, k) + Math.sin(t * 2) * 0.12 * (k > 0.98), 0); gus.userData.flap(t, k < 0.97);
    }
    gus.visible = gOn;
    showLbl(next, t, T0(20) + 0.9, 1e9);

    // titles
    showLbl(title, t, T0(19) + 0.6, T0(20) - 0.2); showLbl(sub, t, T0(19) + 1.1, T0(20) - 0.2);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const T3 = terr[3], f0 = fount[0], f15 = fount[15];
  dir.add({ t0: 0, from: { pos: [-34, -100, 304], look: [-4, -112, 236] }, to: { pos: [46, 12, 96], look: [0, 0, 6] }, ease: ease.inOut, push: 0, drift: 0.1 })              // S0 hook: up out of the gorge
    .add({ t0: T0(1), from: { pos: [52, 22, 98], look: [0, -8, 36] }, to: { pos: [-18, 14, 84], look: [0, -10, 38] }, drift: 0.2 })                                                // S1 naive houses
    .add({ t0: T0(2), from: { pos: [44, -6, 58], look: [6, -14, 42] }, to: { pos: [92, -20, 104], look: [0, -30, 58] }, push: 0, drift: 0.3 })                                     // S2-S3 storm + slide
    .add({ t0: T0(4), from: { pos: [58, 5, 20], look: [32, -10, 44] }, to: { pos: [-8, 3, 19], look: [-24, -12, 44] }, push: 0, drift: 0.1 })                                                         // S4 build down (x-ray)
    .add({ t0: T0(5), orbit: { center: [0, -18, 52], radius: 96, radius2: 66, height: 40, height2: 22, a0: 1.25, a1: -0.15, lookY: 0 }, push: 0 })                                   // S5 terraces rise
    .add({ t0: T0(6), from: { pos: [SX1 + 22, T3.top + 4, T3.zb + 9], look: [SX1, T3.top - 2, T3.zb + 1] }, to: { pos: [SX1 + 11, T3.top + 0.5, T3.zb + 4], look: [SX1, T3.top - 2.2, T3.zb + 1.5] }, push: 0.06, drift: 0.35 }) // S6-S7 cutaway
    .add({ t0: T0(8), from: { pos: [SX1 + 8, T3.top + 1.5, T3.zb - 2], look: [SX1, T3.top - 2, T3.zb + 2.5] }, to: { pos: [SX1 + 8, T3.top - 2, T3.zb + 7], look: [SX1, T3.top - 3, T3.zb + 3] }, push: 0.04 }) // S8 drops
    .add({ t0: T0(9), from: { pos: [-30, 3, -38], look: [-6, -3, -2] }, to: { pos: [20, 2, -32], look: [6, -3, 0] }, drift: 0.1 })                                              // S9 underground
    .add({ t0: T0(10), from: { pos: [170, 400, 390], look: [0, -50, 0] }, to: { pos: [-170, 340, 330], look: [0, -50, 0] }, push: 0.08 })                                             // S10 faults
    .add({ t0: T0(11), from: { pos: [5.5, 2.6, TZ + 8.5], look: [0, 2, TZ] }, to: { pos: [-2.5, 2.2, TZ + 6.5], look: [-0.8, 2, TZ] }, push: 0.05, drift: 0.1 })                        // S11-S12 ashlar
    .add({ t0: T0(13), from: { pos: [HX + 13, 4.5, 8], look: [HX, 2.2, 0] }, to: { pos: [HX + 7, 2.6, -3], look: [HX, 2.0, 0] }, drift: 0.12 })                                       // S13 trapezoids
    .add({ t0: T0(14), from: { pos: [-170, 84, 14], look: [-150, 70, -12] }, to: { pos: [-96, 22, 36], look: [-66, 2, 10] }, push: 0, drift: 0.08 })                                 // S14 spring + channel
    .add({ t0: T0(15), from: { pos: [-28, 7, 18], look: [FX, -2, 26] }, to: { pos: [-30, -36, 76], look: [FX, -42, 82] }, push: 0, drift: 0.06 })                                   // S15 fountain chain
    .add({ t0: T0(16), from: { pos: [38, -38, 93], look: [22, -40, 76] }, to: { pos: [-30, -36, 92], look: [-16, -38, 75] }, push: 0.05, drift: 0.05 })                                            // S16 drain holes
    .add({ t0: T0(17), from: { pos: [FX + 9, f0.y + 4, f0.zc + 4], look: [FX, f0.y + 0.5, f0.zc + 1] }, to: { pos: [FX + 10, f15.y + 6, f15.zc + 3], look: [FX, f15.y + 0.5, f15.zc] }, ease: ease.inOut, push: 0, drift: 0.05 }) // S17 Gus
    .add({ t0: T0(18), orbit: { center: [0, -10, 20], radius: 120, radius2: 78, height: 62, height2: 32, a0: 0.95, a1: -0.25, lookY: 0 }, push: 0 })                                  // S18 today
    .add({ t0: T0(19), from: { pos: [-160, 48, 74], look: [20, 6, 0] }, to: { pos: [-80, 4.2, 15.5], look: [-66, 2.2, 6] }, ease: ease.inOut, push: 0, drift: 0.2 });               // S19-S20 hero -> Gus
  // S17: the camera chases Gus down the fountain chain
  const baseApply = dir.apply.bind(dir);
  dir.apply = t => { const i = baseApply(t);
    if (t >= T0(15) && t < T0(16)) { const sF = clamp((t - T0(15) - 0.3) / ((D(15) - 0.8) / 16) - 1.2, 0, 15.5), i = Math.min(14, Math.floor(sF)), f = clamp(sF - i), A = fount[i], B = fount[i + 1];
      const F = V3(FX, lerp(A.y, B.y, f), lerp(A.zc, B.zc, f)); camera.position.copy(F).add(V3(8 - 2 * f, 9, -4)); camera.lookAt(F.x - 0.5, F.y - 2, F.z + 4); lbl16.position.copy(F).add(V3(0.5, 3.2, 7)); }
    if (t >= T0(17) && t < T0(18)) { const g = gus.position.clone().add(world.position), u = clamp((t - T0(17)) / D(17));
      const off = V3(8.5 - 2 * u, 3.2 + 1.5 * u, 3.5 - 3 * u); camera.position.copy(g).add(off); camera.lookAt(g.x - 1, g.y - 0.6, g.z + 0.8); }
    return i; };
  dir.punch([T0(2), T0(6), T0(10), at(/meters/i, T0(3)), at(/^60/, T0(9)), at(/^16/, T0(15)), at(/^130/, T0(16)), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.5, layerT[0], layerT[1], layerT[2], layerT[3], at(/^60/, T0(9), T0(9) + 1.2), at(/trapezoid/i, T0(13), T0(13) + 2.5), at(/^16/, T0(15), T0(15) + 2.5), at(/^130/, T0(16), T0(16) + 1.8), T0(19) + 0.6, T0(20) + 0.9]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(3) + 1.9, type: 'thud' }, { t: tQuake, type: 'thud' }, { t: tKnife + 0.5, type: 'ding' }, { t: T0(12) + 0.2, type: 'thud' }, { t: tLand, type: 'pop' }, { t: T0(15) + 0.3, type: 'ding' });

  console.error(`machu-picchu: ${houses.length} houses, ${trees.length} trees, ${holes.length} drain holes, ${blocks.length} blocks`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
