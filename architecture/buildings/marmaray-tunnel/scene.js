// Marmaray Tunnel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// World: x runs Europe (−) -> Asia (+) across the Bosphorus; the strait runs along z (south = +z, opening into the
// Sea of Marmara past z≈450). Water surface y = 0. Horizontal scale is compressed ~2.25x along the tube, vertical is 1:1.
// The immersed tube lies in a dredged trench along z = 0, from x = −308 to +308; bored tunnels continue under both shores.
// Camera "modes": air (sky), water (blue fog, particles, light shafts, surface ceiling), under (brown fog, soil specks).
import { withFollow, bandGuard, liveLabel, colorMesh, vcMat, ship, ferry, trainCar, tbm, speckleTex,
  fish, particleField, tubeElement, catamaran, wreck, domeMosque } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const sm = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const inS = (t, a, b = a) => t >= T0(a) && t < (b + 1 < S.length ? T0(b + 1) : 1e9);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const showPop = (o, t, a, b, delay = 0) => { const v = t >= a + delay && t < b; o.visible = v; if (v) pop(o, t, a + delay); };
  scene.add(camera);

  // ---------------- terrain ----------------
  const SH = z => 330 + 1700 * sm((z - 450) / 500);                      // half-width of the water
  const tubeBot = x => -58 + 18 * Math.pow(x / 308, 2);                   // underside of the immersed tube
  const TUBE_HALF = 308;
  const PIT = { x0: -570, x1: -460, z0: -205, z1: -135, y: -5 };           // Yenikapı dig
  const DOCK = { x0: 342, x1: 512, z0: 375, z1: 425, y: -11 };             // casting basin (Tuzla stand-in)
  const rectCarve = (x, z, R, depth, edge) => {
    const dx = Math.max(R.x0 - x, 0, x - R.x1), dz = Math.max(R.z0 - z, 0, z - R.z1), d = Math.hypot(dx, dz);
    return depth + d * edge;
  };
  function groundY(x, z) {
    const sh = SH(z), ax = Math.abs(x);
    let y;
    if (ax < sh) {
      const u = ax / sh;
      y = -2 - 46 * (1 - Math.pow(u, 5)) + 1.2 * Math.sin(x * 0.09 + z * 0.05) * Math.cos(z * 0.07) + 0.6 * Math.sin(x * 0.31) * Math.sin(z * 0.27);
    } else {
      const d = ax - sh;
      y = d < 12 ? lerp(-2, 4, d / 12) : 4 + 26 * sm((d - 150) / 500);
    }
    if (ax < TUBE_HALF + 8) y = Math.min(y, tubeBot(Math.min(ax, TUBE_HALF)) - 1 + Math.max(0, Math.abs(z) - 11) * 0.5);
    y = Math.min(y, rectCarve(x, z, PIT, PIT.y - 0.5, 1.2));
    y = Math.min(y, rectCarve(x, z, { ...DOCK, x0: 322 }, DOCK.y - 1, 6));
    return y;
  }
  const inSea = (x, z) => Math.abs(x) < SH(z) + 10;
  {
    const xs = [], zs = [];
    for (let x = -1500; x <= 1500; x += 6) xs.push(x);
    for (let z = -1500; z <= 1500;) { zs.push(z); const a = Math.abs(z); z += a < 40 ? 2 : a < 450 ? 6 : 20; }
    const pos = [], col = [], idx = [], c = new THREE.Color(), r = rng(9);
    const cSand = new THREE.Color(0xd2bf95), cDeep = new THREE.Color(0x9c9277), cLand = new THREE.Color(0xe6dcc8), cGrass = new THREE.Color(0x9ccf7a), cMud = new THREE.Color(0x8a6e4e);
    for (const z of zs) for (const x of xs) {
      const y = groundY(x, z); pos.push(x, y, z);
      if (y < -0.5 && inSea(x, z)) c.copy(cSand).lerp(cDeep, clamp(-y / 60)).offsetHSL(0, 0, (r() - 0.5) * 0.05);
      else if (y < 0) c.copy(cMud);
      else c.copy(cLand).lerp(cGrass, clamp((y - 6) / 14) * (0.5 + 0.5 * Math.sin(x * 0.02) * Math.cos(z * 0.017))).offsetHSL(0, 0, (r() - 0.5) * 0.04);
      col.push(c.r, c.g, c.b);
    }
    const nx = xs.length;
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, vcMat({ roughness: 0.95 })); m.receiveShadow = true; m.castShadow = false; scene.add(m);
  }
  // water: strip over the strait + open sea to the south, scrolling speckle texture
  const texWater = speckleTex({ base: '#6fb3d2', seed: 13, period: 30, specks: [{ color: '#d4eef8', n: 420, r0: 4, r1: 12, flat: 0.25 }, { color: '#3f86ad', n: 320, r0: 4, r1: 11, flat: 0.25 }] });
  const waterMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: texWater, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.9, depthWrite: false });
  const waterPlane = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0, z);
    const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * w + x, (uv.getY(i) - 0.5) * d - z); scene.add(m); return m; };
  waterPlane(680, 1960, 0, -520); waterPlane(4000, 1600, 0, 1250);
  // underside of the surface, seen from below
  const ceilMat = new THREE.MeshBasicMaterial({ color: 0xa8e4f0, transparent: true, opacity: 0.55, side: THREE.BackSide, depthWrite: false });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), ceilMat); ceiling.rotation.x = -Math.PI / 2; ceiling.position.y = -0.05; scene.add(ceiling);
  const ripple = speckleTex({ base: '#000000', seed: 21, period: 18, specks: [{ color: '#ffffff', n: 160, r0: 6, r1: 18, flat: 0.35, alpha: 0.5 }] });
  const ceilRip = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshBasicMaterial({ map: ripple, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false }));
  { const uv = ceilRip.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * 1400, (uv.getY(i) - 0.5) * 1400); }
  ceilRip.rotation.x = -Math.PI / 2; ceilRip.position.y = -0.1; scene.add(ceilRip);

  // ---------------- city on both shores ----------------
  const cityR = [[-1100, -900, -350, -230], [-1100, -230, -600, -70], [-470, -120, -350, -70], [-1100, 70, -350, 440],
    [350, -900, 1100, -70], [350, 70, 1100, 300], [560, 300, 1100, 440]];
  const landDeco = [];
  cityR.forEach(([x0, z0, x1, z1], n) => {
    const g = kit.city(scene, [x0, z0, x1, z1], { seed: 30 + n, minH: 8, maxH: 46, cell: 22, fill: 0.72 });
    g.children.forEach(b => { const p = b.position; const gy = groundY(p.x, p.z); if (gy < 1) b.visible = false; p.y += gy; });
    landDeco.push(g);
  });
  for (const [x, z, s, m] of [[-430, -330, 1, 4], [-520, 180, 0.9, 2], [-640, -40, 0.8, 4], [440, -260, 1, 4], [520, 200, 0.8, 2]]) {
    const g = domeMosque(scene, s, m); g.position.set(x, groundY(x, z), z); landDeco.push(g);
  }
  const rT = rng(5);
  for (let i = 0; i < 140; i++) { const sx = rT() < 0.5 ? -1 : 1, x = sx * (345 + rT() * 60), z = -600 + rT() * 1000; if (z > 360 && z < 440) continue; if (Math.abs(z) < 30) continue; kit.tree(scene, [x, groundY(x, z), z], 1.4 + rT()); }
  const lblEU = kit.label(camera, 'EUROPE', [-2.45, 3.25, -10], 0.75, { color: '#ffe08a' }), lblAS = kit.label(camera, 'ASIA', [2.75, 3.25, -10], 0.75, { color: '#ffe08a' });

  // ---------------- seabed detail ----------------
  {
    const r = rng(77), rocks = [], weeds = [];
    for (let i = 0; i < 420; i++) {
      const x = -300 + r() * 600, z = -170 + r() * 340; if (Math.abs(z) < 28) continue;
      const y = groundY(x, z); if (y > -4) continue;
      const s = 0.6 + r() * 2.2;
      if (r() < 0.55) rocks.push({ geo: new THREE.DodecahedronGeometry(s, 0), p: [x, y + s * 0.3, z], c: [0x8b8a83, 0x6f726f, 0xa39b88][i % 3], rx: r(), ry: r() * 3 });
      else weeds.push({ x, y, z, h: 2 + r() * 4, ph: r() * 6 });
    }
    colorMesh(scene, rocks);
    const wm = kit.mat(0x4f9a5a, { unique: true });
    const wg = new THREE.ConeGeometry(0.35, 1, 5); wg.translate(0, 0.5, 0);
    const weedMesh = new THREE.InstancedMesh(wg, wm, weeds.length); scene.add(weedMesh); weedMesh.frustumCulled = false;
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
    on(t => weeds.forEach((w, i) => { _e.set(Math.sin(t * 1.6 + w.ph) * 0.25, 0, Math.cos(t * 1.3 + w.ph) * 0.25); _q.setFromEuler(_e); weedMesh.setMatrixAt(i, _m.compose(_p.set(w.x, w.y, w.z), _q, _s.set(1, w.h, 1))); weedMesh.instanceMatrix.needsUpdate = true; }));
  }
  // trench outline (glows in S4)
  const trenchGlowMat = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0 });
  const trenchGlow = new THREE.Group(); scene.add(trenchGlow);
  for (let x = -TUBE_HALF; x < TUBE_HALF; x += 4) for (const sz of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.35, 0.6), trenchGlowMat); m.position.set(x + 2, tubeBot(x + 2) - 0.6, sz * 11.5); trenchGlow.add(m);
  }

  // ---------------- immersed tube: 11 elements ----------------
  const F = 616 / 1387, LS = [98.5, 135, 135, 135, 135, 110, 135, 135, 135, 135, 98.5].map(l => l * F);
  const segs = []; { let x = -TUBE_HALF; LS.forEach((L, k) => { const xc = x + L / 2; x += L;
    const g = tubeElement(scene, L - 0.4); const ang = Math.atan(36 * xc / (308 * 308));
    g.userData.final = new THREE.Vector3(xc, tubeBot(xc), 0); g.userData.ang = ang; g.rotation.z = ang; g.position.copy(g.userData.final); g.visible = false; segs.push(g); }); }
  const tubeMat = segs[0].userData.body.material;  // each colorMesh has its own material
  const segMats = segs.map(s => s.userData.body.material);
  // interior lights (seen in the x-ray finale)
  const tubeLights = new THREE.Group(); scene.add(tubeLights);
  for (let x = -TUBE_HALF + 2; x < TUBE_HALF - 2; x += 6) for (const z of [-3.8, 3.8]) {
    const m = kit.box(tubeLights, [3.2, 0.25, 0.8], 0xfff1b0, [x, tubeBot(x) + 7.2, z], { emissive: 0xffd36b, emissiveIntensity: 1.4 }); m.rotation.z = Math.atan(36 * x / (308 * 308)); m.castShadow = false;
  }
  tubeLights.visible = false;

  // ---------------- bored tunnels (twin bores, z = ±4.5) ----------------
  const RB = 3.3, BZ = [-4.5, 4.5];
  const boreY = x => -35.7 + (Math.abs(x) - 308) * 0.05;
  const liningMat = kit.mat(0xd8d3c8, { unique: true }); liningMat.side = THREE.DoubleSide;
  const ringMat = kit.mat(0x8e8a80, { unique: true });
  function boreRun(xa, xb) {                       // instanced pieces ordered from xa to xb (xa = launch end)
    const dir = Math.sign(xb - xa), n = Math.floor(Math.abs(xb - xa) / 3);
    const piece = new THREE.InstancedMesh(new THREE.CylinderGeometry(RB, RB, 3.02, 16, 1, true), liningMat, n * 2);
    const ring = new THREE.InstancedMesh(new THREE.TorusGeometry(RB + 0.05, 0.22, 4, 16), ringMat, n * 2);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), qr = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
    q.setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2); qr.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    for (let i = 0; i < n; i++) for (let b = 0; b < 2; b++) {
      const x = xa + dir * (i * 3 + 1.5);
      piece.setMatrixAt(i * 2 + b, m4.compose(p.set(x, boreY(x), BZ[b]), q, one));
      ring.setMatrixAt(i * 2 + b, m4.compose(p.set(x + 1.5 * dir, boreY(x), BZ[b]), qr, one));
    }
    [piece, ring].forEach(m => { m.frustumCulled = false; scene.add(m); });
    return { xa, dir, n, setTo(x) { const k = clamp(Math.floor((dir * (x - xa)) / 3), 0, n); piece.count = ring.count = k * 2; } };
  }
  const boreEU = boreRun(-620, -310), boreAS = boreRun(620, 347);
  // flexible joint assembly on the Asian side: three short lined sections per bore, two rubber gasket joints between them
  const jointPieces = [], jointRings = [];
  const gasketMat = kit.mat(0xff8a2b, { unique: true, emissive: 0xff6a00, emissiveIntensity: 0.2 });
  for (const z of BZ) for (const [xa, xb] of [[309, 320.6], [322.4, 333.6], [335.4, 347]]) {
    const L = xb - xa, xc = (xa + xb) / 2;
    const g = new THREE.Group(); g.position.set(xc, boreY(xc), z); scene.add(g);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(RB, RB, L, 16, 1, true), liningMat); c.rotation.z = Math.PI / 2; g.add(c);
    for (let x = -L / 2 + 1; x < L / 2; x += 3) { const r = new THREE.Mesh(new THREE.TorusGeometry(RB + 0.05, 0.22, 4, 16), ringMat); r.rotation.y = Math.PI / 2; r.position.x = x; g.add(r); }
    const st = new THREE.Mesh(new THREE.CylinderGeometry(RB + 0.12, RB + 0.12, 0.6, 16, 1, true), kit.mat(0x5d6470)); st.rotation.z = Math.PI / 2; st.position.x = L / 2 - 0.3; g.add(st);
    const st2 = st.clone(); st2.position.x = -L / 2 + 0.3; g.add(st2);
    jointPieces.push(g);
  }
  for (const z of BZ) for (const x of [321.5, 334.5]) {
    const g = new THREE.Group(); g.position.set(x, boreY(x), z); scene.add(g);
    for (const dx of [-0.45, 0.45]) { const r = new THREE.Mesh(new THREE.TorusGeometry(RB + 0.25, 0.45, 8, 20), gasketMat); r.rotation.y = Math.PI / 2; r.position.x = dx; g.add(r); }
    jointRings.push(g);
  }
  // European TBMs
  const tbms = BZ.map(z => { const g = tbm(scene, RB + 0.2); g.position.set(-620, boreY(-620), z); g.visible = false; return g; });

  // ---------------- ships ----------------
  const lane = [];
  const lanes = [[-150, 1], [-95, 1], [-40, 1], [35, -1], [95, -1], [150, -1]];
  for (let n = 0; n < 14; n++) {
    const [x, d] = lanes[n % lanes.length];
    const big = n % 3 === 0;
    const g = ship(scene, { L: big ? 95 : 60, W: big ? 15 : 11, hull: [0x2f3a4a, 0x7a2e2e, 0x2e4a6b, 0x3c5a3c][n % 4], seed: n + 3, stack: big ? 3 : 2 });
    lane.push({ g, x: x + ((n * 13) % 9) - 4, d, z0: -900 + ((n * 431) % 1600), v: 9 + (n % 4) * 2 });
  }
  const hookShip = (s, x, tm) => { s.x = x; s.z0 = 200 - 50.4 * tm - s.d * s.v * tm; };
  hookShip(lane[4], 17, 0.35); hookShip(lane[2], -15, 1.4); hookShip(lane[3], 16, 2.5); hookShip(lane[1], -16, 3.4); lane[5].z0 = -40; lane[0].z0 = -10;
  const laneZ = (s, t) => -900 + ((((s.z0 + s.d * s.v * t) + 900) % 1600) + 1600) % 1600;
  const ferries = [[-230, 9], [160, -8], [-120, 11], [300, -10]].map(([z, v], n) => ({ g: ferry(scene, [0x2f5fa8, 0xe86a5c, 0x2f5fa8, 0xf2b632][n]), z, v, x0: n * 170 }));
  // queue ships for the bridge beat
  const queue = [];
  const tanker = ship(scene, { L: 120, W: 18, hull: 0x7a2e2e, bottom: 0x3a3f47, seed: 91, stack: 4 });
  queue.push({ g: tanker, x: 20, z1: 70, z0: 360, a: T0(2) - 0.2, d: D(2) + 2.2, dir: -1 });
  [[-90, 130], [100, 120], [-20, 210], [-150, 230], [70, 240], [10, 330], [-110, 340]].forEach(([x, z], n) => {
    const g = ship(scene, { L: 60 + (n % 3) * 12, W: 11, hull: [0x2f3a4a, 0x2e4a6b, 0x3c5a3c][n % 3], seed: 50 + n, stack: 2 });
    queue.push({ g, x, z1: z, z0: z + 260 + n * 30, a: T0(3) - 0.6 + n * 0.25, d: 1.8, dir: -1 });
  });
  [[-60, -90], [80, -110], [-130, -190], [10, -200]].forEach(([x, z], n) => {
    const g = ship(scene, { L: 60, W: 11, hull: 0x2e4a6b, seed: 70 + n, stack: 2 });
    queue.push({ g, x, z1: z, z0: z - 260, a: T0(3) - 0.2 + n * 0.3, d: 1.8, dir: 1 });
  });
  queue.forEach(q => (q.g.visible = false));
  const honks = [kit.bubble(scene, 'HONK!', [0, 0, 0], 16), kit.bubble(scene, 'HONK!', [0, 0, 0], 14)]; honks.forEach(b => (b.visible = false));

  // ---------------- the naive bridge ----------------
  const bridge = new THREE.Group(); scene.add(bridge);
  const piers = [], decks = [];
  for (let x = -330; x <= 330; x += 44) {
    const gy = Math.min(groundY(x, 0), -1), h = 10 - gy;
    const p = kit.box(bridge, [3.2, h, 6], 0xc9c4ba, [x, gy, 0]); piers.push({ m: p, x, gy, h });
  }
  for (let x = -330; x < 330; x += 44) {
    const g = new THREE.Group(); g.position.set(x + 22, 10, 0); bridge.add(g);
    kit.box(g, [44, 1.8, 9], 0xb8bec4, [0, 0, 0]); kit.box(g, [44, 1.1, 0.3], 0xe8402f, [0, 1.8, 4.3]); kit.box(g, [44, 1.1, 0.3], 0xe8402f, [0, 1.8, -4.3]);
    kit.box(g, [44, 0.3, 0.3], 0x555b61, [0, 1.9, 1.2]); kit.box(g, [44, 0.3, 0.3], 0x555b61, [0, 1.9, -1.2]);
    decks.push({ g, x: x + 22, r: (x * 7) % 5 });
  }
  const bridgeTrain = new THREE.Group(); scene.add(bridgeTrain);
  for (let i = 0; i < 4; i++) { const c = trainCar(bridgeTrain, { front: i === 0, livery: 0xe8402f }); c.position.x = -i * 12.4; }
  bridge.visible = false; bridgeTrain.visible = false;
  const crack = kit.label(scene, 'CRACK!', [0, 30, 0], 10, { color: '#ffdd55' }); crack.visible = false;

  // ---------------- dry dock ----------------
  const dock = new THREE.Group(); scene.add(dock);
  const DW = DOCK.x1 - DOCK.x0, DD = DOCK.z1 - DOCK.z0, DXC = (DOCK.x0 + DOCK.x1) / 2, DZC = (DOCK.z0 + DOCK.z1) / 2;
  kit.box(dock, [DW, 1, DD], 0xb5afa4, [DXC, DOCK.y - 1, DZC]);
  kit.box(dock, [DW + 8, 16, 4], 0xcfc9be, [DXC, DOCK.y - 1, DOCK.z0 - 2]); kit.box(dock, [DW + 8, 16, 4], 0xcfc9be, [DXC, DOCK.y - 1, DOCK.z1 + 2]);
  kit.box(dock, [4, 16, DD + 8], 0xcfc9be, [DOCK.x1 + 2, DOCK.y - 1, DZC]);
  kit.box(dock, [40, 1, DD + 20], 0xd9d4cb, [DOCK.x1 + 22, 3.5, DZC]);
  kit.box(dock, [DW + 40, 1, 16], 0xd9d4cb, [DXC + 10, 3.5, DOCK.z0 - 12]);
  kit.box(dock, [DW + 40, 1, 16], 0xd9d4cb, [DXC + 10, 3.5, DOCK.z1 + 12]);
  for (let x = DOCK.x0; x < DOCK.x1; x += 12) for (const z of [DOCK.z0 - 4.3, DOCK.z1 + 4.3]) kit.box(dock, [0.3, 1.2, 0.3], 0xf2b632, [x, 4.4, z]);
  const gate = kit.box(dock, [4, 16, DD + 10], 0x5d6470, [DOCK.x0 - 2, DOCK.y - 1, DZC]);
  const dockWater = new THREE.Mesh(new THREE.PlaneGeometry(DW + 20, DD), waterMat); dockWater.rotation.x = -Math.PI / 2; dockWater.position.set(DXC - 10, DOCK.y - 2, DZC); scene.add(dockWater);
  const elA = tubeElement(dock, 59.6), elB = tubeElement(dock, 59.6);
  elA.position.set(DXC - 30, DOCK.y, DOCK.z0 + 13); elB.position.set(DXC + 32, DOCK.y, DOCK.z1 - 13);
  const elBodies = [elA, elB].map(e => e.userData.body);
  // steel shell / rebar cages
  const rebar = new THREE.Group(); dock.add(rebar);
  const rbMat = kit.mat(0xd9823b, { unique: true });
  for (const e of [elA, elB]) for (let x = -29; x <= 29; x += 2.4) {
    const g = new THREE.Group(); g.position.set(e.position.x + x, DOCK.y + 0.9, e.position.z); rebar.add(g);
    kit.box(g, [0.18, 7.2, 0.18], 0, [0, 0, -7.2], { material: rbMat }); kit.box(g, [0.18, 7.2, 0.18], 0, [0, 0, 7.2], { material: rbMat });
    kit.box(g, [0.18, 7.2, 0.18], 0, [0, 0, 0], { material: rbMat }); kit.box(g, [0.18, 0.18, 15], 0, [0, 7.1, 0], { material: rbMat });
  }
  const crA = kit.crane(scene, [DOCK.x0 + 50, DOCK.z0 - 26], 44, 42), crB = kit.crane(scene, [DOCK.x0 + 120, DOCK.z1 + 26], 50, 46);
  const workers = kit.crowd(dock, 34, [DOCK.x0 + 8, DOCK.z0 + 3, DOCK.x1 - 8, DOCK.z1 - 3], DOCK.y, 12);
  workers.forEach(w => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), kit.mat(0xf2b632)); o.position.y = 1.62; w.add(o); });
  const mixers = [];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 1.2, 2.6], 0x3f4347, [0, 0.4, 0]); kit.box(g, [2.2, 2.4, 2.6], 0xf4f1ea, [2.6, 1.2, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 0.8, 4, 10), kit.mat(0xe86a5c)); drum.rotation.z = Math.PI / 2 - 0.25; drum.position.set(-1.2, 2.8, 0); g.add(drum);
    g.userData.drum = drum; mixers.push(g);
  }
  // tugs + tow lines
  const tugs = [0, 1].map(n => ship(scene, { L: 18, W: 6, hull: 0xe86a5c, bottom: 0x3a3f47, seed: 200 + n, stack: 0, house: 0xf4f1ea }));
  const towMat = kit.mat(0x222222);
  const tows = [0, 1].map(() => { const g = new THREE.CylinderGeometry(0.15, 0.15, 1, 6); g.translate(0, 0.5, 0); const m = new THREE.Mesh(g, towMat); scene.add(m); return m; });
  const setRod = (m, a, b) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); m.position.copy(A); m.scale.set(1, Math.max(0.01, A.distanceTo(B)), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); };
  tugs.forEach(g => (g.visible = false)); tows.forEach(m => (m.visible = false));

  // ---------------- currents: fish, halocline, arrows ----------------
  const SPLIT = -18;
  const vCur = y => (y > SPLIT ? 7 : -4.5);
  const schools = [];
  { const r = rng(31);
    for (let s = 0; s < 14; s++) {
      const top = s % 2 === 0, cx = s < 10 ? -28 + r() * 36 : -150 + r() * 300, cy = top ? -5 - r() * 10 : -24 - r() * 18, n = 7 + Math.floor(r() * 6);
      const col = top ? [0xf2c14e, 0xffffff, 0x9fd3e6][s % 3] : [0xe86a5c, 0xd0d6dc, 0x6cc3a0][s % 3];
      const fs = []; for (let i = 0; i < n; i++) { const f = fish(scene, col, 0.9 + r() * 0.5); fs.push({ f, o: [(r() - 0.5) * 9, (r() - 0.5) * 4, (r() - 0.5) * 9], ph: r() * 6 }); }
      schools.push({ fs, cx, cy, z0: -200 + r() * 400, v: vCur(cy) * (0.9 + r() * 0.4) });
    } }
  const haloTex = speckleTex({ base: '#5fc8e8', seed: 17, period: 14, specks: [{ color: '#ffffff', n: 220, r0: 3, r1: 9, flat: 0.4 }, { color: '#1d6f8f', n: 160, r0: 3, r1: 8, flat: 0.4 }] });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(700, 500, 60, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, map: haloTex, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false }));
  { const uv = halo.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * 700, (uv.getY(i) - 0.5) * 500); }
  halo.rotation.x = -Math.PI / 2; halo.position.y = SPLIT; scene.add(halo);
  const haloPos = halo.geometry.attributes.position, haloBase = Float32Array.from(haloPos.array);
  const arrows = [];
  { const am = [new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.85 }), new THREE.MeshBasicMaterial({ color: 0xff8a6b, transparent: true, opacity: 0.85 })];
    for (let i = 0; i < 24; i++) {
      const top = i % 2 === 0, g = new THREE.Group(); scene.add(g);
      const head = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 3), am[top ? 0 : 1]); head.rotation.x = Math.PI / 2 * (top ? 1 : -1); g.add(head);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 4), am[top ? 0 : 1]); tail.position.z = top ? -3 : 3; g.add(tail);
      arrows.push({ g, top, x: -40 + (i * 37) % 120, y: top ? -6 - (i % 3) * 3.5 : -26 - (i % 4) * 4, z0: (i * 53) % 160 });
    } }
  const lblFresh = kit.label(scene, 'FRESHER · SOUTH', [0, 0, 0], 3.2, { color: '#fff3a0' }), lblSalty = kit.label(scene, 'SALTIER · NORTH', [0, 0, 0], 3.2, { color: '#ffb59e' });
  [lblFresh, lblSalty].forEach(l => (l.visible = false));

  // ---------------- immersion rig ----------------
  const RIGK = 5, rigSeg = segs[RIGK], rf = rigSeg.userData.final;
  const rig = catamaran(scene, 72, 26); rig.position.set(rf.x, 0, 0); rig.visible = false;
  const hang = [0, 1, 2, 3].map(() => { const g = new THREE.CylinderGeometry(0.12, 0.12, 1, 6); g.translate(0, 0.5, 0); const m = new THREE.Mesh(g, kit.mat(0x333333)); scene.add(m); m.visible = false; return m; });
  const anchors = [];
  for (let i = 0; i < 13; i++) {
    const a = (i / 13) * Math.PI * 2 + 0.2, ax = rf.x + Math.cos(a) * 34, az = Math.sin(a) * 15;
    const bx = rf.x + Math.cos(a) * 150, bz = Math.sin(a) * 140;
    const m = kit.rod(scene, [ax, -1, az], [bx, groundY(bx, bz) + 0.5, bz], 0.18, 0x2d3a46); m.visible = false;
    const blk = kit.box(scene, [2.5, 1.5, 2.5], 0x3f4347, [bx, groundY(bx, bz), bz]); blk.visible = false;
    anchors.push(m, blk);
  }
  const lblCount = liveLabel(camera, [0, 3.05, -10], 0.9, { maxChars: 9 }); lblCount.visible = false;
  const lblDepth = kit.label(camera, '≈ 60 m DEEP', [0, -3.0, -10], 0.75, { color: '#bff3ff' }); lblDepth.visible = false;
  const depthRod = kit.rod(scene, [0, -0.5, 16], [0, tubeBot(0), 16], 0.35, 0xffd36b, { emissive: 0xffd36b, emissiveIntensity: 0.8 }); depthRod.visible = false;

  // ---------------- fault ----------------
  const faultMat = new THREE.MeshBasicMaterial({ color: 0xff3a2e, fog: false, transparent: true, opacity: 0.9 });
  const fault = new THREE.Group(); scene.add(fault);
  { let z = 560; for (let x = -1400; x < 1400; x += 30) { const z2 = 560 + Math.sin(x * 0.013) * 40 + ((x * 7919) % 23); const m = new THREE.Mesh(new THREE.BoxGeometry(31, 0.6, 6), faultMat); m.position.set(x + 15, 0.6, (z + z2) / 2); m.rotation.y = -Math.atan2(z2 - z, 30); fault.add(m); z = z2; } }
  fault.visible = false;
  const lblFault = kit.label(camera, 'FAULT LINE · 16 km', [0, 3.0, -10], 0.8, { color: '#ffd0c8' }); lblFault.visible = false;
  const faultArrow = kit.rod(scene, [0, 2, 0], [0, 2, 540], 1.2, 0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }); faultArrow.visible = false;

  // ---------------- labels for joints / TBM / dig / dock ----------------
  const lblJoint = kit.label(scene, 'FLEXIBLE JOINT', [334.5, boreY(334) + 8.5, 4.5], 1.5, { color: '#ffd2a8' }); lblJoint.visible = false;
  const lbl135 = kit.label(camera, '135 m LONG', [0, 3.3, -10], 0.75), lbl18k = kit.label(camera, '≈ 18,000 t', [0, 2.1, -10], 0.75, { color: '#ffe08a' });
  [lbl135, lbl18k].forEach(l => (l.visible = false));
  const dimRod = kit.rod(scene, [elA.position.x - 29.8, DOCK.y + 10.5, elA.position.z], [elA.position.x + 29.8, DOCK.y + 10.5, elA.position.z], 0.25, 0xffd36b, { emissive: 0xffd36b, emissiveIntensity: 0.6 }); dimRod.visible = false;
  const lbl10 = kit.label(camera, '≈ 10 km OF BORED TUNNEL', [0, 3.1, -10], 0.65), lbl37 = kit.label(camera, '37 SHIPWRECKS', [0, 3.1, -10], 0.8, { color: '#ffe0b0' });
  const lbl50k = kit.label(camera, '≈ 50,000 SHIPS A YEAR', [0, -3.25, -10], 0.7), lbl2013 = kit.label(camera, '2013', [0, 3.0, -10], 1.1, { color: '#ffe08a' });
  [lbl10, lbl37, lbl50k, lbl2013].forEach(l => (l.visible = false));

  // ---------------- Yenikapı dig ----------------
  const dig = new THREE.Group(); scene.add(dig);
  const PXc = (PIT.x0 + PIT.x1) / 2, PZc = (PIT.z0 + PIT.z1) / 2;
  kit.box(dig, [PIT.x1 - PIT.x0, 0.3, PIT.z1 - PIT.z0], 0x9a7b55, [PXc, PIT.y - 0.3, PZc]);
  for (const [w, d, x, z] of [[PIT.x1 - PIT.x0 + 2, 1, PXc, PIT.z0 - 0.5], [PIT.x1 - PIT.x0 + 2, 1, PXc, PIT.z1 + 0.5], [1, PIT.z1 - PIT.z0, PIT.x0 - 0.5, PZc], [1, PIT.z1 - PIT.z0, PIT.x1 + 0.5, PZc]])
    kit.box(dig, [w, 10.5, d], 0x5d6470, [x, PIT.y - 0.5, z]);
  const wrecks = []; { const r = rng(37); for (let i = 0; i < 37; i++) {
    const col = i % 8, row = Math.floor(i / 8); const x = PIT.x0 + 8 + col * 13.5 + (r() - 0.5) * 3, z = PIT.z0 + 8 + row * 13 + (r() - 0.5) * 3;
    const g = wreck(dig, 8 + r() * 6, 0.9 + r() * 0.3); g.position.set(x, PIT.y - 0.1, z); g.rotation.y = (r() - 0.5) * 0.9; wrecks.push(g); } }
  const diggers = kit.crowd(dig, 26, [PIT.x0 + 4, PIT.z0 + 4, PIT.x1 - 4, PIT.z1 - 4], PIT.y, 41);
  diggers.forEach(p => { const h = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), kit.mat(0xffffff)); h.position.y = 1.62; p.add(h); });
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(PIT.x0 + 10 + i * 26, 4.2, PIT.z0 - 12); dig.add(g);
    kit.box(g, [9, 3, 6], 0xf4f1ea, [0, 0, 0]); const roof = kit.box(g, [9.4, 0.4, 4.4], 0xe8402f, [0, 3.4, -1.4]); roof.rotation.x = 0.5; const roof2 = kit.box(g, [9.4, 0.4, 4.4], 0xe8402f, [0, 3.4, 1.4]); roof2.rotation.x = -0.5; }

  // ---------------- station (Gus gag) ----------------
  const ST = new THREE.Vector3(0, 0, -1700);
  const station = new THREE.Group(); station.position.copy(ST); scene.add(station);
  kit.box(station, [90, 1.2, 40], 0xd8d3c8, [0, 0, 18]);                    // platform (front)
  kit.box(station, [90, 0.3, 10], 0x6e6a63, [0, -0.3, -6]);                // track bed
  for (const z of [-4.6, -7.4]) kit.box(station, [90, 0.25, 0.25], 0x8e959c, [0, 0, z]);
  { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const cg = cv.getContext('2d'); cg.fillStyle = '#a9cfe0'; cg.fillRect(0, 0, 64, 64); cg.fillStyle = '#6f9bb0'; cg.fillRect(0, 0, 64, 3); cg.fillRect(0, 0, 3, 64);
    const tt = new THREE.CanvasTexture(cv); tt.colorSpace = THREE.SRGBColorSpace; tt.wrapS = tt.wrapT = THREE.RepeatWrapping; tt.repeat.set(1 / 1.2, 1 / 1.2);
    const wm = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tt, roughness: 0.6 }); const w = new THREE.Mesh(new THREE.PlaneGeometry(90, 12), wm); w.position.set(0, 5.7, -11.45); station.add(w);
    const uv = w.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * 90, (uv.getY(i) - 0.5) * 12); }
  kit.box(station, [90, 12, 1], 0x9fc6d8, [0, -0.3, -12]);                 // back wall
  kit.box(station, [90, 1.2, 1.02], 0xe8402f, [0, 4.6, -11.98]);
  kit.box(station, [90, 1, 52], 0xeeeeea, [0, 11, 12]);                    // ceiling
  for (let x = -40; x <= 40; x += 6) kit.box(station, [4, 0.2, 0.8], 0xfff1b0, [x, 10.8, 4], { emissive: 0xffd36b, emissiveIntensity: 1.2 });
  for (let x = -36; x <= 36; x += 18) kit.box(station, [1.2, 9.8, 1.2], 0xcfc9be, [x, 1.2, 10]);
  kit.box(station, [1, 12, 52], 0xb9c8cf, [-45, -0.3, 12]); kit.box(station, [1, 12, 52], 0xb9c8cf, [45, -0.3, 12]);
  const signASIA = kit.label(station, 'ASIA', [-8, 6.4, -1.5], 1.3, { color: '#ffe08a' });
  const passengers = kit.crowd(station, 12, [4, 2, 34, 12], 1.2, 61);
  const stTrain = new THREE.Group(); station.add(stTrain);
  for (let i = 0; i < 5; i++) { const c = trainCar(stTrain, { front: i === 0, livery: 0xe8402f, open: i === 2 }); c.position.x = -i * 12.4; }
  stTrain.position.set(0, 0, -6);
  const gus = kit.pigeon(scene, 0.75); gus.visible = false;
  const passport = new THREE.Group(); gus.add(passport); passport.position.set(1.15, 1.0, 0);
  kit.box(passport, [0.08, 0.55, 0.42], 0x7a1f2b, [0, -0.27, 0]); kit.box(passport, [0.09, 0.12, 0.2], 0xf2c14e, [0, -0.02, 0]);
  const stampBub = kit.bubble(scene, 'Stamp, please!', [0, 0, 0], 1.0); stampBub.visible = false;
  const nextBub = kit.bubble(scene, 'Next?', [0, 0, 0], 3.2); nextBub.visible = false;

  // ---------------- finale train in the tube ----------------
  const tubeTrain = new THREE.Group(); scene.add(tubeTrain);
  const ttCars = []; for (let i = 0; i < 6; i++) { const c = trainCar(tubeTrain, { front: i === 0, livery: 0xe8402f }); ttCars.push(c); }
  tubeTrain.visible = false;
  const placeTubeTrain = (head) => ttCars.forEach((c, i) => { const x = head - i * 12.4; c.position.set(x, tubeBot(x) + 0.9, 3.8); c.rotation.z = Math.atan(36 * x / (308 * 308)); c.visible = Math.abs(x) < TUBE_HALF; });
  const gusShip = ship(scene, { L: 80, W: 13, hull: 0x2e4a6b, seed: 777, stack: 3 }); gusShip.visible = false;

  // ---------------- titles ----------------
  const title = kit.label(camera, 'MARMARAY', [0, 2.95, -10], 1.05), sub = kit.label(camera, 'Istanbul · Europe ⇄ Asia · 2013', [0, 1.55, -10], 0.42);
  [title, sub].forEach(l => (l.visible = false));

  // ---------------- underwater / underground dressing ----------------
  const marine = particleField(scene, 4500, [80, 50, 80], { color: 0xeaffff, size: 0.42, opacity: 0.85, seed: 5 });
  const soil = particleField(scene, 1600, [80, 50, 80], { color: 0xd9bf94, size: 0.45, opacity: 0.85, seed: 8 });
  const shafts = []; { const r = rng(55), sm2 = new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 46; i++) { const w = 3 + r() * 7, m = new THREE.Mesh(new THREE.PlaneGeometry(w, 70), sm2); m.position.set(-300 + r() * 600, -35, -120 + r() * 240); scene.add(m); shafts.push({ m, x: m.position.x, ph: r() * 6 }); } }
  const uwCanvas = document.createElement('canvas'); uwCanvas.width = 2; uwCanvas.height = 256;
  const uwTex = new THREE.CanvasTexture(uwCanvas); uwTex.colorSpace = THREE.SRGBColorSpace;
  let uwK = -1;
  const drawUW = k => { if (Math.abs(k - uwK) < 1e-3) return; uwK = k; const g = uwCanvas.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    const top = new THREE.Color(0x5fc3d9).lerp(new THREE.Color(0xd9b87a), k * 0.6), bot = new THREE.Color(0x14506a).lerp(new THREE.Color(0x3d4a5a), k * 0.4);
    gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(1, '#' + bot.getHexString()); g.fillStyle = gr; g.fillRect(0, 0, 2, 256); uwTex.needsUpdate = true; };
  drawUW(0);
  const fogUW = new THREE.Color(0x2b8aa6), fogUG = new THREE.Color(0x5e4c3c), bgUG = new THREE.Color(0x4d3e31);
  const horDay = new THREE.Color(P.skyHorizon), horGold = new THREE.Color('#ffe2b8');
  let skyTex = scene.background, goldK = 0;

  // all overlays draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const sprites = []; scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) sprites.push(o); });

  // ---------------- timeline ----------------
  on(t => {
    scene.background = skyTex; goldK = prog(t, T0(20) - 0.3, 1.6); setGolden(goldK); skyTex = scene.background;
    texWater.offset.set(t * 0.004, t * 0.012); ripple.offset.set(t * 0.01, -t * 0.02);
    sun.target.position.set(0, 0, 0);

    // S0 labels
    showPop(lblEU, t, 0, T0(1), 0.3); showPop(lblAS, t, 0, T0(1), 0.9);

    // lane ships + ferries (hidden while the bridge stands)
    const bridgeEra = t >= T0(1) && t < T0(4);
    lane.forEach(s => { const z = laneZ(s, t); s.g.visible = !bridgeEra; s.g.position.set(s.x, Math.sin(t * 1.3 + s.z0) * 0.15, z); s.g.rotation.y = s.d > 0 ? -Math.PI / 2 : Math.PI / 2;
      if (t >= T0(12) && t < T0(13)) s.g.rotation.z = Math.sin(t * 9 + s.z0) * 0.04; else s.g.rotation.z = 0; });
    ferries.forEach(f => { const span = 520, u = ((f.x0 + Math.abs(f.v) * t) % (2 * span)); const x = -260 + (u < span ? u : 2 * span - u); const dirp = (u < span ? 1 : -1) * Math.sign(f.v);
      f.g.position.set(Math.sign(f.v) > 0 ? x : -x, 0, f.z); f.g.rotation.y = dirp > 0 ? 0 : Math.PI; });

    // S1 bridge build + train, S2-3 queue and collapse
    bridge.visible = bridgeEra; bridgeTrain.visible = t >= T0(1) + 0.4 && t < T0(4);
    const fall = prog(t, T1(3) - 1.3, 1.3, ease.in);
    piers.forEach((p, i) => { const k = prog(t, T0(1) + i * 0.06, 0.6, ease.out); const s = Math.max(0.01, k * (1 - fall)); p.m.scale.y = s; p.m.position.y = p.gy + p.h * s / 2; });
    decks.forEach((d, i) => { const k = prog(t, T0(1) + 0.5 + i * 0.05, 0.5, ease.out); d.g.visible = k > 0.01; d.g.scale.set(Math.max(0.01, k), 1, 1);
      const f = clamp(fall * 1.2 - (i % 4) * 0.06); d.g.position.y = 10 - 22 * f * f; d.g.rotation.z = (d.r - 2) * 0.12 * f; d.g.rotation.x = (i % 2 ? 1 : -1) * 0.2 * f; });
    bridgeTrain.position.set(-190 + (t - T0(1) - 0.4) * 46, 11, 0); bridgeTrain.visible = bridgeTrain.visible && fall < 0.05;
    showPop(crack, t, T1(3) - 1.35, T0(4)); crack.position.set(40, 34, 0);
    queue.forEach(q => { q.g.visible = t >= T0(2) - 0.3 && t < T0(4); const k = prog(t, q.a, q.d, ease.out); q.g.position.set(q.x, Math.sin(t * 1.5 + q.x) * 0.2, lerp(q.z0, q.z1, k)); q.g.rotation.y = q.dir < 0 ? Math.PI / 2 : -Math.PI / 2; });
    honks.forEach((b, n) => { const q = queue[[0, 3][n]]; b.position.set(q.g.position.x - 4, 30, q.g.position.z); showPop(b, t, T0(3) + 0.3 + n * 0.9, T1(3) - 1.3); });
    showPop(lbl50k, t, at(/^50/, T0(3), T0(3) + 0.4), T0(4));

    // S4 trench glow
    trenchGlowMat.opacity = inS(t, 4) ? 0.25 + 0.6 * Math.abs(Math.sin((t - T0(4)) * 4)) : 0;

    // S5-S7 dry dock
    const cast = prog(t, T0(5) + 0.6, D(5) - 0.6, ease.inOut);
    elBodies.forEach((b, i) => { const k = clamp(cast * 1.15 - i * 0.15); b.scale.y = Math.max(0.03, k); });
    [elA, elB].forEach((e, i) => e.userData.bulk.forEach(bk => (bk.visible = cast > 0.95)));
    rebar.visible = cast < 0.98; rebar.children.forEach((g, i) => (g.scale.y = Math.max(0.01, prog(t, T0(5) + 0.1 + (i % 25) * 0.02, 0.5, ease.out))));
    crA.aim(DOCK.x0 + 40 + Math.sin(t * 0.8) * 25, 10, DOCK.z0 + 14); crB.aim(DOCK.x0 + 110 + Math.cos(t * 0.7) * 25, 10, DOCK.z1 - 14);
    workers.forEach((w, n) => { const x0 = w.userData.x0 ?? (w.userData.x0 = w.position.x); w.position.x = DOCK.x0 + 8 + ((x0 - DOCK.x0 - 8 + t * (1.5 + (n % 4) * 0.5) * (n % 2 ? 1 : -1)) % (DW - 16) + (DW - 16)) % (DW - 16); w.visible = t < T0(7) + 0.4; });
    mixers.forEach((m, i) => { const u = ((t * 9 + i * 50) % 220); m.position.set(DOCK.x0 + u, 4, DOCK.z0 - 10 + (i % 2) * 2.5); m.userData.drum.rotation.y = t * 3; });
    const flood = prog(t, T0(7) - 0.1, D(7) * 0.45, ease.inOut), outK = prog(t, T0(7) + D(7) * 0.35, D(7) * 0.75 + 0.4, ease.in);
    dockWater.visible = t >= T0(7) - 0.1 && t < T0(8); dockWater.position.y = lerp(DOCK.y - 2, -0.05, flood);
    gate.position.y = DOCK.y - 1 + 8 - 18 * prog(t, T0(7) + D(7) * 0.3, 0.6) ;
    if (t < T0(7) + D(7) * 0.3) gate.position.y = DOCK.y - 1 + 8;
    elA.position.y = DOCK.y + 4.2 * flood; elA.position.x = DXC - 30 - 140 * outK;
    tugs.forEach((g, i) => { g.visible = t >= T0(7) && t < T0(8); g.position.set(elA.position.x - 52 - i * 4, 0, elA.position.z + (i ? -9 : 9)); g.rotation.y = Math.PI; });
    tows.forEach((m, i) => { m.visible = tugs[i].visible; if (m.visible) setRod(m, [tugs[i].position.x + 8, 2, tugs[i].position.z], [elA.position.x - 29, DOCK.y + 4.2 * flood + 8.6, elA.position.z + (i ? -4 : 4)]); });
    showPop(lbl135, t, at(/^135/, T0(6), T0(6) + 0.6) - 0.1, T0(7)); showPop(lbl18k, t, at(/^18/, T0(6), T0(6) + 2.5) - 0.1, T0(7));
    dimRod.visible = inS(t, 6); kit.growRod(dimRod, inS(t, 6) ? prog(t, T0(6) + 0.2, 1.2) : 0);

    // S8-S9 currents
    const curOn = t >= T0(8) && t < T0(10);
    arrows.forEach(a => { a.g.visible = curOn; const v = a.top ? 12 : -8; const z = -70 + ((((a.z0 + v * (t - T0(8))) % 140) + 140) % 140); a.g.position.set(a.x, a.y, z); });
    halo.material.opacity = curOn ? 0.5 : 0; haloTex.offset.set(t * 0.02, -t * 0.03);
    if (curOn) { for (let i = 0; i < haloPos.count; i++) { const x = haloBase[i * 3], y = haloBase[i * 3 + 1]; haloPos.setZ(i, Math.sin(x * 0.05 + t * 2) * 0.8 + Math.cos(y * 0.07 - t * 1.6) * 0.6); } haloPos.needsUpdate = true; }
    showPop(lblFresh, t, T0(9) + 0.2, T0(10)); showPop(lblSalty, t, T0(9) + 1.6, T0(10));
    lblFresh.position.set(5, -4, 22); lblSalty.position.set(5, -40, 22);
    schools.forEach(s => { const zc = -200 + ((((s.z0 + s.v * t) + 200) % 400) + 400) % 400; s.fs.forEach((f, i) => {
      f.f.position.set(s.cx + f.o[0] + Math.sin(t * 1.3 + f.ph) * 0.8, s.cy + f.o[1] + Math.sin(t * 2 + f.ph) * 0.4, zc + f.o[2]);
      f.f.rotation.y = s.v > 0 ? -Math.PI / 2 : Math.PI / 2; f.f.userData.tail.rotation.y = Math.sin(t * 14 + f.ph) * 0.5; }); });

    // S10-S11 rig + segment placement
    const rigOn = t >= T0(10) && t < T0(12);
    rig.visible = rigOn; anchors.forEach(a => (a.visible = rigOn));
    const lower = prog(t, T0(10) + 0.3, D(10) + 0.4, ease.inOut);
    const placed = [];
    segs.forEach((g, k) => {
      const fpos = g.userData.final;
      if (k === RIGK) {
        g.visible = t >= T0(10);
        const y = lerp(-9, fpos.y, lower); g.position.set(fpos.x, y, 0); g.rotation.z = g.userData.ang * lower;
        if (lower >= 1) placed.push(k);
        return;
      }
      const order = [4, 6, 3, 7, 2, 8, 1, 9, 0, 10].indexOf(k);
      const t0 = T0(11) + 0.15 + order * (D(11) - 1.0) / 10;
      const kk = prog(t, t0, 0.55, ease.out);
      g.visible = t >= t0; g.position.set(fpos.x, fpos.y + 26 * (1 - kk), 0); g.rotation.z = g.userData.ang;
      if (kk >= 1) placed.push(k);
    });
    hang.forEach((m, i) => { m.visible = rigOn && lower < 1; if (m.visible) { const sx = i < 2 ? -1 : 1, sz = i % 2 ? -1 : 1; const p = rigSeg.position;
      setRod(m, [p.x + sx * 22, p.y + 9.2, sz * 5.6], [p.x + sx * 22, 1, sz * 13]); } });
    lblCount.visible = t >= T0(11) && t < T0(12);
    if (lblCount.visible) lblCount.userData.set(`${placed.length} / 11`);
    showPop(lblDepth, t, at(/^60/, T0(11), T0(11) + 2.5) - 0.1, T0(12)); depthRod.visible = lblDepth.visible;

    // S12 fault
    fault.visible = t >= T0(12) && t < T0(13); faultMat.opacity = 0.55 + 0.45 * Math.abs(Math.sin(t * 6));
    showPop(lblFault, t, at(/^16/, T0(12), T0(12) + 0.5) - 0.1, T0(13));
    faultArrow.visible = fault.visible; kit.growRod(faultArrow, fault.visible ? prog(t, T0(12) + 0.4, 1.4) : 0);

    // S13-S14 flexible joints shake
    const quake = t >= T0(13) && t < T0(15) ? Math.max(0, Math.sin(clamp((t - T0(14) - 0.6) / 3.6) * Math.PI)) : 0;
    jointPieces.forEach((g, i) => { const ph = i % 3; g.rotation.z = quake * 0.05 * Math.sin(t * 13 + ph * 2.1); g.rotation.y = quake * 0.04 * Math.sin(t * 11 + ph * 1.7); g.position.y = boreY(g.position.x) + quake * 0.4 * Math.sin(t * 15 + ph); });
    jointRings.forEach((g, i) => { g.scale.x = 1 + quake * 0.9 * (0.5 + 0.5 * Math.sin(t * 13 + i)); g.position.y = boreY(g.position.x) + quake * 0.4 * Math.sin(t * 15 + 0.5 + (i % 2)); });
    gasketMat.emissiveIntensity = 0.2 + (t >= T0(13) && t < T0(15) ? 0.9 * (0.5 + 0.5 * Math.sin(t * 8)) : 0);
    showPop(lblJoint, t, T0(14) + 1.6, T0(15));

    // S15-S16 TBMs
    const drive = prog(t, T0(15), T1(16) - T0(15) - 0.3, ease.linear);
    const tx = t < T0(15) ? -620 : lerp(-610, -318, drive);
    tbms.forEach(g => { g.visible = t >= T0(15) && t < T0(17); g.position.set(tx, boreY(tx), g.position.z); g.userData.head.rotation.x = t * 5; });
    boreEU.setTo(t < T0(15) ? -620 : t >= T0(17) ? -300 : tx - 6); boreAS.setTo(300);
    showPop(lbl10, t, at(/^10$/, T0(16), T0(16) + 1.2) - 0.1, T0(17));

    // S17 dig
    diggers.forEach((p, n) => { p.rotation.x = 0.35 + Math.sin(t * 6 + n) * 0.25; p.position.y = PIT.y + Math.abs(Math.sin(t * 3 + n)) * 0.1; });
    showPop(lbl37, t, at(/^37/, T0(17), T0(17) + 2.5) - 0.1, T0(18));
    wrecks.forEach((w, i) => { const k = inS(t, 17) ? prog(t, T0(17) + 0.4 + i * 0.05, 0.4, ease.back) : 1; w.scale.setScalar(Math.max(0.01, k)); });

    gusShip.visible = t >= T0(20); gusShip.position.set(-70, Math.sin(t * 1.2) * 0.2, -120 + (t - T0(20)) * 9); gusShip.rotation.y = -Math.PI / 2; gusShip.updateMatrixWorld();
    // S18 station + Gus gag
    const arr = prog(t, T0(18) - 0.6, 2.2, ease.out);
    stTrain.position.x = lerp(90, 14, arr);
    passengers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = 2 + ((x0 - 2 + t * (1.2 + (n % 3) * 0.4)) % 34); p.position.y = 1.2 + Math.abs(Math.sin(t * 6 + n)) * 0.1; });
    let gOn = false;
    if (inS(t, 18)) {
      gOn = true; gus.scale.setScalar(0.75); const hop = prog(t, T0(18) + 1.5, 1.4, ease.inOut);
      const gx = stTrain.position.x - 24.8 + 1.5, z = lerp(-6, 1.5, hop), y = lerp(2.2, 1.2, hop) + Math.abs(Math.sin(hop * Math.PI * 3)) * 0.9 * (hop < 1 ? 1 : 0);
      gus.position.set(ST.x + gx, ST.y + y, ST.z + z); gus.rotation.y = hop < 1 ? -Math.PI / 2 : -Math.PI / 2 + 0.6 + Math.sin(t * 3) * 0.15; gus.userData.flap(t, hop > 0.05 && hop < 0.95);
      passport.visible = true; passport.rotation.x = hop >= 1 ? Math.sin(t * 8) * 0.25 : 0;
    } else if (t >= T0(21) - 0.2) {
      gOn = true; passport.visible = false; const k = prog(t, T0(21) - 0.2, 1.3, ease.out);
      const top = new THREE.Vector3(-40 + 3, 20.1, 0).applyMatrix4(gusShip.matrixWorld);
      gus.scale.setScalar(2.2); gus.position.set(top.x + lerp(-30, 0, k), top.y + lerp(22, 0, k), top.z + lerp(-20, 0, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.2 * (k >= 1); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    stampBub.position.set(gus.position.x + 0.2, gus.position.y + 1.6, gus.position.z); showPop(stampBub, t, T0(18) + 3.0, T0(19));
    nextBub.position.set(gus.position.x + 0.5, gus.position.y + 3.4, gus.position.z); showPop(nextBub, t, T0(21) + 0.9, 1e9);

    // S19-S20 finale train + x-ray tube
    const xr = t >= T0(19) ? prog(t, T0(19), 0.6) : 0;
    segMats.forEach(m => { m.transparent = xr > 0; m.opacity = 1 - 0.62 * xr; m.depthWrite = xr < 0.5; });
    tubeLights.visible = xr > 0.3;
    tubeTrain.visible = t >= T0(19);
    if (tubeTrain.visible) placeTubeTrain(-235 + (t - T0(19)) * 30);
    showPop(lbl2013, t, at(/^2013/, T0(19), T0(19) + 1.5) - 0.1, T0(20));
    waterMat.opacity = lerp(0.9, 0.55, prog(t, T0(20) + 1.2, 1.5));

    // S20-S21 titles + Gus ship
    showPop(title, t, T0(20) + 0.6, T0(21)); showPop(sub, t, T0(20) + 1.1, T0(21));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const e1 = elA.position, R0 = rigSeg.userData.final;
  dir.add({ t0: 0, from: { pos: [-1, 8, 200], look: [-26, 5, 110] }, to: { pos: [1, 10, 20], look: [24, 7, -90] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(1), from: { pos: [-205, 14, 20], look: [-160, 10, 0] }, to: { pos: [-95, 16, 17], look: [-50, 10, 0] }, ease: ease.linear, push: 0, drift: 0.25 })
    .add({ t0: T0(2), from: { pos: [55, 13, 30], look: [20, 14, 140] }, to: { pos: [-90, 85, -110], look: [0, 6, 140] }, push: 0, drift: 0.15 })
    .add({ t0: T0(4), from: { pos: [-30, 14, 50], look: [0, -20, 0] }, to: { pos: [-40, -44, 16], look: [20, -52, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(5), from: { pos: [338, 12, 368], look: [395, -6, 392] }, to: { pos: [440, 0, 377], look: [462, -5, 410] }, ease: ease.linear, push: 0, drift: 0.2 })
    .follow(T0(7), (t, u) => { const p = elA.position; return { pos: [p.x - 72 + 14 * u, 19 - 4 * u, p.z - 30 + 4 * u], look: [p.x - 6, -2, p.z] }; })
    .add({ t0: T0(8), from: { pos: [-62, -12, -42], look: [0, -20, 5] }, to: { pos: [-22, -26, 12], look: [25, -22, 30] }, ease: ease.linear, push: 0, drift: 0.45 })
    .add({ t0: T0(10), from: { pos: [R0.x - 40, -42, 44], look: [R0.x, -22, 0] }, to: { pos: [R0.x + 20, -40, 36], look: [R0.x, -38, 0] }, push: 0.05, drift: 0.25 })
    .add({ t0: T0(11), from: { pos: [-260, -30, 34], look: [-200, -46, 0] }, to: { pos: [120, -34, 40], look: [190, -46, 0] }, ease: ease.linear, push: 0, drift: 0.1 })
    .add({ t0: T0(12), from: { pos: [-90, 60, 150], look: [0, 0, 560] }, to: { pos: [40, 45, 250], look: [0, 0, 560] }, push: 0, drift: 0.12 })
    .add({ t0: T0(13), from: { pos: [328, -24, 30], look: [332, -34, 0] }, to: { pos: [344, -29, 16], look: [334, -35, 0] }, push: 0.05, drift: 0.3 })
    .follow(T0(15), (t, u) => { const x = tbms[0].position.x, y = boreY(x), k = sm(u * 1.4);
      return { pos: [x + lerp(9, -12, k), y + lerp(1.5, 7, k), lerp(4.5, 22, k)], look: [x + lerp(0, 4, k), y, 0] }; })
    .add({ t0: T0(17), from: { pos: [PIT.x0 - 22, 16, PIT.z0 - 18], look: [PXc - 10, PIT.y, PZc] }, to: { pos: [PXc - 6, 6, PIT.z0 + 6], look: [PXc + 18, PIT.y, PZc + 8] }, push: 0, drift: 0.25 })
    .add({ t0: T0(18), from: { pos: [ST.x + 10, 4.2, ST.z + 10], look: [ST.x - 5, 2.4, ST.z - 4] }, to: { pos: [ST.x - 6.5, 2.6, ST.z + 6.2], look: [ST.x - 9.4, 2.1, ST.z + 0.5] }, push: 0, drift: 0.3 })
    .add({ t0: T0(19), from: { pos: [-215, -37, 26], look: [-175, -50, 0] }, to: { pos: [-95, -39, 22], look: [-55, -50, 0] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(20), from: { pos: [-40, -38, 40], look: [0, -48, 0] }, to: { pos: [-170, 65, 160], look: [0, -10, 0] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .follow(T0(21), (t, u) => { const p = gusShip.position, a = lerp(-0.6, 0.5, u);
      const b = lerp(0.2, 1.9, u); return { pos: [p.x + Math.sin(b) * 26, 28 + 2 * u, p.z - 37 + Math.cos(b) * 26], look: [p.x, 22.5, p.z - 37] }; });

  const W2 = W;
  dir.punch([T0(2), at(/^50/, T0(3)), at(/^135/, T0(6)), at(/^18/, T0(6)), at(/^13$/, T0(10)), at(/^11$/, T0(11)), at(/^60/, T0(11)), at(/^16/, T0(12)), T0(13), T0(15), at(/^10$/, T0(16)), at(/^37/, T0(17)), at(/^2013/, T0(19)), T0(20) + 0.6]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // after the camera: shake, environment mode, particles, shafts, band guard
  const guard = bandGuard(camera, sprites);
  const v = new THREE.Vector3();
  dir.after(t => {
    const shake = (t >= T0(12) && t < T0(13)) ? 1 : (t >= T0(14) && t < T0(15)) ? 0.35 * Math.max(0, Math.sin(clamp((t - T0(14) - 0.6) / 3.6) * Math.PI)) : 0;
    if (shake) { camera.position.x += Math.sin(t * 37) * 0.7 * shake; camera.position.y += Math.sin(t * 43 + 1) * 0.5 * shake; camera.updateMatrixWorld(); }
    const c = camera.position, gy = c.z > -1500 && c.z < 1500 ? groundY(c.x, c.z) : -999;
    const mode = c.y < gy - 0.3 ? 'under' : (c.y < 0 && (inSea(c.x, c.z) || c.z > 450)) ? 'water' : 'air';
    if (mode === 'water') { drawUW(goldK); scene.background = uwTex; scene.fog.color.copy(fogUW).lerp(new THREE.Color(0x8a8a6a), goldK * 0.5); scene.fog.near = 12; scene.fog.far = 180; }
    else if (mode === 'under') { scene.background = bgUG; scene.fog.color.copy(fogUG); scene.fog.near = 10; scene.fog.far = 130; }
    else { scene.fog.color.copy(horDay).lerp(horGold, goldK); scene.fog.near = 260; scene.fog.far = 900; }
    ceiling.visible = ceilRip.visible = mode === 'water';
    landDeco.forEach(g => (g.visible = mode === 'air'));
    marine.visible = mode === 'water'; soil.visible = mode === 'under';
    if (marine.visible) marine.userData.update(t, c, y => [0, 0, vCur(y)]);
    if (soil.visible) soil.userData.update(t, c, () => [0, 0, 0]);
    shafts.forEach(s => { s.m.visible = mode === 'water'; if (s.m.visible) { s.m.position.x = s.x + Math.sin(t * 0.4 + s.ph) * 3; s.m.rotation.y = Math.atan2(c.x - s.m.position.x, c.z - s.m.position.z); } });
    guard();
  });

  // framing check: warn if a shot's start/end camera can't see its look target
  const occl = []; [bridge, dock, dig, station, ...segs].forEach(o => o.traverse(x => x.isMesh && occl.push(x)));
  dir.shots.forEach((s, i) => { if (!s.from) return; for (const k of ['from', 'to']) if (!kit.isClear(occl, s[k].pos, s[k].look, 2)) console.error(`marmaray: shot ${i} ${k} view blocked`); });

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.25, 0.6, at(/^50/, T0(3)), at(/^135/, T0(6)), at(/^18/, T0(6)), at(/^60/, T0(11)), at(/^16/, T0(12)), T0(14) + 1.6, at(/^10$/, T0(16)), at(/^37/, T0(17)), T0(18) + 3.0, at(/^2013/, T0(19)), T0(20) + 0.6, T0(21) + 0.9]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T1(3) - 1.3, type: 'thud' }, { t: T1(10) - 0.2, type: 'thud' }, { t: T0(13), type: 'ding' }, { t: T0(7) + 0.2, type: 'whoosh' });
  for (let k = 0; k < 10; k++) sfx.push({ t: T0(11) + 0.15 + k * (D(11) - 1.0) / 10 + 0.55, type: 'thud' });

  console.error(`marmaray: ${segs.length} elements, ${wrecks.length} wrecks, ${sprites.length} overlays`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
