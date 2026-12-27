// Villa Tugendhat — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World (metres): the hill falls toward +z (south-west, toward the city basin at y = -30, z > 115).
// The street runs along x at the top (z = -20, y = 9.2). The house: upper (entrance/bedroom) floor at street level,
// the living floor one level down (floor y = 5.6, glass wall along z = 4 facing the garden + city), basement below.
import { withFollow, hudPlace, aimAt, villager, sit, particleCloud, puffs, along, stoneTexture, onyxTexture, floorTexture, roundTree, pine } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const DEBUG_GUS = false;   // logs Gus's projected box in the final shot (stills only)
  const { scene, camera, sun, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 }); sun.shadow.camera.updateProjectionMatrix();
  scene.fog.near = 220; scene.fog.far = 950;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const wAt = (re, i, d = 0.4) => { const w = W.find(x => x.s >= T0(i) - 0.05 && re.test(x.w)); return w && w.s < (S[i + 1] ? S[i + 1].t0 : END) ? w.s : T0(i) + d; };
  const popK = (t, a, d = 0.35) => (t < a ? 0 : ease.back(clamp((t - a) / d)));
  const sidx = t => { let k = 0; for (let i = 0; i < S.length; i++) if (t >= S[i].t0 - 1e-6) k = i; return k; };
  const seg = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
  const sm = x => { x = clamp(x); return x * x * (3 - 2 * x); };

  // ---------------- key word times ----------------
  const wHill = wAt(/hillside/i, 0, 1.6), wSnowy = wAt(/snowy/i, 0, 3.2);
  const wThick = wAt(/thick/i, 1, 1.5), wTiny = wAt(/tiny/i, 1, 2.4);
  const wShrinks = wAt(/shrinks/i, 2, 1.2), wCave = wAt(/cave/i, 2, 3.4);
  const wTwist = wAt(/twist/i, 3, 0.5), wSteel = wAt(/steel/i, 3, 1.1), wRoof = wAt(/roof/i, 3, 1.9), wCross = wAt(/cross/i, 3, 2.9), wChrome = wAt(/chrome/i, 3, 3.9);
  const wNoWall = wAt(/wall/i, 4, 0.5), wAny = wAt(/anywhere/i, 4, 2.9);
  const wStreet5 = wAt(/street/i, 5, 1.0), wGarden5 = wAt(/garden/i, 5, 3.4);
  const wSteps = wAt(/steps/i, 6, 1.4), wOne = wAt(/^one/i, 6, 3.4);
  const wBed = wAt(/bedrooms/i, 7, 1.4), wStairs = wAt(/stairs/i, 7, 2.6), wLiving = wAt(/living/i, 7, 3.4);
  const wGlass8 = wAt(/glass/i, 8, 1.6), wCity = wAt(/city/i, 8, 3.2);
  const wOutdoors = wAt(/outdoors/i, 9, 1.5), wFish = wAt(/fish/i, 9, 2.4);
  const wSwitch = wAt(/switch/i, 10, 1.6), wTwo = wAt(/^two|^2/i, 10, 2.2), wSink = wAt(/sink/i, 10, 3.0);
  const wGusLands = wAt(/lands/i, 11, 0.4), wRides = wAt(/rides/i, 11, 1.4), wLift = wAt(/lift/i, 11, 2.3), wBow = wAt(/bow/i, 11, 3.9);
  const wLeaks = wAt(/leaks/i, 12, 1.0), wSummer = wAt(/summer/i, 12, 2.6);
  const wHeats = wAt(/heats/i, 13, 1.0), wCools = wAt(/cools/i, 13, 1.5), wHumid = wAt(/humidif/i, 13, 2.0), wSpray = wAt(/spraying/i, 13, 3.4), wStones = wAt(/stones/i, 13, 4.4);
  const wWinterG = wAt(/winter/i, 14, 1.4), wPond = wAt(/pond/i, 14, 2.4);
  const wSplit = wAt(/split/i, 15, 1.4), wOnyx = wAt(/onyx/i, 15, 3.0);
  const wSun16 = wAt(/sun/i, 16, 0.9), wGlows = wAt(/glows/i, 16, 2.0);
  const wWorld = wAt(/world/i, 17, 1.8);

  // ---------------- terrain ----------------
  const ST = 9.2, FL = 5.6, CE = 8.8;                                   // street / living floor / living ceiling
  const hz = z => {
    if (z <= -16) return ST;
    if (z < -12) return lerp(ST, FL, sm((z + 16) / 4));
    if (z <= 8) return FL;
    if (z <= 45) return lerp(FL, 0, sm((z - 8) / 37));
    if (z <= 115) return lerp(0, -30, sm((z - 45) / 70));
    return -30;
  };
  const zs = [];
  for (let z = -320; z < -40; z += 10) zs.push(z);
  for (let z = -40; z < 30; z += 0.5) zs.push(z);
  for (let z = 30; z < 140; z += 2) zs.push(z);
  for (let z = 140; z <= 720; z += 20) zs.push(z);
  const xs = []; for (let x = -520; x <= 520; x += 8) xs.push(x);
  const tGeo = new THREE.BufferGeometry(), tPos = [], tIdx = [];
  zs.forEach(z => xs.forEach(x => tPos.push(x, hz(z), z)));
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
    const a = j * xs.length + i, b = a + 1, c = a + xs.length, d = c + 1;
    tIdx.push(a, c, b, b, c, d);
  }
  tGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3)); tGeo.setIndex(tIdx); tGeo.computeVertexNormals();
  const groundMat = kit.mat(0xffffff, { unique: true });
  const ground = new THREE.Mesh(tGeo, groundMat); ground.receiveShadow = true; scene.add(ground);
  const GREEN = new THREE.Color(0x93c46e), SNOW = new THREE.Color(0xeef3f7);

  // street, sidewalks, plateau houses
  kit.box(scene, [900, 0.06, 6.5], 0x55585d, [0, ST, -20]);
  for (let x = -440; x < 440; x += 6) kit.box(scene, [2.6, 0.02, 0.18], 0xf4f1e8, [x, ST + 0.06, -20]);
  kit.box(scene, [900, 0.16, 2.4], 0xbdb7ad, [0, ST, -15.6]); kit.box(scene, [900, 0.16, 2.4], 0xbdb7ad, [0, ST, -24.4]);
  const plateau = new THREE.Group(); plateau.position.y = ST; scene.add(plateau);
  kit.city(plateau, [-300, -230, 300, -30], { seed: 8, minH: 6, maxH: 14, cell: 16, fill: 0.75 });
  // the city basin far below + castle hill + spires
  const cityG = new THREE.Group(); cityG.position.y = -30; scene.add(cityG);
  kit.city(cityG, [-420, 135, 420, 640], { seed: 4, minH: 7, maxH: 34, cell: 22, fill: 0.78 });
  const castleHill = new THREE.Mesh(new THREE.ConeGeometry(70, 36, 9), kit.mat(0x7fa35e)); castleHill.position.set(-90, -30 + 17, 300); scene.add(castleHill);
  const castle = new THREE.Group(); castle.position.set(-90, -30 + 34, 300); scene.add(castle);
  kit.box(castle, [40, 9, 40], 0xd8cbb0, [0, 0, 0]); kit.box(castle, [8, 18, 8], 0xd0c2a4, [12, 0, -8]);
  for (const [x, z, h] of [[70, 240, 52], [20, 330, 44], [160, 280, 40]]) {
    kit.box(cityG, [8, h, 8], 0xd9cdb6, [x, 0, z]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(4.5, 16, 4), kit.mat(0x4f6b62)); sp.position.set(x, h + 8, z); sp.rotation.y = Math.PI / 4; cityG.add(sp);
  }

  // trees
  const crownMat = kit.mat(0x6fa955, { unique: true }); const crownMat2 = kit.mat(0x5e9a4a, { unique: true });
  const pineMat = kit.mat(0x3f6e4a, { unique: true }); const trunkMat = kit.mat(0x7a5a40, { unique: true });
  const trees = [];
  // grass tufts + flowers (season tinted), placed on the terrain
  const tuftMat = kit.mat(0x7fb85f, { unique: true }), flowerMat = kit.mat(0xf6f1e4, { unique: true });
  const scatterT = (geo, material, n, rects, seed, skip) => {
    const im = new THREE.InstancedMesh(geo, material, n), o = new THREE.Object3D(), r = rng(seed); let k = 0;
    for (let i = 0; i < n * 4 && k < n; i++) {
      const [x0, z0, x1, z1] = rects[i % rects.length], x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
      if (skip(x, z)) continue;
      o.position.set(x, hz(z), z); o.rotation.set((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3); o.scale.setScalar(0.7 + r() * 0.8); o.updateMatrix(); im.setMatrixAt(k++, o.matrix);
    }
    im.count = k; im.receiveShadow = true; scene.add(im); return im;
  };
  const tuftSkip = (x, z) => (Math.abs(x) < 13.5 && z > -11 && z < 9.6) || (z > -26 && z < -13);
  scatterT(new THREE.ConeGeometry(0.09, 0.34, 4).translate(0, 0.17, 0), tuftMat, 7000, [[-60, 9, 60, 70], [-34, 10, -6, 112], [-40, -12, 40, 9]], 21, tuftSkip);
  scatterT(new THREE.SphereGeometry(0.06, 5, 4).translate(0, 0.3, 0), flowerMat, 900, [[-40, 9, 40, 50]], 22, tuftSkip);
  const HX = -20;                                                         // hook path x
  const rT = rng(11);
  for (let z = 12; z < 112; z += 2.6 + rT() * 1.4) for (const s of [-1, 1]) {
    const x = HX + s * (2.6 + rT() * 2.6);
    (rT() > 0.4 ? trees.push(roundTree(scene, [x, hz(z), z], 0.9 + rT() * 0.5, trees.length % 2 ? crownMat : crownMat2, trunkMat, trees.length + 1))
      : trees.push(pine(scene, [x, hz(z), z], 0.9 + rT() * 0.5, pineMat, trunkMat)));
  }
  for (let n = 0; n < 260; n++) {
    const x = -260 + rT() * 520, z = -12 + rT() * 130;
    if (Math.abs(x) < 17 && z < 34) continue; if (x > 17 && x < 70 && z < 22) continue; if (Math.abs(x - HX) < 6) continue; if (z < -10 && Math.abs(x) < 30) continue;
    trees.push(rT() > 0.35 ? roundTree(scene, [x, hz(z), z], 1.0 + rT() * 0.7, trees.length % 2 ? crownMat : crownMat2, trunkMat, n + 400) : pine(scene, [x, hz(z), z], 1.1 + rT() * 0.6, pineMat, trunkMat));
  }
  for (const [x, z, s] of [[-17, 14, 1.8], [24, 22, 1.6], [-16, 26, 1.5], [26, 36, 1.7]]) trees.push(roundTree(scene, [x, hz(z), z], s, crownMat, trunkMat, x * 3 + z));
  // neighbour villas on the slope
  const rV = rng(31);
  for (let n = 0; n < 16; n++) {
    const sgn = n % 2 ? 1 : -1, x = sgn * (36 + rV() * 110), z = 10 + rV() * 90; if (Math.abs(x - HX) < 10) continue;
    const g = new THREE.Group(); g.position.set(x, hz(z) - 0.5, z); g.rotation.y = (rV() - 0.5) * 0.4; scene.add(g);
    kit.box(g, [9, 6, 8], [0xf1e8d6, 0xe8dcc6, 0xf4efe6][n % 3], [0, 0, 0]);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(7.2, 3.4, 4), kit.mat(0xb5523d)); rf.rotation.y = Math.PI / 4; rf.scale.set(1, 1, 0.85); rf.position.y = 7.7; rf.castShadow = true; g.add(rf);
    for (const wx of [-2.5, 0, 2.5]) kit.box(g, [1.0, 1.2, 0.1], 0x6f8fa8, [wx, 3, 4.02]);
  }
  // street lamps + cars + pedestrians
  for (let x = -120; x < 120; x += 14) { kit.box(scene, [0.18, 5, 0.18], 0x3d4247, [x, ST, -16.4]); kit.box(scene, [1.2, 0.2, 0.4], 0x3d4247, [x + 0.4, ST + 5, -16.6]); }
  const cars = [];
  for (let n = 0; n < 10; n++) cars.push({ g: kit.car(scene, [0, ST, n % 2 ? -18.4 : -21.6], style.PALETTE.cars[n % 7], n % 2 ? 0 : Math.PI), x0: n * 41, v: n % 2 ? 9 : -10 });
  on(t => cars.forEach(c => { c.g.position.x = -200 + (((c.x0 + c.v * t) % 400) + 400) % 400; }));
  const walkers = [0, 1, 2, 3].map(n => { const v = villager(kit, scene, [0, ST + 0.1, -15.6], [0x3b4a6b, 0x9b3d32, 0x2f5b4a, 0x6b5a3b][n], n); return v; });
  on(t => walkers.forEach((v, n) => { const dirn = n % 2 ? 1 : -1; v.position.x = -60 + (((n * 31 + dirn * t * 1.4) % 120) + 120) % 120; v.rotation.y = dirn > 0 ? 0 : Math.PI; v.userData.walk(t); }));

  // ---------------- naive house: thick stone walls, tiny windows ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTexture(), roughness: 0.95 }); stoneMat.map.repeat.set(3, 1.5);
  const NX0 = -6, NX1 = 6, NZ0 = -8, NZ1 = 2, NY0 = FL, NY1 = FL + 4.2, WT = 0.9;
  const wallBox = (w, h, d, x, y, z) => kit.box(naive, [w, h, d], 0, [x, y, z], { material: stoneMat });
  // front wall with three tiny windows (holes) at y 7.0..7.7
  const WY0 = 7.0, WY1 = 7.7, holes = [-3.6, 0, 3.6], HW = 0.7;
  wallBox(NX1 - NX0, WY0 - NY0, WT, 0, NY0, NZ1 - WT / 2);
  wallBox(NX1 - NX0, NY1 - WY1, WT, 0, WY1, NZ1 - WT / 2);
  { let x = NX0; for (const hx of [...holes, NX1 + HW / 2]) { const x1 = Math.min(NX1, hx - HW / 2); if (x1 > x) wallBox(x1 - x, WY1 - WY0, WT, (x + x1) / 2, WY0, NZ1 - WT / 2); x = hx + HW / 2; } }
  wallBox(NX1 - NX0, NY1 - NY0, WT, 0, NY0, NZ0 + WT / 2);
  for (const x of [NX0 + WT / 2, NX1 - WT / 2]) wallBox(WT, NY1 - NY0, NZ1 - NZ0, x, NY0, (NZ0 + NZ1) / 2);
  kit.box(naive, [NX1 - NX0, 0.3, NZ1 - NZ0], 0x5a4a3c, [0, NY0 - 0.05, (NZ0 + NZ1) / 2]);
  { const sh = new THREE.Shape(); sh.moveTo(-(NZ1 - NZ0) / 2 - 0.6, 0); sh.lineTo((NZ1 - NZ0) / 2 + 0.6, 0); sh.lineTo(0, 3.2); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: NX1 - NX0 + 1, bevelEnabled: false }); rg.translate(0, 0, -(NX1 - NX0 + 1) / 2);
    const roof = new THREE.Mesh(rg, kit.mat(0x8a3e30)); roof.rotation.y = Math.PI / 2; roof.position.set(0, NY1, (NZ0 + NZ1) / 2); roof.castShadow = true; naive.add(roof); }
  const chimney = kit.box(naive, [0.9, 2.4, 0.9], 0x6f675d, [3.2, NY1 + 1, -4]);
  // thick extra cladding slabs that fly in (walls thicken)
  const clads = [[0, NZ1 + 0.3, 'z'], [0, NZ0 - 0.3, 'z'], [NX0 - 0.3, -3, 'x'], [NX1 + 0.3, -3, 'x']].map(([x, z, ax]) => {
    const m = ax === 'z' ? kit.box(naive, [NX1 - NX0 + 1.2, NY1 - NY0, 0.6], 0, [0, NY0, 0], { material: stoneMat }) : kit.box(naive, [0.6, NY1 - NY0, NZ1 - NZ0], 0, [0, NY0, 0], { material: stoneMat });
    return { m, x, z, ax };
  });
  // the front cladding slab needs the same window holes: skip it visually (front wall stays as is) -> remove first
  clads[0].m.visible = false; clads.shift();
  const fam = [0, 1, 2].map(n => { const v = villager(kit, naive, [[-1.2, 1.1, 0][n], NY0 + 0.6, [-2.2, -2.2, -3.4][n]], [0x8a4a3a, 0x3d5c7a, 0x6a7a3a][n], n); sit(v); v.rotation.y = [-Math.PI / 2, -Math.PI / 2, -Math.PI / 2][n] + [0.4, -0.4, 0][n]; return v; });
  kit.box(naive, [1.6, 0.75, 1.0], 0x6b4a33, [0, NY0, -1.6]);
  const candle = kit.box(naive, [0.12, 0.25, 0.12], 0xffd27a, [0, NY0 + 0.75, -1.6], { unique: true, emissive: 0xffa53a, emissiveIntensity: 2 });
  const caveLight = new THREE.PointLight(0xffb36b, 0, 9, 1.6); caveLight.position.set(0, NY0 + 1.6, -1.8); naive.add(caveLight);

  // ---------------- the villa ----------------
  const villa = new THREE.Group(); scene.add(villa);
  const white = kit.mat(0xf4f2ec, { unique: true, roughness: 0.7 });
  const cream = kit.mat(0xe9e4d8, { unique: true });
  const flTex = floorTexture(); flTex.repeat.set(6, 4);
  const floorMat = new THREE.MeshStandardMaterial({ map: flTex, roughness: 0.6 });
  // chrome: a small gradient environment so the metal actually shines
  const envScene = new THREE.Scene();
  { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#9fc6ea'); gr.addColorStop(0.48, '#ffffff'); gr.addColorStop(0.52, '#6a6a66'); gr.addColorStop(1, '#2c2b29'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 16, 12), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide }))); }
  const pmrem = new THREE.PMREMGenerator(renderer); const envRT = pmrem.fromScene(envScene, 0.02);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, metalness: 1.0, roughness: 0.12, envMap: envRT.texture, envMapIntensity: 1.3 });
  // living floor slab (x -10..12.4 incl. winter garden), ceiling slab = upper terrace
  const LX0 = -10, LX1 = 10, LZ0 = -10, LZ1 = 4, WGX = 12.4;
  const floorSlab = kit.box(villa, [WGX - LX0, 0.4, LZ1 - LZ0], 0, [(LX0 + WGX) / 2, FL - 0.4, (LZ0 + LZ1) / 2], { material: floorMat });
  const ceilG = new THREE.Group(); villa.add(ceilG);
  kit.box(ceilG, [WGX - LX0 + 0.3, 0.4, LZ1 - LZ0 + 0.4], 0, [(LX0 + WGX) / 2, CE, (LZ0 + LZ1) / 2 + 0.1], { material: white });
  // cross-shaped chrome columns, two rows
  const COLX = [-7.5, -2.5, 2.5, 7.5], COLZ = [-5.2, 0];
  const cols = [];
  for (const z of COLZ) for (const x of COLX) {
    const g = new THREE.Group(); g.position.set(x, FL, z); villa.add(g);
    for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.34, CE - FL, 0.07).translate(0, (CE - FL) / 2, 0), chrome); m.rotation.y = r + Math.PI / 4; m.castShadow = true; g.add(m); }
    cols.push(g);
  }
  // the back (north) wall + west wall of the living floor, and the service block under the street
  const backWall = kit.box(villa, [LX1 - LX0, CE - FL, 0.3], 0, [0, FL, LZ0 + 0.15], { material: cream });
  const westWall = kit.box(villa, [0.3, CE - FL, LZ1 - LZ0], 0, [LX0 + 0.15, FL, (LZ0 + LZ1) / 2], { material: cream });
  const service = kit.box(villa, [22, ST - FL, 4], 0, [-1, FL, -12], { material: cream });
  // dining nook: curved wooden wall + round table
  const wood = kit.mat(0x7a4a2a, { unique: true, roughness: 0.5 });
  const curve = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 2.4, 20, 1, true, Math.PI * 0.6, Math.PI * 0.8), wood); curve.material.side = THREE.DoubleSide;
  curve.position.set(-6.2, FL + 1.2, -6.6); curve.castShadow = true; villa.add(curve);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.08, 18), kit.mat(0x2b2b2b)); table.position.set(-6.2, FL + 0.75, -5.8); villa.add(table);
  kit.box(villa, [0.12, 0.72, 0.12], 0x9a9ea4, [-6.2, FL, -5.8]);
  // lounge furniture near the onyx wall
  const furn = new THREE.Group(); villa.add(furn);
  kit.box(furn, [3.6, 0.03, 2.6], 0xf3efe6, [2, FL, -2.0]);
  for (const [x, z, r] of [[0.8, -1.0, 0.3], [3.2, -1.0, -0.3], [2.0, -3.0, 0]]) { const c = new THREE.Group(); c.position.set(x, FL, z); c.rotation.y = r; furn.add(c); kit.box(c, [0.75, 0.38, 0.75], 0xd8c7a0, [0, 0, 0]); kit.box(c, [0.75, 0.6, 0.12], 0xd8c7a0, [0, 0.38, -0.34]); }
  kit.box(furn, [0.9, 0.42, 0.9], 0xe9eef2, [2.0, FL, -2.0]);
  kit.box(furn, [2.2, 0.75, 1.0], 0x2e2e2e, [-3.2, FL, -8.6]);           // piano-ish dark sideboard
  // onyx wall (free-standing, rises in S15)
  const onyxTex = onyxTexture(); onyxTex.repeat.set(1, 1);
  const onyxMat = new THREE.MeshStandardMaterial({ map: onyxTex, roughness: 0.25, emissive: 0xff8a3a, emissiveMap: onyxTex, emissiveIntensity: 0 });
  const OX0 = -1.2, OX1 = 5.2, OZ = -4.4;
  const onyx = kit.box(villa, [OX1 - OX0, CE - FL - 0.02, 0.16], 0, [(OX0 + OX1) / 2, FL, OZ], { material: onyxMat });
  const glowLight = new THREE.PointLight(0xffa25a, 0, 12, 1.4); glowLight.position.set(2, FL + 1.8, OZ + 1.6); villa.add(glowLight);
  // glass wall along z = LZ1: six panes, #1 and #4 sink
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcfe6f2, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.26, depthWrite: false });
  const frameMat = kit.mat(0xd9dde0, { unique: true, metalness: 0.5, roughness: 0.3 });
  const PW = (LX1 - LX0) / 6, PH = CE - FL;
  const panes = [];
  for (let k = 0; k < 6; k++) {
    const g = new THREE.Group(); g.position.set(LX0 + (k + 0.5) * PW, FL, LZ1); villa.add(g);
    const gl = new THREE.Mesh(new THREE.BoxGeometry(PW - 0.08, PH, 0.04).translate(0, PH / 2, 0), glassMat); g.add(gl);
    const rail = kit.box(g, [PW - 0.06, 0.1, 0.12], 0, [0, PH - 0.1, 0], { material: frameMat });
    kit.box(g, [PW - 0.06, 0.08, 0.12], 0, [0, 0, 0], { material: frameMat });
    panes.push({ g, gl, k, sinks: k === 1 || k === 4 });
  }
  for (let k = 0; k <= 6; k++) kit.box(villa, [0.08, PH, 0.14], 0, [LX0 + k * PW, FL, LZ1], { material: frameMat });
  kit.box(villa, [LX1 - LX0 + 0.2, 0.06, 0.4], 0x2a2c2e, [0, FL - 0.03, LZ1]);      // floor slot for the panes
  // terrace in front + low stone parapet with steps down to the garden
  const terr = new THREE.Group(); villa.add(terr);
  kit.box(terr, [LX1 - LX0 + 2.4, 0.4, 5], 0xe2dccd, [0, FL - 0.38, LZ1 + 2.5]);
  const parapet = kit.box(terr, [10, 0.55, 0.5], 0xd8d0bd, [-4, FL, LZ1 + 5.0]);
  kit.box(terr, [4.6, 0.55, 0.5], 0xd8d0bd, [6.9, FL, LZ1 + 5.0]);
  for (let k = 0; k < 4; k++) kit.box(terr, [3.4, 0.3, 0.6], 0xd8d0bd, [2.9, FL - 0.3 - k * 0.3, LZ1 + 5.3 + k * 0.6]);
  // winter garden (east side, x 10..12.4): double glass, plants, pond
  const wg = new THREE.Group(); villa.add(wg);
  for (const x of [LX1, WGX]) for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.04, PH, (LZ1 - LZ0) / 4 - 0.06).translate(0, PH / 2, 0), glassMat); m.position.set(x, FL, LZ0 + (k + 0.5) * (LZ1 - LZ0) / 4); wg.add(m); }
  for (let k = 0; k <= 4; k++) kit.box(wg, [0.1, PH, 0.1], 0, [WGX, FL, LZ0 + k * (LZ1 - LZ0) / 4], { material: frameMat });
  const wgFront = new THREE.Mesh(new THREE.BoxGeometry(WGX - LX1, PH, 0.04).translate(0, PH / 2, 0), glassMat); wgFront.position.set((LX1 + WGX) / 2, FL, LZ1); wg.add(wgFront);
  const pond = kit.box(wg, [1.4, 0.06, 4], 0x4f9fc4, [(LX1 + WGX) / 2, FL + 0.02, -3]);
  const plantMat = kit.mat(0x3f9a45, { unique: true, flatShading: true }), plantMat2 = kit.mat(0x6cbf4f, { unique: true, flatShading: true });
  const plants = [];
  const rP = rng(77);
  for (let n = 0; n < 26; n++) {
    const z = LZ0 + 0.6 + rP() * (LZ1 - LZ0 - 1.2); if (Math.abs(z + 3) < 2.2 && n % 3) continue;
    const g = new THREE.Group(); g.position.set(LX1 + 0.4 + rP() * 1.6, FL, z); wg.add(g);
    kit.box(g, [0.45, 0.4, 0.45], 0xb5643c, [0, 0, 0]);
    const h = 0.8 + rP() * 1.8;
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35 + rP() * 0.3, 0), k % 2 ? plantMat : plantMat2); c.position.set((rP() - 0.5) * 0.4, 0.4 + h * (0.4 + k * 0.3), (rP() - 0.5) * 0.4); c.scale.y = 1.3; g.add(c); }
    plants.push(g);
  }
  // upper floor (entrance + bedrooms) on the street
  const upper = new THREE.Group(); villa.add(upper);
  const UX0 = -12, UX1 = 6, UZ0 = -14, UZ1 = -3, UH = 3.0;
  kit.box(upper, [UX1 - UX0, 0.3, UZ1 - UZ0], 0, [(UX0 + UX1) / 2, ST - 0.3, (UZ0 + UZ1) / 2], { material: white });
  const uRoof = kit.box(upper, [UX1 - UX0 + 0.4, 0.35, UZ1 - UZ0 + 0.4], 0, [(UX0 + UX1) / 2, ST + UH, (UZ0 + UZ1) / 2], { material: white });
  const uNorth = new THREE.Group(); upper.add(uNorth);                   // street facade: solid + milk-glass entrance
  kit.box(uNorth, [UX1 - UX0 - 6, UH, 0.3], 0, [(UX0 + UX1) / 2 + 3, ST, UZ0 + 0.15], { material: cream });
  const milk = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, UH, 18, 1, true, -Math.PI / 2, Math.PI), kit.mat(0xf2f4f2, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.12, roughness: 0.4 }));
  milk.material.side = THREE.DoubleSide; milk.position.set(UX0 + 3, ST + UH / 2, UZ0 + 1.6); upper.add(milk);
  kit.box(uNorth, [0.9, 2.2, 0.08], 0x3a3a3a, [UX0 + 0.8, ST, UZ0 + 0.1]);
  const uWest = kit.box(upper, [0.3, UH, UZ1 - UZ0], 0, [UX0 + 0.15, ST, (UZ0 + UZ1) / 2], { material: cream });
  kit.box(upper, [0.3, UH, UZ1 - UZ0], 0, [UX1 - 0.15, ST, (UZ0 + UZ1) / 2], { material: cream });
  for (let k = 0; k < 6; k++) { const x = UX0 + 1.5 + k * 2.75; kit.box(upper, [2.1, UH - 1.0, 0.2], 0x9ec1d6, [x, ST + 0.5, UZ1 - 0.1]); kit.box(upper, [0.65, UH, 0.3], 0, [x + 1.37, ST, UZ1 - 0.15], { material: cream }); }
  kit.box(upper, [0.6, UH, 0.3], 0, [UX0 + 0.3, ST, UZ1 - 0.15], { material: cream });
  // garage on the street to the east
  kit.box(upper, [7, UH, 6], 0, [UX1 + 4.5, ST, -11.5], { material: cream }); kit.box(upper, [5, 2.4, 0.1], 0x8f959a, [UX1 + 4.5, ST, -14.52]);
  // bedrooms: beds + partitions inside the upper floor
  for (const x of [-9, -3.5, 2]) { kit.box(upper, [1.8, 0.5, 2.2], 0xf6f3ec, [x, ST, -6.2]); kit.box(upper, [1.8, 0.3, 0.6], 0xb9c9d6, [x, ST + 0.5, -7.0]); kit.box(upper, [0.15, UH, 5], 0, [x + 2.3, ST, -8.5], { material: cream }); }
  // stairs from the upper floor down to the living floor (x = -8.6, z -9.6 -> -6)
  const stair = new THREE.Group(); villa.add(stair);
  const NST = 12;
  for (let k = 0; k < NST; k++) kit.box(stair, [1.4, 0.12, 0.34], 0xd8d0bd, [-8.6, ST - 0.12 - (k + 1) * (ST - FL) / NST, -9.6 + k * 0.32]);
  // upper terrace parapet over the living room
  kit.box(upper, [LX1 - LX0 - 4, 1.0, 0.2], 0, [0, ST, LZ1 - 0.2], { material: white });
  // interior partitions that glide around in S4
  const parts = [0, 1, 2].map(n => kit.box(villa, [3.2, CE - FL - 0.1, 0.14], 0, [0, FL, 0], { material: n === 1 ? wood : cream }));

  // ---------------- basement machine room (under the living floor) ----------------
  const base = new THREE.Group(); scene.add(base);
  const BY0 = 2.0, BY1 = FL - 0.4;
  const bwall = kit.mat(0xcfc8ba, { unique: true });
  const noShadow = m => { m.castShadow = false; return m; };
  noShadow(kit.box(base, [16, 0.2, 13], 0x9a948a, [4, BY0 - 0.2, -3]));
  noShadow(kit.box(base, [16, BY1 - BY0, 0.3], 0, [4, BY0, -9.5], { material: bwall }));
  for (const x of [-4, 12]) noShadow(kit.box(base, [0.3, BY1 - BY0, 13], 0, [x, BY0, -3], { material: bwall }));
  // fan housing + spinning blades
  const fan = new THREE.Group(); fan.position.set(0.5, BY0 + 1.6, -6.4); base.add(fan);
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.6, 20, 1, true), kit.mat(0x5f7d8f, { unique: true })); housing.material.side = THREE.DoubleSide; housing.rotation.x = Math.PI / 2; fan.add(housing);
  const blades = new THREE.Group(); fan.add(blades);
  for (let k = 0; k < 5; k++) { const b = kit.box(blades, [0.25, 1.0, 0.05], 0xd7dde2, [0, 0, 0], { center: true }); b.position.set(Math.cos(k * 1.257) * 0.5, Math.sin(k * 1.257) * 0.5, 0); b.rotation.z = k * 1.257 + Math.PI / 2; b.rotation.y = 0.5; }
  kit.box(fan, [0.4, 0.4, 0.4], 0x333333, [0, 0, 0], { center: true });
  kit.box(base, [1.0, 1.0, 1.0], 0x4c5a64, [0.5, BY0, -6.4]);
  // shower chamber: stone bed + spray pipe
  const chamberMat = new THREE.MeshStandardMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.22, depthWrite: false });
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.8, 2.4).translate(0, 1.4, 0), chamberMat); chamber.position.set(4.8, BY0, -6.6); base.add(chamber);
  kit.box(base, [4.3, 0.12, 2.5], 0x6d767c, [4.8, BY0 + 2.8, -6.6]);
  const rS = rng(51);
  for (let n = 0; n < 60; n++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18 + rS() * 0.14, 0), kit.mat([0x8d8a84, 0x77746e, 0xa19d95][n % 3])); s.position.set(4.8 + (rS() - 0.5) * 3.8, BY0 + 0.15 + rS() * 0.35, -6.6 + (rS() - 0.5) * 2.1); s.rotation.set(rS() * 3, rS() * 3, 0); base.add(s); }
  const pipe = kit.rod(base, [2.9, BY0 + 2.5, -6.6], [6.7, BY0 + 2.5, -6.6], 0.08, 0x8a9399);
  const drops = puffs(base, 150, 0x7fc4ea, { geo: new THREE.BoxGeometry(0.04, 0.16, 0.04), emissive: 0x3aa0e0, ei: 0.4 });
  // duct up into the living floor + heater box
  kit.box(base, [1.6, 1.4, 1.2], 0xb04a32, [8.6, BY0, -6.4]);
  kit.box(base, [1.0, BY1 - BY0 - 1.4, 1.0], 0x8e959c, [8.6, BY0 + 1.4, -6.4]);
  kit.rod(base, [1.6, BY0 + 1.6, -6.4], [2.7, BY0 + 1.6, -6.4], 0.35, 0x8e959c);
  kit.rod(base, [6.9, BY0 + 1.6, -6.6], [7.8, BY0 + 1.6, -6.4], 0.35, 0x8e959c);
  const airWarm = puffs(base, 40, 0xff7a4a, { emissive: 0xff5a2a, ei: 0.6, geo: new THREE.IcosahedronGeometry(0.14, 0) });
  const airCool = puffs(base, 40, 0x6cc0ff, { emissive: 0x2a8aff, ei: 0.6, geo: new THREE.IcosahedronGeometry(0.14, 0) });
  const gauge = []; for (let k = 0; k < 3; k++) { const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 16), kit.mat(0xf6f4ee)); d.rotation.x = Math.PI / 2; d.position.set(-2.4 + k * 0.7, BY0 + 1.7, -9.3); base.add(d); const nd = kit.box(base, [0.03, 0.18, 0.02], 0xc0392b, [-2.4 + k * 0.7, BY0 + 1.7, -9.25], { center: true }); gauge.push(nd); }
  const lamp = new THREE.PointLight(0xfff0d8, 0, 16, 1.2); lamp.position.set(4, BY1 - 0.6, -2); base.add(lamp);
  // engineer in the machine room
  const eng = villager(kit, base, [-1.0, BY0, -4.6], 0x3a5f8a, 3);

  // ---------------- people ----------------
  const guests = [0, 1, 2, 3, 4].map(n => villager(kit, villa, [0, FL, 0], [0xe0d6c4, 0x8a3b30, 0x2f4f6b, 0xc49a3a, 0x445c3c][n], n * 1.7, { skirt: n % 2 === 1 }));
  const visitor = villager(kit, scene, [0, ST, 0], 0x7a2f3a, 5, { hat: true });

  // ---------------- Gus ----------------
  const GS = 0.55;
  const gus = kit.pigeon(scene, GS); gus.visible = false;
  const gusHead = new THREE.Vector3();

  // ---------------- particles: snow, fish, heat puffs, light rays ----------------
  const snow = particleCloud(scene, 520, [0xffffff, 0xf2f6fa], 3, new THREE.BoxGeometry(0.06, 0.06, 0.06));
  const fishes = [0, 1, 2, 3, 4].map(n => { const g = new THREE.Group(); scene.add(g); const b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), kit.mat(0xff8a2b)); b.scale.set(1.6, 1, 0.6); g.add(b); const tl = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 4), kit.mat(0xff6a1a)); tl.rotation.z = Math.PI / 2; tl.position.x = -0.42; g.add(tl); g.visible = false; return g; });
  const bubbles = puffs(scene, 30, 0xdff3ff, { geo: new THREE.SphereGeometry(0.06, 8, 6), emissive: 0xffffff, ei: 0.3 });
  const heat = puffs(scene, 70, 0xff6a3a, { emissive: 0xff4a1a, ei: 0.7, geo: new THREE.IcosahedronGeometry(0.22, 0) });
  const rayMat = new THREE.MeshBasicMaterial({ color: 0xffc27a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const rays = [0, 1, 2, 3].map(n => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 9), rayMat); m.position.set(0.2 + n * 1.6, FL + 2.0, OZ + 4.2); m.rotation.set(-1.15, 0, 0.12); villa.add(m); return m; });
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe08a, fog: false })); sunDisc.position.set(60, 60, 260); scene.add(sunDisc); sunDisc.visible = false;

  // ---------------- labels: world-anchored ----------------
  const LSTREET = kit.label(scene, 'STREET', [0, 15.5, -20], 2.0);
  const LGARDEN = kit.label(scene, 'GARDEN', [15, FL + 0.45, 5], 0.8);
  const LONE = kit.label(scene, '1 STOREY', [-3, ST + 5.4, -14], 1.4);
  const LBED = kit.label(scene, 'BEDROOMS', [-4, ST + 4.4, -8], 0.9);
  const LLIV = kit.label(scene, 'LIVING FLOOR', [-3, FL + 3.1, -4], 0.75);
  const bGus = kit.bubble(scene, 'Going down!', [0, 0, 0], 0.34);
  const bNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.26);
  const worldLabels = [LSTREET, LGARDEN, LONE, LBED, LLIV, bGus, bNext];
  worldLabels.forEach(o => (o.visible = false));
  // camera-locked HUD labels (always in frame, out of the caption band): {s, a, b, ox, oy}
  const hud = [];
  const H = (text, a, b, ox, oy, h = 0.62) => { const s = kit.label(scene, text, [0, 0, 0], h); s.visible = false; hud.push({ s, a, b, ox, oy }); return s; };
  H('STEEP HILLSIDE', wHill - 0.3, T0(1), 0, 0.66, 0.7);
  H('SNOWY WINTERS', wSnowy, T0(1), 0, -0.62, 0.62);
  H('THICK WALLS', wThick, T0(2), 0, 0.66);
  H('NO VIEW', wShrinks, T0(3), 0, 0.64, 0.8);
  H('STEEL FRAME', wSteel, wCross, 0, 0.66);
  H('CROSS-SHAPED', wCross, T0(4), 0, 0.68, 0.62);
  H('CHROME', wChrome, T0(4), 0, -0.64, 0.62);
  H('NO LOAD-BEARING WALLS', wNoWall, T0(5), 0, 0.66, 0.5);
  H('GARDEN DOWN HERE', wGarden5, T0(6) + 0.6, 0, -0.62, 0.55);
  H('GLASS WALL', wGlass8, T0(9), 0, 0.66);
  H('FISH TANK?', wFish - 0.1, T0(10), 0, -0.62, 0.62);
  H('2 PANES SINK', wTwo, T0(11), 0, 0.66);
  H('HEAT LEAKS', wLeaks, wSummer, 0, 0.66);
  H('TOO HOT', wSummer, T0(13), 0, 0.66, 0.7);
  H('HEATS', wHeats, wCools, 0, 0.68);
  H('COOLS', wCools, wHumid, 0, 0.68);
  H('HUMIDIFIES', wHumid, wSpray, 0, 0.68);
  H('WATER + STONES', wSpray, T0(14), 0, 0.68);
  H('WINTER GARDEN', wWinterG, T0(15), 0, 0.66);
  H('ONYX WALL', wOnyx, T0(16), 0, 0.66);
  H('WORLD HERITAGE SITE', wWorld - 0.1, T0(18), 0, 0.66, 0.55);
  H('VILLA TUGENDHAT', T0(18) + 0.4, T0(19), 0, 0.68, 0.9);
  H('Brno, Czech Republic', T0(18) + 0.9, T0(19), 0, -0.62, 0.5);

  // ---------------- helpers for timing ----------------
  const shot = { si: 0 };
  const snowK = t => {
    const si = sidx(t);
    if (si <= 2) return 1;
    if (si === 12) return t < wSummer - 0.1 ? 1 : 0;
    if (si === 14) return 1;
    return 0;
  };
  // pane drop amount 0..1 for each pane
  const paneDrop = (p, t) => {
    if (!p.sinks) return 0;
    const si = sidx(t);
    if (si === 10) return prog(t, wSink - 0.3 + (p.k === 4 ? 0.25 : 0), 1.6, ease.inOut);
    if (si === 11 && p.k === 4) return prog(t, T0(11) + 0.35, wBow - 0.5 - T0(11) - 0.35, ease.inOut);
    if (si === 11 && p.k === 1) return 1;
    if (si >= 18) return p.k === 1 ? 1 : 0;
    return 0;
  };
  // pane rise in S8
  const paneRise = (p, t) => (sidx(t) < 8 ? 0 : sidx(t) > 8 ? 1 : prog(t, T0(8) + 0.2 + p.k * 0.18, 0.7, ease.out));

  // ---------------- timeline ----------------
  const curSi = { v: 0 };
  on(t => {
    const si = sidx(t); curSi.v = si;
    setGolden(si >= 16 ? prog(t, T0(16) + 0.2, 1.6) : 0);
    sun.target.position.set(0, 0, 0);
    const sk = snowK(t);
    groundMat.color.copy(GREEN).lerp(SNOW, sk); tuftMat.color.set(0x7fb85f).lerp(SNOW, sk); flowerMat.color.set(si >= 16 ? 0xf7d36a : 0xf6f1e4).lerp(SNOW, sk);
    crownMat.color.set(0x6fa955).lerp(SNOW, sk * 0.85); crownMat2.color.set(0x5e9a4a).lerp(SNOW, sk * 0.85); pineMat.color.set(0x3f6e4a).lerp(SNOW, sk * 0.55);
    if (si >= 16) { crownMat.color.set(0x6fa955); }
    trees.forEach(g => { if (g.userData.phase != null) { g.rotation.z = Math.sin(t * 1.3 + g.userData.phase) * 0.03; } });

    // naive house: S1 pop + cladding, S2 interior, sinks at S3
    const naiveOn = si >= 1 && t < wSteel + 0.6;
    naive.visible = naiveOn;
    if (naiveOn) {
      naive.scale.set(1, Math.max(0.001, si === 1 ? prog(t, T0(1) + 0.1, 0.6, ease.back) : 1), 1);
      naive.position.y = si >= 3 ? -7 * prog(t, wTwist, wSteel + 0.5 - wTwist, ease.in) : 0;
      clads.forEach((c, n) => { const k = prog(t, wThick - 0.1 + n * 0.18, 0.5, ease.out); c.m.visible = k > 0.01; const d = (1 - k) * 8; if (c.ax === 'z') c.m.position.set(0, NY0, c.z - d); else c.m.position.set(c.x + Math.sign(c.x) * d, NY0, c.z); });
      chimney.scale.y = 1;
      candle.material.emissiveIntensity = 1.6 + 0.8 * Math.abs(Math.sin(t * 9));
      caveLight.intensity = si === 2 ? 6 + Math.sin(t * 11) * 1.2 : 0;
      fam.forEach((v, n) => { v.userData.body.position.y = -0.62 + Math.abs(Math.sin(t * 2 + n)) * 0.03; v.userData.head.rotation.y = Math.sin(t * 1.5 + n) * 0.4; });
    } else caveLight.intensity = 0;

    // villa visibility
    const frameOn = t >= wSteel - 0.1;
    villa.visible = frameOn;
    const cg = t >= T0(4) ? 1 : prog(t, wSteel - 0.1, 1.1, ease.out);
    cols.forEach((g, n) => { g.scale.y = Math.max(0.001, clamp(cg * 1.6 - (n % 4) * 0.15)); });
    ceilG.position.y = t >= T0(4) ? 0 : 9 * (1 - prog(t, wRoof, 0.8, ease.out)); ceilG.visible = t >= wRoof;
    const upOn = si >= 7 || (si === 6 && t >= wSteps - 0.2);
    const uk = si >= 7 ? 1 : prog(t, wSteps - 0.2, 1.0, ease.out);
    upper.visible = upOn; upper.position.y = 7 * (1 - uk);
    stair.visible = upOn; service.visible = upOn;
    backWall.visible = westWall.visible = si >= 5;
    if (si === 7) { westWall.visible = false; uWest.visible = false; } else uWest.visible = true;
    const fitted = si >= 8;
    furn.visible = fitted; curve.visible = table.visible = fitted;
    wg.visible = si >= 8; terr.visible = si >= 6;
    plants.forEach((g, n) => { g.rotation.z = Math.sin(t * 1.6 + n) * 0.04; });
    pond.material.color.setHSL(0.55, 0.45, 0.52 + Math.sin(t * 3) * 0.03);
    // partitions glide (S4)
    parts.forEach((m, n) => {
      m.visible = si === 4;
      if (!m.visible) return;
      const u = t - T0(4);
      const vanish = prog(t, wAny + 0.3 + n * 0.12, 0.45, ease.in);
      const paths = [[[-6, -2.6], [-1, -2.6], [-1, 0.6], [4, 0.6]], [[5, -3.2], [0, -3.2], [0, -1.5], [-5, -1.5]], [[-3, -7.5], [3, -7.5], [6, -2.6], [8, -2.6]]];
      const [x, z] = along(paths[n].map(p => [p[0], 0, p[1]]), clamp(u / 3.2)).filter((_, i) => i !== 1);
      m.position.set(x, FL - (CE - FL) * vanish, z); m.rotation.y = (n === 1 ? Math.PI / 2 : 0) + Math.sin(u * 1.4 + n) * 0.6;
    });
    // panes
    panes.forEach(p => {
      const r = paneRise(p, t), d = paneDrop(p, t);
      p.g.visible = r > 0.001; p.g.scale.y = Math.max(0.001, r); p.g.position.y = FL - d * (PH + 0.1);
    });
    // onyx rises in S15, glows in S16+
    const ok = si < 15 ? 0 : si > 15 ? 1 : prog(t, wSplit + 0.1, 1.4, ease.out);
    onyx.visible = ok > 0.001; onyx.scale.y = Math.max(0.001, ok);
    const glow = si === 16 ? prog(t, wSun16, 1.6, ease.inOut) : si > 16 ? 0.7 : 0;
    onyxMat.emissiveIntensity = glow * (0.85 + 0.1 * Math.sin(t * 3));
    glowLight.intensity = glow * 14;
    rayMat.opacity = si === 16 ? glow * 0.22 : 0; rays.forEach((m, n) => (m.visible = si === 16));
    rays.forEach((m, n) => { m.position.x = 0.2 + n * 1.6 + Math.sin(t * 0.8 + n) * 0.2; });

    // guests
    guests.forEach((v, n) => {
      let vis = false, x = 0, z = 0, ry = 0, walk = false;
      if (si === 8 || si === 9) { vis = n < 4; const tgt = [-6, -1.5, 3.2, 7][n]; const k = si === 9 ? prog(t, T0(9) + n * 0.15, 1.6, ease.inOut) : 0; x = tgt + Math.sin(t * 0.5 + n) * 0.6 * (1 - k); z = lerp([-4, -6.8, -2.5, -7][n], LZ1 - 0.45, k); ry = -Math.PI / 2; walk = si === 9 && k > 0.02 && k < 0.98; if (si === 8) { x = tgt + Math.sin(t * 0.6 + n) * 1.3; ry = Math.cos(t * 0.6 + n) > 0 ? 0 : Math.PI; walk = true; } }
      else if (si === 10) { vis = n < 5; const k = prog(t, wSink + 0.6 + n * 0.25, 2.0, ease.inOut); const gx = n < 2 ? -5 : 5; x = lerp([-6, -4, 4, 6, 5.2][n], gx + (n % 2 ? 0.7 : -0.7), k); z = lerp(-1.5 - n * 0.4, LZ1 + 2.2 + (n % 3) * 0.6, k); ry = -Math.PI / 2; walk = k > 0.02 && k < 0.98; }
      else if (si === 11) { vis = n < 3; x = [-5.5, -4.2, -7.6][n]; z = LZ1 + 2.2 + n * 0.5; ry = n === 2 ? Math.PI : -Math.PI / 2 + 0.6; }
      else if (si === 15 || si === 16) { vis = n < 1; x = [-0.4, 1.8][n]; z = -3.2; ry = -Math.PI / 2; if (si === 16) ry = Math.PI / 2; }
      else if (si === 19) { vis = n < 3; x = [-7, -4.5, 5][n] + Math.sin(t * 0.7 + n) * 1.5; z = [-2, -6, -1.5][n]; ry = Math.cos(t * 0.7 + n) > 0 ? 0 : Math.PI; walk = true; }
      else if (si === 17 || si === 18) { vis = n < 3; x = [-4, -2.6, 6][n] + Math.sin(t * 0.4 + n); z = LZ1 + 2.4 + n * 0.4; ry = Math.cos(t * 0.4 + n) > 0 ? 0 : Math.PI; walk = true; }
      v.visible = vis && villa.visible; if (!v.visible) return;
      v.position.set(x, FL, z); v.rotation.y = ry; v.userData.walk(t, walk);
    });
    // visitor (S7): street -> door -> bedrooms -> stairs -> living floor
    visitor.visible = si === 7;
    if (si === 7) {
      const k = clamp((t - T0(7)) / (T1(7) - T0(7) + 0.1));
      const P = [[-8.6, ST + 0.1, -19], [-8.6, ST + 0.1, -12.8], [-6.5, ST + 0.1, -11.6], [-8.6, ST + 0.1, -10.0], [-8.6, FL + 0.1, -6.0], [-6.5, FL + 0.1, -3.0]];
      const p = along(P, ease.inOut(k)), p2 = along(P, ease.inOut(clamp(k + 0.02)));
      visitor.position.set(...p); visitor.rotation.y = Math.atan2(-(p2[2] - p[2]), p2[0] - p[0] || 1e-4); visitor.userData.walk(t, true);
    }
    // fish tank joke (S9)
    fishes.forEach((g, n) => {
      g.visible = si === 9 && t > wFish - 0.6; if (!g.visible) return;
      const u = t - wFish + 0.6, dirn = n % 2 ? -1 : 1;
      g.position.set(dirn * (-12 + u * (2.4 + n * 0.5)) + n * 1.3, FL + 1.0 + n * 0.45 + Math.sin(t * 3 + n) * 0.15, LZ1 + 0.6 + (n % 3) * 0.35); g.rotation.y = dirn > 0 ? 0 : Math.PI; g.rotation.z = Math.sin(t * 9 + n) * 0.15;
    });
    bubbles.visible = si === 9;
    if (si === 9) bubbles.userData.update(t, (i, tt) => { const ph = (tt * 0.5 + i * 0.137) % 1; return [-8 + (i * 1.7) % 16, FL + 0.2 + ph * 3, LZ1 + 0.5 + (i % 3) * 0.3, 0.6 + ph]; });
    // heat leaking (S12)
    heat.visible = si === 12;
    if (si === 12) heat.userData.update(t, (i, tt) => {
      const summer = tt >= wSummer;
      const ph = (tt * 0.55 + i * 0.0731) % 1, x = -9 + (i * 2.31) % 18, y = FL + 0.4 + (i * 0.77) % 2.6;
      if (!summer) return [x + Math.sin(tt * 3 + i) * 0.2, y + ph * 1.2, LZ1 + 0.2 + ph * 5, 0.9 * (1 - ph) + 0.2];
      return [x, y + Math.sin(tt * 4 + i) * 0.3, LZ1 - 0.6 - ph * 4.5, 1.1 * Math.sin(ph * Math.PI)];
    });
    sunDisc.visible = si === 12 && t >= wSummer;
    // basement machinery (S13)
    base.visible = si === 13;
    lamp.intensity = si === 13 ? 30 : 0;
    if (si === 13) {
      blades.rotation.z = -t * 14;
      gauge.forEach((g, n) => (g.rotation.z = Math.sin(t * 2.3 + n * 2) * 0.9));
      const spray = t >= wHeats - 0.3;
      drops.userData.update(t, (i, tt) => { if (!spray) return null; const ph = (tt * 1.6 + i * 0.111) % 1; return [3.0 + (i % 25) * 0.15, BY0 + 2.45 - ph * 2.0, -6.6 + ((i * 7) % 5 - 2) * 0.2, 1]; });
      airWarm.userData.update(t, (i, tt) => { if (tt < wHeats - 0.2) return null; const ph = (tt * 0.45 + i / 40) % 1; return [...along([[1.6, BY0 + 1.6, -6.4], [2.8, BY0 + 1.6, -6.4], [7.8, BY0 + 1.6, -6.4], [8.6, BY0 + 1.8, -6.4], [8.6, BY1 + 0.6, -6.4]], ph).map((v, k) => v + (k === 2 ? Math.sin(i) * 0.25 : 0)), 1 - ph * 0.4]; });
      airCool.userData.update(t, (i, tt) => { if (tt < wCools - 0.2) return null; const ph = (tt * 0.45 + i / 40 + 0.5) % 1; return [...along([[1.6, BY0 + 1.3, -6.2], [7.8, BY0 + 1.3, -6.2], [8.9, BY0 + 1.8, -6.0], [8.9, BY1 + 0.6, -6.0]], ph).map((v, k) => v + (k === 2 ? Math.cos(i) * 0.25 : 0)), 1 - ph * 0.4]; });
      eng.position.x = -1.0 + Math.sin(t * 0.7) * 1.2; eng.rotation.y = Math.cos(t * 0.7) > 0 ? 0 : Math.PI; eng.userData.walk(t, true);
    }

    // ---------------- Gus ----------------
    gus.visible = false; gus.rotation.set(0, 0, 0);
    const p4 = panes[4];
    if (si === 11) {
      gus.visible = true;
      const land = wGusLands + 0.55;
      const topY = p4.g.position.y + PH * p4.g.scale.y;
      const px = p4.g.position.x;
      if (t < land) {
        const k = prog(t, T0(11) - 0.05, land - T0(11) + 0.05, ease.out);
        gus.position.set(px + lerp(4.5, 0, k), lerp(10.5, topY, k) + Math.sin(k * Math.PI) * 0.6, LZ1 + lerp(5, 0, k));
        gus.rotation.y = lerp(-2.2, -Math.PI / 2 + 0.5, k); gus.userData.flap(t, true);
      } else if (t < wBow - 0.45) {
        gus.position.set(px + 0.1, topY, LZ1);
        gus.rotation.y = -Math.PI / 2 + 0.5 + Math.sin(t * 2) * 0.08; gus.rotation.z = Math.sin(t * 5) * 0.05;
        gus.userData.flap(t, false);
        gus.children.forEach(() => {});
      } else {
        const k = prog(t, wBow - 0.45, 0.4, ease.out);
        gus.position.set(px + 0.1 + k * 0.3, FL + Math.sin(k * Math.PI) * 0.45, LZ1 + k * 1.1);
        gus.rotation.y = -Math.PI / 2 + 0.5;
        const bow = prog(t, wBow - 0.05, 0.35, ease.out) * (1 - prog(t, wBow + 0.8, 0.35, ease.inOut));
        gus.rotation.z = -0.55 * bow; gus.userData.flap(t, k < 0.95);
      }
    } else if (si === 19) {
      gus.visible = true;
      const k = prog(t, T0(19) - 0.1, 0.45, ease.out);
      gus.position.set(GT[0] + lerp(-0.4, 0, k), GT[1], GT[2] + lerp(-0.2, 0, k));
      gus.rotation.y = -Math.PI / 2 + 1.2 + Math.sin(t * 2.2) * 0.03;
      gus.userData.flap(t, k < 0.97);
      if (k >= 0.97) gus.position.y = GT[1] + Math.abs(Math.sin(t * 3.2)) * 0.012;
    }
    gus.updateMatrixWorld(); gusHead.set(0.7, 1.25, 0).applyMatrix4(gus.matrixWorld);
    kit.popScale(bGus, si === 11 && t >= wRides && t < wBow - 0.2 ? popK(t, wRides, 0.3) : 0);
    bGus.position.copy(gusHead).add(new THREE.Vector3(0.12, 0.3, 0.25));
    kit.popScale(bNext, si === 19 && t >= T0(19) + 0.35 ? popK(t, T0(19) + 0.35, 0.3) : 0);

    // world labels
    const wl = (o, a, b) => kit.popScale(o, t >= a && t < b ? popK(t, a, 0.3) : 0);
    wl(LSTREET, wStreet5, T0(6) + 0.6); kit.popScale(LGARDEN, 0); wl(LONE, wOne, T0(7));
    wl(LBED, wBed, wStairs + 0.3); wl(LLIV, wLiving, T0(8));
  });
  // Gus final perch: on the terrace parapet, in front of the glass wall
  const GT = [-1.6, FL + 0.55, LZ1 + 5.0];

  // ---------------- camera ----------------
  const _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const dir = withFollow(new Director(camera, { push: 0.1, drift: 0.12 }), (t, cam) => {
    hud.forEach(e => { const k = t >= e.a && t < e.b ? popK(t, e.a, 0.3) : 0; kit.popScale(e.s, k); if (k > 0) hudPlace(e.s, cam, e.ox, e.oy); });
    const si = curSi.v, sk = snowK(t);
    snow.visible = sk > 0.5 && si !== 2;
    if (snow.visible) { const c = new THREE.Vector3(); cam.getWorldDirection(c); c.multiplyScalar(si === 0 ? 4 : 7).add(cam.position); snow.userData.update(t, c, si === 0 ? 9 : 15, si === 0 ? 0.9 : 1.1, si === 0 ? [0.3, -1.4, -6] : [0.5, -1.3, 0.2], 0.5); }
    if (si === 19) {
      _r.setFromMatrixColumn(cam.matrixWorld, 0); _u.setFromMatrixColumn(cam.matrixWorld, 1);
      bNext.position.copy(gus.position).addScaledVector(_r, 0.5).addScaledVector(_u, 0.36);
      if (DEBUG_GUS) {
        const hd = new THREE.Vector3(0.68, 1.47, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bc = new THREE.Vector3(0, 0.6, 0).applyMatrix4(gus.matrixWorld).project(cam);
        const bodyPts = [[-1.05, 0.62, 0], [1.1, 1.17, 0], [0, 0.6, 0.46], [0, 0.6, -0.46], [0.68, 1.47, 0]].map(q => new THREE.Vector3(...q).applyMatrix4(gus.matrixWorld).project(cam)); const xs2 = bodyPts.map(p => p.x);
        bNext.updateMatrixWorld(); const bn = bNext.position.clone().project(cam);
        console.error(`[gus] t=${t.toFixed(2)} width=${((Math.max(...xs2) - Math.min(...xs2)) / 2 * 100).toFixed(1)}% bodyY=${((1 - bc.y) / 2 * 100).toFixed(1)}% headTopY=${((1 - hd.y) / 2 * 100).toFixed(1)}% bubbleBaseY=${((1 - bn.y) / 2 * 100).toFixed(1)}%`);
      }
    }
  });
  // S0 hook: fast low run up the snowy hillside lane between trees
  dir.follow(0, (t, u) => {
    const z = lerp(112, 12, ease.linear(clamp(t / T0(1)))) , yaw = Math.sin(t * 1.5) * 0.16;
    const y = hz(z) + 1.25 + Math.sin(t * 3.3) * 0.12;
    return { pos: [HX + Math.sin(t * 1.1) * 0.5, y, z], look: [HX + Math.sin(yaw) * 8, hz(z - 8) + 1.6, z - 8] };
  });
  // S1 naive stone house pops up: orbit in
  dir.follow(T0(1), (t, u) => { const a = lerp(0.95, 0.25, u), R = lerp(23, 16, u); return { pos: [Math.sin(a) * R, FL + lerp(4.5, 3.2, u), -3 + Math.cos(a) * R], look: [0, FL + 2.6, -3] }; });
  // S2 inside the cave: toward the tiny windows
  dir.follow(T0(2), (t, u) => ({ pos: seg([3.6, FL + 2.3, -6.8], [2.2, FL + 2.0, -0.9], u), look: seg([-1.0, FL + 1.3, 2], [0, FL + 1.7, 2], u) }));
  // S3 stone house drops, chrome columns grow, then close on one column
  dir.follow(T0(3), (t, u) => {
    const k = ease.inOut(clamp((t - wCross + 0.4) / 1.4));
    return { pos: seg(seg([16, FL + 5.5, 19], [11, FL + 4, 13], u), [4.0, FL + 1.9, 1.6], k), look: seg([0, FL + 1.8, -2.5], [2.5, FL + 1.7, 0], k) };
  });
  // S4 low glide between the columns while partitions wander
  dir.follow(T0(4), (t, u) => { const x = lerp(-8, 5, u); return { pos: [x, FL + 2.3, 10.5], look: [x + 2, FL + 1.1, -3] }; });
  // S5-S6 side section of the slope, then up to the street view (one storey)
  dir.follow(T0(5), (t, u) => {
    const k = ease.inOut(clamp((t - wSteps - 0.9) / 1.6));
    const v = clamp((t - T0(5)) / (T1(6) - T0(5))), v5 = clamp((t - T0(5)) / (T0(6) - T0(5)));
    const zc = lerp(30, 3, v5 * 0.85 + v * 0.15), p1 = [lerp(32, 19, v5 * 0.85 + v * 0.15), hz(zc) + 1.15 + v5 * 0.6, zc];
    return { pos: seg(p1, [10, ST + 1.7, -33 + clamp((t - wSteps) / 3) * 4], k), look: seg([0, 6.8, lerp(-4, -7, v)], [-2, ST + 1.4, -12], k) };
  });
  // S7 cutaway from the west: follow the visitor down the stairs
  dir.follow(T0(7), (t, u) => { const p = visitor.position; return { pos: [-26 + u * 3, lerp(ST + 2.4, FL + 2.6, u), p.z * 0.6 - 3], look: [p.x, p.y + 1.0, p.z * 0.8] }; });
  // S8-S9 inside: panes rise, the city beyond, people at the glass (fish swim by)
  dir.follow(T0(8), (t, u) => ({ pos: seg([-5.5, FL + 1.9, -7.8], [0.5, FL + 1.6, -1.6], u), look: seg([-2, FL + 0.2, 20], [1, FL + 0.6, 20], u) }));
  // S10 outside on the garden: two panes sink, people step out
  dir.follow(T0(10), (t, u) => ({ pos: seg([-13, FL + 1.6, 16], [-1, FL + 1.4, 10.5], u), look: seg([-1, FL + 1.6, 2], [0.5, FL + 1.5, 3], u) }));
  // S11 Gus rides the pane down: tracking alongside
  dir.follow(T0(11), (t, u) => {
    const gx = panes[4].g.position.x, gy = clamp(gus.position.y, FL, 9.5);
    const pos = [gx + lerp(2.2, 1.6, u), gy + 0.75, LZ1 + lerp(4.2, 3.4, u)];
    return { pos, look: [gx + 0.15, gy + 0.45, LZ1] };
  });
  // S12 heat leaks out in winter, then summer sun bakes the room
  dir.follow(T0(12), (t, u) => ({ pos: seg([13, FL + 2.0, 15], [5, FL + 2.4, 10.5], u), look: seg([0, FL + 1.8, 2], [-1, FL + 1.6, 2], u) }));
  // S13 basement machine room
  dir.follow(T0(13), (t, u) => ({ pos: seg([10.5, BY0 + 1.5, 0.5], [2.6, BY0 + 2.1, -2.6], u), look: seg([7.5, BY0 + 1.4, -6.5], [4.4, BY0 + 1.0, -6.6], u) }));
  // S14 winter garden from outside, snowing
  dir.follow(T0(14), (t, u) => ({ pos: seg([16.5, FL + 1.9, 7.5], [14.0, FL + 1.6, -7.5], u), look: seg([11.2, FL + 1.3, 1.0], [11.0, FL + 1.2, -9.0], u) }));
  // S15-S16 onyx wall rises, then glows in the low sun
  dir.follow(T0(15), (t, u) => { const k = clamp((t - T0(15)) / (T1(16) - T0(15))); return { pos: seg([-3.5, FL + 1.5, 2.2], [5.2, FL + 1.7, 0.4], k), look: seg([0.8, FL + 1.5, OZ], [2.6, FL + 1.6, OZ], k) }; });
  // S17 rising wide shot over house + city
  dir.follow(T0(17), (t, u) => ({ pos: seg([-10, hz(32) + 1.8, 32], [-30, FL + 20, 47], u), look: seg([0, FL + 2, -3], [0, FL, -3], u) }));
  // S18 golden hero orbit
  dir.follow(T0(18), (t, u) => { const a = lerp(0.95, 0.05, u), R = lerp(30, 23, u); return { pos: [Math.sin(a) * R, FL + lerp(5, 2.8, u), -3 + Math.cos(a) * R], look: [0, FL + 2.4, -3] }; });
  // S19 Gus on the parapet, camera gliding in alongside
  const gc = new THREE.Vector3(GT[0], GT[1] + 0.6 * GS, GT[2]);
  dir.follow(T0(19), (t, u) => {
    const a = lerp(0.85, 0.5, u), d = 2.7;
    const pos = [gc.x + Math.sin(a) * d, gc.y + 0.6, gc.z + Math.cos(a) * d];
    return { pos, look: aimAt(pos, [gc.x, gc.y, gc.z], -0.08, -0.58) };
  });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const wPunch = [wHill, wCave, wTwist, wChrome, wAny, wOne, wTwo, wBow, wLeaks, wSummer, wStones, wWinterG, wOnyx, wGlows, wWorld, T0(18) + 0.4].filter(x => x != null);
  dir.punch(wPunch.map(t => ({ t, amount: 5 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  hud.forEach(e => e.a < 1e8 && sfx.push({ t: e.a, type: 'pop' }));
  [wStreet5, wOne, wBed, wLiving, wRides, T0(19) + 0.35].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: wSteel + 0.4, type: 'thud' }, { t: wRoof + 0.7, type: 'thud' }, { t: wSteps + 0.8, type: 'thud' }, { t: wBow, type: 'ding' },
    { t: wTwist, type: 'ding' }, { t: wTwo, type: 'ding' }, { t: wGlows, type: 'ding' }, { t: T0(18) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
