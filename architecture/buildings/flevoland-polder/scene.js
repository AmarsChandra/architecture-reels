// Flevopolder, Flevoland: a province pumped out of the sea.
// Hook (flash-forward: the sea drains, boats thud onto the mud, a city pops up), rewind, naive sand dumping that the
// sea swallows, an endless truck convoy, the ring dike rising, pumps switched on, the water dropping (1957), a tractor
// stuck in soggy mud, planes sowing reed (1968), farms rolling in, Gus the forgotten lifeguard, roads + villages,
// Almere's towers, the cutaway twist (streets ~5 m below the lake), pumps forever, the largest artificial island.
// One block per script sentence (T0(i) = start of sentence i).
import { canvasTex, rnd, uvBox, meshBox, instBoxes, withFollow, placeHud, headPivot, setRod, mudTex, waterTex, furrowTex, grassTex, brickTex, towerTex, pitchTex, signTex, gaugeTex, soilTex, prismGeo } from './lib.js';
import { mergeGeometries } from '/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const S = timing.sentences, END = timing.duration;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const wAt = (re, i, d) => (words.find(w => re.test(w.w) && w.s >= T0(i) - 0.05 && w.s < T1(i)) || {}).s ?? d;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  void hemi; void canvasTex; void uvBox; void setRod;

  const SN = { hook: 0, tease: 1, sand: 2, problem: 3, trucks: 4, fix: 5, pumps: 6, months: 7, mud: 8, reed: 9, farms: 10, gag1: 11, gag2: 12, roads: 13, city: 14, twist: 15, forever: 16, finale: 17, reveal: 18, follow: 19 };

  // ---------------- constants ----------------
  const FL = -5, CREST = 2.5, P = 150;          // polder floor, dike crest, inner toe of the ring dike
  const TILE_Y = FL + 0.3;                      // top of field tiles
  const ML = 260;                               // mainland shore (z > ML), south
  const CITY = { x: -30, z: -30, r: 46 };
  const GA = { x: 31, z: 27 };                  // gauge post near the hook boats
  const GB = { x: 30, z: -112 };                // gauge post in front of the pumping station
  const ST = { x0: 8, x1: 32, z0: -151, z1: -139 }; // pumping station platform
  const CH = { x: 82, z: -22 };                 // Gus's lifeguard chair
  const TR = { x: -74, z: 70 };                 // tractor stuck in the mud
  const CX = 22.5;                              // main canal (x), from the station south
  const GF = { x: -70, z: -161 };               // Gus's final perch on the north dike crest

  const world = new THREE.Group(); scene.add(world);
  const section = new THREE.Group(); scene.add(section); section.visible = false;

  // ---------------- word times ----------------
  const wn = {
    thousand: wAt(/^thousand/i, 0, 2.8), seabed0: wAt(/^seabed/i, 0, 4.3),
    waterline: wAt(/^waterline/i, 1, 5.6), strange: wAt(/^strange/i, 1, 7.5),
    dump: wAt(/^dump/i, 2, 9.6), pokes: wAt(/^poke/i, 2, 10.9),
    reach: wAt(/^reach/i, 3, 12.7), billion: wAt(/^(5|five)$/i, 3, 14.4),
    n500: wAt(/^(500|five)/i, 4, 16.9), swallows: wAt(/^swallow/i, 4, 19.3),
    land5: wAt(/^land/i, 5, 21.7), dike5: wAt(/^dike/i, 5, 23.2), dry5: wAt(/^dry/i, 5, 23.9),
    stations: wAt(/^station/i, 6, 24.7), switch: wAt(/^switch/i, 6, 25.6), pours: wAt(/^pour/i, 6, 27.0),
    nine: wAt(/^(9|nine)/i, 7, 28.0), n57: wAt(/^(1957|nineteen)/i, 7, 31.4),
    mud8: wAt(/^mud/i, 8, 34.1), sink8: wAt(/^sink/i, 8, 35.1),
    n68: wAt(/^(1968|nineteen)/i, 9, 36.1), reed9: wAt(/^reed/i, 9, 38.0),
    thirsty: wAt(/^thirsty/i, 10, 39.8), farms: wAt(/^farm/i, 10, 41.8),
    lifeguard: wAt(/^lifeguard/i, 11, 44.1), nobody: wAt(/^nobody/i, 11, 45.5),
    plows: wAt(/^plo/i, 12, 46.8), blows: wAt(/^blow/i, 12, 48.2), closes: wAt(/^close/i, 12, 49.1),
    roads: wAt(/^road/i, 13, 51.5), villages: wAt(/^village/i, 13, 52.0), city13: wAt(/^city/i, 13, 53.1),
    almere: wAt(/^al/i, 14, 53.8), n76: wAt(/^(1976|nineteen)/i, 14, 55.1), n230: wAt(/^(230|two)/i, 14, 57.2),
    five15: wAt(/^(5|five)$/i, 15, 61.1), lake15: wAt(/^lake/i, 15, 62.2),
    never: wAt(/^never/i, 16, 64.6), still: wAt(/^still/i, 16, 65.8),
    largest: wAt(/^largest/i, 17, 68.7), n130: wAt(/^(130|a)$/i, 17, 71.1), pitches: wAt(/^pitch/i, 17, 72.7),
  };

  // ---------------- phase functions ----------------
  // hook flash-forward amount: drains in S0, rewinds in S1
  const hookK = t => t < T0(1) ? lerp(0.8, 1, prog(t, 0, 2.2, ease.linear)) : t < T0(2) ? 1 - prog(t, T0(1) + 0.1, 1.9, ease.inOut) : 0;
  const WL = t => {
    if (t < T0(2)) return lerp(0, FL - 0.4, hookK(t));
    if (t < T0(SN.months)) return 0;
    return lerp(0, FL - 0.4, prog(t, T0(SN.months) + 0.1, T1(SN.months) - T0(SN.months) - 0.3, ease.inOut));
  };
  const wlS = t => Math.max(WL(t), FL);         // visible surface height inside the ring

  // ---------------- materials ----------------
  const mTex = mudTex(9); mTex.repeat.set(30, 30);
  const mudMat = new THREE.MeshStandardMaterial({ map: mTex, roughness: 0.6, metalness: 0.05 });
  const wTex = waterTex(2); wTex.repeat.set(200, 200);
  const wTexHook = waterTex(5, '#3f86a6', 0.42); wTexHook.repeat.set(320, 320);
  const waterMat = new THREE.MeshStandardMaterial({ map: wTex, color: 0xcfe2e6, roughness: 0.4, metalness: 0.08 });
  const gTex = grassTex(6); gTex.repeat.set(4, 1);
  const grassMat = new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95 });
  const landTex = grassTex(16); landTex.repeat.set(300, 120);
  const landMat = new THREE.MeshStandardMaterial({ map: landTex, roughness: 0.95 });
  const asphalt = kit.mat(0x5a5d62), concrete = kit.mat(0xc9c4b8);
  const sandMat = new THREE.MeshStandardMaterial({ color: 0xe2c992, roughness: 0.95, flatShading: true });
  const fTex = furrowTex(4); fTex.repeat.set(3, 3);
  const tileMat = new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.95 });
  const brick = new THREE.MeshStandardMaterial({ map: brickTex(3), roughness: 0.9 });
  const roofDark = kit.mat(0x3f4a52), roofRed = kit.mat(0xa4533c);

  // ---------------- sea, seabed, polder floor ----------------
  const outerSea = [];
  for (const [x0, x1, z0, z1] of [[-1600, 1600, -1600, -161], [-1600, 1600, 161, 1600], [-1600, -161, -161, 161], [161, 1600, -161, 161]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.receiveShadow = true; world.add(m); outerSea.push(m);
  }
  const innerWater = new THREE.Mesh(new THREE.PlaneGeometry(322, 322), waterMat); innerWater.rotation.x = -Math.PI / 2; innerWater.receiveShadow = true; world.add(innerWater);
  const floor = meshBox(world, new THREE.BoxGeometry(300, 6, 300), mudMat, [0, FL - 3, 0], false);
  const mudCol = new THREE.Color(0xffffff), reedCol = new THREE.Color(0xb9c48a), ditchCol = new THREE.Color(0x6f7c78);

  // ---------------- mainland (south) ----------------
  const mainland = new THREE.Group(); world.add(mainland);
  meshBox(mainland, new THREE.BoxGeometry(3200, 7, 1300), landMat, [0, -2.5, ML + 650], false);
  meshBox(mainland, new THREE.BoxGeometry(3200, 1.2, 4), kit.mat(0x9a9080), [0, 0.4, ML + 1], false);
  meshBox(mainland, new THREE.BoxGeometry(7, 0.2, 1240), asphalt, [60, 1.1, ML + 620], false);
  {
    const r = rng(41);
    for (let z = ML + 12; z < ML + 520; z += 13) for (const dx of [-9, 9]) kit.tree(mainland, [60 + dx + r() - 0.5, 1, z], 0.9 + r() * 0.4);
    for (let n = 0; n < 40; n++) { const x = (r() - 0.5) * 900, z = ML + 30 + r() * 600; if (Math.abs(x - 60) < 30) continue; const h = kit.box(mainland, [8, 4, 10], 0xe8dcc8, [x, 1, z]); void h; const rf = new THREE.Mesh(prismGeo(9, 4, 11), roofRed); rf.position.set(x, 5, z); rf.castShadow = true; mainland.add(rf); }
  }

  // ---------------- ring dike: 4 sides x 8 segments ----------------
  const dikeShape = new THREE.Shape();
  dikeShape.moveTo(0, FL - 1); dikeShape.lineTo(0, FL - 0.2); dikeShape.lineTo(9, CREST); dikeShape.lineTo(13, CREST); dikeShape.lineTo(24, FL - 0.2); dikeShape.lineTo(24, FL - 1); dikeShape.closePath();
  const NSEG = 8, SL = 348 / NSEG;
  const dikeSegs = [];
  const sides = [{ ry: Math.PI / 2, tx: 0, tz: -P, nx: 0, nz: -1 }, { ry: 0, tx: P, tz: 0, nx: 1, nz: 0 }, { ry: -Math.PI / 2, tx: 0, tz: P, nx: 0, nz: 1 }, { ry: Math.PI, tx: -P, tz: 0, nx: -1, nz: 0 }];
  sides.forEach((sd, si) => {
    for (let k = 0; k < NSEG; k++) {
      const a = -174 + k * SL;
      const geo = new THREE.ExtrudeGeometry(dikeShape, { depth: SL + 0.6, bevelEnabled: false }); geo.translate(0, 0, a - 0.3);
      const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 10, uv.getY(i) / 10);
      const g = new THREE.Group(); world.add(g);
      const m = new THREE.Mesh(geo, grassMat); m.castShadow = true; m.receiveShadow = true;
      const ra = Math.max(a - 0.3, -161), rb = Math.min(a + SL + 0.3, 161);
      const road = new THREE.Mesh(new THREE.BoxGeometry(3, 0.12, Math.max(0.1, rb - ra)).translate(11, CREST + 0.06, (ra + rb) / 2), asphalt); road.receiveShadow = true; road.visible = rb > ra;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.5, SL + 0.6).translate(16.2, 0.1, a + SL / 2), kit.mat(0x6c6a64)); stone.rotation.z = 0; // revetment band at the waterline
      const inner = new THREE.Group(); inner.add(m, road, stone); inner.rotation.y = sd.ry; inner.position.set(sd.tx, 0, sd.tz); g.add(inner);
      // ring order: starts at the south-east corner and sweeps both ways
      const mid = a + SL / 2; let ring;
      if (si === 1) ring = (174 - mid) / 348 * 0.5;           // east side: from SE corner (z=+174) northwards
      else if (si === 2) ring = (174 - (-mid)) / 348 * 0.5;    // south side local z->x mirrored: from x=+174 westwards
      else if (si === 0) ring = 0.5 + (174 - mid) / 348 * 0.5; // north side from east
      else ring = 0.5 + (174 + mid) / 348 * 0.5;
      dikeSegs.push({ g, ring: clamp(ring), si, mid });
    }
  });
  const segWorld = (si, u, along) => { const sd = sides[si], c = Math.cos(sd.ry), sn = Math.sin(sd.ry); return [u * c + along * sn + sd.tx, -u * sn + along * c + sd.tz]; };
  const dikeK = (s, t) => {
    if (t < T0(1)) return 1;
    if (t < T0(2)) return 1 - prog(t, T0(1) + 2.3, 0.9, ease.in);
    if (t < T0(SN.fix)) return 0;
    if (t < T0(SN.pumps)) return ease.back(clamp((t - T0(SN.fix) - 0.1 - s.ring * 6.0) / 0.8));
    return 1;
  };
  // spray where the dike breaks the surface
  const NSP = 900, spray = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xf4fbff), NSP); spray.frustumCulled = false; world.add(spray);
  const rSp = rng(19), sprayP = []; for (let i = 0; i < NSP; i++) sprayP.push({ seg: i % dikeSegs.length, u: rSp(), v: rSp(), w: rSp(), ph: rSp() });
  // sheep grazing on the dike
  const sheep = [];
  for (let n = 0; n < 14; n++) {
    const g = new THREE.Group(); world.add(g);
    kit.box(g, [1.3, 0.8, 0.8], 0xf2efe6, [0, 0.45, 0]); kit.box(g, [0.4, 0.45, 0.4], 0x2a2a2a, [0.8, 0.75, 0]);
    for (const dx of [-0.4, 0.4]) for (const dz of [-0.25, 0.25]) kit.box(g, [0.12, 0.45, 0.12], 0x2a2a2a, [dx, 0, dz]);
    const x = -150 + n * 13 + (n % 3) * 2.7, u = n % 2 ? 4.5 + (n % 4) : 17 + (n % 3); // inner or outer slope
    const y = u < 9 ? FL + (u / 9) * (CREST - FL) : CREST - (u - 13) / 11 * (CREST - FL);
    sheep.push({ g, x, z: -P - u, y, ph: n * 1.3, tilt: u < 9 ? -0.6 : 0.6 });
  }

  // ---------------- gauge posts ----------------
  const gTexP = gaugeTex(); gTexP.repeat.set(1, 1);
  const gaugeMat = new THREE.MeshStandardMaterial({ map: gTexP, roughness: 0.7 });
  const mkGauge = (x, z) => { const m = meshBox(world, new THREE.BoxGeometry(0.5, 8, 0.5), gaugeMat, [x, FL + 4, z]); return m; };
  const gauges = [mkGauge(GA.x, GA.z), mkGauge(GB.x, GB.z)];
  // ---------------- fishing boats ----------------
  const hullMat = kit.mat(0x2f5f7a), hullB = kit.mat(0xb23a2e), cabin = kit.mat(0xf1ece0), netMat = kit.mat(0x58604f);
  const mkBoat = (s = 1, col = hullMat) => {
    const g = new THREE.Group();
    meshBox(g, new THREE.BoxGeometry(7, 1.6, 2.8), col, [0, 0.4, 0]);
    const bow = new THREE.Mesh(prismGeo(2.8, 2.2, 1.6), col); bow.rotation.set(Math.PI / 2, 0, -Math.PI / 2); bow.position.set(3.5, 1.2, 0); bow.castShadow = true; g.add(bow);
    meshBox(g, new THREE.BoxGeometry(7.2, 0.3, 3.0), hullB, [0, -0.35, 0]);
    meshBox(g, new THREE.BoxGeometry(2.0, 1.6, 1.8), cabin, [1.0, 2.0, 0]);
    meshBox(g, new THREE.BoxGeometry(2.2, 0.2, 2.0), roofDark, [1.0, 2.9, 0]);
    kit.rod(g, [-1.2, 1.2, 0], [-1.2, 6.5, 0], 0.1, 0x6a4a30);
    kit.rod(g, [-1.2, 5.5, 0], [-3.8, 2.2, 1.6], 0.06, 0x6a4a30); kit.rod(g, [-1.2, 5.5, 0], [-3.8, 2.2, -1.6], 0.06, 0x6a4a30);
    for (const dz of [1.6, -1.6]) { const n = meshBox(g, new THREE.SphereGeometry(0.7, 7, 5), netMat, [-3.8, 1.8, dz]); n.scale.set(1, 0.6, 0.7); }
    g.scale.setScalar(s); world.add(g); return g;
  };
  const boatDefs = [[26, 34, 0.5, 1.2], [50, 6, 2.1, 1], [6, 62, -0.7, 1], [64, 56, 1.2, 1], [-14, 22, 2.6, 0.9], [40, 84, -1.9, 1], [82, 30, 0.2, 1], [-36, 72, 1.0, 1],
    [127.3, 118.6, 1.3, 1], [114.7, 131.4, 0.3, 1], [135, 127, 2.4, 1], [128, 144, 1.2, 1], [46.9, 65.3, 2.2, 1], [53.3, 45.5, 1.0, 1], [100.5, 92.5, 0.4, 1], [88.4, 105, 2.0, 1], [91, 83, 1.1, 1.1], [78.6, 95.6, 2.8, 1], [81.4, 73.8, 0.2, 1], [69, 86.4, 1.7, 1], [72, 64.5, 2.5, 1.1], [59.4, 77.2, 0.9, 1],
    [34, -106, 0.6, 1.1], [18, -121, 2.2, 1], [56, -128, -0.9, 1], [-6, -112, 1.6, 1]];
  const boats = boatDefs.map(([x, z, ry, s], i) => ({ g: mkBoat(s, i % 3 === 1 ? kit.mat(0x4d7a3e) : hullMat), x, z, ry, s, tilt: (i % 2 ? 1 : -1) * (0.14 + (i % 3) * 0.05), ph: i * 0.9 }));

  const workBoats = [[128, 112], [131, 74], [126, 42], [130, 6], [127, -28]].map(([x, z], i) => ({ g: mkBoat(1.15, kit.mat(0xc9862f)), x, z, ph: i * 1.7 }));
  // ---------------- naive: sand pile, causeway, truck convoy ----------------
  const naive = new THREE.Group(); world.add(naive);
  const PILE = { x: 60, z: 186 };
  meshBox(naive, new THREE.BoxGeometry(8, 7, ML - 200), concrete, [PILE.x, -2.4, (ML + 200) / 2 + 0.5], true);
  const pile = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 16, 3).translate(0, 0.5, 0), sandMat); pile.position.set(PILE.x, FL, PILE.z); pile.castShadow = true; pile.receiveShadow = true; naive.add(pile);
  const foam = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.0, 32), new THREE.MeshBasicMaterial({ color: 0xf6fbff, transparent: true, opacity: 0.85, depthWrite: false })); foam.rotation.x = -Math.PI / 2; naive.add(foam);
  const pileH = t => t < T0(SN.sand) ? 0 : t < T0(SN.problem) ? lerp(1.5, 8.5, prog(t, T0(SN.sand) + 0.2, 2.2, ease.out)) : lerp(8.5, 3.2, prog(t, wn.reach - 0.3, 3.4, ease.inOut));
  const pileR = t => t < T0(SN.problem) ? 7 + pileH(t) * 1.2 : lerp(17.2, 27, prog(t, wn.reach - 0.3, 3.4, ease.inOut));
  const trucks = [];
  const NTR = 64, TSP = 11, TV = 5.5, ZEND = 203;
  const truckBed = new THREE.MeshStandardMaterial({ color: 0xd9a03a, roughness: 0.8 });
  for (let i = 0; i < NTR; i++) {
    const g = new THREE.Group(); naive.add(g);
    kit.box(g, [2.2, 2.3, 2.4], [0xd9573c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][i % 4], [2.6, 0.7, 0]);
    kit.box(g, [0.1, 0.9, 2.0], 0x2d3a46, [3.72, 1.8, 0]);
    kit.box(g, [6.4, 0.4, 2.3], 0x333333, [0, 0.5, 0]);
    const bed = new THREE.Group(); bed.position.set(-3.1, 0.9, 0); g.add(bed);
    kit.box(bed, [4.6, 1.5, 2.5], null, [2.3, 0, 0], { material: truckBed });
    const load = kit.box(bed, [4.2, 1.0, 2.1], null, [2.3, 1.0, 0], { material: sandMat });
    for (const dx of [-2.2, -0.9, 2.6]) for (const dz of [-1.15, 1.15]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 10), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(dx, 0.55, dz); g.add(w); }
    g.rotation.y = -Math.PI / 2; // cab toward land: they back up to the edge and tip out of the rear
    trucks.push({ g, bed, load, i });
  }
  const truckZ = (o, t) => { const p = (((o.i * TSP + TV * (t - T0(SN.sand) + 2.6)) % (NTR * TSP)) + NTR * TSP) % (NTR * TSP); return ZEND + NTR * TSP - p; };
  const NSS = 240, sandFx = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), sandMat, NSS); sandFx.frustumCulled = false; naive.add(sandFx);

  // ---------------- pumping station (north dike) ----------------
  const station = new THREE.Group(); world.add(station);
  meshBox(station, new THREE.BoxGeometry(ST.x1 - ST.x0, 7, ST.z1 - ST.z0), concrete, [(ST.x0 + ST.x1) / 2, FL + 2.5, (ST.z0 + ST.z1) / 2]);
  const sBody = new THREE.Group(); sBody.position.set((ST.x0 + ST.x1) / 2, 2, (ST.z0 + ST.z1) / 2); station.add(sBody);
  {
    const bw = ST.x1 - ST.x0 - 2, bd = ST.z1 - ST.z0 - 1.5;
    const bg = new THREE.BoxGeometry(bw, 10, bd); const uv = bg.attributes.uv;
    const dims = [[bd, 10], [bd, 10], [bw, bd], [bw, bd], [bw, 10], [bw, 10]];
    for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / 7.3, uv.getY(i)); }
    const b = new THREE.Mesh(bg.translate(0, 5, 0), brick); b.castShadow = true; b.receiveShadow = true; sBody.add(b);
    const rf = new THREE.Mesh(prismGeo(bd + 1, 3.2, bw + 1), roofDark); rf.rotation.y = Math.PI / 2; rf.position.y = 10; rf.castShadow = true; sBody.add(rf);
    meshBox(sBody, new THREE.BoxGeometry(bw + 0.6, 0.6, bd + 0.6), concrete, [0, 0.3, 0]);
  }
  const pipeX = [13, 20, 27];
  const pipes = pipeX.map(x => {
    const pts = [V3(x, 6, -146.5), V3(x, 4.2, -156), V3(x, 3.4, -162), V3(x, 0.6, -176)];
    const segs = []; for (let i = 0; i < 3; i++) segs.push(kit.rod(station, pts[i].toArray(), pts[i + 1].toArray(), 0.75, 0x55636e, { shadow: true }));
    return { x, segs, out: pts[3] };
  });
  const NJ = 540, jets = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xeaf6fb), NJ); jets.frustumCulled = false; world.add(jets);
  const rJ = rng(23), jetP = []; for (let i = 0; i < NJ; i++) jetP.push({ p: i % 3, a: rJ(), b: rJ(), c: rJ() });
  const outFoam = pipes.map(p => { const m = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshBasicMaterial({ color: 0xf2fbff, transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.06, -179); world.add(m); return m; });
  const stationK = t => (t < T0(1) ? 1 : t < T0(2) ? 1 - prog(t, T0(1) + 2.3, 0.6) : t < T0(SN.pumps) ? 0 : ease.back(clamp((t - wn.stations + 0.25) / 0.6)));
  const pipeK = t => (t < T0(2) ? stationK(t) : t < T0(SN.pumps) ? 0 : prog(t, wn.switch - 0.3, 0.6, ease.out));
  const gushK = t => (t < T0(2) ? stationK(t) : t < T0(SN.pumps) ? 0 : prog(t, wn.switch + 0.25, 0.5));

  // ---------------- main canal toward the station ----------------
  const canal = new THREE.Group(); world.add(canal);
  const cTex = waterTex(12, '#4d8aa0', 0.2); cTex.repeat.set(1, 30);
  const canalMat = new THREE.MeshStandardMaterial({ map: cTex, color: 0xd5e6ea, roughness: 0.35, metalness: 0.05 });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 178), canalMat); m.rotation.x = -Math.PI / 2; m.position.set(CX, FL + 0.08, -139 + 89); canal.add(m);
    for (const s of [-1, 1]) meshBox(canal, new THREE.BoxGeometry(2.6, 0.5, 178), grassMat, [CX + s * 5.8, FL + 0.25, -50], false); }

  // ---------------- field tiles ----------------
  const CELL = 15, TS = 13.4;
  const tiles = [];
  const inCity = (x, z) => Math.hypot(x - CITY.x, z - CITY.z) < CITY.r;
  for (let i = 0; i < 20; i++) for (let j = 0; j < 20; j++) {
    const x = -150 + CELL * (i + 0.5), z = -150 + CELL * (j + 0.5);
    if (Math.abs(x - CX) < 7 && z < 30) continue;                      // canal column
    if (x > ST.x0 - 6 && x < ST.x1 + 6 && z < ST.z1 + 4) continue;       // station
    tiles.push({ x, z, city: inCity(x, z), ry: ((i * 7 + j * 3) % 3 === 0) ? Math.PI / 2 : 0, c: [0xe6c93a, 0xd4b45e, 0x7fae4f, 0x5d8f3e, 0x8a6a4a, 0x6f9e48, 0xc9b35a][(i * 5 + j * 11) % 7],
      hook: clamp(Math.hypot(x - CITY.x, z - CITY.z) / 230), wave: clamp(Math.hypot(x - 150, z + 150) / 420) });
  }
  const tileIM = new THREE.InstancedMesh(new THREE.BoxGeometry(TS, 0.3, TS).translate(0, -0.15, 0), tileMat, tiles.length);
  tileIM.receiveShadow = true; tileIM.frustumCulled = false; world.add(tileIM);
  const _o = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), _c = new THREE.Color();
  let tileColKey = -1;
  const setTileCols = key => { if (key === tileColKey) return; tileColKey = key; tiles.forEach((o, i) => tileIM.setColorAt(i, _c.set(o.city && key === 1 ? 0xb9b4aa : o.c))); tileIM.instanceColor.needsUpdate = true; };
  const tileK = (o, t) => {
    if (t < T0(2)) return clamp((hookK(t) - 0.25 - 0.5 * o.hook) / 0.25);
    if (t < T0(SN.farms)) return 0;
    return ease.back(clamp((t - T0(SN.farms) - 0.1 - o.wave * 2.6) / 0.5));
  };

  // ---------------- reeds ----------------
  const NR = 9000, rR = rng(61), reeds = [];
  for (let n = 0; n < NR; n++) { const x = -147 + rR() * 294, z = -147 + rR() * 294; if (Math.abs(x - CX) < 6 && z < 30) continue; if (x > ST.x0 - 6 && x < ST.x1 + 6 && z < ST.z1 + 4) continue; reeds.push({ x, z, s: 0.8 + rR() * 0.7, ry: rR() * 6.3, ti: Math.floor((x + 150) / CELL) * 20 + Math.floor((z + 150) / CELL) }); }
  const tuft = (() => { const parts = []; for (let k = 0; k < 7; k++) { const h = 2.6 + (k % 3) * 0.5; const c = new THREE.ConeGeometry(0.2, h, 3).translate(0, h / 2, 0); c.rotateZ((k - 3) * 0.13); c.rotateY(k * 1.3); c.translate(Math.cos(k * 2.4) * 0.45, 0, Math.sin(k * 2.4) * 0.45); parts.push(c.toNonIndexed()); if (k % 2 === 0) { const tip = new THREE.CylinderGeometry(0.2, 0.1, 0.7, 4).translate(Math.cos(k * 2.4) * 0.45 - (k - 3) * 0.13 * h, h + 0.1, Math.sin(k * 2.4) * 0.45); parts.push(tip.toNonIndexed()); } } return mergeGeometries(parts); })();
  const reedIM = new THREE.InstancedMesh(tuft, new THREE.MeshStandardMaterial({ color: 0x9aae58, roughness: 0.9, flatShading: true }), reeds.length);
  reedIM.frustumCulled = false; reedIM.castShadow = false; reedIM.receiveShadow = true; world.add(reedIM);
  const tileIdx = new Map(); tiles.forEach((o, i) => tileIdx.set(Math.floor((o.x + 150) / CELL) * 20 + Math.floor((o.z + 150) / CELL), i));
  // planes
  const PV = 48, planesDef = [{ z: 6, ts: T0(SN.reed) - 0.9, y: FL + 9 }, { z: -78, ts: T0(SN.reed) - 2.4, y: FL + 11 }, { z: 88, ts: T0(SN.reed) - 1.6, y: FL + 10 }];
  const planeX = (p, t) => -175 + PV * (t - p.ts);
  const mkPlane = () => {
    const g = new THREE.Group(); world.add(g);
    kit.box(g, [5.2, 1.1, 1.1], 0xf2f0e8, [0, -0.55, 0], { center: true });
    kit.box(g, [1.6, 0.14, 10.5], 0xd9573c, [0.4, 0.55, 0], { center: true });
    kit.box(g, [1.1, 0.12, 3.4], 0xd9573c, [-2.4, 0.05, 0], { center: true });
    kit.box(g, [0.9, 1.2, 0.12], 0xd9573c, [-2.4, 0.5, 0], { center: true });
    kit.box(g, [0.8, 0.7, 0.9], 0x3a4a5a, [1.0, 0.25, 0], { center: true });
    for (const s of [-1, 1]) kit.rod(g, [0.4, -0.5, s * 0.5], [0.6, 0.55, s * 2.6], 0.05, 0x555555);
    for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 8), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(1.2, -1.4, s * 0.8); g.add(w); kit.rod(g, [1.2, -0.9, s * 0.3], [1.2, -1.4, s * 0.8], 0.04, 0x555555); }
    const prop = new THREE.Group(); prop.position.set(2.7, -0.4, 0); g.add(prop);
    kit.box(prop, [0.1, 2.6, 0.22], 0x2a2a2a, [0, 0, 0], { center: true });
    return { g, prop };
  };
  const planes = planesDef.map(p => ({ ...p, ...mkPlane() }));
  const reedPass = r => { let best = planes[0]; for (const p of planes) if (Math.abs(r.z - p.z) < Math.abs(r.z - best.z)) best = p; return best.ts + (r.x + 175) / PV + 0.05; };
  reeds.forEach(r => { r.tp = reedPass(r); });
  const NSE = 1200, seeds = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.09, 0), kit.mat(0xe8d9a8), NSE); seeds.frustumCulled = false; world.add(seeds);
  const rSe = rng(71), seedP = []; for (let i = 0; i < NSE; i++) seedP.push({ p: i % 3, a: rSe(), dx: rSe() - 0.5, dz: rSe() - 0.5 });

  // ---------------- tractors ----------------
  const mkTractor = (col = 0xc8462f) => {
    const g = new THREE.Group(); world.add(g);
    const body = new THREE.Group(); g.add(body);
    kit.box(body, [3.2, 1.2, 1.4], col, [0.3, 0.9, 0]);
    kit.box(body, [1.6, 1.8, 1.7], col, [-0.9, 1.4, 0]);
    kit.box(body, [1.4, 1.0, 1.75], 0x9fc4d8, [-0.9, 2.5, 0]);
    kit.box(body, [1.8, 0.15, 1.9], 0x2a2a2a, [-0.9, 3.05, 0]);
    kit.rod(body, [0.9, 1.9, 0.35], [0.9, 3.1, 0.35], 0.08, 0x333333);
    const wheels = [];
    for (const [dx, r, wdt] of [[-1.3, 1.15, 0.6], [1.4, 0.65, 0.4]]) for (const s of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(dx, r, s * (0.95 + wdt / 2)); g.add(w);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, wdt, 12), kit.mat(0x222222)); m.rotation.x = Math.PI / 2; m.castShadow = true; w.add(m);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, r * 0.3, wdt + 0.05), kit.mat(0xe2c14a)); w.add(hub);
      wheels.push({ w, r });
    }
    return { g, body, wheels };
  };
  const trMud = mkTractor(0xc8462f);
  const trGag = mkTractor(0x3f7fb0);
  const plough = new THREE.Group(); trGag.g.add(plough);
  for (let k = 0; k < 4; k++) { kit.rod(plough, [-2.4, 0.9, 0], [-3.4 - k * 0.6, 0.2, (k - 1.5) * 0.55], 0.07, 0x555555); kit.box(plough, [0.5, 0.35, 0.18], 0x777777, [-3.4 - k * 0.6, 0, (k - 1.5) * 0.55]); }
  kit.box(plough, [0.25, 0.25, 2.2], 0x555555, [-2.8, 0.6, 0]);
  const furrow = meshBox(world, new THREE.BoxGeometry(2.6, 0.08, 1).translate(0, 0, 0.5), kit.mat(0x6a5038), [CH.x + 5.5, TILE_Y + 0.02, 0], false);
  const NMU = 160, mudFx = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0x5a4632), NMU); mudFx.frustumCulled = false; world.add(mudFx);
  const rMu = rng(33), mudP = []; for (let i = 0; i < NMU; i++) mudP.push({ a: rMu(), b: rMu(), c: rMu(), s: i % 2 ? 1 : -1 });
  const trMudX = t => TR.x + 7 * prog(t, T0(SN.mud) - 0.2, 2.2, ease.out);
  const trMudSink = t => prog(t, wn.mud8 - 0.2, 1.4, ease.inOut);
  const TGV = 32 / Math.max(1, wn.blows + 0.1 - T0(SN.gag1));
  const trGagZ = t => { const tb = wn.blows + 0.1; if (t < tb) return CH.z - 30 + TGV * (t - T0(SN.gag1)); return CH.z + 2 + TGV * 0.25 * (1 - Math.exp(-(t - tb) * 4)); };

  // ---------------- Gus's lifeguard chair ----------------
  const chair = new THREE.Group(); chair.position.set(CH.x, TILE_Y, CH.z); world.add(chair);
  const SEAT = 3.4;
  const chairMat = kit.mat(0xf2c14e), chairDark = kit.mat(0x8a6a3a);
  for (const dx of [-0.9, 0.9]) for (const dz of [-0.9, 0.9]) { const leg = meshBox(chair, new THREE.BoxGeometry(0.18, SEAT + 0.3, 0.18), chairMat, [dx * 1.15, (SEAT + 0.3) / 2, dz * 1.15]); leg.rotation.set(-dz * 0.12, 0, dx * 0.12); }
  meshBox(chair, new THREE.BoxGeometry(1.9, 0.18, 1.9), chairDark, [0, SEAT, 0]);
  meshBox(chair, new THREE.BoxGeometry(0.15, 1.4, 1.9), chairMat, [-0.95, SEAT + 0.7, 0]);
  for (const dz of [-0.95, 0.95]) meshBox(chair, new THREE.BoxGeometry(1.9, 0.12, 0.12), chairMat, [0, SEAT + 0.6, dz]);
  for (let k = 0; k < 6; k++) meshBox(chair, new THREE.BoxGeometry(0.12, 0.1, 1.2), chairDark, [1.25 - k * 0.04, 0.5 + k * 0.5, 0]);
  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.13, 8, 16), kit.mat(0xff7a2a)); buoy.position.set(-1.12, SEAT - 0.6, 0); buoy.rotation.y = Math.PI / 2; buoy.castShadow = true; chair.add(buoy);
  const plankPiv = new THREE.Group(); plankPiv.position.set(0, SEAT - 0.05, 1.02); chair.add(plankPiv);
  const wd = kit.mat(0x8a6a3a);
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.62, 0.06).translate(0, -0.31, 0), [wd, wd, wd, wd, new THREE.MeshStandardMaterial({ map: signTex('CLOSED'), roughness: 0.8 }), wd]);
  plankPiv.add(plank);

  // ---------------- roads, villages, city ----------------
  const roadsDef = [[-150, -60, 150, -60], [150, 30, -150, 30], [-150, 105, 150, 105], [-105, -150, -105, 150], [15, 150, 15, -138], [105, -150, 105, 150]];
  const roads = roadsDef.map(([x0, z0, x1, z1], i) => {
    const len = Math.hypot(x1 - x0, z1 - z0), alongX = z0 === z1;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 0.14, 3.4).translate(0.5, 0, 0), asphalt); m.receiveShadow = true;
    m.position.set(x0, TILE_Y + 0.08, z0); m.rotation.y = alongX ? (x1 > x0 ? 0 : Math.PI) : (z1 > z0 ? -Math.PI / 2 : Math.PI / 2); world.add(m);
    const line = new THREE.Mesh(new THREE.BoxGeometry(1, 0.02, 0.18).translate(0.5, 0, 0), kit.mat(0xf2efe6)); line.position.copy(m.position).add(V3(0, 0.08, 0)); line.rotation.y = m.rotation.y; world.add(line);
    return { m, line, x0, z0, x1, z1, len, i, alongX };
  });
  const roadK = (r, t) => {
    if (t < T0(2)) return clamp((hookK(t) - 0.84) / 0.08);
    if (t < T0(SN.roads)) return 0;
    if (r.i === 1) return prog(t, T0(SN.roads) + 0.05, T0(SN.city) - T0(SN.roads) + 0.3, ease.linear);
    return prog(t, T0(SN.roads) + 0.15 + r.i * 0.22, 2.6, ease.inOut);
  };
  const paver = new THREE.Group(); world.add(paver);
  kit.box(paver, [3.2, 1.6, 3.8], 0xf2b632, [0, 0, 0]); kit.box(paver, [1.4, 1.4, 1.6], 0x3a3f47, [-0.6, 1.6, 0]); kit.box(paver, [0.6, 0.4, 4.2], 0x555555, [1.9, 0.2, 0]);
  // houses (instanced bodies + roofs)
  const houses = [];
  const rH = rng(91);
  const roadNear = (x, z) => roadsDef.some(([x0, z0, x1, z1]) => (z0 === z1 ? Math.abs(z - z0) < 6 && x >= Math.min(x0, x1) - 3 && x <= Math.max(x0, x1) + 3 : Math.abs(x - x0) < 6 && z >= Math.min(z0, z1) - 3 && z <= Math.max(z0, z1) + 3));
  for (let x = CITY.x - CITY.r; x <= CITY.x + CITY.r; x += 8) for (let z = CITY.z - CITY.r; z <= CITY.z + CITY.r; z += 9) {
    const d = Math.hypot(x - CITY.x, z - CITY.z); if (d > CITY.r - 3 || d < 17) continue; if (roadNear(x, z)) continue;
    houses.push({ x: x + rH() - 0.5, z: z + rH() - 0.5, w: 5.5, h: 5 + rH() * 3, d: 6.5, ry: 0, col: [0xe8dcc8, 0xd7c2a6, 0xc9a98a, 0xe2d6c0, 0xb8b2a6][Math.floor(rH() * 5)], kind: 'city', dist: d / CITY.r });
  }
  const villages = [{ x: 105, z: 30 }, { x: -105, z: 30 }, { x: 105, z: -60 }, { x: -105, z: 105 }];
  for (let x = -100; x <= 8; x += 9) houses.push({ x, z: -141.5, w: 6, h: 4.5 + rH() * 2, d: 6, ry: 0, col: [0xe8dcc8, 0xd7c2a6, 0xc96a55, 0xe2d6c0][Math.floor(rH() * 4)], kind: 'village', v: 2, dist: Math.abs(x + 46) / 54 });
  villages.forEach((v, vi) => { for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = v.x + a * 8.5, z = v.z + b * 8.5; if (roadNear(x, z) || (a === 0 && b === 0)) continue; houses.push({ x, z, w: 5, h: 4.5 + rH() * 1.5, d: 6, ry: (a + b) % 2 ? Math.PI / 2 : 0, col: [0xe8dcc8, 0xd7c2a6, 0xc96a55, 0xe2d6c0][Math.floor(rH() * 4)], kind: 'village', v: vi, dist: Math.hypot(a, b) / 3 }); } });
  // farmhouses
  const farmDefs = [[60, -120], [125, -95], [75, -82], [130, -130], [-130, -20], [-80, 60], [120, 60], [60, 130], [-60, 128], [-128, 70], [55, 75], [128, -10]];
  farmDefs.forEach(([x, z], i) => houses.push({ x, z, w: 9, h: 5, d: 14, ry: i % 2 ? Math.PI / 2 : 0, col: 0xe9e2d4, kind: 'farm', wave: clamp(Math.hypot(x - 150, z + 150) / 420), roofH: 6 }));
  const hBody = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.9 }), houses.length);
  const hRoof = new THREE.InstancedMesh(prismGeo(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: 0.85 }), houses.length);
  [hBody, hRoof].forEach(m => { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; world.add(m); });
  houses.forEach((h, i) => { hBody.setColorAt(i, _c.set(h.col)); hRoof.setColorAt(i, _c.set(h.kind === 'farm' ? 0x4a4f55 : [0xa4533c, 0x3f4a52, 0x8e4a35][i % 3])); });
  hBody.instanceColor.needsUpdate = true; hRoof.instanceColor.needsUpdate = true;
  const villT = vi => T0(SN.roads) + 1.0 + vi * 0.35;
  const houseK = (h, t) => {
    if (t < T0(2)) return h.kind === 'farm' ? clamp((hookK(t) - 0.5) / 0.3) : clamp((hookK(t) - 0.35 - 0.4 * (h.dist ?? 0.5)) / 0.25);
    if (h.kind === 'farm') return t < T0(SN.farms) ? 0 : ease.back(clamp((t - T0(SN.farms) - 0.4 - h.wave * 2.6) / 0.45));
    if (h.kind === 'village') return t < T0(SN.roads) ? 0 : ease.back(clamp((t - villT(h.v) - h.dist * 0.6) / 0.4));
    return t < T0(SN.roads) ? 0 : ease.back(clamp((t - wn.city13 + 0.2 - h.dist * 1.6) / 0.45));
  };
  // towers
  const towers = [];
  { const r = rng(13), cols = ['#d9dde2', '#e6dccb', '#cfd8de', '#e2d2c2'];
    const tMats = cols.map((c, i) => new THREE.MeshStandardMaterial({ map: towerTex(8 + i, c), roughness: 0.7 }));
    const spots = []; for (let a = 0; a < 16; a++) { const ang = a * 2.39996, rr = 3 + Math.sqrt(a) * 3.6; spots.push([CITY.x + Math.cos(ang) * rr, CITY.z + Math.sin(ang) * rr]); }
    spots.forEach(([x, z], i) => {
      const w = 5 + r() * 3, d = 5 + r() * 3, h = 16 + Math.pow(r(), 1.4) * 34 - Math.hypot(x - CITY.x, z - CITY.z) * 0.3;
      const tx = tMats[i % 4].map.clone(); tx.needsUpdate = true; tx.repeat.set(Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12)));
      const m = meshBox(world, new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 }), [x, TILE_Y, z]);
      meshBox(m, new THREE.BoxGeometry(w * 0.6, 1.4, d * 0.6), kit.mat(0x8d949b), [0, h + 0.7, 0]);
      towers.push({ m, x, z, w, d, h, dist: Math.hypot(x - CITY.x, z - CITY.z) / 16 });
    });
  }
  const towerK = (o, t) => {
    if (t < T0(2)) return clamp((hookK(t) - 0.3 - 0.2 * o.dist) / 0.35);
    if (t < T0(SN.roads)) return 0;
    if (t < T0(SN.city)) return 0.06 * prog(t, wn.city13, 0.4);
    return ease.back(clamp((t - T0(SN.city) - 0.1 - o.dist * 1.0) / 1.1));
  };
  // poplar rows along the roads
  const poplars = [];
  roadsDef.forEach(([x0, z0, x1, z1], ri) => { const len = Math.hypot(x1 - x0, z1 - z0); for (let s = 6; s < len - 4; s += 7) { const k = s / len, x = lerp(x0, x1, k), z = lerp(z0, z1, k); const ox = z0 === z1 ? 0 : 3.2, oz = z0 === z1 ? 3.2 : 0; const px = x + ox, pz = z + oz; if (inCity(px, pz) || Math.hypot(px - CH.x, pz - CH.z) < 12) continue; if (Math.abs(px - CX) < 8 && pz < 30) continue; if (roadsDef.some(([a0, b0, a1, b1], j) => j !== ri && (b0 === b1 ? Math.abs(pz - b0) < 5 : Math.abs(px - a0) < 5))) continue; poplars.push({ x: px, z: pz, ri, k }); } });
  const popIM = new THREE.InstancedMesh(mergeGeometries([new THREE.CylinderGeometry(0.15, 0.2, 2, 5).translate(0, 1, 0).toNonIndexed(), new THREE.ConeGeometry(1.1, 6.5, 6).translate(0, 5, 0).toNonIndexed()]), new THREE.MeshStandardMaterial({ color: 0x5f8f48, roughness: 0.9, flatShading: true }), poplars.length);
  popIM.frustumCulled = false; popIM.castShadow = true; popIM.receiveShadow = true; world.add(popIM);
  // cars on roads
  const cars = [];
  for (let n = 0; n < 22; n++) { const r = roads[n % roads.length]; cars.push({ g: kit.car(world, [0, 0, 0], style.PALETTE.cars[n % 7]), r, off: (n * 37) % r.len, v: 9 + (n % 4) * 1.5, dirn: n % 2 ? 1 : -1 }); }
  // people in the city streets
  const people = [];
  { const r = rng(57); for (let n = 0; n < 40; n++) { const p = kit.person(world, [0, TILE_Y, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a, 0x2f4f7f][n % 6]); const ang = r() * 6.3, rr = 12 + r() * 30; people.push({ p, cx: CITY.x + Math.cos(ang) * rr, cz: CITY.z + Math.sin(ang) * rr, a: ang, v: (r() > 0.5 ? 1 : -1) * (0.04 + r() * 0.03), ph: r() * 6 }); } }

  // ---------------- football pitches (finale) ----------------
  const pitchList = [];
  for (let x = -146; x < 146; x += 11.2) for (let z = -146; z < 146; z += 7.6) pitchList.push({ x: x + 5.25, z: z + 3.4, w: clamp(Math.hypot(x + 150, z - 150) / 420) });
  const pitchIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(10.5, 6.8).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pitchTex(), roughness: 0.9 }), pitchList.length);
  pitchIM.frustumCulled = false; pitchIM.receiveShadow = true; world.add(pitchIM);

  // ---------------- cutaway set (twist) ----------------
  {
    const sTex = soilTex(7); sTex.repeat.set(8, 4);
    const soil = new THREE.MeshStandardMaterial({ map: sTex, roughness: 1 });
    const top = new THREE.MeshStandardMaterial({ color: 0xa8a39a, roughness: 0.95 });
    const lawn = new THREE.MeshStandardMaterial({ map: grassTex(26), roughness: 0.95 });
    // inside ground slab: front face at z=0
    meshBox(section, new THREE.BoxGeometry(400, 60, 2400), [soil, soil, top, soil, soil, soil], [-200, FL - 30, 1200], false);
    // dike body (extruded along +z from 0), seabed outside
    const dg = new THREE.ExtrudeGeometry(dikeShape, { depth: 2400, bevelEnabled: false }); const uv = dg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 10, uv.getY(i) / 10);
    meshBox(section, new THREE.BoxGeometry(24.2, 60, 2400), soil, [12, FL - 1 - 30, 1200], false);
    const dk = new THREE.Mesh(dg, [lawn, lawn]); dk.receiveShadow = true; dk.castShadow = true; section.add(dk);
    const capTex = soilTex(17); capTex.repeat.set(0.15, 0.3);
    const capM = new THREE.Mesh(new THREE.ShapeGeometry(dikeShape), new THREE.MeshStandardMaterial({ map: capTex, color: 0xd8c8a8, roughness: 1 })); capM.position.z = -0.03; section.add(capM);
    meshBox(section, new THREE.BoxGeometry(3, 0.3, 2400), asphalt, [11, CREST + 0.15, 1200], false);
    meshBox(section, new THREE.BoxGeometry(600, 60, 2400), soil, [24 + 300, FL - 30.1, 1200], false);
    // lake: translucent water column with a visible front face, plus the surface
    const ws = new THREE.Shape(); const xs = 13 + (CREST - 0) / (CREST - FL) * 11;
    ws.moveTo(xs, 0); ws.lineTo(624, 0); ws.lineTo(624, FL - 0.2); ws.lineTo(24, FL - 0.2); ws.closePath();
    const wcol = new THREE.Mesh(new THREE.ExtrudeGeometry(ws, { depth: 2400, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0x2f7fb8, transparent: true, opacity: 0.8, roughness: 0.2, depthWrite: false })); wcol.position.z = 0.02; section.add(wcol);
    const lakeTop = new THREE.Mesh(new THREE.PlaneGeometry(600, 2400), waterMat); lakeTop.rotation.x = -Math.PI / 2; lakeTop.position.set(xs + 300, 0.01, 1200); section.add(lakeTop);
    // houses along a street just behind the cut
    const r = rng(5);
    for (let k = 0; k < 7; k++) for (const zr of [10, 22, 34]) {
      const x = -9 - k * 9.5, w = 7, h = 5.5 + r() * 2.5, d = 7;
      meshBox(section, new THREE.BoxGeometry(w, h, d), kit.mat([0xe8dcc8, 0xd7c2a6, 0xc9a98a, 0xe2d6c0][(k + zr) % 4]), [x, FL + h / 2, zr + 4]);
      const rf = new THREE.Mesh(prismGeo(d + 0.6, 2.6, w + 0.6), [roofRed, roofDark][(k + zr) % 2]); rf.rotation.y = Math.PI / 2; rf.position.set(x, FL + h, zr + 4); rf.castShadow = true; section.add(rf);
    }
    for (let k = 0; k < 8; k++) kit.tree(section, [-6 - k * 9.5, FL, 1.8], 0.8);
  }
  const secPeople = [], secCars = [], fish = [];
  { const r = rng(17);
    for (let n = 0; n < 10; n++) { const p = kit.person(section, [0, FL, 0]); p.children[0].material = kit.mat([0x6f8fb0, 0xd9a05a, 0x9a6fb0, 0x5f9a74, 0xc96a5a][n % 5]); secPeople.push({ p, x0: -70 + r() * 70, z: 3.2 + r() * 1.2, v: (r() > 0.5 ? 1 : -1) * (1.1 + r() * 0.5), ph: r() * 6 }); }
    for (let n = 0; n < 3; n++) secCars.push({ g: kit.car(section, [0, FL, 0], style.PALETTE.cars[n + 1]), x0: -80 + n * 30, z: 7.2 });
    for (let n = 0; n < 14; n++) { const f = new THREE.Group(); section.add(f); const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), kit.mat([0xd98a3a, 0x8fa3b0, 0xc9b35a][n % 3])); b.scale.set(1.6, 0.7, 0.45); f.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 4), b.material); tl.rotation.z = Math.PI / 2; tl.position.x = -0.95; f.add(tl); fish.push({ f, x0: 22 + r() * 34, y: FL + 0.8 + r() * 3.6, z: 0.8 + r() * 2.5, v: 1 + r() * 1.5, ph: r() * 6 }); }
  }
  const wlineMat = new THREE.MeshBasicMaterial({ color: 0x9fe9ff, transparent: true, opacity: 0.95 });
  const wline = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.1).translate(-0.5, 0, 0), wlineMat); wline.position.set(18, 0, 0.12); section.add(wline);
  const ghostMat = new THREE.MeshBasicMaterial({ color: 0x7fd4ff, transparent: true, opacity: 0.0, depthWrite: false });
  const ghost = new THREE.Mesh(new THREE.BoxGeometry(1, 5, 0.1).translate(-0.5, 2.5, 0), ghostMat); ghost.position.set(18, FL, 0.1); section.add(ghost);
  const dimBar = new THREE.Group(); section.add(dimBar); dimBar.position.set(-4, 0, 0.6);
  { const yel = kit.mat(0xffd34a, { emissive: 0x806a20, emissiveIntensity: 0.6 }); kit.rod(dimBar, [0, FL + 0.2, 0], [0, -0.2, 0], 0.09, null, { material: yel }); meshBox(dimBar, new THREE.BoxGeometry(1.4, 0.14, 0.14), yel, [0, FL + 0.1, 0], false); meshBox(dimBar, new THREE.BoxGeometry(1.4, 0.14, 0.14), yel, [0, -0.07, 0], false); }

  // cyclists on the dike road + gulls over the lake (reveal + ending)
  const cyclists = [0, 13, 31].map((off, i) => {
    const g = new THREE.Group(); world.add(g);
    for (const dx of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.04, 6, 14), kit.mat(0x222222)); w.position.set(dx, 0.36, 0); g.add(w); }
    kit.rod(g, [-0.55, 0.36, 0], [0.1, 0.95, 0], 0.035, [0x2f7fb8, 0xd9573c, 0x5f9a74][i]); kit.rod(g, [0.1, 0.95, 0], [0.55, 0.36, 0], 0.035, [0x2f7fb8, 0xd9573c, 0x5f9a74][i]);
    const p = kit.person(g, [-0.05, 0.5, 0], 0.85); p.children[0].material = kit.mat([0xd9a05a, 0x6f8fb0, 0xc96a5a][i]);
    return { g, off, ph: i * 2.1 };
  });
  const gulls = [0, 1, 2].map(i => { const g = new THREE.Group(); world.add(g); kit.box(g, [0.7, 0.22, 0.25], 0xf6f6f2, [0, 0, 0], { center: true }); const ws = [1, -1].map(s => { const pv = new THREE.Group(); pv.position.set(0, 0.05, s * 0.12); g.add(pv); kit.box(pv, [0.35, 0.04, 0.8], 0xe6e6e2, [0, 0, s * 0.4], { center: true }); return { pv, s }; }); return { g, ws, i }; });
  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1); gus.visible = false;
  const head = headPivot(gus);
  const wings = gus.children.filter(c => c.userData.side);
  const fold = () => wings.forEach(c => { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); });
  // binoculars + whistle on the head pivot
  const bino = new THREE.Group(); head.add(bino); bino.position.set(0.32, 0.08, 0);
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.34, 10), kit.mat(0x2a2a2a)); c.rotation.z = Math.PI / 2; c.position.set(0, 0, s * 0.11); bino.add(c); }
  const whistle = new THREE.Group(); head.add(whistle); whistle.position.set(0.5, -0.05, 0);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 10), kit.mat(0xf2c14e)); c.rotation.z = Math.PI / 2; whistle.add(c); const b = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0xf2c14e)); b.position.set(0.08, -0.06, 0); whistle.add(b); }
  const blast = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); blast.push(m); }

  // ---------------- HUD overlays ----------------
  const hud = [];
  const Hh = (s, a, b, sx, sy, frac) => { s.visible = false; hud.push({ s, a, b, sx, sy, frac }); return s; };
  const lbl = (text, color = '#ffffff') => kit.label(scene, text, [0, 0, 0], 1, { color });
  const fit = (s, frac, maxW = 0.82) => { const b = s.userData.baseScale; return Math.min(frac, maxW / (b.x / b.y)); };
  const YA = 1.12, YB = 0.62, YEL = '#ffd34a', BLU = '#9fe0ff', ORG = '#ff9a5c', GRN = '#b8f28a', WRM = '#ffe9c2';
  Hh(lbl('NEW PROVINCE', WRM), 0.2, T0(1), 0, YA, 0.12);
  Hh(lbl('~1,000 KM²', YEL), wn.thousand - 0.1, T0(1), 0, YB, 0.13);
  Hh(lbl('WATCH THE WATERLINE', BLU), wn.waterline - 0.2, T0(2), 0, YA, 0.1);
  Hh(lbl('DUMP SAND?', WRM), wn.dump - 0.1, T0(3), 0, YA, 0.13);
  Hh(lbl('WASHED AWAY', ORG), T0(3) + 0.2, T0(4), 0, YA, 0.12);
  Hh(lbl('~5 BILLION M³', YEL), wn.billion - 0.1, T0(4), 0, YB, 0.12);
  Hh(lbl('500 MILLION TRUCKLOADS', YEL), wn.n500 - 0.1, T0(5), 0, YA, 0.09);
  Hh(lbl('ALL SWALLOWED', ORG), wn.swallows - 0.1, T0(5), 0, YB, 0.11);
  Hh(lbl('RING DIKE', GRN), wn.dike5 - 0.15, T0(6), 0, YA, 0.13);
  Hh(lbl('PUMP IT DRY', BLU), wn.dry5 - 0.1, T0(6), 0, YB, 0.12);
  Hh(lbl('PUMPS ON', BLU), wn.switch - 0.1, T0(7), 0, YA, 0.13);
  Hh(lbl('~9 MONTHS', YEL), wn.nine - 0.1, T0(8), 0, YA, 0.13);
  Hh(lbl('DRY IN 1957', WRM), wn.n57 - 0.1, T0(8), 0, YB, 0.12);
  Hh(lbl('SOGGY MUD', ORG), wn.mud8 - 0.15, T0(9), 0, YA, 0.13);
  Hh(lbl('STUCK!', ORG), wn.sink8 - 0.05, T0(9), 0, YB, 0.13);
  Hh(lbl('1968', YEL), wn.n68 - 0.1, T0(10), 0, YA, 0.13);
  Hh(lbl('REED SEED BY PLANE', GRN), wn.reed9 - 0.2, T0(10), 0, YB, 0.1);
  Hh(lbl('THIRSTY REEDS', GRN), wn.thirsty - 0.1, T0(11), 0, YA, 0.12);
  Hh(lbl('FARMS', YEL), wn.farms - 0.1, T0(11), 0, YB, 0.14);
  Hh(kit.bubble(scene, "Pool's closed!", [0, 0, 0], 1), wn.closes - 0.1, T0(13), 0.0, 0.62, 0.15);
  Hh(lbl('ROADS', WRM), wn.roads - 0.1, T0(14), 0, YA, 0.13);
  Hh(lbl('VILLAGES', YEL), wn.villages - 0.1, T0(14), 0, YB, 0.13);
  Hh(lbl('ALMERE', WRM), wn.almere - 0.1, T0(15), 0, YA, 0.14);
  Hh(lbl('BEGUN 1976', YEL), wn.n76 - 0.1, wn.n230 - 0.1, 0, YB, 0.12);
  Hh(lbl('~230,000 PEOPLE', YEL), wn.n230 - 0.1, T0(15), 0, YB, 0.12);
  Hh(lbl('THE WATERLINE', BLU), T0(15) + 0.25, T0(16), 0, YA, 0.12);
  Hh(lbl('STREETS 5 M BELOW', ORG), wn.five15 - 0.1, T0(16), 0, YB, 0.11);
  Hh(lbl('PUMPS NEVER STOP', BLU), wn.never - 0.2, T0(17), 0, YA, 0.11);
  Hh(lbl('STILL RUNNING TODAY', WRM), wn.still - 0.1, T0(17), 0, YB, 0.1);
  Hh(lbl('LARGEST ARTIFICIAL', YEL), wn.largest - 0.1, T0(18), 0, YA + 0.06, 0.1);
  Hh(lbl('ISLAND ON EARTH', YEL), wn.largest + 0.15, wn.n130 - 0.1, 0, YB + 0.12, 0.1);
  Hh(lbl('130,000+ PITCHES', GRN), wn.n130 - 0.1, T0(18), 0, YB + 0.12, 0.11);
  Hh(lbl('FLEVOPOLDER'), T0(18) + 0.3, END + 1, 0, 1.3, 0.1);
  Hh(lbl('Flevoland, Netherlands', WRM), T0(18) + 0.8, T0(19), 0, 0.84, 0.07);
  Hh(kit.bubble(scene, 'Next?', [0, 0, 0], 1), T0(19) + 0.6, END + 1, 0.3, -0.6, 0.1);

  // ---------------- timeline ----------------
  const focusSun = (x, y, z, k = 0) => { sun.target.position.set(x, y, z); sun.position.set(x + 120 + 120 * k, y + 200 - 130 * k, z + 140); sun.target.updateMatrixWorld(); };
  const sky0 = new THREE.Color(0xffffff);
  on(t => {
    const gold = prog(t, T0(SN.reveal) - 0.3, 1.4);
    setGolden(gold);
    scene.fog.near = 280; scene.fog.far = 1100;
    const sec = t >= T0(SN.twist) && t < T0(SN.forever);
    world.visible = !sec; section.visible = sec;
    wTex.offset.set(t * 0.004, t * 0.007); wTexHook.offset.set(t * 0.02, t * 0.03); waterMat.map = t < T0(2) ? wTexHook : wTex; cTex.offset.set(0, -t * 0.25);
    const wl = WL(t);

    // sun focus per phase (+ a quick time-lapse sweep while the water drops)
    if (sec) focusSun(-10, 0, 20);
    else if (t < T0(2)) focusSun(10, 0, 10);
    else if (t < T0(SN.fix)) focusSun(60, 0, t < T0(SN.trucks) ? 200 : 320);
    else if (t < T0(SN.pumps)) focusSun(110, 0, 60);
    else if (t < T0(SN.mud)) { const a = (t >= T0(SN.months) ? prog(t, T0(SN.months), T1(SN.months) - T0(SN.months), ease.linear) : 0) * 2.2; sun.target.position.set(25, 0, -100); sun.position.set(25 + 180 * Math.cos(1.0 + a), 190 + 30 * Math.sin(a * 2), -100 + 180 * Math.sin(1.0 + a)); sun.target.updateMatrixWorld(); }
    else if (t < T0(SN.reed)) focusSun(TR.x, FL, TR.z);
    else if (t < T0(SN.farms)) focusSun(0, FL, 0);
    else if (t < T0(SN.gag1)) focusSun(80, FL, -100);
    else if (t < T0(SN.roads)) focusSun(CH.x, FL, CH.z);
    else if (t < T0(SN.forever)) focusSun(CITY.x + 20, FL, CITY.z + 20);
    else if (t < T0(SN.finale)) focusSun(20, 0, -160);
    else if (t < T0(SN.reveal)) focusSun(0, FL, 0);
    else focusSun(-40, 0, -150, gold);
    void sky0;

    // water + floor
    innerWater.position.set(0, wl, 0); innerWater.visible = wl > FL + 0.02;
    const reedTint = t >= T0(SN.reed) && t < T0(SN.farms) + 3 ? prog(t, T0(SN.reed), 3.5) : 0;
    const farm = (t >= T0(SN.farms)) || (t < T0(2) && hookK(t) > 0.6);
    mudMat.color.copy(mudCol).lerp(reedCol, reedTint); if (farm && tileK(tiles[0], t) > 0.9 && t >= T0(SN.farms) + 3) mudMat.color.copy(ditchCol);
    floor.visible = true;

    // dike
    dikeSegs.forEach(s => { const k = dikeK(s, t); s.g.visible = k > 0.003; s.g.position.y = (k - 1) * 9; });
    const rising = t >= T0(SN.fix) && t < T0(SN.pumps);
    sprayP.forEach((p, i) => {
      const s = dikeSegs[p.seg]; const k = dikeK(s, t);
      if (!rising || k <= 0.02 || k >= 0.98) { spray.setMatrixAt(i, ZERO); return; }
      const a = (t * 1.7 + p.ph) % 1, [wx, wz] = segWorld(s.si, 4 + p.v * 18, s.mid - SL / 2 + p.u * SL);
      _o.position.set(wx, 0.2 + (4 + p.w * 5) * a - 9 * a * a, wz);
      _o.rotation.set(i, t, 0); _o.scale.setScalar((0.8 + p.w * 1.2) * (1 - a * 0.7)); _o.updateMatrix(); spray.setMatrixAt(i, _o.matrix);
    });
    spray.instanceMatrix.needsUpdate = true;
    sheep.forEach((o, i) => { const vis = t >= T0(SN.months); o.g.visible = vis; if (!vis) return; o.g.position.set(o.x + Math.sin(t * 0.3 + o.ph) * 1.5, o.y + 0.05, o.z); o.g.rotation.set(o.tilt * 0.55, i % 2 ? 0 : Math.PI, 0); o.g.children[1].position.y = 0.75 - 0.25 * Math.max(0, Math.sin(t * 1.6 + o.ph)); });

    gauges.forEach(g => { g.visible = t < T0(SN.reed); });
    // boats
    const boatsOn = t < T0(SN.reed);
    boats.forEach((b, i) => {
      b.g.visible = boatsOn; if (!b.g.visible) return;
      const surf = Math.max(wl, FL + 0.55 * b.s), ground = wl < FL + 0.55 * b.s;
      const gk = ground ? clamp((FL + 0.55 * b.s - wl) / 0.5) : 0;
      b.g.position.set(b.x, surf + (1 - gk) * 0.12 * Math.sin(t * 1.6 + b.ph) - gk * 0.25, b.z);
      b.g.rotation.set((1 - gk) * 0.03 * Math.sin(t * 1.3 + i) + gk * b.tilt * 0.4, b.ry, (1 - gk) * 0.04 * Math.sin(t * 1.1 + i) + gk * b.tilt);
    });

    workBoats.forEach((b, i) => { b.g.visible = t >= T0(SN.fix) && t < T0(SN.pumps); if (!b.g.visible) return; b.g.position.set(b.x, 0.1 * Math.sin(t * 1.5 + b.ph), b.z - 3 * (t - T0(SN.fix))); b.g.rotation.set(0.03 * Math.sin(t * 1.3 + i), Math.PI / 2, 0.04 * Math.sin(t * 1.1 + i)); });
    // naive sand phase
    naive.visible = t >= T0(SN.sand) && t < T0(SN.fix);
    if (naive.visible) {
      const h = pileH(t), R = pileR(t);
      pile.visible = h > 0.1; pile.scale.set(R, h, R);
      const above = h > 5; foam.visible = above || (t >= T0(SN.problem)); const rr = above ? R * (1 - 5 / h) + 0.8 : R * 0.5 + 2 * Math.sin(t * 3);
      foam.position.set(PILE.x, 0.07, PILE.z); foam.scale.setScalar(Math.max(0.5, rr)); foam.material.opacity = 0.65 + 0.25 * Math.sin(t * 5);
      trucks.forEach(o => {
        const z = truckZ(o, t); const end = z < ZEND + 9;
        const tip = clamp((ZEND + 9 - z) / 9);
        o.g.visible = z < ZEND + 700; o.g.position.set(PILE.x, 1.2, Math.max(z, ZEND));
        o.bed.rotation.z = 0.85 * ease.inOut(clamp(tip * 1.6)); o.load.scale.set(1, Math.max(0.05, 1 - clamp(tip * 1.6 - 0.5) * 2), 1);
        if (z < ZEND + 0.5) o.g.scale.setScalar(Math.max(0.01, (z - ZEND + 0.5) / 0.5 + 1)); else o.g.scale.setScalar(1);
        void end;
      });
      sandFx.visible = true;
      for (let i = 0; i < NSS; i++) {
        const a = ((t * 1.3 + i / NSS * 7) % 1), sx = PILE.x + ((i * 7) % 13 - 6) * 0.18, sz = ZEND - 1.5 - a * 5;
        const y = 1.8 - a * 9 - a * a * 2; if (y < Math.max(0, FL + h * 0.3)) { sandFx.setMatrixAt(i, ZERO); continue; }
        _o.position.set(sx, y, sz); _o.rotation.set(i, t, 0); _o.scale.setScalar(0.25 + (i % 5) * 0.06); _o.updateMatrix(); sandFx.setMatrixAt(i, _o.matrix);
      }
      sandFx.instanceMatrix.needsUpdate = true;
    }

    // pumping station, pipes, outflow jets
    const sk = stationK(t); station.visible = sk > 0.01; station.scale.set(1, Math.max(0.01, sk), 1); station.position.y = 0;
    const pk = pipeK(t); pipes.forEach(p => p.segs.forEach((m, j) => { m.visible = pk > j / 3; m.scale.y = m.userData.len * clamp(pk * 3 - j); }));
    const gk = gushK(t) * (sec ? 0 : 1);
    outFoam.forEach((m, i) => { m.visible = gk > 0.05; m.scale.setScalar(0.4 + gk * (1 + 0.12 * Math.sin(t * 7 + i))); });
    jetP.forEach((p, i) => {
      if (gk < 0.05) { jets.setMatrixAt(i, ZERO); return; }
      const o = pipes[p.p].out, a = (t * 1.6 + p.a) % 1;
      _o.position.set(o.x + (p.b - 0.5) * 1.4 + (p.c - 0.5) * a * 2, o.y + 0.3 + 2.2 * a - 6 * a * a, o.z - a * (5 + p.b * 4) * gk);
      if (_o.position.y < 0) { jets.setMatrixAt(i, ZERO); return; }
      _o.rotation.set(i, t * 3, 0); _o.scale.setScalar((0.3 + p.c * 0.45) * gk); _o.updateMatrix(); jets.setMatrixAt(i, _o.matrix);
    });
    jets.instanceMatrix.needsUpdate = true;
    canal.visible = t >= T0(SN.farms);

    // tiles
    setTileCols(t < T0(2) || t >= T0(SN.roads) ? 1 : 0);
    tiles.forEach((o, i) => { const k = tileK(o, t); if (k <= 0.001) { tileIM.setMatrixAt(i, ZERO); return; } _o.position.set(o.x, TILE_Y, o.z); _o.rotation.set(0, o.ry, 0); _o.scale.set(Math.min(1.05, k), Math.max(0.01, k), Math.min(1.05, k)); _o.updateMatrix(); tileIM.setMatrixAt(i, _o.matrix); });
    tileIM.instanceMatrix.needsUpdate = true;

    // reeds
    const reedOn = t >= T0(SN.reed) && t < T0(SN.gag1);
    reedIM.visible = reedOn;
    if (reedOn) {
      reeds.forEach((r, i) => {
        const ti = tileIdx.get(r.ti); const tk = ti != null ? clamp(tileK(tiles[ti], t) * 1.6) : 0;
        const k = ease.back(clamp((t - r.tp) / 0.5)) * (1 - tk);
        if (k <= 0.01) { reedIM.setMatrixAt(i, ZERO); return; }
        _o.position.set(r.x, FL, r.z); _o.rotation.set(0.08 * Math.sin(t * 2 + r.x * 0.3), r.ry, 0.08 * Math.sin(t * 2.3 + r.z * 0.3)); _o.scale.set(r.s, r.s * k, r.s); _o.updateMatrix(); reedIM.setMatrixAt(i, _o.matrix);
      });
      reedIM.instanceMatrix.needsUpdate = true;
    }
    // planes + seed
    const planesOn = t >= T0(SN.reed) - 0.05 && t < T0(SN.farms) + 1.5;
    planes.forEach(p => { p.g.visible = planesOn; if (!planesOn) return; p.g.position.set(planeX(p, t), p.y + 0.4 * Math.sin(t * 2 + p.z), p.z); p.g.rotation.set(0.05 * Math.sin(t * 1.5 + p.z), 0, 0.03 * Math.sin(t * 1.1)); p.prop.rotation.x = t * 40; });
    seeds.visible = planesOn;
    if (planesOn) {
      seedP.forEach((s, i) => {
        const p = planes[s.p], a = s.a * 1.3, x = planeX(p, t - a) - 2;
        const y = p.y - 1.2 - (p.y - 1.2 - FL) * clamp(a / 1.2);
        if (a > 1.2) { seeds.setMatrixAt(i, ZERO); return; }
        _o.position.set(x + s.dx * 3, y, p.z + s.dz * (1 + a * 22)); _o.rotation.set(i, t, 0); _o.scale.setScalar(1); _o.updateMatrix(); seeds.setMatrixAt(i, _o.matrix);
      });
      seeds.instanceMatrix.needsUpdate = true;
    }

    // tractor in the mud
    trMud.g.visible = t >= T0(SN.mud) - 0.1 && t < T0(SN.reed);
    if (trMud.g.visible) {
      const s = trMudSink(t);
      trMud.g.position.set(trMudX(t), FL - 1.0 * s, TR.z); trMud.g.rotation.set(0.06 * s * Math.sin(t * 9), 0, -0.12 * s + 0.02 * Math.sin(t * 17) * s);
      trMud.wheels.forEach(w => { w.w.rotation.z = -t * (s > 0.2 ? 9 : 3) / w.r; });
      mudP.forEach((p, i) => {
        if (s < 0.15) { mudFx.setMatrixAt(i, ZERO); return; }
        const a = (t * 2.2 + p.a) % 1, x0 = trMud.g.position.x - 1.3, y0 = FL + 0.2;
        _o.position.set(x0 - a * (3 + p.b * 5), y0 + a * (3 + p.c * 3) - a * a * 6, TR.z + p.s * (1.25 + p.b * 1.5 * a));
        if (_o.position.y < FL - 0.1) { mudFx.setMatrixAt(i, ZERO); return; }
        _o.rotation.set(i, t, 0); _o.scale.setScalar(0.12 + p.c * 0.18); _o.updateMatrix(); mudFx.setMatrixAt(i, _o.matrix);
      });
      mudFx.instanceMatrix.needsUpdate = true;
    }
    mudFx.visible = trMud.g.visible;

    // gag: chair, tractor + plough, furrow, sign, whistle
    const gagOn = t >= T0(SN.gag1) && t < T0(SN.roads);
    chair.visible = gagOn; trGag.g.visible = gagOn; furrow.visible = gagOn;
    if (gagOn) {
      const z = trGagZ(t), tb = wn.blows + 0.1, brake = t > tb ? Math.exp(-(t - tb) * 3) * Math.sin((t - tb) * 14) : 0;
      trGag.g.position.set(CH.x + 5.5, TILE_Y, z); trGag.g.rotation.set(0, -Math.PI / 2, 0); trGag.body.rotation.z = -0.08 * brake + 0.012 * Math.sin(t * 23);
      trGag.wheels.forEach(w => { w.w.rotation.z = -(z - CH.z) / w.r; });
      trGag.g.position.y += 0.04 * Math.abs(Math.sin(t * 11));
      const fl = Math.max(0.1, z - 3.4 - (CH.z - 32)); furrow.position.set(CH.x + 5.5, TILE_Y + 0.03, CH.z - 32); furrow.scale.set(1, 1, fl);
      plankPiv.rotation.x = lerp(Math.PI / 2 - 0.05, 0, ease.back(clamp((t - wn.closes + 0.15) / 0.45)));
    }

    // roads + paver
    let pv = null;
    roads.forEach(r => {
      const k = roadK(r, t), L = r.len * k; r.m.visible = r.line.visible = k > 0.002; r.m.scale.x = Math.max(0.01, L); r.line.scale.x = Math.max(0.01, L);
      r.line.material = r.m.material === asphalt ? r.line.material : r.line.material;
      if (t >= T0(SN.roads) && t < T0(SN.city) && k > 0 && k < 1 && r.i === 1) pv = [lerp(r.x0, r.x1, k), lerp(r.z0, r.z1, k), r];
    });
    paver.visible = !!pv; if (pv) { paver.position.set(pv[0], TILE_Y, pv[1]); paver.rotation.y = pv[2].m.rotation.y; paver.children[0].position.y = 0.05 * Math.sin(t * 20); }
    // houses
    houses.forEach((h, i) => {
      const k = houseK(h, t);
      if (k <= 0.002) { hBody.setMatrixAt(i, ZERO); hRoof.setMatrixAt(i, ZERO); return; }
      _o.position.set(h.x, TILE_Y, h.z); _o.rotation.set(0, h.ry, 0); _o.scale.set(h.w, h.h * k, h.d); _o.updateMatrix(); hBody.setMatrixAt(i, _o.matrix);
      _o.position.set(h.x, TILE_Y + h.h * k, h.z); _o.rotation.set(0, h.ry + Math.PI / 2, 0); _o.scale.set(h.d + 0.5, (h.roofH ?? 2.6) * k, h.w + 0.5); _o.updateMatrix(); hRoof.setMatrixAt(i, _o.matrix);
    });
    hBody.instanceMatrix.needsUpdate = true; hRoof.instanceMatrix.needsUpdate = true;
    towers.forEach(o => { const k = towerK(o, t); o.m.visible = k > 0.003; o.m.scale.set(1, Math.max(0.003, k), 1); });
    // poplars
    poplars.forEach((p, i) => {
      let k;
      if (t < T0(2)) k = 0;
      else if (t < T0(SN.farms)) k = 0;
      else k = ease.back(clamp((t - T0(SN.farms) - 0.6 - clamp(Math.hypot(p.x - 150, p.z + 150) / 420) * 2.6) / 0.5));
      if (k <= 0.002) { popIM.setMatrixAt(i, ZERO); return; }
      _o.position.set(p.x, TILE_Y, p.z); _o.rotation.set(0.03 * Math.sin(t * 1.4 + i), 0, 0.03 * Math.sin(t * 1.2 + i * 0.7)); _o.scale.setScalar(k); _o.updateMatrix(); popIM.setMatrixAt(i, _o.matrix);
    });
    popIM.instanceMatrix.needsUpdate = true;
    // cars and people
    const carsOn = (t >= T0(SN.roads) + 1.4) || (t < T0(2) && hookK(t) > 0.85);
    cars.forEach(c => {
      const r = c.r, k = roadK(r, t), sPos = ((c.off + c.dirn * c.v * t) % r.len + r.len) % r.len;
      c.g.visible = carsOn && sPos < r.len * k - 4; if (!c.g.visible) return;
      const u = sPos / r.len, x = lerp(r.x0, r.x1, u), z = lerp(r.z0, r.z1, u), side = c.dirn * 0.9;
      const dx = Math.sign(r.x1 - r.x0), dz = Math.sign(r.z1 - r.z0);
      c.g.position.set(x - dz * side, TILE_Y + 0.15, z + dx * side); c.g.rotation.y = Math.atan2(-dz * c.dirn, dx * c.dirn);
    });
    const pplOn = t >= T0(SN.city) + 0.8 && t < T0(SN.twist);
    people.forEach(o => { o.p.visible = pplOn; if (!pplOn) return; const a = o.a + o.v * t, rr = Math.hypot(o.cx - CITY.x, o.cz - CITY.z); o.p.position.set(CITY.x + Math.cos(a) * rr, TILE_Y + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, CITY.z + Math.sin(a) * rr); o.p.rotation.y = -a + (o.v > 0 ? 0 : Math.PI); });
    // pitches
    const pitchOn = t >= T0(SN.finale) && t < T0(SN.reveal);
    pitchIM.visible = pitchOn;
    if (pitchOn) { pitchList.forEach((p, i) => { const k = ease.back(clamp((t - wn.n130 + 1.4 - p.w * 2.2) / 0.35)); if (k <= 0.002) { pitchIM.setMatrixAt(i, ZERO); return; } _o.position.set(p.x, TILE_Y + 0.25 + (1 - k) * 2, p.z); _o.rotation.set(0, 0, 0); _o.scale.set(k, 1, k); _o.updateMatrix(); pitchIM.setMatrixAt(i, _o.matrix); }); pitchIM.instanceMatrix.needsUpdate = true; }

    // section set
    if (sec) {
      secPeople.forEach(o => { const x = ((o.x0 + o.v * (t - T0(SN.twist)) + 80) % 80 + 80) % 80 - 78; o.p.position.set(x, FL + Math.abs(Math.sin(t * 6 + o.ph)) * 0.05, o.z); o.p.rotation.y = o.v > 0 ? 0 : Math.PI; });
      secCars.forEach((o, i) => { const x = ((o.x0 + 7 * (t - T0(SN.twist)) + 90) % 90 + 90) % 90 - 88; o.g.position.set(x, FL, o.z + (i % 2) * 2); });
      fish.forEach(o => { const x = o.x0 + Math.sin((t - T0(SN.twist)) * 0.5 * o.v + o.ph) * 6; o.f.position.set(x, o.y + 0.2 * Math.sin(t * 2 + o.ph), o.z); o.f.rotation.y = Math.cos((t - T0(SN.twist)) * 0.5 * o.v + o.ph) > 0 ? 0 : Math.PI; });
      const lk = prog(t, T0(SN.twist) + 0.3, 1.0, ease.out); wline.scale.x = Math.max(0.01, 110 * lk); ghost.scale.x = Math.max(0.01, 110 * lk); ghostMat.opacity = 0.28 * prog(t, wn.five15 - 0.4, 0.6); wlineMat.opacity = 0.7 + 0.3 * Math.sin(t * 6);
      dimBar.visible = t >= wn.five15 - 0.3; dimBar.scale.y = 1;
    }

    const endOn = t >= T0(SN.reveal);
    cyclists.forEach(c => { c.g.visible = endOn; if (!endOn) return; c.g.position.set(GF.x + 64 + c.off - 5.5 * (t - T0(SN.reveal)), CREST + 0.12 + 0.03 * Math.abs(Math.sin(t * 5 + c.ph)), -159.9); c.g.rotation.y = Math.PI; });
    gulls.forEach(o => { o.g.visible = endOn; if (!endOn) return; const a = t * 1.1 + o.i * 2.1; o.g.position.set(GF.x + 9 + Math.cos(a) * 4, 4.6 + o.i * 0.9 + Math.sin(t * 1.3 + o.i), -168 + Math.sin(a) * 3.5); o.g.rotation.y = -a; o.ws.forEach(w => { w.pv.rotation.x = w.s * 0.5 * Math.sin(t * 6 + o.i); }); });
    // ---- Gus ----
    let gOn = false;
    blast.forEach(b => { b.visible = false; });
    bino.visible = false; whistle.visible = false;
    if (gagOn) {
      gOn = true; fold();
      gus.position.set(CH.x + 0.1, TILE_Y + SEAT + 0.1, CH.z);
      const watchTr = t >= T0(SN.gag2) - 0.3;
      const toTr = Math.atan2(-(trGagZ(t) - CH.z), 5.5);
      const ry = watchTr ? lerp(lerp(-1.7, toTr, prog(t, T0(SN.gag2) - 0.3, 0.6)), -1.55, prog(t, wn.closes - 0.3, 0.5)) : -1.7 + 0.2 * Math.sin((t - T0(SN.gag1)) * 1.3);
      gus.rotation.set(0, ry, 0);
      bino.visible = t < wn.blows - 0.5;
      whistle.visible = t >= wn.blows - 0.5;
      const scan = t < wn.nobody ? 0.5 * Math.sin((t - T0(SN.gag1)) * 1.8) : 0.1 * Math.sin(t * 3);
      const blowing = t >= wn.blows && t < wn.blows + 0.9;
      head.rotation.set(0, scan, blowing ? 0.18 + 0.06 * Math.sin(t * 40) : 0.05);
      gus.scale.setScalar(blowing ? 1 + 0.06 * Math.sin((t - wn.blows) * 9) : 1);
      if (t >= wn.nobody && t < T0(SN.gag2)) { head.rotation.z = 0.1; }
      if (blowing) {
        gus.updateMatrixWorld(true);
        const tip = whistle.getWorldPosition(V3(0, 0, 0)), fwd = V3(1, 0, 0).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
        blast.forEach((b, k) => { const ang = (k - 1) * 0.5, d = 0.6 + ((t - wn.blows) * 3 % 0.6); const dir = fwd.clone().applyAxisAngle(V3(0, 1, 0), ang * 0.6).add(V3(0, (k - 1) * 0.35, 0)).normalize(); b.visible = true; b.position.copy(tip).addScaledVector(dir, d); b.lookAt(tip); b.rotateY(Math.PI / 2); });
      }
    } else if (t >= T0(SN.follow) - 0.01) {
      gOn = true; gus.scale.setScalar(1);
      const landK = prog(t, T0(SN.follow), 0.7, ease.out);
      gus.position.set(GF.x, CREST + 0.12 + 0.6 * Math.sin(landK * Math.PI), GF.z - 1.6 * (1 - landK));
      gus.rotation.set(0, finalFace(t) + 1.13, 0);
      if (landK < 0.98) { wings.forEach(c => c.scale.set(1, 1, 1)); gus.userData.flap(t, true); } else fold();
      head.rotation.set(0, -0.4 + 0.1 * Math.sin(t * 2.2), 0.05 * Math.sin(t * 3));
      gus.position.y += Math.abs(Math.sin(t * 3.1)) * 0.02 * (landK >= 0.98);
    }
    gus.visible = gOn;
  });

  // ---------------- camera ----------------
  const fA = t => lerp(-0.85, -0.05, clamp((t - T0(SN.follow)) / (END - T0(SN.follow))));
  const camDirF = t => { const a = fA(t); return [-Math.cos(a), Math.sin(a)]; };   // from Gus toward the camera (x, z)
  function finalFace(t) { const [dx, dz] = camDirF(t); return Math.atan2(-dz, dx); }

  const dir = withFollow(new Director(camera, { push: 0.08, drift: 0.1 }));
  dir.post.push((t, cam) => { const end = t >= T0(SN.follow) ? 0.7 : 1, hk = t < T0(1) ? 3.2 : 1; cam.rotateY(end * hk * (0.012 * Math.sin(t * 4.7) + 0.005 * Math.sin(t * 11.3))); cam.rotateX(end * hk * (0.01 * Math.sin(t * 5.9 + 1) + 0.003 * Math.sin(t * 13.1))); if (t < T0(1)) cam.rotateZ(0.2 * Math.sin(t * 6.1) + 0.05 * Math.sin(t * 13.7)); cam.updateMatrixWorld(); });
  dir.post.push((t, cam) => hud.forEach(h => {
    const vis = t >= h.a && t < h.b;
    if (!vis) { h.s.visible = false; return; }
    placeHud(h.s, cam, h.sx, h.sy, fit(h.s, h.frac), ease.back(clamp((t - h.a) / 0.35)));
  }));
  dir
    // S0 hook: low beside the boats as the sea drains, the city pops up behind
    .follow(T0(0), (t, u) => { const k = 0.85 * u + 0.15 * ease.out(u), y = lerp(8.0, FL + 5.2, k); return { pos: [lerp(146, 39, k), y, lerp(149, 45, k)], look: [lerp(124, 20, k), lerp(FL - 1, FL + 3.0, k), lerp(128, 26, k)] }; }, { fov: 66, push: 0, drift: 0 })
    // S1 rewind: close on the gauge as the water climbs back
    .follow(T0(1), (t, u) => { const k = ease.cruise(u), y = wlS(t); return { pos: [GA.x + lerp(7.5, 5.5, k), y + lerp(1.4, 2.0, k), GA.z + lerp(-1.5, -2.5, k)], look: [GA.x, y + 0.9, GA.z + 1] }; }, { fov: 60, push: 0, drift: 0 })
    // S2-S3 sand pile at the causeway end
    .follow(T0(2), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(48, 53, k), lerp(5, 3.6, k), lerp(218, 210, k)], look: [lerp(59, 61, k), lerp(-0.5, -1, k), lerp(194, 188, k)] }; }, { fov: 64 })
    // S4 race along the endless convoy toward the horizon
    .follow(T0(4), (t, u) => { const k = ease.cruise(u), z = lerp(262, 330, k); return { pos: [64.6, 3.3 + 0.15 * Math.sin(t * 3), z], look: [60.5, 1.6, z + 30] }; }, { fov: 66, push: 0, drift: 0 })
    // S5 the ring dike rises out of the sea
    .follow(T0(5), (t, u) => { const k = ease.cruise(u); const z = lerp(150, 10, k); return { pos: [lerp(146, 140, k), lerp(3.2, 8, k), z], look: [161, 0.5, z - 34] }; }, { fov: 64 })
    // S6-S7 the pumping station switches on, then the water drops around the boats
    .follow(T0(6), (t, u) => {
      const a = prog(t, T0(7) - 0.1, 1.6, ease.inOut), y = wlS(t);
      const k = ease.cruise(u);
      const k0 = ease.cruise(clamp((t - T0(6)) / (T0(7) - T0(6) + 0.3)));
      const p0 = [lerp(40, 47, k0), lerp(2, 14, k0), lerp(-127, -149, k0)], l0 = [lerp(20, 16, k0), lerp(6, 1, k0), lerp(-144, -169, k0)];
      const p1 = [lerp(46, 42, k), y + 3.4, lerp(-92, -96, k)], l1 = [GB.x - 4, y + 0.6, GB.z - 6];
      return { pos: p0.map((v, i) => lerp(v, p1[i], a)), look: l0.map((v, i) => lerp(v, l1[i], a)) };
    }, { fov: 64, push: 0, drift: 0 })
    // S8 tractor stuck in the mud
    .follow(T0(8), (t, u) => { const k = ease.cruise(u), x = trMud.g.position.x; return { pos: [x + lerp(9, 6, k), FL + lerp(2.4, 1.7, k), TR.z + lerp(7.5, 5.5, k)], look: [x, FL + 1.2, TR.z] }; }, { fov: 62, push: 0, drift: 0 })
    // S9 chase the seeding plane low over sprouting reeds
    .follow(T0(9), (t, u) => { const p = planes[0], x = planeX(p, t); return { pos: [x - lerp(24, 20, u), FL + lerp(7.5, 6.5, u), p.z + lerp(9, 7, u)], look: [x + 2, p.y - 3.5, p.z - 1] }; }, { fov: 64, push: 0, drift: 0 })
    // S10 farms roll in over the reeds
    .follow(T0(10), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(40, 66, k), FL + lerp(4.5, 7, k), lerp(-82, -86, k)], look: [lerp(90, 110, k), FL + 1, lerp(-118, -124, k)] }; }, { fov: 64 })
    // S11-S12 Gus on his lifeguard chair, a tractor ploughs past
    .follow(T0(11), (t, u) => {
      const a = prog(t, T0(12) - 0.2, 1.4, ease.inOut), gy = TILE_Y + SEAT + 1.0;
      const p0 = [CH.x + lerp(2.2, 1.6, u), gy + 0.3, CH.z + lerp(5.0, 4.2, u)], l0 = [CH.x + 0.1, gy - 0.1, CH.z];
      const p1 = [CH.x - lerp(2.4, 1.8, u), gy + 0.5, CH.z + lerp(5.8, 5.2, u)], l1 = [CH.x + 2.0, gy - 0.9, CH.z + 1];
      return { pos: p0.map((v, i) => lerp(v, p1[i], a)), look: l0.map((v, i) => lerp(v, l1[i], a)) };
    }, { fov: 60, push: 0, drift: 0 })
    // S13 chase the road paver, villages pop up
    .follow(T0(13), (t, u) => { const r = roads[1], k = roadK(r, t), x = lerp(r.x0, r.x1, Math.max(k, 0.02)); return { pos: [Math.min(140, x + lerp(14, 11, u)), TILE_Y + lerp(6.5, 7.5, u), 31], look: [x - 14, TILE_Y + 1.0, 29.5] }; }, { fov: 64, push: 0, drift: 0 })
    // S14 rise between Almere's towers
    .follow(T0(14), (t, u) => { const k = ease.cruise(u), a = lerp(0.2, 1.1, k), R = lerp(34, 28, k); return { pos: [CITY.x + Math.cos(a) * R, TILE_Y + lerp(12.5, 32, k), CITY.z + Math.sin(a) * R], look: [CITY.x, TILE_Y + lerp(10, 16, k), CITY.z] }; }, { fov: 64, push: 0, drift: 0 })
    // S15 cutaway: slide across the section from the town to the lake
    .follow(T0(15), (t, u) => { const k = ease.cruise(u); const x = lerp(-10, 30, k); return { pos: [x, 0.6, -14], look: [x, -2.6, 6] }; }, { fov: 66, push: 0, drift: 0 })
    // S16 outlets still gushing into the lake
    .follow(T0(16), (t, u) => { const k = ease.cruise(u); return { pos: [lerp(36, 28, k), lerp(4.5, 3.2, k), lerp(-198, -191, k)], look: [20, lerp(1.6, 2.4, k), -170] }; }, { fov: 64, push: 0, drift: 0 })
    // S17 finale: high sweep over the island as pitches tile it
    .follow(T0(17), (t, u) => { const k = ease.cruise(u), a = lerp(2.6, 3.4, k), R = lerp(170, 120, k); return { pos: [Math.cos(a) * R, lerp(120, 90, k), Math.sin(a) * R + 30], look: [lerp(-20, 0, k), FL, lerp(10, -10, k)] }; }, { fov: 64, push: 0, drift: 0 })
    // S18 golden glide along the north dike: lake on one side, town on the other
    .follow(T0(18), (t, u) => { const k = ease.cruise(u), x = lerp(-150, -112, k); return { pos: [x, lerp(9, 6.5, k), -161 + lerp(-3, 1, k)], look: [x + 40, lerp(1, 0.5, k), -150] }; }, { fov: 62 })
    // S19 Gus on the dike crest, camera gliding toward him
    .follow(T0(19), (t, u) => {
      const d = lerp(9.3, 8.5, clamp((t - T0(19)) / (END - T0(19)))), cy = CREST + 2.32;
      const [dx, dz] = camDirF(t);
      return { pos: [GF.x + dx * d, cy, GF.z + dz * d], look: [GF.x, cy, GF.z] };
    }, { fov: 34, push: 0, drift: 0 });

  dir.punch([wn.thousand, wn.billion, wn.n500, wn.dike5, wn.switch, wn.nine, wn.n57, wn.sink8, wn.n68, wn.farms, wn.closes, wn.n76, wn.n230, wn.five15, wn.largest, wn.n130, T0(18) + 0.3]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(h => h.a < END && sfx.push({ t: h.a, type: 'pop' }));
  sfx.push({ t: 1.6, type: 'thud' }, { t: wn.dike5, type: 'thud' }, { t: wn.stations, type: 'thud' }, { t: wn.sink8, type: 'thud' }, { t: wn.blows + 0.1, type: 'thud' });
  sfx.push({ t: wn.billion, type: 'ding' }, { t: wn.n57, type: 'ding' }, { t: wn.closes, type: 'ding' }, { t: wn.n230, type: 'ding' }, { t: wn.n130, type: 'ding' }, { t: T0(18) + 0.3, type: 'ding' });

  // ---------------- camera safety check ----------------
  const dikeY = (x, z, t) => {
    const u = Math.max(Math.abs(x), Math.abs(z)) - P;
    if (u < 0 || u > 24 || dikeSegs.every(s => dikeK(s, t) < 0.01)) return -99;
    const k = Math.max(...dikeSegs.map(s => dikeK(s, t)));
    const h = u < 9 ? FL + u / 9 * (CREST - FL) : u < 13 ? CREST + 0.15 : CREST - (u - 13) / 11 * (CREST - FL);
    return h + (k - 1) * 9;
  };
  const blocked = (p, t) => {
    if (t >= T0(SN.twist) && t < T0(SN.forever)) {
      if (p.z > -0.5) return 'section';
      return p.y < FL + 0.5 ? 'ground' : null;
    }
    const inside = Math.abs(p.x) < 161 && Math.abs(p.z) < 161;
    const water = inside ? WL(t) : 0;
    if (p.y < water + 0.5) return 'water';
    if (Math.abs(p.x) < 150 && Math.abs(p.z) < 150 && p.y < FL + 0.8) return 'floor';
    if (p.y < dikeY(p.x, p.z, t) + 0.6) return 'dike';
    if (p.z > ML - 1 && p.y < 1.8) return 'mainland';
    if (naive.visible && Math.abs(p.x - PILE.x) < 3.8 && p.z > ZEND - 2 && p.z < ML + 650 && p.y < 5.2) return 'causeway/truck';
    if (naive.visible && Math.hypot(p.x - PILE.x, p.z - PILE.z) < pileR(t) && p.y < FL + pileH(t) + 0.5) return 'pile';
    if (station.visible && p.x > ST.x0 - 1 && p.x < ST.x1 + 1 && p.z > -180 && p.z < ST.z1 + 1 && p.y < 15) return 'station';
    for (const b of workBoats) if (b.g.visible && Math.abs(p.x - b.g.position.x) < 5.5 && Math.abs(p.z - b.g.position.z) < 5.5 && p.y < 8) return 'workboat';
    for (const b of boats) if (b.g.visible && Math.abs(p.x - b.x) < 5.5 && Math.abs(p.z - b.z) < 5.5 && p.y < b.g.position.y + 7) return 'boat';
    for (const o of towers) if (o.m.visible && Math.abs(p.x - o.x) < o.w / 2 + 1 && Math.abs(p.z - o.z) < o.d / 2 + 1 && p.y < TILE_Y + o.h * o.m.scale.y + 2) return 'tower';
    for (let i = 0; i < houses.length; i++) { const h = houses[i]; if (houseK(h, t) > 0.01 && Math.abs(p.x - h.x) < 6 && Math.abs(p.z - h.z) < 7 && p.y < TILE_Y + h.h + (h.roofH ?? 2.6) + 0.6) return 'house'; }
    if (chair.visible && Math.abs(p.x - CH.x) < 1.8 && Math.abs(p.z - CH.z) < 1.8 && p.y < TILE_Y + SEAT + 2) return 'chair';
    if (trGag.g.visible && Math.abs(p.x - trGag.g.position.x) < 2 && Math.abs(p.z - trGag.g.position.z) < 6 && p.y < TILE_Y + 3.6) return 'tractor';
    if (trMud.g.visible && Math.abs(p.x - trMud.g.position.x) < 3 && Math.abs(p.z - TR.z) < 2 && p.y < FL + 3.6) return 'tractor';
    for (const pl of planes) if (pl.g.visible && pl.g.position.distanceTo(p) < 6) return 'plane';
    if (gus.visible && p.distanceTo(gus.position) < 1.4) return 'gus';
    if (reedIM.visible && Math.abs(p.x) < 150 && Math.abs(p.z) < 150 && p.y < FL + 3.2) return 'reeds';
    for (const q of poplars) if (Math.abs(p.x - q.x) < 1.5 && Math.abs(p.z - q.z) < 1.5 && p.y < TILE_Y + 7.5 && t >= T0(SN.farms)) return 'poplar';
    for (const s of sheep) if (s.g.visible && Math.abs(p.x - s.g.position.x) < 1.6 && Math.abs(p.z - s.z) < 1.2 && p.y < s.y + 1.6) return 'sheep';
    return null;
  };
  let nBlk = 0;
  for (let t = 0.02; t < END; t += 0.05) {
    updaters.forEach(f => f(t)); dir.apply(t);
    const why = blocked(camera.position, t);
    if (why) { nBlk++; if (nBlk < 40) console.error(`flevoland-polder: camera blocked (${why}) at t=${t.toFixed(2)} pos=${camera.position.toArray().map(v => v.toFixed(1)).join(',')}`); }
  }
  console.error(`flevoland-polder: camera check done, ${nBlk} blocked samples`);
  // Gus ending framing measure (portrait 9:16): body width, body centre, head top, feet
  {
    const body = gus.children.find(c => c.isMesh && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.5);
    const headM = head.children.find(c => c.geometry && c.geometry.type === 'SphereGeometry' && c.geometry.parameters.radius === 0.27);
    const legs = gus.children.filter(c => c.isMesh && c.geometry.type === 'CylinderGeometry');
    const aspect = 9 / 16, ext = m => { const pos = m.geometry.attributes.position, v = V3(0, 0, 0); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } return { x0, x1, y0, y1 }; };
    for (const t of [T0(SN.follow) + 0.8, (T0(SN.follow) + END) / 2, END - 0.04]) {
      updaters.forEach(f => f(t)); dir.apply(t); const lf = camera.fov, la = camera.aspect; camera.aspect = aspect; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(lf / 2)) / aspect)); camera.updateProjectionMatrix(); scene.updateMatrixWorld(true);
      const b = ext(body), h = ext(headM), l = legs.map(ext);
      const pct = y => ((1 - y) / 2 * 100).toFixed(1);
      const toCam = V3(camera.position.x - gus.position.x, 0, camera.position.z - gus.position.z).normalize(), fwd = V3(1, 0, 0).applyEuler(gus.rotation);
      console.error(`flevoland-polder: END t=${t.toFixed(2)} bodyW=${((b.x1 - b.x0) / 2 * 100).toFixed(1)}% bodyC=${pct((b.y0 + b.y1) / 2)}% headTop=${pct(h.y1)}% feet=${pct(Math.min(...l.map(e => e.y0)))}% bodyX=${(((b.x0 + b.x1) / 2 + 1) / 2 * 100).toFixed(0)}% turn=${THREE.MathUtils.radToDeg(Math.acos(toCam.dot(fwd))).toFixed(0)}deg`);
      camera.fov = lf; camera.aspect = la; camera.updateProjectionMatrix();
    }
  }

  scene.updateMatrixWorld(true);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
