// Caral — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. The city sits at the origin on a desert terrace above the green Supe valley (z > 230).
// Side sets on the same plain, each shown only in its sentences:
//   SQ quarry (S0), SN naive solid platform (S1, S3, S4), SW weaving yard (S5),
//   SP plate diorama (S2), SC cutaway terrace (S6-S8, section plane z = 0, camera z > 0), ST shake test (S9-S10).
import { instBoxes, puffs, folk, withFollow, placeHud, wgeo, wbox, dryStoneTex, desertTex, plasterTex, netTex, fieldTex, steppedMound } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const pop = (o, t, t0, dur = 0.4) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const inS = (t, a, b = a) => t >= T0(a) && t < (S[b + 1] ? T0(b + 1) : END + 1);
  scene.fog.near = 500; scene.fog.far = 3400;
  camera.far = 6000; camera.updateProjectionMatrix();

  // ---------------- word cues ----------------
  const wFive = wAt(/^(five|5)/i, 0, 3.4), wShaky = wAt(/^shak/i, 0, 5.1);
  const wSolid1 = wAt(/^solid/i, 1, 1.9), wHeavy = wAt(/^(through|heavy)/i, 1, 3.2);
  const wPlates = wAt(/^plates/i, 2, 2.4), wGrind = wAt(/^grind/i, 2, 3.2);
  const wQuake = wAt(/^quake/i, 3, 0.6), wCracks = wAt(/^crack/i, 3, 3.4);
  const wInside4 = wAt(/^inside/i, 4, 2.0), wStone4 = wAt(/^stone/i, 4, 2.6);
  const wReeds = wAt(/^reed/i, 5, 1.6), wRocks5 = wAt(/^rock/i, 5, 3.8);
  const wShicras = wAt(/^shicra|^shik|^she/i, 6, 1.0), wCarry = wAt(/^carry/i, 6, 3.8);
  const wLayers = wAt(/^layers/i, 7, 0.6), wBean = wAt(/^beanbag/i, 7, 3.4);
  const wWeak = wAt(/^weak/i, 8, 2.6);
  const wShakes9 = wAt(/^shakes/i, 9, 0.8), wRoll = wAt(/^roll/i, 9, 1.8), wNets = wAt(/^nets/i, 9, 3.6);
  const wSoaks = wAt(/^soaks/i, 10, 1.0), wRide = wAt(/^ride/i, 10, 2.8), wCrack10 = wAt(/^crack/i, 10, 3.9);
  const wWeaves = wAt(/^weaves/i, 11, 1.1), wSeeds = wAt(/^seeds/i, 11, 3.0), wEats = wAt(/^eats/i, 11, 3.7), wLunch = wAt(/^lunch/i, 11, 4.9);
  const wRetain = wAt(/^retaining/i, 12, 2.0), wTerr12 = wAt(/^terraces/i, 12, 4.6);
  const wStair = wAt(/^staircase/i, 13, 1.6), wPlaza = wAt(/^plaza/i, 13, 3.0), wFront = wAt(/^front/i, 13, 3.9);
  const wBig14 = wAt(/^biggest/i, 14, 1.8), w30 = wAt(/^(thirty|30)/i, 14, 3.2);
  const w6 = wAt(/^(six|6)$/i, 15, 1.2), w66 = wAt(/^(sixty|66)/i, 15, 4.0);

  // ---------------- materials ----------------
  const stoneTex = dryStoneTex(3); const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.95 });
  const stoneTex2 = dryStoneTex(11, [214, 196, 160]); const stoneMat2 = new THREE.MeshStandardMaterial({ map: stoneTex2, roughness: 0.95 });
  const blockTex = dryStoneTex(21, [176, 162, 140]); const blockMat = new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.9 });
  const topTex = plasterTex(9); const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.95 });
  const stairMat = new THREE.MeshStandardMaterial({ map: plasterTex(4, '#eadcc0'), roughness: 0.9 });
  const riserMat = new THREE.MeshStandardMaterial({ map: plasterTex(4, '#eadcc0'), color: 0xa89a84, roughness: 0.9 });
  const netT = netTex(5); netT.repeat.set(2, 1.4);
  const bagMat = new THREE.MeshStandardMaterial({ map: netT, roughness: 1, flatShading: true });
  const seedNet = netTex(8); seedNet.repeat.set(2, 1.4);
  const seedBagMat = new THREE.MeshStandardMaterial({ map: seedNet, roughness: 1, color: 0xffe9a0, flatShading: true });
  const bagGeo = new THREE.IcosahedronGeometry(0.5, 1);
  const rockGeo = new THREE.DodecahedronGeometry(0.5, 0);
  const rockMat = kit.mat(0xffffff, { roughness: 1, flatShading: true });
  const darkMat = kit.mat(0x2a1d14, { roughness: 1 });
  const reedMat = kit.mat(0xc9b06a, { roughness: 1 });
  const tunics = [0xd9c9a3, 0xb5552e, 0x8a6a48, 0xe8dcc0, 0x6e5a40, 0xc0703a, 0x9a8a5a];

  // ---------------- ground (one plane, holes for the sunken plazas) ----------------
  const PLAZAS = [{ x: 0, z: 8, r: 15 }, { x: -110, z: 128, r: 10 }];
  { const sh = new THREE.Shape(); sh.moveTo(-4000, -4000); sh.lineTo(4000, -4000); sh.lineTo(4000, 4000); sh.lineTo(-4000, 4000); sh.lineTo(-4000, -4000);
    for (const p of PLAZAS) { const h = new THREE.Path(); h.absarc(p.x, -p.z, p.r, 0, Math.PI * 2, true); sh.holes.push(h); }
    const g = new THREE.ShapeGeometry(sh, 64); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv, pa = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getX(i) / 9, pa.getZ(i) / 9);
    const dt = desertTex(3); const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: dt, roughness: 1 })); ground.receiveShadow = true; scene.add(ground); }
  // sunken round plazas: two stepped rings down to a plastered floor
  const plazaMeshes = [];
  for (const p of PLAZAS) {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); scene.add(g);
    const r = p.r, rs = [r, r - 1.3, r - 2.6], ys = [0, -0.87, -1.73, -2.6];
    for (let k = 0; k < 3; k++) {
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(rs[k], rs[k], ys[k] - ys[k + 1], 56, 1, true), new THREE.MeshStandardMaterial({ map: (() => { const t = stoneTex.clone(); t.repeat.set(rs[k] * 1.5, 0.3); t.needsUpdate = true; return t; })(), roughness: 1, side: THREE.DoubleSide }));
      wall.position.y = (ys[k] + ys[k + 1]) / 2; wall.receiveShadow = true; g.add(wall);
      const top = k < 2 ? new THREE.Mesh(new THREE.RingGeometry(rs[k + 1], rs[k], 56), topMat) : new THREE.Mesh(new THREE.CircleGeometry(rs[2], 56), topMat);
      top.rotation.x = -Math.PI / 2; top.position.y = ys[k + 1]; top.receiveShadow = true; g.add(top);
    }
    plazaMeshes.push(g);
  }
  // distant hills (dry, brown) and clouds
  { const mr = rng(21), mm = new THREE.MeshStandardMaterial({ color: 0xb39472, flatShading: true, roughness: 1 }), mm2 = new THREE.MeshStandardMaterial({ color: 0x9f8a78, flatShading: true, roughness: 1 });
    for (let n = 0; n < 60; n++) { const a = n / 60 * Math.PI * 2 + mr() * 0.08; const d = 2300 + mr() * 900, h = 160 + mr() * 300;
      const m = new THREE.Mesh(new THREE.ConeGeometry(h * (1.5 + mr() * 0.8), h, 5 + Math.floor(mr() * 3)), n % 3 ? mm : mm2); m.position.set(Math.cos(a) * d, h / 2 - 8, Math.sin(a) * d); m.rotation.y = mr() * 3; scene.add(m); }
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.25, fog: false }), cr = rng(9);
    for (let n = 0; n < 26; n++) { const a = cr() * 6.28, d = 1500 + cr() * 900, g = new THREE.Group(); g.position.set(Math.cos(a) * d, 260 + cr() * 240, Math.sin(a) * d); scene.add(g);
      for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(30 + cr() * 35, 0), cm); m.position.set((k - 1.5) * 40 + cr() * 10, cr() * 14, cr() * 30); m.scale.y = 0.45; g.add(m); } g.lookAt(0, g.position.y, 0); }
  }
  // scattered rocks and scrub across the desert (instanced)
  { const rr = rng(31), L = [], S2 = [];
    for (let n = 0; n < 2600; n++) { const x = (rr() - 0.5) * 1700, z = -500 + rr() * 720; const s = 0.2 + rr() * rr() * 1.4;
      L.push({ p: [x, s * 0.3, z], s: [s, s * 0.7, s * 1.1], ry: rr() * 3, c: [0xa89478, 0x8e7c66, 0xc2ab88, 0x7a6a58][n % 4] }); }
    for (let n = 0; n < 500; n++) { const x = (rr() - 0.5) * 1700, z = -500 + rr() * 720; S2.push({ p: [x, 0.35, z], s: [0.9 + rr(), 0.7 + rr() * 0.6, 0.9 + rr()], ry: rr() * 3, c: [0x8a8a52, 0x9c9458, 0x7a7a4a][n % 3] }); }
    const keep = o => !(Math.abs(o.p[0]) < 200 && o.p[2] > -120 && o.p[2] < 210) && !(Math.abs(Math.abs(o.p[0]) - 600) < 50);
    instBoxes(scene, rockMat, L.filter(keep), true, rockGeo); instBoxes(scene, kit.mat(0xffffff, { roughness: 1, flatShading: true }), S2.filter(keep), false, new THREE.IcosahedronGeometry(0.6, 0)); }
  // the green valley: fields, river, tree lines
  { const ft = fieldTex(7); ft.repeat.set(30, 5);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2400, 260), new THREE.MeshStandardMaterial({ map: ft, roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.set(0, 0.03, 360); f.receiveShadow = true; scene.add(f);
    const rv = new THREE.Mesh(new THREE.PlaneGeometry(2400, 16), kit.mat(0x6fa8c8, { roughness: 0.3 })); rv.rotation.x = -Math.PI / 2; rv.position.set(0, 0.06, 330); scene.add(rv);
    const tr = rng(41); for (let n = 0; n < 150; n++) { const x = -900 + n * 12 + tr() * 6; for (const z of [236 + tr() * 6, 318 + tr() * 4, 344 + tr() * 4]) if (tr() > 0.35) kit.tree(scene, [x, 0, z], 1.6 + tr() * 1.2); } }

  // solids for the camera-inside-geometry check
  const solids = [];
  const solid = m => { solids.push(m); return m; };

  // =====================================================================
  // CITY at the origin
  // =====================================================================
  const city = new THREE.Group(); scene.add(city);
  const BP = { x: 0, z: -60, w: 110, d: 90, T: 6, h: 4.7, inset: 6 };
  const big = steppedMound(city, { w: BP.w, d: BP.d, tiers: BP.T, h: BP.h, inset: BP.inset, stoneMat, topMat, stairW: 10, stairMat, riserMat });
  big.position.set(BP.x, 0, BP.z); big.userData.meshes.forEach(solid);
  const BH = big.userData.height;   // 28.2
  const stairZ0 = BP.z + BP.d / 2 + BP.inset;   // world z where the stair meets the ground (-9)
  const stairY = z => clamp((stairZ0 - z) * BP.h / BP.inset, 0, BH);
  const others = [
    { x: -135, z: -55, w: 62, d: 52, T: 4, h: 4.0, inset: 5.5, ry: 0.06 },
    { x: 132, z: -45, w: 64, d: 54, T: 4, h: 4.2, inset: 6, ry: -0.05 },
    { x: -110, z: 82, w: 50, d: 44, T: 3, h: 4.0, inset: 5, ry: 0 },
    { x: 118, z: 98, w: 46, d: 40, T: 3, h: 3.8, inset: 5, ry: 0.1 },
    { x: 20, z: 172, w: 40, d: 36, T: 3, h: 3.6, inset: 4.5, ry: -0.08 },
  ];
  const otherG = others.map((o, n) => { const g = steppedMound(city, { w: o.w, d: o.d, tiers: o.T, h: o.h, inset: o.inset, stoneMat: n % 2 ? stoneMat2 : stoneMat, topMat, stairW: 6, stairMat, riserMat }); g.position.set(o.x, 0, o.z); g.rotation.y = o.ry; g.userData.meshes.forEach(solid); return g; });
  // small rooms on top of the big pyramid (detail around the ending spot)
  const topRooms = [];
  { const tz = BP.z, top = BH, L = [];
    for (const [x, z, w, d] of [[-18, -6, 10, 7], [14, -5, 12, 8], [-2, -10, 9, 6], [20, 7, 6, 5]]) {
      for (const [dx, dz, sw, sd] of [[0, -d / 2, w, 0.5], [0, d / 2, w, 0.5], [-w / 2, 0, 0.5, d], [w / 2, 0, 0.5, d]]) L.push({ x: x + dx, z: tz + z + dz, w: sw, d: sd });
    }
    L.forEach(o => topRooms.push(solid(wbox(city, [o.w, 1.3, o.d], stoneMat2, [o.x, top, o.z], 3)))); }
  // houses: small stone rooms with low walls, some with reed roofs
  const houseL = [], roofL = [];
  { const hr = rng(55); const clear = (x, z, r) => Math.hypot(x - 70, z - 40) > 8 && !PLAZAS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + r + 3) &&
      !(Math.abs(x - BP.x) < BP.w / 2 + r + 8 && z > BP.z - BP.d / 2 - r - 4 && z < BP.z + BP.d / 2 + BP.inset + r + 3) && !others.some(o => Math.abs(x - o.x) < o.w / 2 + r + 4 && Math.abs(z - o.z) < o.d / 2 + r + 8);
    for (const [cx, cz, n] of [[75, 35, 26], [-60, 30, 24], [60, 150, 18], [-50, 165, 16], [-180, 20, 14], [190, 30, 14], [0, 60, 10], [-170, 150, 10]]) {
      for (let k = 0; k < n; k++) { const x = cx + (hr() - 0.5) * 50, z = cz + (hr() - 0.5) * 40, w = 4 + hr() * 4, d = 3.5 + hr() * 3, h = 1.4 + hr() * 0.8;
        if (!clear(x, z, Math.max(w, d) / 2)) continue;
        const c = [0xe0cfac, 0xd2bf98, 0xc8b28a][k % 3];
        houseL.push({ p: [x, h / 2, z - d / 2], s: [w, h, 0.45], c }, { p: [x, h / 2, z + d / 2], s: [w, h, 0.45], c }, { p: [x - w / 2, h / 2, z], s: [0.45, h, d], c }, { p: [x + w / 2, h / 2, z], s: [0.45, h, d], c });
        if (hr() < 0.5) roofL.push({ p: [x, h + 0.15, z], s: [w + 0.6, 0.25, d + 0.6], c: [0xc9b06a, 0xb89c58][k % 2] });
      } } }
  instBoxes(city, stoneMat2, houseL); instBoxes(city, kit.mat(0xffffff, { roughness: 1 }), roofL);
  // city people: walkers on loops, some carrying bags
  const walkers = [];
  { const wr = rng(66);
    const paths = [[[-30, 0, 30], [40, 0, 30]], [[60, 0, -5], [60, 0, 70]], [[-60, 0, 0], [-60, 0, 60]], [[-25, 0, 40], [25, 0, 40]], [[30, 0, 120], [90, 0, 140]], [[-90, 0, -10], [-60, 0, 40]], [[100, 0, 10], [150, 0, 20]], [[-40, 0, 120], [10, 0, 110]]];
    for (let n = 0; n < 56; n++) { const f = folk(kit, city, tunics[n % tunics.length], n); const p = paths[n % paths.length];
      f.userData.a = new THREE.Vector3(...p[0]).add(new THREE.Vector3(wr() * 4 - 2, 0, wr() * 4 - 2)); f.userData.b = new THREE.Vector3(...p[1]).add(new THREE.Vector3(wr() * 4 - 2, 0, wr() * 4 - 2)); f.userData.ph = wr(); f.userData.v = 1.2 + wr() * 0.5;
      if (n % 3 === 0) { const b = new THREE.Mesh(bagGeo, bagMat); b.scale.set(0.9, 0.7, 0.8); b.position.set(-0.32, 1.25, 0); b.castShadow = true; f.userData.body.add(b); }
      walkers.push(f); } }
  // people on the big pyramid's terraces (scale)
  const terraceFolk = [];
  for (let k = 0; k < 14; k++) { const tier = k % 5, f = folk(kit, city, tunics[(k + 2) % tunics.length], 200 + k);
    const zf = BP.z + BP.d / 2 - BP.inset * (tier + 1) + 2.5; f.userData.tier = tier; f.userData.zf = zf; f.userData.x0 = -40 + (k * 13) % 70 + (k % 2 ? 0 : 7); f.userData.v = (k % 2 ? 1 : -1) * 1.1;
    if (k % 2 === 0) { const b = new THREE.Mesh(bagGeo, bagMat); b.scale.set(0.9, 0.7, 0.8); b.position.set(-0.32, 1.25, 0); f.userData.body.add(b); }
    terraceFolk.push(f); }
  // people climbing the big staircase (S13)
  const climbers = [0, 1, 2, 3, 4].map(k => { const f = folk(kit, city, tunics[(k + 1) % tunics.length], 400 + k); if (k % 2 === 0) { const b = new THREE.Mesh(bagGeo, bagMat); b.scale.set(0.9, 0.7, 0.8); b.position.set(-0.32, 1.25, 0); f.userData.body.add(b); } return f; });
  // people in the plaza
  const plazaFolk = [0, 1, 2, 3, 4, 5].map(k => { const f = folk(kit, city, tunics[(k + 4) % tunics.length], 300 + k); return f; });

  // ---------------- Gus gag spot (S11) ----------------
  const GG = new THREE.Vector3(70, 0, 40);
  const gus = kit.pigeon(city, 0.62); gus.visible = false;
  const gusWings = gus.children.filter(c => c.isGroup && c.userData.side);
  const miniBag = new THREE.Mesh(bagGeo, seedBagMat); miniBag.castShadow = true; city.add(miniBag);
  const MB = new THREE.Vector3(GG.x + 0.95, 0, GG.z + 0.1);
  const pebbles = [[-0.16, 0, 0xb0a490], [0.16, 0, 0xa09078], [0, 1, 0xc2b8a2]].map(([dx, row, c]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.22), kit.mat(c, { flatShading: true })); m.castShadow = true; m.userData = { dx, row }; city.add(m); return m; });
  const seedFx = puffs(city, 40, 0xf2cf62, { geo: new THREE.SphereGeometry(0.035, 5, 4) });
  const reedStrands = [0, 1, 2, 3].map(k => { const m = kit.rod(city, [0, 0, 0], [0, 0.5, 0], 0.012, 0, { material: reedMat }); return m; });
  const bubWorth = kit.bubble(scene, 'Worth it.', [0, 0, 0], 0.62); bubWorth.visible = false;
  // ---------------- ending Gus on the top platform ----------------
  const EP = new THREE.Vector3(-8, BH, BP.z + BP.d / 2 - BP.inset * (BP.T - 1) - 1.6);
  const gusF = kit.pigeon(city, 1.0); gusF.visible = false;
  const wingsF = gusF.children.filter(c => c.isGroup && c.userData.side);
  const bobF = gusF.children.filter(c => c.isMesh && c.position.x > 0.4 && c.position.y > 0.8).map(m => ({ m, x0: m.position.x }));
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.62); bubNext.visible = false;
  // a couple of bags and a basket beside the ending spot
  [[-1.6, -0.9, 0.9], [-2.3, -0.3, 0.8], [1.9, -1.4, 0.85]].forEach(([dx, dz, s]) => { const b = new THREE.Mesh(bagGeo, bagMat); b.scale.set(s, s * 0.65, s * 0.85); b.position.set(EP.x + dx, BH + s * 0.3, EP.z + dz); b.castShadow = true; city.add(b); });
  // dimension rod (S14) at the pyramid's front-right corner
  const dimMat = kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 });
  const DX = BP.x + BP.w / 2 + 3, DZ = BP.z + BP.d / 2 + 3;
  const dimRod = kit.rod(city, [DX, 0, DZ], [DX, BH, DZ], 0.4, 0, { material: dimMat }); dimRod.visible = false;
  const dimEnds = [0, BH].map(y => { const m = kit.box(city, [3, 0.4, 0.4], 0, [DX, y - 0.2, DZ], { material: dimMat }); m.visible = false; return m; });

  // =====================================================================
  // SET Q: quarry and building site (S0) at x = 600
  // =====================================================================
  const SQ = new THREE.Vector3(600, 0, 0);
  const setQ = new THREE.Group(); setQ.position.copy(SQ); scene.add(setQ);
  const qr = rng(5), qRocks = [];
  for (let n = 0; n < 1400; n++) { const x = -45 + qr() * 90, z = -22 + qr() * 30, s = 0.15 + qr() * qr() * 0.9; qRocks.push({ p: [x, s * 0.3, z], s: [s, s * 0.75, s * 1.1], ry: qr() * 3, c: [0xb8a688, 0x9c8a70, 0xd0bc98, 0x857360][n % 4] }); }
  const qRockM = instBoxes(setQ, rockMat, qRocks, true, rockGeo);
  // rock piles
  for (let k = 0; k < 9; k++) { const cx = -40 + k * 10 + qr() * 4, cz = -14 + qr() * 6, L = [];
    for (let n = 0; n < 60; n++) { const a = qr() * 6.28, r = qr() * 2.6, s = 0.3 + qr() * 0.4; L.push({ p: [cx + Math.cos(a) * r, (2.6 - r) * 0.7 + s * 0.3, cz + Math.sin(a) * r], s: [s, s * 0.8, s], ry: qr() * 3, c: [0xb8a688, 0x9c8a70, 0xd0bc98][n % 3] }); }
    instBoxes(setQ, rockMat, L, true, rockGeo); }
  // quarry cliff at the back
  for (let k = 0; k < 14; k++) { const m = wbox(setQ, [10 + qr() * 6, 8 + qr() * 10, 6], stoneMat2, [-60 + k * 9, 0, -30 - qr() * 4], 4); m.rotation.y = (qr() - 0.5) * 0.4; }
  // half-built platform wall along the site
  const qWall = []; for (let c = 0; c < 6; c++) for (let k = 0; k < 40; k++) qWall.push({ p: [-40 + k * 1.2 + (c % 2) * 0.6, 0.35 + c * 0.62, -19], s: [1.15, 0.6, 0.9], c: [0xc2ae8c, 0xb09c7c, 0xd4c2a0][(k + c) % 3] });
  instBoxes(setQ, blockMat, qWall);
  // bags lying around
  { const L = []; for (let n = 0; n < 60; n++) L.push({ p: [-40 + qr() * 80, 0.28, -17 + qr() * 4], s: [0.9, 0.6, 0.75], ry: qr() * 3 }); instBoxes(setQ, bagMat, L, true, bagGeo); }
  const qFolk = [];
  for (let n = 0; n < 26; n++) { const f = folk(kit, setQ, tunics[n % tunics.length], n + 20); f.userData.lane = n % 2 ? 6 + (n % 5) * 1.6 : -2 - (n % 4) * 1.8; f.userData.x0 = qr() * 90; f.userData.v = (n % 2 ? 1 : -1) * (1.2 + qr() * 0.6);
    const b = new THREE.Mesh(n % 3 ? bagGeo : rockGeo, n % 3 ? bagMat : kit.mat(0xb8a688, { flatShading: true })); b.scale.set(0.9, 0.7, 0.8); b.position.set(-0.32, 1.25, 0); b.castShadow = true; f.userData.body.add(b); qFolk.push(f); }
  const qDust = puffs(setQ, 70, 0xd8c6a4, { opacity: 0.55 });

  // =====================================================================
  // SET N: naive solid platform (S1, S3, S4) at (600, 0, 160)
  // =====================================================================
  const SN = new THREE.Vector3(600, 0, 160);
  const setN = new THREE.Group(); setN.position.copy(SN); scene.add(setN);
  const NX = 9, NZ = 6, NY = 5, BS = 1.2;
  const blocks = [];
  for (let y = 0; y < NY; y++) for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
    const shell = x === 0 || x === NX - 1 || z === 0 || z === NZ - 1 || y === 0;
    blocks.push({ x: (x - (NX - 1) / 2) * BS, y: y * BS + BS / 2, z: (z - (NZ - 1) / 2) * BS, iy: y, ix: x, iz: z, shell, k: blocks.length, c: [0xffffff, 0xe8e0d4, 0xd8cfc0][(x + y * 2 + z) % 3] });
  }
  const blockM = new THREE.InstancedMesh(wgeo(BS - 0.04, BS - 0.04, BS - 0.04, 2.4), blockMat, blocks.length); blockM.castShadow = blockM.receiveShadow = true; blockM.frustumCulled = false; setN.add(blockM);
  blocks.forEach((b, i) => blockM.setColorAt(i, new THREE.Color(b.c)));
  // falling blocks on the crack (S3): top two courses near the +x/+z corner
  const fallers = blocks.filter(b => b.iy >= 3 && (b.ix >= 5 || b.iz >= 4)).map((b, n) => ({ b, dir: [b.ix >= 5 ? 1 : (b.ix - 4) * 0.3, b.iz >= 4 ? 1 : (b.iz - 2.5) * 0.3], d: 0.15 + (n % 7) * 0.08, spin: (n % 5) - 2 }));
  fallers.forEach(f => (f.b.faller = f));
  // cracks: zigzag dark strips on the +z face and +x face
  const crackG = new THREE.Group(); setN.add(crackG);
  { const cm = kit.mat(0x1a120c, { roughness: 1 }); const fz = NZ * BS / 2 + 0.03, fx = NX * BS / 2 + 0.03;
    const zig = (pts, face) => { for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.09, 0.04), cm); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const g = new THREE.Group(); g.add(m); if (face === 'z') g.position.z = fz; else { g.rotation.y = Math.PI / 2; g.position.x = fx; } m.userData.k = i / (pts.length - 1); crackG.add(g); } };
    zig([[-1.8, 0.2], [-1.2, 1.3], [-1.6, 2.2], [-0.6, 3.0], [-0.9, 4.1], [0.2, 4.9], [0.0, 6.0]], 'z');
    zig([[3.4, 0.4], [2.6, 1.6], [3.1, 2.6], [2.0, 3.5], [2.4, 4.6], [1.6, 6.0]], 'z');
    zig([[-2.0, 0.3], [-1.0, 1.4], [-1.5, 2.6], [-0.2, 3.6], [-0.6, 4.8], [0.6, 6.0]], 'x'); }
  const nDust = puffs(setN, 50, 0xd8c6a4, { opacity: 0.6 });
  const nFolk = [0, 1, 2, 3].map(k => folk(kit, setN, tunics[k + 1], 40 + k));

  // =====================================================================
  // SET W: weaving yard (S5) at (600, 0, -160)
  // =====================================================================
  const SW = new THREE.Vector3(600, 0, -160);
  const setW = new THREE.Group(); setW.position.copy(SW); scene.add(setW);
  const openBagGeo = new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58);
  const capGeo = new THREE.SphereGeometry(0.55, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42);
  const wBags = [0, 1, 2, 3].map(k => { const g = new THREE.Group(); g.position.set(-2.4 + k * 1.6, 0.48, 0); setW.add(g);
    const low = new THREE.Mesh(openBagGeo, new THREE.MeshStandardMaterial({ map: netT, roughness: 1, side: THREE.DoubleSide, flatShading: true })); low.castShadow = true; g.add(low);
    const cap = new THREE.Mesh(capGeo, bagMat); cap.castShadow = true; g.add(cap);
    const fill = [];
    for (let n = 0; n < 9; n++) { const m = new THREE.Mesh(rockGeo, kit.mat([0xb8a688, 0x9c8a70, 0xd0bc98][n % 3], { flatShading: true })); m.scale.setScalar(0.28 + (n % 3) * 0.05); m.castShadow = true; g.add(m); fill.push(m); }
    return { g, low, cap, fill, k }; });
  // weaving frame with a growing net panel
  const loom = new THREE.Group(); loom.position.set(2.2, 0, -1.6); setW.add(loom);
  for (const x of [-0.9, 0.9]) kit.box(loom, [0.08, 1.8, 0.08], 0x8a6238, [x, 0, 0]);
  kit.box(loom, [1.9, 0.08, 0.08], 0x8a6238, [0, 1.75, 0]);
  const netPanelT = netTex(6); netPanelT.repeat.set(1.5, 1.5);
  const netPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.6), new THREE.MeshStandardMaterial({ map: netPanelT, side: THREE.DoubleSide, roughness: 1 })); netPanel.position.set(0, 0.95, 0); loom.add(netPanel);
  // reed bundles, rock pile, finished bags
  { const L = []; for (let n = 0; n < 16; n++) L.push({ p: [-5 + (n % 4) * 0.25, 0.12 + Math.floor(n / 4) * 0.2, -1.4 + (n % 3) * 0.1], s: [3.2, 0.16, 0.16], c: [0xc9b06a, 0xb59a50, 0xa6a05a][n % 3] }); instBoxes(setW, kit.mat(0xffffff, { roughness: 1 }), L);
    const R = [], rr = rng(77); for (let n = 0; n < 90; n++) { const a = rr() * 6.28, r = rr() * 1.6, s = 0.18 + rr() * 0.2; R.push({ p: [-1 + Math.cos(a) * r, (1.6 - r) * 0.5 + s * 0.3, -2.6 + Math.sin(a) * r], s: [s, s * 0.8, s], ry: rr() * 3, c: [0xb8a688, 0x9c8a70, 0xd0bc98][n % 3] }); }
    for (let n = 0; n < 200; n++) R.push({ p: [-8 + rr() * 16, 0.05, -5 + rr() * 8], s: [0.12 + rr() * 0.15, 0.08, 0.12 + rr() * 0.15], ry: rr() * 3, c: [0xb8a688, 0x9c8a70, 0xd0bc98][n % 3] });
    instBoxes(setW, rockMat, R, true, rockGeo);
    const B = []; for (let n = 0; n < 14; n++) B.push({ p: [3.6 + (n % 4) * 1.0, 0.33 + Math.floor(n / 4) * 0.55, 0.6 + (n % 2) * 0.3], s: [0.95, 0.62, 0.8], ry: n * 0.7 }); instBoxes(setW, bagMat, B, true, bagGeo); }
  const wFolk = [0, 1, 2].map(k => folk(kit, setW, tunics[k + 3], 60 + k));
  wFolk[0].position.set(-1.6, 0, -1.2); wFolk[1].position.set(0.6, 0, -1.25); wFolk[2].position.set(2.2, 0, -2.3);
  const wDrop = puffs(setW, 8, 0xb8a688, { geo: rockGeo });

  // =====================================================================
  // SET P: plate diorama (S2) at (-600, 0, 0); front face z = +20
  // =====================================================================
  const SP = new THREE.Vector3(-600, 0, 0);
  const setP = new THREE.Group(); setP.position.copy(SP); scene.add(setP);
  const PF = 20.05;
  solid(kit.box(setP, [72, 26, 40], 0x8a6a4a, [0, 0, 0]));
  kit.box(setP, [72, 4, 0.1], 0xd8642a, [0, 0, PF], { material: kit.mat(0xd8642a, { emissive: 0xa03000, emissiveIntensity: 0.4 }) });  // mantle
  // continental plate: tan layers on the right
  const contShape = new THREE.Shape(); contShape.moveTo(-6, 26); contShape.lineTo(36, 26); contShape.lineTo(36, 4); contShape.lineTo(20, 4); contShape.lineTo(-6, 17); contShape.lineTo(-6, 26);
  { const m = new THREE.Mesh(new THREE.ShapeGeometry(contShape), kit.mat(0xc49a66, { roughness: 1 })); m.position.z = PF + 0.02; setP.add(m);
    for (let k = 0; k < 4; k++) { const y = 24 - k * 3.4; const m2 = new THREE.Mesh(new THREE.BoxGeometry(36 - (k > 1 ? k * 4 : 0), 0.35, 0.05), kit.mat(0xa67c4e)); m2.position.set(18 + (k > 1 ? k * 2 : 0) - 0.0, y, PF + 0.05); setP.add(m2); } }
  // oceanic plate: flat then dipping under the continent; stripes move along it
  const dip = Math.atan2(13, 26);   // from (-6,17) down to (20,4)
  const plateL = (s) => s < 0 ? [ -6 + s, 17 + 3 ] : [ -6 + s * Math.cos(dip), 20 - s * Math.sin(dip) ];   // centreline of the 6 m slab, s along the path
  { const flat = new THREE.Mesh(new THREE.BoxGeometry(30, 6, 0.05), kit.mat(0x5f6670, { roughness: 1 })); flat.position.set(-21, 17, PF + 0.03); setP.add(flat);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(33, 6, 0.05), kit.mat(0x5f6670, { roughness: 1 })); const c = plateL(14); sl.position.set(c[0] + 1.5, c[1] - 1.5, PF + 0.03); sl.rotation.z = -dip; setP.add(sl); }
  const stripes = []; for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.4, 0.05), kit.mat(0x454a52)); m.position.z = PF + 0.06; setP.add(m); stripes.push(m); }
  const ocean = kit.box(setP, [30, 2.4, 40], 0, [-21, 20, 0], { material: kit.mat(0x3f86b8, { roughness: 0.3 }) });
  kit.box(setP, [30, 2.4, 0.06], 0, [-21, 20, PF + 0.02], { material: kit.mat(0x2f6f9a) });
  // land on top: coast wedge, mini valley, mini pyramids
  const landTop = new THREE.Group(); setP.add(landTop);
  { kit.box(landTop, [42, 0.6, 40], 0xd2b688, [15, 26, 0]); const v = kit.box(landTop, [42, 0.1, 6], 0x7fa34e, [15, 26.6, 6]);
    for (const [x, z, s] of [[12, -4, 1], [22, -10, 0.8], [28, 2, 0.7], [6, -12, 0.6]]) { for (let k = 0; k < 4; k++) { kit.box(landTop, [6 * s - k * 1.3 * s, 1.0 * s, 5 * s - k * 1.1 * s], 0, [x, 26.6 + k * 1.0 * s, z], { material: stoneMat }); } }
    for (let k = 0; k < 14; k++) kit.tree(landTop, [-4 + k * 3, 26.6, 9 + (k % 2) * 2], 0.5); }
  const arrows = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 4), kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 })); m.position.z = PF + 0.8; setP.add(m); return m; });
  const flash = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), kit.mat(0xfff2a0, { unique: true, emissive: 0xffc030, emissiveIntensity: 1.5 })); flash.position.set(-4, 16, PF + 0.6); setP.add(flash);

  // =====================================================================
  // SET C: cutaway terrace (S6-S8) at (-600, 0, -160); section plane z = 0 (local)
  // =====================================================================
  const SC = new THREE.Vector3(-600, 0, -160);
  const setC = new THREE.Group(); setC.position.copy(SC); scene.add(setC);
  const TW = 10, TH = 4.8, TD = 12;
  solid(wbox(setC, [0.9, TH + 0.3, TD], stoneMat, [-TW - 0.45, 0, -TD / 2], 3));
  solid(wbox(setC, [0.9, TH + 0.3, TD], stoneMat, [TW + 0.45, 0, -TD / 2], 3));
  solid(wbox(setC, [2 * TW + 1.8, TH + 0.3, 0.9], stoneMat, [0, 0, -TD - 0.45], 3));
  // upper tier behind (stepped look)
  solid(wbox(setC, [2 * TW + 1.8, 4, 8], stoneMat2, [0, TH + 0.3, -TD - 4.9], 3)).material = [stoneMat2, stoneMat2, topMat, topMat, stoneMat2, stoneMat2];
  // ramp on the left for the carriers
  const RAMP = { x0: -26, x1: -TW - 0.9, z: -5, w: 3.2 };
  { const len = Math.hypot(RAMP.x1 - RAMP.x0, TH + 0.3), m = new THREE.Mesh(wgeo(len, 0.5, RAMP.w, 3), topMat); m.position.set((RAMP.x0 + RAMP.x1) / 2, (TH + 0.3) / 2 - 0.2, RAMP.z); m.rotation.z = Math.atan2(TH + 0.3, RAMP.x1 - RAMP.x0); m.castShadow = m.receiveShadow = true; setC.add(m); }
  const rampY = x => clamp((x - RAMP.x0) / (RAMP.x1 - RAMP.x0)) * (TH + 0.3);
  // bags: 6 layers x 16 x 10
  const BL = 6, BXN = 16, BZN = 10, bagList = [];
  for (let l = 0; l < BL; l++) for (let j = 0; j < BZN; j++) for (let i = 0; i < BXN; i++) {
    const br = (l * 131 + j * 17 + i * 7) % 13 / 13;
    bagList.push({ p: [-TW + 0.62 + i * (2 * TW - 1.24) / (BXN - 1) + (l % 2) * 0.3 - 0.15, 0.38 + l * 0.76, -TD + 0.62 + j * (TD - 1.24) / (BZN - 1)], s: [1.25, 0.82, 1.15], ry: br * 2, l, i, j, ord: l * BXN * BZN + (BZN - 1 - j) * BXN + i }); }
  const bagM = new THREE.InstancedMesh(bagGeo, bagMat, bagList.length); bagM.castShadow = bagM.receiveShadow = true; bagM.frustumCulled = false; setC.add(bagM);
  const cFolk = [];
  for (let k = 0; k < 8; k++) { const f = folk(kit, setC, tunics[k % tunics.length], 80 + k); const b = new THREE.Mesh(bagGeo, bagMat); b.scale.set(0.9, 0.7, 0.8); b.position.set(-0.32, 1.25, 0); b.castShadow = true; f.userData.body.add(b); f.userData.bag = b; cFolk.push(f); }
  const topFolk = [0, 1].map(k => folk(kit, setC, tunics[k + 2], 90 + k));
  const qMark = kit.label(scene, '?', [0, 0, 0], 1.2, { color: '#ffd84a' }); qMark.visible = false;

  // =====================================================================
  // SET T: shake test (S9-S10) at (-600, 0, 170)
  // =====================================================================
  const ST = new THREE.Vector3(-600, 0, 170);
  const setT = new THREE.Group(); setT.position.copy(ST); scene.add(setT);
  solid(wbox(setT, [30, 0.6, 12], stoneMat2, [0, 0, 0], 3));     // fixed plinth
  const table = new THREE.Group(); table.position.y = 0.6; setT.add(table);
  wbox(table, [26, 0.6, 9], kit.mat(0x9a6e42, { roughness: 0.9 }), [0, 0, 0], 2);
  for (let k = 0; k < 9; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 9.4, 10), kit.mat(0x6b4a2a)); r.rotation.x = Math.PI / 2; r.position.set(-12 + k * 3, -0.05, 0); setT.add(r); r.position.y = 0.6; }
  // left: solid stone foundation + wall; right: shicra bags + same wall
  const LB = 0.9, WALLW = 4.5, WCOL = Math.round(WALLW / LB);
  const tBlocks = [];   // {side, col, row}
  for (const side of [-1, 1]) for (let row = 0; row < 7; row++) for (let col = 0; col < WCOL; col++) {
    if (side === 1 && row < 2) continue;   // right side: rows 0-1 are bags
    tBlocks.push({ side, row, col, x: side * 3.9 + (col - (WCOL - 1) / 2) * LB + (row % 2 ? 0.2 : -0.2), y: 0.6 + row * LB * 0.8 + LB * 0.4, c: [0xffffff, 0xe8e0d4, 0xd8cfc0][(row + col) % 3] });
  }
  const tBlockM = new THREE.InstancedMesh(wgeo(LB - 0.04, LB * 0.8 - 0.04, 1.6, 1.8), blockMat, tBlocks.length); tBlockM.castShadow = tBlockM.receiveShadow = true; tBlockM.frustumCulled = false; setT.add(tBlockM);
  tBlocks.forEach((b, i) => tBlockM.setColorAt(i, new THREE.Color(b.c)));
  const tFall = tBlocks.filter(b => b.side === -1 && b.row >= 3).map((b, n) => ({ b, vx: (b.col - (WCOL - 1) / 2) * 0.9 + (n % 3 - 1) * 0.4, vz: 1.6 + (n % 4) * 0.7, d: (6 - b.row) * 0.12 + (n % 5) * 0.06, spin: (n % 5) - 2 }));
  tFall.forEach(f => (f.b.fall = f));
  const tBags = []; for (let row = 0; row < 2; row++) for (let col = 0; col < 5; col++) for (let zz = 0; zz < 2; zz++) tBags.push({ x: 3.9 + (col - 2) * 0.92 + (row % 2) * 0.3, y: 0.6 + 0.36 + row * 0.66, z: (zz - 0.5) * 0.85, ph: col * 0.9 + row * 1.7 + zz });
  const tBagM = new THREE.InstancedMesh(bagGeo, bagMat, tBags.length); tBagM.castShadow = tBagM.receiveShadow = true; tBagM.frustumCulled = false; setT.add(tBagM);
  const tCracks = new THREE.Group(); setT.add(tCracks);
  { const cm = kit.mat(0x1a120c); const pts = [[-8.2, 0.9], [-7.4, 2.0], [-7.9, 3.0], [-6.8, 3.9], [-7.2, 5.0], [-6.2, 5.9]]; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.04), cm); m.position.set((a[0] + b[0]) / 2 + 2.6, (a[1] + b[1]) / 2, 0.83); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.k = i / (pts.length - 1); tCracks.add(m); }
    const p2 = [[-4.6, 1.0], [-5.3, 2.1], [-4.8, 3.2], [-5.6, 4.3]]; for (let i = 0; i < p2.length - 1; i++) { const [a, b] = [p2[i], p2[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.04), cm); m.position.set((a[0] + b[0]) / 2 + 2.6, (a[1] + b[1]) / 2, 0.83); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); m.userData.k = 0.3 + i / 4; tCracks.add(m); } }
  const tDust = puffs(setT, 50, 0xd8c6a4, { opacity: 0.6 });
  const tFolk = [0, 1, 2].map(k => folk(kit, setT, tunics[k], 120 + k));
  tFolk[0].position.set(-14.5, 0.6, 4.2); tFolk[1].position.set(14.6, 0.6, 3.8); tFolk[2].position.set(0.5, 0, 7.5);

  // ---------------- HUD labels ----------------
  const hudList = [];
  const hud = (text, a, b, ny, h = 0.075, opts = {}, nx = 0) => { const s = kit.label(scene, text, [0, 0, 0], 4, opts); s.visible = false; hudList.push([s, a, b, nx, ny, h]); return s; };
  hud('5,000 YEARS AGO', wFive - 0.1, T0(1), 0.95, 0.09);
  hud('SOLID STONE', wSolid1 - 0.1, T0(2), 0.95, 0.1);
  hud('QUAKE ZONE', wPlates - 0.1, T0(3), 0.95, 0.1, { color: '#ff7a5c' });
  hud('CRACK!', wCracks - 0.1, T0(4), 0.95, 0.13, { color: '#ff7a5c' });
  hud('NO SOLID CORE', wInside4 - 0.1, T0(5), 0.95, 0.09, { color: '#ffd84a' });
  hud('REED NETS', wReeds - 0.1, wRocks5 - 0.1, 0.95, 0.1);
  hud('+ ROCKS', wRocks5 - 0.05, T0(6), 0.95, 0.11, { color: '#ffd84a' });
  hud('SHICRA', wShicras - 0.1, T0(7), 0.95, 0.12, { color: '#ffd84a' });
  hud('BEANBAG FILL', wBean - 0.1, T0(8), 0.95, 0.09);
  hud('SHAKE TEST', T0(9) + 0.2, T0(10), 0.95, 0.1);
  hud('SHICRA WINS', wRide - 0.1, T0(11), 0.95, 0.1, { color: '#ffd84a' });
  hud('SEED SHICRA', wWeaves - 0.1, wEats - 0.1, 0.95, 0.09, { color: '#ffd84a' });
  hud('TERRACES', wTerr12 - 0.4, T0(13), 0.95, 0.11);
  hud('BIG STAIRCASE', wStair - 0.1, T0(14), 0.95, 0.09);
  hud('30 m', w30 - 0.1, T0(15), 0.95, 0.15, { color: '#ffd84a' });
  hud('6 PYRAMIDS', w6 - 0.1, w66 - 0.15, 0.95, 0.1);
  hud('66 HECTARES', w66 - 0.1, T0(16), 0.95, 0.1, { color: '#ffd84a' });
  hud('CARAL', T0(16) + 0.2, T0(17), 1.25, 0.13);
  hud('Supe valley, Peru', T0(16) + 0.8, T0(17), 0.86, 0.06);

  // =====================================================================
  // animation
  // =====================================================================
  let dir = null;
  const O = new THREE.Object3D(), V3 = new THREE.Vector3();
  let shake = 0;
  on(t => {
    if (dir) dir.apply(t);
    setQ.visible = t < T0(1);
    setN.visible = inS(t, 1) || inS(t, 3, 4);
    setP.visible = inS(t, 2);
    setW.visible = inS(t, 5);
    setC.visible = inS(t, 6, 8);
    setT.visible = inS(t, 9, 10);
    city.visible = t >= T0(11); plazaMeshes.forEach(p => (p.visible = city.visible));
    setGolden(prog(t, T0(15) + 0.2, 2.5));
    const tgt = setQ.visible ? SQ : setN.visible ? SN : setP.visible ? SP.clone().setY(15) : setW.visible ? SW : setC.visible ? SC : setT.visible ? ST : t < T0(15) ? new THREE.Vector3(0, 10, -20) : new THREE.Vector3(0, 10, -20);
    const gk = prog(t, T0(15) + 0.2, 2.5), cityWide = t >= T0(15);
    sun.target.position.copy(tgt); sun.position.set(tgt.x + 120 + 100 * gk, tgt.y + 200 - 110 * gk, tgt.z + 140);
    const ext = cityWide ? 230 : city.visible ? 110 : 60;
    if (sun.shadow.camera.right !== ext) { Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix(); }
    shake = 0;

    // ---------- SET Q ----------
    if (setQ.visible) {
      shake = 0.05 + 0.1 * prog(t, wShaky - 0.6, 0.5);
      qFolk.forEach((f, n) => { const span = 90, x = -45 + (((f.userData.x0 + f.userData.v * t) % span) + span) % span; f.position.set(x, 0, f.userData.lane); f.rotation.y = f.userData.v > 0 ? 0 : Math.PI; f.userData.walk(t, true, 8); });
      // rocks near the path hop when it shakes
      const amp = 0.04 + 0.12 * prog(t, wShaky - 0.6, 0.5);
      for (let i = 0; i < 500; i++) { const o = qRocks[i]; O.position.set(o.p[0], o.p[1] + Math.max(0, Math.sin(t * 23 + i * 1.3)) * amp, o.p[2]); O.rotation.set(0, o.ry, 0); O.scale.set(...o.s); O.updateMatrix(); qRockM.setMatrixAt(i, O.matrix); }
      qRockM.instanceMatrix.needsUpdate = true;
      qDust.userData.update(t, (i, tt) => { const ph = (tt * 0.4 + i / 70) % 1; const x = -45 + (i * 37 % 90); return [x + ph * 3, 0.3 + ph * 2.5, -8 + (i * 13 % 16) - 4, (0.4 + ph) * (1 - ph) * 1.6]; });
    }
    // ---------- SET N ----------
    if (setN.visible) {
      const sN = T0(1);
      const s3 = inS(t, 3), s4 = inS(t, 4);
      const qk = s3 ? (prog(t, wQuake - 0.3, 0.4) * (1 - prog(t, T0(4) - 0.5, 0.5))) : 0;
      if (s3) shake = 0.18 * qk;
      const jx = Math.sin(t * 31) * 0.12 * qk, jz = Math.cos(t * 27) * 0.06 * qk;
      blocks.forEach((b, i) => {
        let x = b.x + jx, y = b.y, z = b.z + jz, rx = 0, rz = 0, sc = 1;
        if (inS(t, 1)) { const ta = sN - 0.35 + b.k * 0.012; const k = prog(t, ta, 0.28, ease.in); sc = t < ta ? 0 : 1; y += 2.5 * (1 - k); }
        if (s3 && b.faller) { const f = b.faller, ta = wCracks + 0.1 + f.d; if (t > ta) { const u = t - ta; x += f.dir[0] * u * 2.6; z += f.dir[1] * u * 2.6; y = Math.max(BS / 2, b.y + 2 * u - 9.8 * u * u * 0.5); rx = f.spin * u * 2; rz = -f.dir[0] * u * 2.5; if (y <= BS / 2 + 0.01) { rx = f.spin * 0.6; rz = 0.4 * f.dir[0]; } } }
        if (s4 && !b.shell) { const ta = wInside4 - 0.5 + ((b.ix * 3 + b.iz * 5 + b.iy * 7) % 11) * 0.06; const k = prog(t, ta, 0.6, ease.in); y += 14 * k; sc = 1 - k; }
        O.position.set(x, y, z); O.rotation.set(rx, 0, rz); O.scale.setScalar(Math.max(0.001, sc)); O.updateMatrix(); blockM.setMatrixAt(i, O.matrix);
      });
      blockM.instanceMatrix.needsUpdate = true;
      crackG.visible = s3; crackG.children.forEach(g => { const m = g.children[0]; const k = prog(t, wCracks - 0.5 + m.userData.k * 0.6, 0.25); m.scale.set(Math.max(0.001, k), 1, 1); m.visible = k > 0.01; });
      crackG.position.set(jx, 0, jz);
      nDust.userData.update(t, (i, tt) => { if (!s3 || tt < wCracks + 0.3) return null; const u = (tt - wCracks - 0.3) / 1.6; if (u > 1) return null; return [3 + Math.sin(i * 2.3) * (1 + u * 4), 0.5 + u * 2 + (i % 4) * 0.3, 2.5 + Math.cos(i * 1.7) * (1 + u * 3), (0.5 + u) * (1 - u) * 1.8]; });
      nFolk.forEach((f, k) => { const a = k * 1.57 + t * 0.25; f.position.set(Math.cos(a) * 8.5, 0, Math.sin(a) * 7); f.rotation.y = -a; f.userData.walk(t, true, 7); });
    }
    // ---------- SET P ----------
    if (setP.visible) {
      const sh = prog(t, wGrind - 0.2, 0.3) * (1 - prog(t, T0(3) - 0.6, 0.5)); shake = 0.15 * sh;
      landTop.position.set(Math.sin(t * 33) * 0.25 * sh, 0, Math.cos(t * 29) * 0.12 * sh);
      const L = 60; stripes.forEach((m, k) => { const s = ((k * L / stripes.length + (t - T0(2)) * 5) % L) - 28;
        const c = s < 0 ? [-6 + s, 17] : [-6 + s * Math.cos(dip) + 1.5 * Math.sin(dip) * 0, 17 - s * Math.sin(dip)];
        m.position.x = c[0]; m.position.y = c[1]; m.rotation.z = s < 0 ? 0 : -dip; m.visible = s < 22; });
      arrows.forEach((m, k) => { const s = ((t - T0(2)) * 4 + k * 9) % 27; const c = [-14 + s * Math.cos(dip) * 0 + (s < 9 ? s - 9 : (s - 9) * Math.cos(dip)), s < 9 ? 23 : 23 - (s - 9) * Math.sin(dip)];
        m.position.x = c[0] - 8; m.position.y = c[1] - 5.5; m.rotation.z = s < 9 ? -Math.PI / 2 : -Math.PI / 2 - dip; m.scale.setScalar(0.8 + 0.2 * Math.sin(t * 8)); });
      flash.visible = t > wGrind - 0.1; flash.scale.setScalar(Math.max(0.01, 0.7 + 0.6 * Math.abs(Math.sin(t * 9))) * prog(t, wGrind - 0.1, 0.3, ease.back)); flash.rotation.y = t * 3;
    }
    // ---------- SET W ----------
    if (setW.visible) {
      const s5 = T0(5);
      wBags.forEach((b, k) => { const ta = Math.max(wRocks5 - 1.4, s5 + 0.6) + k * 0.7;
        b.fill.forEach((r, n) => { const td = ta + n * 0.1, u = t - td; const a = n * 2.39, rr = 0.12 + (n % 3) * 0.1, fy = -0.2 + Math.floor(n / 3) * 0.16;
          r.visible = u > 0; if (!r.visible) return; r.position.set(Math.cos(a) * rr, Math.max(fy, 1.6 - 9.8 * u * u * 0.5 * 2), Math.sin(a) * rr); r.rotation.set(n, n * 2, 0); });
        const ck = prog(t, ta + 1.2, 0.45, ease.back); b.cap.visible = ck > 0.01; b.cap.scale.set(Math.max(0.01, ck), Math.max(0.01, ck), Math.max(0.01, ck));
        b.g.scale.set(1, 1 + 0.08 * Math.sin(Math.max(0, t - ta - 1.2) * 14) * (1 - prog(t, ta + 1.2, 0.8)), 1); });
      netPanel.scale.y = Math.max(0.02, 0.3 + 0.7 * prog(t, s5, 3.5, ease.linear)); netPanel.position.y = 1.75 - 0.8 * netPanel.scale.y;
      wFolk.forEach((f, k) => { f.userData.walk(t, false); f.rotation.y = k === 2 ? Math.PI / 2 : -Math.PI / 2 + 0.3; f.userData.body.rotation.z = -0.35;
        f.userData.arms.forEach((a, i) => { a.rotation.z = 1.0 + 0.35 * Math.sin(t * 9 + i * 2 + k); a.rotation.x = (i ? 1 : -1) * 0.2; }); });
    }
    // ---------- SET C ----------
    if (setC.visible) {
      const doneAt = b => b.l < 3 ? -1 : T0(7) + 0.2 + ((b.ord - 3 * BXN * BZN) / (3 * BXN * BZN)) * Math.max(2.2, T0(8) - T0(7) - 0.6);
      bagList.forEach((b, i) => { const ta = doneAt(b); let y = b.p[1], sc = 1; if (ta > 0) { if (t < ta) sc = 0; else y += 3.5 * (1 - prog(t, ta, 0.3, ease.in)); }
        const wob = inS(t, 8) ? 0 : 0; O.position.set(b.p[0], y + wob, b.p[2]); O.rotation.set(0, b.ry, 0); O.scale.set(b.s[0] * Math.max(0.001, sc), b.s[1] * Math.max(0.001, sc), b.s[2] * Math.max(0.001, sc)); O.updateMatrix(); bagM.setMatrixAt(i, O.matrix); });
      bagM.instanceMatrix.needsUpdate = true;
      // carriers up the ramp, across the fill
      const topY = t < T0(7) ? 3 * 0.76 : 6 * 0.76;
      cFolk.forEach((f, k) => { const span = 34, s = ((k * span / cFolk.length + (t - T0(6)) * 2.1) % span);
        let x, y, z = RAMP.z + (k % 2 ? 0.6 : -0.6);
        if (s < RAMP.x1 - RAMP.x0) { x = RAMP.x0 + s; y = rampY(x); }
        else { x = RAMP.x1 + (s - (RAMP.x1 - RAMP.x0)); y = topY; }
        f.position.set(x, y, z); f.rotation.y = 0; f.userData.walk(t, true, 8); f.userData.bag.visible = x < 4; f.visible = x < 9; });
      topFolk.forEach((f, k) => { f.position.set(-3 + k * 5.5, 6 * 0.76 + 0.05, -3.5 - k * 3); f.userData.walk(t, false); f.rotation.y = k ? 2.4 : 0.6 + 0.4 * Math.sin(t * 1.8); f.visible = inS(t, 8); });
      qMark.visible = false;
      if (inS(t, 8) && t >= wWeak - 0.4) { const f = topFolk[0]; qMark.position.set(f.position.x, f.position.y + 2.5 + Math.sin(t * 6) * 0.08, f.position.z); pop(qMark, t, wWeak - 0.4); }
    }
    // ---------- SET T ----------
    if (setT.visible) {
      const sk = prog(t, T0(9) + 0.3, 0.4) * (1 - prog(t, wCrack10 - 0.2, 0.8));
      const tx = Math.sin(t * 15) * 0.4 * sk; shake = 0.05 * sk;
      table.position.x = tx;
      const solidCrack = wNets;   // left side starts to fail here
      tBlocks.forEach((b, i) => { let x = b.x + tx, y = b.y, z = 0, rx = 0, rz = 0;
        if (b.side === 1) { const lag = Math.sin(t * 15 - 1.2 - b.row * 0.1) * 0.4 * sk * 0.22; x = b.x + lag; rz = -lag * 0.04; }
        else if (b.fall) { const f = b.fall, ta = solidCrack + f.d; if (t > ta) { const u = Math.min(t - ta, 1.4); x = b.x + tx * (1 - prog(t, ta, 0.2)) + f.vx * u * 0.8; z = f.vz * u; y = Math.max(LB * 0.4, b.y + 1.5 * u - 4.9 * u * u); if (z > 4.6 && y <= 0.7) y = LB * 0.4 - 0.6 + 0.6; rx = f.spin * Math.min(u, 0.7) * 2; rz = f.vx * Math.min(u, 0.7);
            if (z < 4.5) y = Math.max(y, 0.6 + LB * 0.4 + 0.6); else y = Math.max(y, LB * 0.4); } }
        O.position.set(x, y, z); O.rotation.set(rx, 0, rz); O.scale.setScalar(1); O.updateMatrix(); tBlockM.setMatrixAt(i, O.matrix); });
      tBlockM.instanceMatrix.needsUpdate = true;
      tBags.forEach((b, i) => { const w = Math.sin(t * 15 - b.ph) * sk; O.position.set(b.x + tx * 0.6 + w * 0.08, b.y + Math.abs(w) * 0.03, b.z); O.rotation.set(0, b.ph, w * 0.15); O.scale.set(1.0 * (1 + 0.1 * w), 0.66 * (1 - 0.08 * Math.abs(w)), 0.85); O.updateMatrix(); tBagM.setMatrixAt(i, O.matrix); });
      tBagM.instanceMatrix.needsUpdate = true;
      tCracks.position.x = tx * (1 - prog(t, solidCrack, 0.3)); tCracks.children.forEach(m => { const k = prog(t, wRoll - 0.2 + m.userData.k * 1.4, 0.3); m.scale.set(Math.max(0.001, k), 1, 1); m.visible = k > 0.01 && t < solidCrack + 0.3; });
      tDust.userData.update(t, (i, tt) => { if (tt < solidCrack + 0.2) return null; const u = (tt - solidCrack - 0.2) / 2.0; if (u > 1) return null; return [-3.9 + Math.sin(i * 2.3) * (1 + u * 4), 1 + u * 3 + (i % 4) * 0.3, 1.5 + Math.cos(i * 1.7) * (1 + u * 2), (0.5 + u) * (1 - u) * 1.6]; });
      tFolk.forEach((f, k) => { f.userData.walk(t, false); f.rotation.y = k === 0 ? 0.3 : k === 1 ? Math.PI - 0.3 : Math.PI / 2; f.userData.arms.forEach((a, i) => (a.rotation.x = (i ? 1 : -1) * (k === 2 ? 2.6 + 0.3 * Math.sin(t * 9) : 0.3))); });
    }
    // ---------- CITY ----------
    if (city.visible) {
      walkers.forEach((f, n) => { const L = f.userData.a.distanceTo(f.userData.b), s = ((f.userData.ph * 2 * L + f.userData.v * t) % (2 * L)), fw = s < L, u = fw ? s / L : 2 - s / L;
        f.position.lerpVectors(f.userData.a, f.userData.b, u); const d = V3.subVectors(f.userData.b, f.userData.a).multiplyScalar(fw ? 1 : -1); f.rotation.y = Math.atan2(-d.z, d.x); f.userData.walk(t, true, 7); });
      // S12: the big pyramid rises tier by tier
      const s12 = T0(12);
      big.userData.meshes.forEach((m, k) => { const ta = s12 - 0.3 + k * 0.62; const kk = t < s12 ? 1 : prog(t, ta, 0.55, ease.out); m.visible = kk > 0.01; m.scale.y = Math.max(0.01, kk); m.position.y = k * BP.h + BP.h * kk / 2; });
      topRooms.forEach(m => (m.visible = t < s12 || t >= s12 - 0.3 + BP.T * 0.62));
      big.userData.stairs.forEach((m, k) => { const ta = s12 - 0.3 + BP.T * 0.62 + k * 0.012; m.visible = t < s12 || t >= ta; });
      terraceFolk.forEach((f, k) => { const tier = f.userData.tier, ta = s12 - 0.3 + (tier + 1) * 0.62 + 0.4; f.visible = t < s12 || t >= ta;
        const span = 80, x = -40 + (((f.userData.x0 + 40 + f.userData.v * t) % span) + span) % span; const xx = Math.abs(x) < 6.5 ? (x < 0 ? -6.5 : 6.5) : x;
        f.position.set(xx, (tier + 1) * BP.h, f.userData.zf); f.rotation.y = f.userData.v > 0 ? 0 : Math.PI; f.userData.walk(t, true, 7); });
      plazaFolk.forEach((f, k) => { const a = k * 1.05 + t * 0.12 * (k % 2 ? 1 : -1), r = 6 + (k % 3) * 2.5; f.position.set(PLAZAS[0].x + Math.cos(a) * r, -2.6, PLAZAS[0].z + Math.sin(a) * r); f.rotation.y = -a + (k % 2 ? 0 : Math.PI); f.userData.walk(t, true, 7); });
      climbers.forEach((f, k) => { const zz = stairZ0 - ((k * 7.5 + (t - T0(12)) * 1.3) % 36); f.position.set(-3 + (k % 3) * 2.6, stairY(zz) + 0.25, zz); f.rotation.y = Math.PI / 2; f.userData.walk(t, true, 6); });
      // dimension rod (S14)
      const dk = prog(t, wBig14 - 0.1, 1.2, ease.out); dimRod.visible = inS(t, 14) && dk > 0.01; if (dimRod.visible) kit.growRod(dimRod, dk); dimEnds.forEach((e, k) => (e.visible = inS(t, 14) && dk > (k ? 0.98 : 0.01)));

      // S11 Gus gag
      const g0 = T0(11), gOn = inS(t, 11);
      gus.visible = gOn; miniBag.visible = gOn; pebbles.forEach(p => (p.visible = gOn)); reedStrands.forEach(r => (r.visible = false));
      bubWorth.visible = false;
      if (gOn) {
        // weave: bag grows from a flat mat; then seeds; then the pebble "wall"; then he eats it
        const grow = prog(t, g0 + 0.2, Math.max(0.8, wSeeds - g0 - 0.5), ease.out);
        const plump = prog(t, wSeeds, 0.6, ease.back);
        const eat = prog(t, wEats + 0.1, Math.max(1.0, wLunch - wEats + 0.2), ease.inOut);
        const s = (0.5 + 0.18 * plump) * (1 - 0.7 * eat);
        miniBag.scale.set(s * 1.25 * Math.max(0.2, grow), s * Math.max(0.1, grow) * (1 - 0.3 * eat), s * 1.1 * Math.max(0.2, grow));
        miniBag.position.set(MB.x, miniBag.scale.y * 0.5 - 0.03, MB.z); miniBag.rotation.y = 0.3;
        const topY = miniBag.scale.y - 0.06;
        pebbles.forEach((p, k) => { const at = wSeeds + 0.5 + k * 0.25; const pk = prog(t, at, 0.3, ease.back); p.scale.setScalar(Math.max(0.001, pk)); p.visible = pk > 0.01;
          const slump = prog(t, wEats + 0.6 + k * 0.35, 0.7, ease.in);
          const y0 = topY + 0.08 + p.userData.row * 0.16, x0 = MB.x + p.userData.dx;
          p.position.set(x0 + (k === 2 ? 0.25 : p.userData.dx * 0.9) * slump, lerp(y0, 0.08, slump), MB.z + (k === 1 ? 0.18 : -0.05) * slump); p.rotation.set(0.0, 0.2 * k, (k === 2 ? -1.2 : (k ? 0.6 : -0.6)) * slump); });
        reedStrands.forEach((r, k) => { r.position.set(MB.x - 0.25 + k * 0.17, 0, MB.z + 0.25); r.rotation.z = 0.5 * Math.sin(t * 6 + k); });
        // Gus: hops around the bag while weaving, then pecks hard
        const gx = GG.x - 0.05, gz = GG.z + 0.15;
        const hop = t < wSeeds ? Math.abs(Math.sin((t - g0) * 5)) * 0.12 : 0;
        gus.position.set(gx + (t < wSeeds ? 0.15 * Math.sin((t - g0) * 2.5) : 0), hop, gz);
        gus.rotation.set(0, 0.0, 0);
        const peckOn = t >= wEats - 0.05 && t < wLunch + 0.2, weaveOn = t < wSeeds;
        gus.rotation.z = peckOn ? -0.55 * Math.max(0, Math.sin((t - wEats) * 16)) : weaveOn ? -0.25 * Math.max(0, Math.sin((t - g0) * 9)) : 0;
        gus.userData.flap(t, false); gusWings.forEach(w => { w.rotation.x = 0.75 * w.userData.side; w.scale.set(1, 1, 0.5); });
        if (t > wLunch + 0.35) { const hk = prog(t, wLunch + 0.35, 0.35); gus.position.y = Math.sin(hk * Math.PI) * 0.35; gus.rotation.y = -0.6 * hk; }
        seedFx.userData.update(t, (i, tt) => {
          if (tt >= wSeeds - 0.1 && tt < wSeeds + 0.9) { const u = ((tt - wSeeds + 0.1) * 1.6 + i / 40) % 1; return [MB.x + Math.sin(i * 2.1) * 0.08, 1.2 - u * 1.0, MB.z + Math.cos(i * 1.3) * 0.08, 1]; }
          if (peckOn) { const u = ((tt - wEats) * 2.2 + i / 40) % 1; return [MB.x - 0.25 + Math.sin(i * 2.7) * 0.4 * u, 0.25 + Math.sin(u * Math.PI) * 0.5, MB.z + Math.cos(i * 1.9) * 0.45 * u, 1 - u * 0.3]; }
          return null; });
        camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
        if (t >= wLunch + 0.4) { bubWorth.position.copy(gus.position).addScaledVector(crt, 0.25).add(new THREE.Vector3(0, 0.75, 0)); pop(bubWorth, t, wLunch + 0.4); }
      } else seedFx.userData.update(t, () => null);

      // ending Gus on the top platform, turned ~64 deg from the camera
      gusF.visible = t >= T0(17) - 0.05;
      if (gusF.visible) {
        const k = prog(t, T0(17) - 0.05, 0.45, ease.out);
        gusF.position.set(EP.x, EP.y + lerp(1.6, 0, k), EP.z);
        const c = camera.position.clone().sub(gusF.position), face = Math.atan2(-c.z, c.x);
        gusF.rotation.set(0, face - 1.12, 0);
        if (k < 0.97) { wingsF.forEach(wg => wg.scale.set(1, 1, 1)); gusF.userData.flap(t, true); }
        else { gusF.userData.flap(t, false); wingsF.forEach(wg => { wg.rotation.x = 0.75 * wg.userData.side; wg.scale.set(1, 1, 0.5); }); gusF.position.y += Math.abs(Math.sin(t * 3)) * 0.03; }
        { const b = Math.max(0, Math.sin(t * 7)) * 0.12; bobF.forEach(o => (o.m.position.x = o.x0 + b)); }
      }
    }

    if (dir) dir.apply(t);
    if (shake > 0) { camera.position.x += Math.sin(t * 47) * shake; camera.position.y += Math.sin(t * 59 + 1) * shake * 0.7; camera.position.z += Math.cos(t * 53) * shake * 0.5; camera.updateMatrixWorld(); }
    bubNext.visible = false;
    if (t >= T0(17) + 0.35) { camera.updateMatrixWorld(); const crt = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); bubNext.position.copy(gusF.position).addScaledVector(crt, 0.75).add(new THREE.Vector3(0, 0.75, 0)); kit.popScale(bubNext, prog(t, T0(17) + 0.35, 0.45, ease.back)); }
    for (const [s, a, b, nx, ny, h] of hudList) { if (t < a || t >= b) { s.visible = false; continue; } placeHud(camera, s, nx, ny, h, prog(t, a, 0.4, ease.back)); }
  });

  // =====================================================================
  // camera
  // =====================================================================
  dir = withFollow(new Director(camera));
  // S0 hook: fast low skim through the quarry, workers crossing, rocks hopping
  dir.follow(0, (t, u) => { const x = SQ.x - 40 + 62 * (0.55 * ease.out(u) + 0.45 * u), z = SQ.z + 2.2 + 1.2 * Math.sin(u * 3);
    return { pos: [x, 1.3 + 1.6 * u, z], look: [x + 7, 0.6, z - 6 - 3 * u] }; });
  // S1 solid stack rising: camera cranes up with it
  dir.follow(T0(1), (t, u) => { const a = 0.8 - 0.3 * u; return { pos: [SN.x + Math.sin(a) * 13, 2 + 5 * ease.inOut(u), SN.z + Math.cos(a) * 13], look: [SN.x, 1 + 2.4 * u, SN.z] }; });
  // S2 plate diorama
  dir.add({ t0: T0(2), from: { pos: [SP.x - 36, 18, SP.z + 72], look: [SP.x - 6, 15, SP.z + 20] }, to: { pos: [SP.x + 16, 28, SP.z + 54], look: [SP.x + 2, 16, SP.z + 20] }, push: 0.06, drift: 0 });
  // S3 quake on the solid stack
  dir.add({ t0: T0(3), from: { pos: [SN.x + 13, 4, SN.z + 12], look: [SN.x + 1, 2.6, SN.z] }, to: { pos: [SN.x + 9, 3.2, SN.z + 8.5], look: [SN.x + 1.5, 2.4, SN.z] }, push: 0, drift: 0.25 });
  // S4 hollowing: high angle looking into the shell
  dir.add({ t0: T0(4), orbit: { center: [SN.x, 2, SN.z], radius: 14, radius2: 11, height: 8, height2: 8, a0: -0.6, a1: 0.4, lookY: 1 }, push: 0, drift: 0 });
  // S5 weaving yard: close dolly along the bags
  dir.follow(T0(5), (t, u) => { const x = SW.x - 3.6 + 5.6 * u; return { pos: [x, 1.6 + 0.4 * u, SW.z + 3.4 - 0.6 * u], look: [x + 0.6, 0.55, SW.z - 0.3] }; });
  // S6 carriers on the ramp: follow alongside
  dir.follow(T0(6), (t, u) => { const x = SC.x - 24 + 15 * u; return { pos: [x - 1, rampY(x - SC.x) * 0.9 + 2.6, SC.z + 5.5], look: [x + 3, rampY(x + 3 - SC.x) + 1, SC.z - 5] }; });
  // S7 cutaway: bags dropping in layers
  dir.add({ t0: T0(7), from: { pos: [SC.x - 6, 9, SC.z + 15], look: [SC.x, 2.4, SC.z - 3] }, to: { pos: [SC.x + 4, 7, SC.z + 11], look: [SC.x + 1, 2.4, SC.z - 4] }, push: 0, drift: 0.2 });
  // S8 push along the section face
  dir.follow(T0(8), (t, u) => { const x = SC.x + 5 - 7 * u; return { pos: [x, 3.0 + 3.6 * u, SC.z + 4.2 + 1.5 * u], look: [x - 2, 2.8 + 1.6 * u, SC.z - 2.5] }; });
  // S9 shake test: wide two-shot moving in
  dir.add({ t0: T0(9), from: { pos: [ST.x - 2.5, 5.0, ST.z + 14], look: [ST.x, 3.3, ST.z] }, to: { pos: [ST.x + 1.5, 4.4, ST.z + 11], look: [ST.x, 3.1, ST.z] }, push: 0, drift: 0.15 });
  // S10: close on the shicra side, then slide over to the wreck
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [ST.x + 6 - 9 * k, 3.4 + 1.6 * k, ST.z + 7 + 2.5 * k], look: [ST.x + 3.9 - 7.8 * k, 2.6, ST.z] }; });
  // S11 Gus gag: low and close
  dir.follow(T0(11), (t, u) => { const a = -0.6 + 0.95 * u; return { pos: [GG.x + 0.5 + Math.sin(a) * (3.9 - 0.4 * u), 1.25 + 0.25 * u, GG.z + Math.cos(a) * 3.7], look: [GG.x + 0.5, 0.5, GG.z] }; });
  // S12 pyramid rises: front-side view
  dir.add({ t0: T0(12), orbit: { center: [BP.x, 8, BP.z], radius: 122, radius2: 100, height: 12, height2: 26, a0: 0.3, a1: -0.25, lookY: 4 }, push: 0, drift: 0 });
  // S13 out of the sunken plaza and up the staircase
  dir.follow(T0(13), (t, u) => { const k = 0.5 * u + 0.5 * ease.inOut(u); return { pos: [lerp(9, 16, k), lerp(-0.9, 22, k), lerp(16, -22, k)], look: [0, lerp(4, 24, k), lerp(-14, -44, k)] }; });
  // S14 vertical crane up beside the front corner
  dir.follow(T0(14), (t, u) => { const k = ease.inOut(u); return { pos: [DX + 22 - 6 * u, 3 + 30 * k, DZ + 26 - 4 * u], look: [DX - 8, 2 + 26 * k, DZ - 8] }; });
  // S15 golden sweep over the city
  dir.add({ t0: T0(15), from: { pos: [-170, 48, 170], look: [-20, 6, -10] }, to: { pos: [130, 60, 175], look: [10, 8, -25] }, push: 0.06, drift: 0 });
  // S16 hero orbit
  dir.add({ t0: T0(16), orbit: { center: [0, 8, -30], radius: 165, radius2: 130, height: 58, height2: 48, a0: 0.6, a1: 0.0, lookY: 10 }, push: 0, drift: 0 });
  // S17 ending: on the top platform behind Gus, sliding alongside him
  dir.follow(T0(17), (t, u) => { const a = lerp(0.8, -0.65, u), r = lerp(5.5, 5.25, u), fl = 0.15 * (1 - Math.cos((t - T0(17)) * 4.4)) / 2;
    return { pos: [EP.x + Math.sin(a) * r, EP.y + 1.55 + fl, EP.z - Math.cos(a) * r], look: [EP.x, EP.y + 1.9 + fl, EP.z + 0.6] }; });
  dir.punch([wFive, wSolid1, wPlates, wCracks, wInside4, wRocks5, wShicras, wBean, wRoll, wRide, wEats, wLunch + 0.4, wTerr12, wPlaza, w30, w6, w66, T0(16) + 0.2].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (const h of hudList) sfx.push({ t: h[1], type: 'pop' });
  sfx.push({ t: wCracks, type: 'thud' }, { t: wCracks + 0.4, type: 'thud' }, { t: wGrind, type: 'thud' }, { t: wNets + 0.2, type: 'thud' }, { t: wNets + 0.6, type: 'thud' }, { t: wLunch + 0.4, type: 'pop' }, { t: T0(17) + 0.35, type: 'pop' }, { t: wRide, type: 'ding' });
  for (let k = 0; k < BP.T; k++) sfx.push({ t: T0(12) + 0.4 + k * 0.62, type: 'thud' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- camera sanity ----------------
  {
    const bad = [], box = new THREE.Box3();
    const vis = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
    for (let t = 0.05; t < END; t += 0.1) {
      updaters.forEach(f => f(t)); scene.updateMatrixWorld(true); const c = camera.position; let why = '';
      const inPlaza = PLAZAS.some(p => Math.hypot(c.x - p.x, c.z - p.z) < p.r - 0.5);
      if (c.y < (inPlaza ? -2.2 : 0.4)) why = 'ground';
      for (const m of solids) { if (!vis(m)) continue; box.setFromObject(m).expandByScalar(0.3); if (box.containsPoint(c)) { why = 'solid#' + solids.indexOf(m); break; } }
      if (setC.visible && c.z - SC.z < 0.5) why = 'section';
      if (why) bad.push(`${t.toFixed(1)}:${why}`);
    }
    if (bad.length) console.error('caral: camera inside geometry at ' + bad.join(' '));
    // ending metrics for Gus
    const body0 = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.5);
    for (const t of [T0(17) + 0.6, T0(17) + 2, END - 0.05]) {
      updaters.forEach(f => f(t)); const f0 = camera.fov; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / camera.aspect)); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); gusF.updateMatrixWorld(true);
      const pts = [], pa = body0.geometry.attributes.position; for (let i = 0; i < pa.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(pa, i).applyMatrix4(body0.matrixWorld).project(camera));
      const xs = pts.map(p => p.x);
      const feet = gusF.children.filter(ch => ch.isMesh && ch.geometry.type === 'CylinderGeometry').map(l => new THREE.Vector3(0, -0.15, 0).applyMatrix4(l.matrixWorld).project(camera));
      const bc = body0.getWorldPosition(new THREE.Vector3()).project(camera);
      const head = gusF.children.find(ch => ch.isMesh && ch.geometry.parameters?.radius === 0.27); const hp = head.getWorldPosition(new THREE.Vector3()); hp.y += 0.27; const ht = hp.project(camera);
      const bub = bubNext.position.clone().project(camera);
      camera.fov = f0; camera.updateProjectionMatrix();
      console.error(`caral ending t=${t.toFixed(2)}: bodyWidth=${((Math.max(...xs) - Math.min(...xs)) / 2 * 100).toFixed(1)}% bodyCentreY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTop=${((1 - ht.y) / 2 * 100).toFixed(1)}% feetY=${((1 - Math.min(...feet.map(p => p.y))) / 2 * 100).toFixed(1)}% bubbleAnchor=(${((bub.x + 1) / 2 * 100).toFixed(0)}%,${((1 - bub.y) / 2 * 100).toFixed(0)}%)`);
    }
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
