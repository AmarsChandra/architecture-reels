// National Centre for the Performing Arts ("The Egg"), Beijing: scene + shot list. One block per script sentence.
import { withFollow, hipRoof, gateHall, bus, ellPoint, ellNormal, shellPanels, setPanel } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const atIn = (i, re) => { const w = W.find(w => w.s >= T0(i) - 0.05 && w.s < T1(i) + 0.05 && re.test(w.w.toLowerCase())); return w ? w.s : null; };

  // ---------------- dimensions ----------------
  const A = 106, B = 72, H = 46.7;          // shell semi-axes: 212 x 144 m, ~46.7 m high
  const RX = 165, RZ = 125;                 // site rectangle (half sizes)
  const LA = 150, LB = 112;                 // lake ellipse semi-axes
  const LIMIT = 46.5;                       // Great Hall height line
  const SINK = 22;                          // how far the halls sink

  // ---------------- ground (with a hole for the site) ----------------
  const groundMat = kit.mat(P.ground, { unique: true });
  const paveMat = kit.mat(0xe3ddd2, { unique: true });
  // paving textures (tile grids register as motion when the camera moves over them)
  const TILE = 16;
  const pavTex = (n, grout, seed) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(seed), q = 256 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = Math.round(222 + r() * 33); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * q, j * q, q, q); }
    g.strokeStyle = grout; g.lineWidth = 3; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * q); g.lineTo(256, i * q); g.stroke(); }
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
  };
  groundMat.map = pavTex(2, '#a59d8e', 3); groundMat.needsUpdate = true;
  paveMat.map = pavTex(4, '#9f988c', 5); paveMat.needsUpdate = true;
  const scaleUV = (geo, su, sv) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return geo; };
  const gplane = (w, d, x, z, m, y = 0) => { const geo = new THREE.PlaneGeometry(w, d); if (m.map) scaleUV(geo, w / TILE, d / TILE); const g = new THREE.Mesh(geo, m); g.rotation.x = -Math.PI / 2; g.position.set(x, y, z); g.receiveShadow = true; scene.add(g); return g; };
  const E = 1600;
  gplane(2 * E, E - RZ, 0, -(E + RZ) / 2, groundMat);
  gplane(2 * E, E - RZ, 0, (E + RZ) / 2, groundMat);
  gplane(E - RX, 2 * RZ, -(E + RX) / 2, 0, groundMat);
  gplane(E - RX, 2 * RZ, (E + RX) / 2, 0, groundMat);
  const siteFill = gplane(2 * RX, 2 * RZ, 0, 0, paveMat);
  // plaza ring with the lake hole (used once the lake exists)
  const ringShape = new THREE.Shape([new THREE.Vector2(-RX, -RZ), new THREE.Vector2(RX, -RZ), new THREE.Vector2(RX, RZ), new THREE.Vector2(-RX, RZ)]);
  const hole = new THREE.Path(); hole.absellipse(0, 0, LA, LB, 0, Math.PI * 2, true, 0); ringShape.holes.push(hole);
  const ring = new THREE.Mesh(scaleUV(new THREE.ShapeGeometry(ringShape, 64), 1 / TILE, 1 / TILE), paveMat); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; ring.receiveShadow = true; scene.add(ring);
  // dome floor (inside the footprint)
  const domeFloor = new THREE.Mesh(scaleUV(new THREE.CircleGeometry(1, 64), 12, 9), paveMat); domeFloor.rotation.x = -Math.PI / 2; domeFloor.scale.set(A, B, 1); domeFloor.position.y = 0.03; scene.add(domeFloor);
  // lake: deep pale basin (fakes sky reflection), dry ring, water
  const bedMat = kit.mat(0xc9dcec, { unique: true });
  const bed = new THREE.Mesh(new THREE.CircleGeometry(1, 64), bedMat); bed.rotation.x = -Math.PI / 2; bed.scale.set(LA, LB, 1); bed.position.y = -50; scene.add(bed);
  const basinWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 50, 64, 1, true), kit.mat(0xb7cfe2, { unique: true })); basinWall.material.side = THREE.BackSide; basinWall.scale.set(LA, 1, LB); basinWall.position.y = -25; scene.add(basinWall);
  const lakeMat = kit.mat(P.water, { unique: true, transparent: true, opacity: 0.55, roughness: 0.25, metalness: 0.1 });
  const lake = new THREE.Mesh(new THREE.CircleGeometry(1, 64), lakeMat); lake.rotation.x = -Math.PI / 2; lake.position.y = -0.3; lake.receiveShadow = true; scene.add(lake);
  const dryMat = kit.mat(0xb9b4ab, { unique: true });
  const dry = new THREE.Mesh(new THREE.RingGeometry(0.7, 1, 64), dryMat); dry.rotation.x = -Math.PI / 2; dry.scale.set(LA, LB, 1); dry.position.y = -1.0; scene.add(dry);
  let dryK = 0.7;
  const setDry = k => { if (Math.abs(k - dryK) < 1e-3) return; dryK = k; dry.geometry.dispose(); dry.geometry = new THREE.RingGeometry(Math.min(0.999, k), 1, 64); };

  // ---------------- city context ----------------
  // Chang'an Avenue (north of the site), a side street to the west
  gplane(2 * E, 40, 0, -150, kit.mat(0x5d6168), 0.03);
  for (let x = -E; x < E; x += 12) { gplane(5, 0.4, x, -150, kit.mat(0xf4f1ea), 0.06); gplane(5, 0.3, x + 6, -142, kit.mat(0xdedede), 0.06); gplane(5, 0.3, x + 6, -158, kit.mat(0xdedede), 0.06); }
  gplane(18, 2 * E, -190, 0, kit.mat(0x5d6168), 0.02);
  const cars = [], rC = rng(21);
  const lanes = [{ z: -165, v: -1 }, { z: -157, v: -1 }, { z: -143, v: 1 }, { z: -135, v: 1 }];
  for (let n = 0; n < 56; n++) {
    const L = lanes[n % 4], isBus = n % 9 === 4;
    const g = isBus ? bus(scene, kit, [0xd8392b, 0x2f7fd6][n % 2]) : kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], 0);
    cars.push({ g, z: L.z, v: L.v * (isBus ? 11 : 15 + rC() * 7), x0: rC() * 1000 });
  }
  const sideCars = [];
  for (let n = 0; n < 14; n++) sideCars.push({ g: kit.car(scene, [0, 0, 0], P.cars[(n + 3) % P.cars.length], 0), x: n % 2 ? -186 : -194, v: (n % 2 ? -1 : 1) * (12 + (n % 4) * 2), z0: n * 71 });
  on(t => {
    cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.g.position.set(x, 0.05, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    sideCars.forEach(c => { const z = -450 + (((c.z0 + c.v * t) % 900) + 900) % 900; c.g.position.set(c.x, 0.05, z); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
  });
  // street trees
  for (let x = -420; x < 170; x += 13) { kit.tree(scene, [x, 0, -174], 1.5); if (x < -200 || x > 170) kit.tree(scene, [x, 0, -127], 1.4); }
  for (let x = -170; x < 170; x += 11) for (const z of [150, 175, 205]) kit.tree(scene, [x + (z % 7), 0, z], 1.5);
  // Zhongnanhai wall + Xinhua-style gate north of the avenue, trees behind
  kit.box(scene, [700, 6, 2], 0xb8352b, [-60, 0, -182]);
  kit.box(scene, [700, 0.8, 3], 0xe7b53c, [-60, 6, -182]);
  const xgate = gateHall(scene, kit, [0, -190], 34, 14, 8, 7);
  const rT = rng(9);
  for (let n = 0; n < 170; n++) { const x = -360 + rT() * 620, z = -430 + rT() * 230; if (Math.abs(x) < 70 && z > -300) continue; kit.tree(scene, [x, 0, z], 1.6 + rT() * 1.4); }
  // Great Hall of the People (east)
  const GX = 215, ghall = new THREE.Group(); scene.add(ghall);
  kit.box(ghall, [70, 32, 240], 0xd9cdb5, [GX, 0, 0]);
  kit.box(ghall, [72, 2, 242], 0xe7b53c, [GX, 32, 0]);
  kit.box(ghall, [70, 44, 90], 0xe0d5bf, [GX, 0, 0]);
  kit.box(ghall, [72, 2.5, 92], 0xe7b53c, [GX, 44, 0]);
  for (let z = -40; z <= 40; z += 7.3) kit.box(ghall, [2.6, 30, 2.6], 0xefe6d2, [GX + 37, 0, z]);
  for (let z = -115; z <= 115; z += 10) for (const y of [8, 18]) { kit.box(ghall, [0.4, 5, 5], 0x6d8ea8, [GX - 35.1, y, z]); kit.box(ghall, [0.4, 5, 5], 0x6d8ea8, [GX + 35.1, y, z]); }
  // Tiananmen Square: paving, monument, crowd, gate to the north
  gplane(160, 440, 340, 110, kit.mat(0xd6d0c4), 0.02);
  kit.box(scene, [14, 3, 14], 0xe9e2d4, [340, 0, 40]); kit.box(scene, [6, 34, 6], 0xe9e2d4, [340, 3, 40]);
  const sq = kit.crowd(scene, 150, [270, -110, 410, 300], 0.02, 31);
  const tgate = gateHall(scene, kit, [340, -205], 110, 30, 12, 9);
  // filler city
  kit.city(scene, [-720, -600, -215, 640], { seed: 3, minH: 8, maxH: 38, cell: 26, fill: 0.75 });
  kit.city(scene, [-180, 235, 250, 700], { seed: 5, minH: 8, maxH: 34, cell: 26, fill: 0.7 });
  kit.city(scene, [440, -420, 820, 360], { seed: 8, minH: 8, maxH: 40, cell: 26, fill: 0.75 });
  kit.city(scene, [260, 340, 820, 720], { seed: 12, minH: 8, maxH: 30, cell: 26, fill: 0.7 });
  on(t => sq.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 270 + (((x0 - 270) + t * (1.2 + (n % 5) * 0.4) * (n % 2 ? 1 : -1)) % 140 + 140) % 140; p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.12; }));

  // ---------------- height limit ----------------
  const limitMat = new THREE.MeshBasicMaterial({ color: 0xff4a2e, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const limit = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), limitMat); limit.rotation.x = -Math.PI / 2; limit.position.set(40, LIMIT, 0); scene.add(limit);
  const limitEdge = [];
  for (const z of [-RZ - 10, RZ + 10]) limitEdge.push(kit.rod(scene, [GX + 36, LIMIT, z], [-RX - 10, LIMIT, z], 0.6, 0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.6 }));
  const lblLimit = kit.label(scene, 'HEIGHT LIMIT', [175, LIMIT + 6, -90], 7, { color: '#ffffff', stroke: '#c8321f' });

  // ---------------- the three halls (naive version) ----------------
  const hallMat = kit.mat(0xcac4b9, { unique: true }), ribMat0 = kit.mat(0xa9a297);
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b9b2a6'; for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 5, 128);
    g.fillStyle = '#8f9aa3'; g.fillRect(0, 54, 128, 14);
    const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; hallMat.map = tx; hallMat.needsUpdate = true; }
  const halls = [
    { name: 'opera', x: 0, w: 60, h: 40, d: 40 },
    { name: 'concert', x: 74, w: 40, h: 34, d: 34 },
    { name: 'theatre', x: -72, w: 36, h: 30, d: 32 },
  ].map(hd => {
    const g = new THREE.Group(); g.position.set(hd.x, 0, 0); scene.add(g);
    scaleUV(kit.box(g, [hd.w, hd.h, hd.d], 0, [0, 0, 0], { material: hallMat }).geometry, hd.w / 7, hd.h / 7);
    for (let y = 3; y < hd.h; y += 3) kit.box(g, [hd.w + 0.3, 0.35, hd.d + 0.3], 0, [0, y, 0], { material: ribMat0 });
    kit.box(g, [8, 6, 0.4], 0x6d7278, [-hd.w / 4, 0, hd.d / 2 + 0.1]);
    kit.box(g, [8, 6, 0.4], 0x6d7278, [hd.w / 4, 0, hd.d / 2 + 0.1]);
    return { ...hd, g };
  });
  const tower = kit.box(halls[0].g, [30, 1, 16], 0, [0, 40, -10], { material: hallMat }); scaleUV(tower.geometry, 4, 3);
  const towerTop = kit.box(halls[0].g, [31, 1, 17], 0x8e959c, [0, 40, -10]);
  const warn = kit.label(scene, '!', [0, 0, 0], 10, { color: '#ff4a2e', stroke: '#ffffff' });
  // construction crane for the rise
  const cr = kit.crane(scene, [-125, 70], 70, 60);

  // ---------------- the pit ----------------
  const pit = new THREE.Group(); scene.add(pit);
  const soil = [0x9b7a55, 0xb08d63, 0x8a6a47, 0x7d7469];
  kit.box(pit, [2 * RX + 12, 25, 6], soil[0], [0, -25, -RZ - 3]);
  kit.box(pit, [2 * RX + 12, 25, 6], soil[0], [0, -25, RZ + 3]);
  kit.box(pit, [6, 25, 2 * RZ], soil[0], [-RX - 3, -25, 0]);
  kit.box(pit, [6, 25, 2 * RZ], soil[0], [RX + 3, -25, 0]);
  kit.box(pit, [2 * RX, 1, 2 * RZ], soil[3], [0, -25, 0]);
  [[-5, 1], [-11, 2], [-17, 1], [-21.5, 3]].forEach(([y, c]) => {
    kit.box(pit, [2 * RX, 2.4, 0.3], soil[c], [0, y, -RZ + 0.1]); kit.box(pit, [2 * RX, 2.4, 0.3], soil[c], [0, y, RZ - 0.1]);
    kit.box(pit, [0.3, 2.4, 2 * RZ], soil[c], [-RX + 0.1, y, 0]); kit.box(pit, [0.3, 2.4, 2 * RZ], soil[c], [RX - 0.1, y, 0]);
  });
  // excavators + dump truck
  const digger = (x, z, ry) => {
    const g = new THREE.Group(); g.position.set(x, -24, z); g.rotation.y = ry; pit.add(g);
    kit.box(g, [7, 1.4, 4.5], 0x3f4347, [0, 0, 0]);
    const top = new THREE.Group(); top.position.y = 1.4; g.add(top);
    kit.box(top, [5.5, 2.4, 4], 0xf2b632, [-0.5, 0, 0]); kit.box(top, [2, 2.2, 2], 0x2d3a46, [1.2, 2.4, 1]);
    const boom = new THREE.Group(); boom.position.set(2, 2, 0); top.add(boom);
    kit.box(boom, [8, 0.9, 0.9], 0xf2b632, [4, 0, 0], { center: true });
    const stick = new THREE.Group(); stick.position.set(8, 0, 0); boom.add(stick);
    kit.box(stick, [0.8, 5, 0.8], 0xf2b632, [0, -2.5, 0], { center: true });
    kit.box(stick, [1.8, 1.4, 1.8], 0x555b61, [0.4, -5.2, 0], { center: true });
    return { g, top, boom, stick };
  };
  const diggers = [digger(-120, 70, 0.4), digger(110, -70, 2.8), digger(120, 80, -2.2), digger(-60, 95, 1.3)];
  const truck = new THREE.Group(); pit.add(truck);
  kit.box(truck, [8, 1.6, 3.2], 0xe86a5c, [0, 0.6, 0]); kit.box(truck, [2.4, 2.4, 3.0], 0xe86a5c, [3.6, 2, 0]); kit.box(truck, [5, 2.2, 3.2], 0x8a6a47, [-1.4, 2.2, 0]);
  const pitWater = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX, 2 * RZ), kit.mat(0x5fa3c8, { unique: true, transparent: true, opacity: 0.8, roughness: 0.3 }));
  pitWater.rotation.x = -Math.PI / 2; pitWater.receiveShadow = true; scene.add(pitWater);
  // diaphragm wall panels (dropped in around the perimeter)
  const wallPanels = [];
  const corner = new THREE.Vector3(-RX, 0, RZ);
  for (let x = -RX + 10; x < RX; x += 20) for (const z of [-RZ + 1.5, RZ - 1.5]) wallPanels.push({ p: new THREE.Vector3(x, 0, z), ry: 0 });
  for (let z = -RZ + 10; z < RZ; z += 20) for (const x of [-RX + 1.5, RX - 1.5]) wallPanels.push({ p: new THREE.Vector3(x, 0, z), ry: Math.PI / 2 });
  wallPanels.sort((a, b) => a.p.distanceTo(corner) - b.p.distanceTo(corner));
  wallPanels.forEach(w => { w.m = kit.box(scene, [19.6, 84, 2.2], 0xbfbab1, [0, 0, 0], { center: true }); w.m.rotation.y = w.ry; });
  const lbl60 = kit.label(scene, '60% UNDERGROUND', [0, 30, 20], 6.5);
  const lblWater = kit.label(scene, 'WATER TABLE -18.5 m', [0, -1, 26], 4);
  const lblWall = kit.label(scene, 'CUT-OFF WALL · 60 m DEEP', [-105, 16, 100], 9);

  // ---------------- the shell ----------------
  const ghost = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6b3d, wireframe: true, transparent: true, opacity: 0.95 }));
  ghost.scale.set(A, H, B); scene.add(ghost);
  // steel ribs
  const steelMat = kit.mat(0x7d848b, { unique: true, metalness: 0.3, roughness: 0.6 });
  const ribs = [], sh = 0.985;
  const NRIB = 20;
  for (let k = 0; k < NRIB; k++) {
    const th = k / NRIB * Math.PI * 2, pts = [];
    for (let j = 0; j <= 24; j++) pts.push(ellPoint(A * sh, B * sh, H * sh, th, j / 24 * Math.PI / 2));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.9, 6), steelMat); m.castShadow = true; scene.add(m);
    ribs.push({ m, n: m.geometry.index.count, d: k * 0.06 });
  }
  for (const ph of [0.35, 0.7, 1.05, 1.3]) {
    const pts = []; for (let j = 0; j <= 64; j++) pts.push(ellPoint(A * sh, B * sh, H * sh, j / 64 * Math.PI * 2, ph));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 128, 0.7, 6), steelMat); m.castShadow = true; scene.add(m);
    ribs.push({ m, n: m.geometry.index.count, d: 1.2 + ph * 0.5 });
  }
  const dimLine = kit.rod(scene, [-A, 2.5, B + 14], [A, 2.5, B + 14], 0.7, 0xff4a2e, { unique: true, emissive: 0xff4a2e, emissiveIntensity: 0.5 });
  const dimTicks = [-A, A].map(x => kit.rod(scene, [x, 0, B + 14], [x, 6, B + 14], 0.7, 0xff4a2e));
  const lbl212 = kit.label(scene, '212 m', [0, 10, B + 14], 9);
  const lblCols = kit.label(scene, 'NO COLUMNS', [0, H + 16, 0], 9);
  // football pitches
  const pitches = new THREE.Group(); scene.add(pitches);
  const players = [];
  for (const cx of [-53, 53]) {
    kit.box(pitches, [104, 0.3, 68], 0x6fbf5a, [cx, 0, 0]);
    for (let s = 0; s < 8; s++) kit.box(pitches, [13, 0.32, 68], s % 2 ? 0x63b04f : 0x79c964, [cx - 45.5 + s * 13, 0, 0]);
    const line = (w, d, x, z) => kit.box(pitches, [w, 0.4, d], 0xffffff, [x, 0, z]);
    line(104, 0.6, cx, 34); line(104, 0.6, cx, -34); line(0.6, 68, cx - 52, 0); line(0.6, 68, cx + 52, 0); line(0.6, 68, cx, 0);
    for (const s of [-1, 1]) { line(16, 0.6, cx + s * 44, 20); line(16, 0.6, cx + s * 44, -20); line(0.6, 40, cx + s * 36, 0); }
    for (let n = 0; n < 12; n++) players.push({ p: kit.person(pitches, [0, 0.3, 0], 1.6), cx, ph: n * 1.7, r: 10 + (n % 4) * 7 });
  }
  const lblPitch = kit.label(scene, '≈ 2 FOOTBALL PITCHES', [0, 40, 30], 13);
  // titanium + glass panels
  const NA = 64, NRW = 11, PHM = 1.36;
  const panels = shellPanels(A, B, H, NA, NRW, PHM);
  const bandHalf = y => 6 + 17 * Math.pow(1 - y / H, 1.5);
  panels.forEach(pl => { pl.band = Math.abs(pl.p.x) < bandHalf(pl.p.y); });
  const tiMat = kit.mat(0xb9bec4, { unique: true, metalness: 0.55, roughness: 0.35 });
  const glassMat = kit.mat(0x8fb8d6, { unique: true, transparent: true, opacity: 0.6, roughness: 0.15, metalness: 0.2, emissive: 0xffb060, emissiveIntensity: 0 });
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const glassPanels = panels.filter(p => p.band);
  const mkShell = (parent, glassM) => {
    const ti = new THREE.InstancedMesh(unitBox, tiMat, panels.length); ti.castShadow = true; ti.receiveShadow = true; parent.add(ti);
    const gl = new THREE.InstancedMesh(unitBox, glassM, glassPanels.length); parent.add(gl);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 4, 0, Math.PI * 2, 0, Math.PI / 2 - PHM + 0.02), glassM); cap.scale.set(A, H + 0.2, B); parent.add(cap);
    return { ti, gl, cap };
  };
  const shellG = new THREE.Group(); scene.add(shellG);
  const shell = mkShell(shellG, glassMat);
  const mirrorG = new THREE.Group(); mirrorG.scale.y = -1; mirrorG.position.y = -0.6; scene.add(mirrorG);
  const mirror = mkShell(mirrorG, kit.mat(0x4d6f8c, { unique: true }));
  const inv = new THREE.Vector3();
  glassPanels.forEach((pl, i) => { setPanel(shell.gl, i, pl, pl.w * 0.97, pl.h * 0.95, 0.4, inv.copy(pl.n).multiplyScalar(-0.5)); setPanel(mirror.gl, i, pl, pl.w * 0.97, pl.h * 0.95, 0.4); });
  panels.forEach((pl, i) => { setPanel(mirror.ti, i, pl, pl.band ? 1e-3 : pl.w * 0.94, pl.band ? 1e-3 : pl.h * 0.92, 0.6); });
  [shell.gl, mirror.gl, mirror.ti].forEach(m => (m.instanceMatrix.needsUpdate = true));
  const lblPlates = kit.label(scene, '18,000 TITANIUM PLATES', [-6, 50, 52], 4.2);
  let shellState = '';
  const tSeam = (atIn(12, /glass/) ?? T0(12) + 3.2);
  const shellAt = t => {
    const st = t < T0(12) ? 'off' : t > T1(12) + 0.3 ? 'final' : 'anim';
    if (st === shellState && st !== 'anim') return; shellState = st;
    shellG.visible = st !== 'off';
    if (st === 'off') return;
    const off = new THREE.Vector3();
    panels.forEach((pl, i) => {
      const t0 = T0(12) + 0.1 + pl.r / NRW * 2.2 + ((pl.a * 7) % NA) / NA * 0.5;
      let k = st === 'final' ? 1 : prog(t, t0, 0.35, ease.back);
      off.set(0, 0, 0);
      if (pl.band) {
        const tp = tSeam - 0.2 + (Math.abs(pl.p.x) / bandHalf(pl.p.y)) * 0.6 + (1 - pl.p.y / H) * 0.5;
        const q = st === 'final' ? 1 : prog(t, tp, 0.6, ease.inOut);
        off.set(Math.sign(pl.p.x || 1) * 9 * q, 0, 0); k *= 1 - q;
      }
      setPanel(shell.ti, i, pl, pl.w * 0.94 * k, pl.h * 0.92 * k, 0.6, off);
    });
    shell.ti.instanceMatrix.needsUpdate = true;
    shell.gl.visible = t >= tSeam - 0.3; shell.cap.visible = t >= T0(12) + 2.4;
  };

  // ---------------- plaza people, shore group, corridor ----------------
  const plaza = [], rP = rng(77);
  for (let n = 0; n < 70; n++) plaza.push({ p: kit.person(scene, [0, 0, 0]), a0: rP() * Math.PI * 2, rn: 0.8 + rP() * 0.17, v: (rP() - 0.5) * 0.05 });
  const shore = [];
  for (let n = 0; n < 9; n++) shore.push(kit.person(scene, [-6 + n * 2.3 + (n % 2) * 0.6, 0, 118.5 + (n % 3) * 1.6]));
  const swim = kit.bubble(scene, 'Swim?', [2.6, 3.2, 120.5], 2.6);
  const corr = new THREE.Group(); scene.add(corr);
  const CZ0 = -125, CZ1 = -60, CL = CZ1 - CZ0, CZ = (CZ0 + CZ1) / 2;
  kit.box(corr, [9, 0.5, CL], 0xc0392b, [0, -8, CZ]);
  for (const x of [-4.5, 4.5]) kit.box(corr, [0.5, 3, CL], 0xe9e2d4, [x, -8, CZ]);
  const corrGlass = kit.box(corr, [9.6, 0.3, CL], 0, [0, -2, CZ], { material: kit.mat(0xbfe3f5, { unique: true, transparent: true, opacity: 0.18, emissive: 0x9fd6ff, emissiveIntensity: 0.2 }) });
  for (let z = CZ0 + 3; z < CZ1; z += 6) kit.box(corr, [6, 0.2, 0.6], 0xfff2c4, [0, -2.3, z], { emissive: 0xffe08a, emissiveIntensity: 0.8 });
  const corrPeople = [];
  for (let n = 0; n < 18; n++) corrPeople.push({ p: kit.person(corr, [0, -7.5, 0], 1.6), x: (n % 2 ? 1.6 : -1.6), v: (n % 2 ? -1 : 1) * (1.3 + (n % 3) * 0.25), z0: n * 7.3 });
  const pav = new THREE.Group(); scene.add(pav);
  kit.box(pav, [12, 4.5, 7], 0, [0, 0, -120], { material: kit.mat(0xa9d3ec, { unique: true, transparent: true, opacity: 0.6, roughness: 0.15 }) });
  kit.box(pav, [12.6, 0.5, 7.6], 0x8e959c, [0, 4.5, -120]);
  const lbl80 = kit.label(scene, '80 m UNDER THE LAKE', [0, 3, -74], 2.4);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 3.2);
  const zzz = kit.bubble(scene, 'Zzz', [0, 0, 0], 3.4), whee = kit.bubble(scene, 'Wheee!', [0, 0, 0], 3.4);
  const thS = 1.05;                                  // slide meridian (south-east flank, titanium side)
  const outH = new THREE.Vector3(Math.cos(thS), 0, Math.sin(thS)).normalize();
  const splashRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.25, 6, 32), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.9 }));
  splashRing.rotation.x = Math.PI / 2; scene.add(splashRing);
  const drops = []; for (let n = 0; n < 14; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 5), kit.mat(0xe8f4fa)); scene.add(d); drops.push(d); }
  const tG = T0(17), tLand = tG + 1.1, tSlide = tG + 2.0, tSplash = tG + 3.4;
  const gusPos = t => {
    if (t < tLand) { const k = prog(t, tG - 0.2, 1.3, ease.out); return new THREE.Vector3(lerp(outH.x * 60, 0, k), H + 0.4 + lerp(26, 0, k), lerp(outH.z * 60, 0, k)); }
    if (t < tSlide) return new THREE.Vector3(0, H + 0.4, 0);
    const k = ease.in(clamp((t - tSlide) / (tSplash - tSlide)));
    const ph = lerp(Math.PI / 2 - 0.02, 0, k), p = ellPoint(A, B, H, thS, ph), n = ellNormal(A, B, H, p);
    return p.add(n.multiplyScalar(0.4));
  };
  const splashP = ellPoint(A, B, H, thS, 0).add(outH.clone().multiplyScalar(3));

  // ---------------- winter ----------------
  const snowN = 1800, snowPos = new Float32Array(snowN * 3), rS = rng(4), snowBase = [];
  for (let n = 0; n < snowN; n++) snowBase.push([-40 + rS() * 260, rS() * 70, 30 + rS() * 230, 3 + rS() * 4]);
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.9, transparent: true, opacity: 0.95 })); scene.add(snow);
  const ice = [], rI = rng(13);
  const iceMat = kit.mat(0xeef6fb, { unique: true, roughness: 0.4 });
  for (let n = 0; n < 260; n++) {
    const a = rI() * Math.PI * 2, rn = 0.73 + rI() * 0.27;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(3.2 + rI() * 1.5, 3.2, 0.25, 6), iceMat);
    m.position.set(Math.cos(a) * LA * rn, -0.2, Math.sin(a) * LB * rn); m.rotation.y = rI() * 3; scene.add(m);
    ice.push({ m, rn, j: rI() });
  }
  const pipeMat = kit.mat(0xff7a2e, { unique: true, emissive: 0xff5a1e, emissiveIntensity: 0 });
  const pipes = new THREE.Group(); scene.add(pipes);
  for (const rn of [0.8, 0.88, 0.96]) for (let j = 0; j < 48; j++) {
    const a0 = j / 48 * Math.PI * 2, a1 = (j + 1) / 48 * Math.PI * 2;
    kit.rod(pipes, [Math.cos(a0) * LA * rn, -1.6, Math.sin(a0) * LB * rn], [Math.cos(a1) * LA * rn, -1.6, Math.sin(a1) * LB * rn], 0.5, 0, { material: pipeMat });
  }
  const steam = []; for (let n = 0; n < 26; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2, 7, 5), kit.mat(0xffffff, { unique: true, transparent: true, opacity: 0.5 })); m.castShadow = false; scene.add(m); steam.push({ m, a: n * 2.4, rn: 0.78 + (n % 5) * 0.045 }); }
  const tPipe = atIn(18, /pipe/) ?? T0(18) + 3.6;
  const lblHeat = kit.label(scene, 'WARMED BY GROUNDWATER', [60, 9, 112], 5.2);

  // ---------------- titles ----------------
  const title = kit.label(scene, 'THE EGG', [0, H + 50, 0], 30);
  const sub = kit.label(scene, 'National Centre for the Performing Arts · Beijing', [0, H + 18, 0], 9);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.4);

  // bubble for the palace beat
  const tourists = kit.crowd(scene, 26, [-40, -179, 40, -175], 0.02, 17);
  const wareB = kit.bubble(scene, 'Warehouse?', [-6, 3.4, -176.5], 5);

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const groundCol = new THREE.Color(P.ground), paveCol = new THREE.Color(0xe3ddd2), snowCol = new THREE.Color(0xf3f6f9);

  // ---------------- timeline ----------------
  const w60a = atIn(4, /60/) ?? T0(4) + 1, w185 = atIn(5, /18/) ?? T0(5) + 2, w60b = atIn(7, /60/) ?? T0(7) + 2;
  const w212 = atIn(10, /212|two/) ?? T0(10) + 3, wTwo = atIn(11, /two|2/) ?? T0(11) + 0.4, w18k = atIn(12, /18/) ?? T0(12) + 1, w80 = atIn(16, /80|eighty/) ?? T0(16) + 2;
  const tPierce = T0(3) + 2.2;
  on(t => {
    const sunAt = t < T0(1) ? [120, -60] : (t >= T0(8) && t < T0(9)) ? [0, -120] : [0, 0];
    focusSun(...sunAt);
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0 height limit (until the dig)
    const lk = prog(t, 2.6, 1.4, ease.out);
    vis(limit, t, 2.6, T0(5)); limit.scale.set(lerp(20, GX + 36 + RX + 10, lk), 2 * RZ + 20, 1); limit.position.x = lerp(GX + 26, (GX + 36 - RX - 10) / 2, lk);
    limitMat.opacity = 0.2 + (t > tPierce && t < T0(4) ? 0.25 * Math.abs(Math.sin((t - tPierce) * 8)) : 0);
    limitEdge.forEach(r => { const on = limit.visible && t < T0(4); kit.growRod(r, on ? lk : 0); r.visible = on; });
    show(lblLimit, t, 3.4, T0(2));

    // S1 halls rise; S3 tower; S4 sink; S5 bob; S8+ final
    const sink = prog(t, T0(4) + 0.4, 1.8, ease.inOut);
    const bobOn = t >= T0(5) + 1.0 && t < T0(7) + D(7) * 0.75;
    halls.forEach((h, n) => {
      const rise = prog(t, T0(1) + 0.3 + n * 0.45, 1.3, ease.out);
      h.g.visible = t >= T0(1) && !(t >= T0(11) && t < T0(12)) && t < T0(13);
      h.g.scale.y = Math.max(0.001, rise);
      let y = -SINK * sink;
      if (bobOn) { const a = Math.min(1, (t - T0(5) - 1.0) / 0.8) * (1 - prog(t, T0(7) + D(7) * 0.55, 0.8)); y += Math.sin(t * 2.6 + n * 1.7) * 1.6 * a; h.g.rotation.z = Math.sin(t * 2.1 + n) * 0.03 * a; } else h.g.rotation.z = 0;
      h.g.position.y = y;
    });
    const tw = prog(t, T0(3) + 0.4, 1.9, ease.out) * 24;
    tower.visible = towerTop.visible = tw > 0.05; tower.scale.y = Math.max(0.01, tw); tower.position.y = 40 + tw / 2; towerTop.position.y = 40 + tw;
    const tp = new THREE.Vector3(0, 40 + tw + 7, -10); warn.position.copy(tp); show(warn, t, tPierce, T0(4));
    cr.group.visible = t >= T0(1) && t < T0(4);
    if (cr.group.visible) cr.aim(-72 + Math.sin(t * 0.9) * 8, 34 + Math.sin(t * 1.3) * 3, 10);

    // pit (S4-S7)
    const pitOn = t >= T0(4) && t < T0(8);
    pit.visible = pitOn; siteFill.visible = !pitOn && t < T0(14);
    diggers.forEach((d, n) => { d.top.rotation.y = Math.sin(t * 1.1 + n) * 0.7; d.boom.rotation.z = -0.25 + Math.sin(t * 1.7 + n * 2) * 0.25; d.stick.rotation.z = Math.sin(t * 2.1 + n) * 0.35; });
    { const u = ((t * 0.12) % 2), k = u < 1 ? u : 2 - u; truck.position.set(lerp(-130, 130, ease.smooth(k)), -24, 105); truck.rotation.y = u < 1 ? 0 : Math.PI; }
    show(lbl60, t, (w60a ?? T0(4) + 1) - 0.1, T0(5));
    const wl = t < T0(5) ? -26 : lerp(-24, -18.5, prog(t, T0(5) + 0.3, 1.6, ease.out)) - prog(t, T0(7) + D(7) * 0.55, 1.4, ease.inOut) * 8;
    pitWater.visible = pitOn && t >= T0(5) && wl > -24.6; pitWater.position.y = wl;
    show(lblWater, t, w185 - 0.1, T0(6));
    wallPanels.forEach((w, n) => {
      const ta = T0(6) + 0.15 + n / wallPanels.length * (D(6) + D(7) * 0.5);
      const k = prog(t, ta, 0.45, ease.in);
      w.m.visible = pitOn && t >= T0(6) && t >= ta - 0.01;
      w.m.position.set(w.p.x, 0.4 - 42 + (1 - k) * 36, w.p.z);
    });
    show(lblWall, t, w60b - 0.1, T0(8));

    // S8 palace bubble
    show(wareB, t, T0(8) + 1.2, T0(9));

    // S9 ghost egg, S10 ribs + dimension
    ghost.visible = t >= T0(9) && t < T0(10) + 0.6;
    if (ghost.visible) { const k = prog(t, T0(9) + 0.05, 0.5, ease.back); ghost.scale.set(A * Math.max(0.01, k), H * Math.max(0.01, k), B * Math.max(0.01, k)); ghost.material.opacity = 0.85 * (1 - prog(t, T0(10), 0.6)); }
    const ribsOn = t >= T0(10) && t < T0(13);
    ribs.forEach(r => { const k = prog(t, T0(10) + 0.2 + r.d, 1.2, ease.out); r.m.visible = ribsOn && k > 0.002; r.m.geometry.setDrawRange(0, Math.max(6, Math.floor(r.n * k / 6) * 6)); });
    const dk = prog(t, w212 - 0.25, 0.6, ease.out), dimOn = t >= w212 - 0.25 && t < T0(10) + D(10) * 0.72;
    dimLine.visible = dimOn; if (dimOn) { dimLine.scale.y = Math.max(0.01, dimLine.userData.len * dk); dimLine.position.x = -A * dk; }
    dimTicks.forEach(r => (r.visible = dimOn));
    show(lbl212, t, w212, T0(10) + D(10) * 0.72);
    show(lblCols, t, T0(10) + D(10) * 0.72, T0(11));

    // S11 pitches
    pitches.visible = t >= T0(11) && t < T0(12);
    if (pitches.visible) { const k = prog(t, T0(11) + 0.05, 0.5, ease.back); pitches.scale.set(Math.max(0.01, k), 1, Math.max(0.01, k)); }
    players.forEach((p, n) => { const a = t * (1.2 + (n % 3) * 0.3) + p.ph; p.p.position.set(p.cx + Math.cos(a) * p.r * 1.3, 0.3, Math.sin(a * 1.3) * p.r); });
    show(lblPitch, t, wTwo, T0(12));

    // S12 skin
    shellAt(t);
    show(lblPlates, t, w18k, T0(13));
    glassMat.emissiveIntensity = 0.9 * prog(t, T0(19), 1.5);

    // S13-S14 lake
    const lakeOn = t >= T0(14);
    const fk = lerp(0.72, 1, prog(t, T0(14) + 0.3, 2.6, ease.inOut));
    lake.visible = lakeOn; lake.scale.set(LA * fk, LB * fk, 1);
    dry.visible = lakeOn && fk < 0.999; if (dry.visible) setDry(fk);
    ring.visible = domeFloor.visible = bed.visible = basinWall.visible = lakeOn;
    mirrorG.visible = lakeOn && !(t >= T0(16) && t < T0(17));
    lakeMat.opacity = t >= T0(16) && t < T0(17) ? 0.3 : 0.55;
    plaza.forEach((q, n) => {
      q.p.visible = t >= T0(12) && t < T0(19);
      const a = q.a0 + q.v * t, rn = Math.min(1.06, Math.max(q.rn, lakeOn ? fk + 0.035 : 0));
      q.p.position.set(Math.cos(a) * LA * rn, Math.abs(Math.sin(t * 9 + n)) * 0.12, Math.sin(a) * LB * rn);
    });
    shore.forEach(p => (p.visible = t >= T0(14)));
    show(swim, t, T0(15) + 0.3, T0(16));

    // S16 corridor
    corr.visible = lakeOn; pav.visible = lakeOn;
    corrPeople.forEach(c => { c.p.position.set(c.x, -7.7, CZ0 + (((c.z0 + c.v * t) % CL) + CL) % CL); });
    show(lbl80, t, w80 - 0.1, T0(17));

    // S17 Gus
    const gOn = (t >= tG - 0.2 && t < tSplash) || t >= T0(19) + 0.4;
    gus.visible = gOn;
    if (t >= tG - 0.2 && t < tSplash) {
      const p = gusPos(t); gus.position.copy(p);
      const sliding = t >= tSlide;
      gus.rotation.set(0, -Math.atan2(outH.z, outH.x) + (t < tLand ? Math.PI : 0) + (t >= tLand && t < tSlide ? Math.sin(t * 2) * 0.2 + Math.PI * 0.6 : 0), sliding ? -0.5 : 0);
      gus.userData.flap(t, t < tLand || (sliding && t > tSplash - 0.5));
    } else if (t >= T0(19) + 0.4) {
      const k = prog(t, T0(19) + 0.4, 1.6, ease.out);
      gus.position.set(lerp(-40, 0, k), H + 0.4 + lerp(30, 0, k), lerp(30, 0, k)); gus.rotation.set(0, -0.9 + (k > 0.98 ? Math.sin(t * 2) * 0.15 : 0), 0); gus.userData.flap(t, k < 0.98);
    }
    vis(zzz, t, tLand + 0.1, tSlide); if (zzz.visible) { zzz.position.copy(gus.position).add(new THREE.Vector3(0.5, 4.2, 0.5)); pop(zzz, t, tLand + 0.1); }
    vis(whee, t, tSlide + 0.15, tSplash + 0.6); if (whee.visible) { whee.position.copy(t < tSplash ? gus.position : splashP).add(new THREE.Vector3(0, 4.4, 0)); pop(whee, t, tSlide + 0.15); }
    const sk = clamp((t - tSplash) / 0.9);
    splashRing.visible = t >= tSplash && t < T0(18); splashRing.position.set(splashP.x, -0.1, splashP.z); splashRing.scale.setScalar(1 + sk * 9); splashRing.material.opacity = 0.9 * (1 - sk);
    drops.forEach((d, n) => { d.visible = t >= tSplash && t < tSplash + 1.0; const a = n / drops.length * Math.PI * 2, u = t - tSplash; d.position.set(splashP.x + Math.cos(a) * u * 6, -0.2 + u * 9 - u * u * 11, splashP.z + Math.sin(a) * u * 6); });

    // S18 winter
    const wOn = t >= T0(18) && t < T0(19);
    const wk = prog(t, T0(18), 1.8) * (1 - prog(t, T0(19), 1.0));
    groundMat.color.copy(groundCol).lerp(snowCol, wk); paveMat.color.copy(paveCol).lerp(snowCol, wk);
    snow.visible = wOn;
    if (wOn) { snowBase.forEach(([x, y, z, v], n) => { snowPos[n * 3] = x + Math.sin(t + n) * 1.5; snowPos[n * 3 + 1] = ((y - v * t) % 70 + 70) % 70; snowPos[n * 3 + 2] = z; }); snowGeo.attributes.position.needsUpdate = true; }
    ice.forEach(c => {
      const ta = T0(18) + 0.3 + (1 - c.rn) / 0.27 * 2.2 + c.j * 0.3, tm = tPipe + 0.3 + (c.rn - 0.73) / 0.27 * 1.0 + c.j * 0.3;
      const k = prog(t, ta, 0.4, ease.back) * (1 - prog(t, tm, 0.6, ease.in));
      c.m.visible = wOn && k > 0.01; if (c.m.visible) c.m.scale.set(k, 1, k);
    });
    pipes.visible = wOn; pipeMat.emissiveIntensity = wOn ? 2.2 * prog(t, tPipe - 0.2, 0.6) * (0.8 + 0.2 * Math.sin(t * 6)) : 0;
    steam.forEach((s, n) => { const u = ((t - tPipe) * 0.6 + n / steam.length) % 1; s.m.visible = wOn && t > tPipe; s.m.position.set(Math.cos(s.a) * LA * s.rn, u * 14, Math.sin(s.a) * LB * s.rn); s.m.scale.setScalar(0.6 + u * 1.6); s.m.material.opacity = 0.5 * (1 - u); });
    show(lblHeat, t, tPipe + 0.2, T0(19));

    // S19-S20 titles
    show(title, t, T0(19) + 0.6, T0(20));
    show(sub, t, T0(19) + 1.1, T0(20));
    vis(next, t, T0(20) + 0.6, 1e9); if (next.visible) { next.position.copy(gus.position).add(new THREE.Vector3(0.5, 4.4, 0.5)); pop(next, t, T0(20) + 0.6); }
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.28, drift: 0.4 }));
  dir.follow(0, (t, u) => {
    const pos = new THREE.Vector3(lerp(-125, 105, u), lerp(5, 14, u), lerp(-125, -129, u));
    const turn = ease.inOut(clamp((u - 0.5) / 0.5));
    const look = new THREE.Vector3(pos.x + 45, 4, -205).lerp(new THREE.Vector3(225, 40, -40), turn);
    return { pos: pos.toArray(), look: look.toArray() };
  });
  dir.add({ t0: T0(1), from: { pos: [-175, 80, 165], look: [0, 10, 0] }, to: { pos: [-85, 52, 95], look: [0, 14, 0] } })
    .add({ t0: T0(2), orbit: { center: [0, 0, -10], radius: 58, radius2: 40, height: 26, height2: 60, a0: 1.35, a1: -0.7, lookY: 48 }, push: 0, drift: 0 })
    .add({ t0: T0(4), from: { pos: [175, 72, 175], look: [0, -14, 0] }, to: { pos: [88, 30, 112], look: [0, -16, 0] } })
    .add({ t0: T0(5), from: { pos: [145, -3, 112], look: [10, -14, 0] }, to: { pos: [48, -12, 42], look: [-20, -14, 0] }, push: 0.05 })
    .add({ t0: T0(6), from: { pos: [30, 70, 225], look: [-120, -14, 80] }, to: { pos: [-55, 40, 190], look: [-130, -16, 85] }, push: 0.06 })
    .add({ t0: T0(8), from: { pos: [-95, 26, -250], look: [20, 8, -40] }, to: { pos: [-5, 19, -226], look: [10, 8, -30] }, push: 0.06 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 200, radius2: 135, height: 70, height2: 32, a0: -0.95, a1: 0.75, lookY: 18 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [-20, 265, 120], look: [0, 0, 5] }, to: { pos: [25, 205, 70], look: [0, 0, 0] }, drift: 0.3 })
    .add({ t0: T0(12), from: { pos: [72, 14, 96], look: [38, 18, 52] }, to: { pos: [24, 30, 92], look: [0, 28, 55] }, push: 0.04, drift: 0.1 })
    .add({ t0: T0(13), from: { pos: [118, 3, 150], look: [0, 14, 0] }, to: { pos: [22, 8, 104], look: [0, 20, 0] }, push: 0.05 })
    .add({ t0: T0(15), from: { pos: [22, 5.5, 142], look: [-2, 5, 70] }, to: { pos: [14, 5, 136], look: [-4, 5.5, 64] }, push: 0.05, drift: 0.12 })
    .add({ t0: T0(16), from: { pos: [-32, 22, -152], look: [0, -7, -110] }, to: { pos: [-17, 13, -96], look: [0, -7, -70] }, push: 0.04, drift: 0.12 });
  dir.follow(T0(17), (t, u) => {
    const g = gusPos(Math.min(t, tSplash - 0.01)), side = new THREE.Vector3(-outH.z, 0, outH.x);
    const post = clamp((t - tSplash) / 1.0);
    const p = g.clone().add(outH.clone().multiplyScalar(17 + post * 8)).add(new THREE.Vector3(0, 7 + post * 3, 0)).add(side.multiplyScalar(5 + u * 4));
    const look = g.clone().lerp(splashP, post).add(new THREE.Vector3(0, 1.4, 0));
    return { pos: p.toArray(), look: look.toArray() };
  });
  dir.add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 165, radius2: 125, height: 34, height2: 12, a0: 1.25, a1: 0.15, lookY: 10 }, push: 0 });
  dir.follow(T0(19), (t, u) => {
    const tEnd = timing.duration, a = clamp((t - T0(19)) / (T0(20) - T0(19))), b = clamp((t - T0(20)) / (tEnd - T0(20)));
    const p1 = new THREE.Vector3(-185, 6, 205), p2 = new THREE.Vector3(-60, 34, 150), p3 = new THREE.Vector3(-7, H + 4, 7);
    const l1 = new THREE.Vector3(0, 30, 0), l3 = new THREE.Vector3(0, H + 2, 0);
    const pos = t < T0(20) ? p1.clone().lerp(p2, ease.cruise(a)) : p2.clone().lerp(p3, ease.out(b) * 0.9 + b * 0.1);
    const look = t < T0(20) ? l1.clone().setY(lerp(30, 40, a)) : new THREE.Vector3(0, 40, 0).lerp(l3, ease.inOut(b));
    return { pos: pos.toArray(), look: look.toArray() };
  });
  dir.punch([T0(2), tPierce, w60a, w185, T0(6), w60b, T0(9), w212, wTwo, w18k, T0(13), w80, tSplash, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // line-of-sight checks for the close shots
  scene.updateMatrixWorld(true);
  const occ = []; [ghall, xgate, tgate].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  [[[-70, 27, -258], [20, 8, -40]], [[-25, 19, -222], [10, 8, -30]], [[70, 2.6, -126], [140, 6, -142]]].forEach(([a, b], n) => { if (!kit.isClear(occ, a, b, 2)) console.error('blocked shot check', n); });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [3.4, w60a, w185, w60b, w212, wTwo, w18k, w80, tPipe + 0.2, T0(19) + 0.6, T0(8) + 1.2, T0(15) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tPierce, type: 'ding' }, { t: T0(4) + 2.0, type: 'thud' }, { t: T0(6) + 0.6, type: 'thud' }, { t: tSplash, type: 'thud' }, { t: T0(10) + 1.4, type: 'ding' }, { t: T0(20) + 0.6, type: 'pop' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  // initial hidden overlays
  [lblLimit, warn, lbl60, lblWater, lblWall, wareB, lbl212, lblCols, lblPitch, lblPlates, swim, lbl80, zzz, whee, lblHeat, title, sub, next].forEach(o => (o.visible = false));
  console.error(`ncpa: ${panels.length} panels (${glassPanels.length} glass), ${ribs.length} ribs`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
