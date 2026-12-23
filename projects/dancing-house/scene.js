// Dancing House (Prague) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { inst, unitBox, roofGeo, tram, liveLabel, houseRow, HOUSE_COLORS } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- world: Rašín Embankment, the Vltava, Jirásek Bridge ----------------
  // x along the embankment, buildings at z<0 facing +z (the river). Plot: x -16..14, z -18..0. Cross street (Resslova) x 14..26.
  const H = 25;                                    // cornice height shared with the neighbours
  kit.plane(scene, [1400, 700], 0xcdc3b0, [0, 0, -330]);                 // city ground
  kit.box(scene, [900, 0.15, 6], 0xd8cfbd, [0, 0, 3]);                    // sidewalk
  kit.box(scene, [900, 0.05, 14], 0x6c7076, [0, 0, 13]);                  // road
  kit.box(scene, [900, 0.15, 6], 0xd8cfbd, [0, 0, 23]);                   // quay promenade
  kit.box(scene, [900, 3.2, 1.2], 0xb8ad98, [0, -3.05, 26.4]);            // quay wall
  kit.box(scene, [12, 0.06, 300], 0x6c7076, [20, 0, -150]);               // Resslova street
  for (const z of [10.2, 11.8, 14.2, 15.8]) kit.box(scene, [900, 0.08, 0.18], 0x9aa0a6, [0, 0.05, z]); // tram rails
  for (let x = -400; x < 400; x += 9) kit.box(scene, [4, 0.07, 0.25], 0xf4f1ea, [x, 0.05, 13]);          // lane dashes
  kit.water(scene, [2400, 1200], [0, -2.6, 620]);
  kit.plane(scene, [2400, 1400], 0xc7bea9, [0, 0.0, 1240]);               // far bank (beyond the water)
  const rT = rng(5);
  for (let x = -300; x < 300; x += 10) if (Math.abs(x - 20) > 8) kit.tree(scene, [x + rT() * 2, 0.15, 24 + rT() * 1.2], 0.9 + rT() * 0.3);
  for (let x = -300; x < 300; x += 22) { kit.rod(scene, [x, 0, 20.6], [x, 6, 20.6], 0.1, 0x2d3338); kit.box(scene, [0.7, 0.5, 0.7], 0xfff1c9, [x, 6, 20.6], { emissive: 0xffe0a0, emissiveIntensity: 0.3 }); }

  // Jirásek Bridge
  const bridge = new THREE.Group(); scene.add(bridge);
  kit.box(bridge, [14, 1.4, 560], 0xc9bfa9, [20, -0.6, 300]);
  kit.box(bridge, [10, 0.06, 560], 0x6c7076, [20, 0.82, 300]);
  for (const s of [-1, 1]) kit.box(bridge, [0.6, 1.1, 560], 0xd9d0bd, [20 + 6.7 * s, 0.8, 300]);
  for (let z = 60; z < 580; z += 48) kit.box(bridge, [15, 6, 7], 0xb9ae98, [20, -6.5, z]);

  // neighbours: left row (Havel's house first), right block across Resslova
  const rH = rng(19), left = [], right = [];
  let x = -16;
  left.push({ x0: -36, x1: -16, h: H, color: 0xe8d3a8 }); x = -36;
  while (x > -320) { const w = 16 + rH() * 8; left.push({ x0: x - w, x1: x, h: H - 2 + rH() * 4, color: HOUSE_COLORS[Math.floor(rH() * 8)] }); x -= w; }
  x = 26;
  while (x < 320) { const w = 16 + rH() * 8; right.push({ x0: x, x1: x + w, h: H - 2 + rH() * 4, color: HOUSE_COLORS[Math.floor(rH() * 8)] }); x += w; }
  const rowL = houseRow(kit, scene, left, {});
  const rowR = houseRow(kit, scene, right, { sideX: 26 });
  // Resslova side of the plot block, behind the Dancing House
  const rowS = houseRow(kit, scene, [{ x0: -16, x1: 14, h: H, color: 0xd9d0bd }], { zf: -20, d: 30 });

  // city behind + far bank (instanced boxes with roofs)
  const rC = rng(31), cityB = [], cityR = [];
  const addBlock = (cx, cz, w, d, h) => { cityB.push({ p: [cx, 0, cz], s: [w, h, d], c: HOUSE_COLORS[Math.floor(rC() * 8)] }); cityR.push({ p: [cx, h, cz], s: [w, 4 + rC() * 2, d], c: 0xa9503c }); };
  for (let cx = -300; cx < 300; cx += 26) for (let cz = -70; cz > -400; cz -= 30) if (Math.abs(cx - 20) > 16 && rC() < 0.85) addBlock(cx + rC() * 4, cz, 18 + rC() * 5, 20 + rC() * 4, 18 + rC() * 10);
  for (let cx = -400; cx < 400; cx += 28) for (let cz = 640; cz < 860; cz += 30) if (rC() < 0.8 && !(cx < -60 && cx > -320 && cz > 700)) addBlock(cx, cz, 20, 20, 12 + rC() * 12);
  inst(scene, unitBox, kit.mat(0xffffff, { unique: true }), cityB);
  inst(scene, roofGeo, kit.mat(0xffffff, { unique: true }), cityR);
  // Prague Castle on its hill across the river
  const castle = new THREE.Group(); castle.position.set(-190, 0, 820); scene.add(castle);
  const hill = new THREE.Mesh(new THREE.SphereGeometry(120, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x8fbf6e)); hill.scale.set(1.6, 0.42, 0.9); castle.add(hill);
  kit.box(castle, [150, 20, 22], 0xf0e6d0, [0, 44, -10]); kit.box(castle, [150, 6, 22], 0x6d8a7c, [0, 64, -10]);
  kit.box(castle, [60, 34, 16], 0xc9c3b8, [30, 44, 14]);
  for (const [dx, h] of [[12, 58], [18, 58], [48, 76]]) {
    kit.box(castle, [6, h, 6], 0xb9b3a8, [dx, 44, 14]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(4, 18, 6), kit.mat(0x5f7d70)); sp.position.set(dx, 44 + h + 9, 14); castle.add(sp);
  }

  // ---------------- traffic + people (always moving) ----------------
  const wrap = (v, a, b) => a + ((((v - a) % (b - a)) + (b - a)) % (b - a));
  const trams = [
    { g: tram(kit, scene), z: 15, v: -12.5, x0: -12 },
    { g: tram(kit, scene), z: 11, v: 11, x0: -190 },
    { g: tram(kit, scene), z: 15, v: -11, x0: 160 },
    { g: tram(kit, scene), z: 11, v: 12, x0: 70 },
  ];
  const cars = [];
  for (let n = 0; n < 16; n++) {
    const lane = n % 2 ? 18.3 : 7.7, v = n % 2 ? -(9 + (n % 3) * 2) : 9 + (n % 4) * 1.8;
    cars.push({ g: kit.car(scene, [0, 0, lane], P.cars[n % P.cars.length], 0), z: lane, v, x0: n * 37 - 300 });
  }
  const bridgeCars = [];
  for (let n = 0; n < 8; n++) bridgeCars.push({ g: kit.car(scene, [0, 0.85, 0], P.cars[(n + 3) % P.cars.length], 0), x: n % 2 ? 17.5 : 22.5, v: n % 2 ? 8 : -9, z0: n * 70 });
  const walkers = [];
  const rW = rng(77);
  for (let n = 0; n < 46; n++) {
    const onQuay = n % 3 === 0, z = onQuay ? 21.5 + rW() * 2 : 1.2 + rW() * 4.2;
    walkers.push({ p: kit.person(scene, [0, 0.15, z]), v: (rW() < 0.5 ? -1 : 1) * (1.2 + rW() * 0.7), x0: -160 + rW() * 320, ph: rW() * 6 });
  }
  const boats = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [16, 1.8, 4.5], [0xffffff, 0x2f5d8a, 0xe8e2d0][n % 3], [0, -2.6, 0]);
    kit.box(g, [9, 2.2, 3.8], 0xf4f1ea, [-1, -0.8, 0]); kit.box(g, [9.2, 0.8, 3.9], 0x2b3440, [-1, 0.2, 0]);
    boats.push({ g, z: [70, 110, 160, 95, 140, 200][n], v: [5, -4, 6, -5, 3.5, -6][n], x0: n * 90 });
  }
  on(t => {
    trams.forEach(m => { m.g.position.set(wrap(m.x0 + m.v * t, -260, 260), 0.1, m.z); m.g.rotation.y = m.v > 0 ? 0 : Math.PI; });
    cars.forEach(c => { c.g.position.set(wrap(c.x0 + c.v * t, -300, 300), 0.05, c.z); c.g.rotation.y = c.v > 0 ? 0 : Math.PI; });
    bridgeCars.forEach(c => { c.g.position.set(c.x, 0.85, wrap(c.z0 + c.v * t, 30, 560)); c.g.rotation.y = c.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    walkers.forEach((w, n) => { w.p.position.x = wrap(w.x0 + w.v * t, -170, 170); w.p.position.y = 0.15 + Math.abs(Math.sin(t * 7 + w.ph)) * 0.1; w.p.rotation.y = w.v > 0 ? 0 : Math.PI; });
    boats.forEach(b => { b.g.position.set(wrap(b.x0 + b.v * t, -320, 320), 0, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
  });

  // ---------------- the bomb gap: rubble + weeds ----------------
  const gap = new THREE.Group(); scene.add(gap);
  const rR = rng(45), rubble = [], weeds = [];
  for (let n = 0; n < 70; n++) rubble.push({ p: [-15 + rR() * 28, -0.4, -17 + rR() * 16], s: [1 + rR() * 2.6, 0.6 + rR() * 1.6, 1 + rR() * 2.4], r: rR() * 3, c: [0xb9a58a, 0x9d8c78, 0xcab79c][n % 3] });
  inst(gap, unitBox, kit.mat(0xffffff, { unique: true }), rubble);
  const weedGeo = new THREE.ConeGeometry(0.5, 1.6, 5); weedGeo.translate(0, 0.8, 0);
  for (let n = 0; n < 60; n++) { const m = new THREE.Mesh(weedGeo, kit.mat(0x7fae5a)); m.position.set(-15 + rR() * 28, 0, -17 + rR() * 16); m.userData.s = 0.6 + rR() * 1.1; m.castShadow = true; gap.add(m); weeds.push(m); }
  const lblGap = kit.label(scene, 'BOMB GAP', [-1, 11, -2], 4.2, { color: '#ffd23f', depthTest: false });

  // ---------------- 1945: the old house, the bomb, the collapse ----------------
  const old = new THREE.Group(); scene.add(old);
  const chunks = [], rO = rng(1945);
  const CW = 5, CH = H / 6;
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const g = new THREE.Group();
    kit.box(g, [CW - 0.05, CH - 0.05, 16], 0xd8c39e, [0, -CH / 2, 0]);
    if (j > 0) kit.box(g, [1.3, CH * 0.5, 0.25], 0x3d4f60, [0, -CH * 0.2, 8.05]);
    else kit.box(g, [3, CH * 0.6, 0.25], 0x4a5560, [0, -CH * 0.3, 8.05]);
    const home = V3(-16 + (i + 0.5) * CW, (j + 0.5) * CH, -9);
    g.position.copy(home); old.add(g);
    chunks.push({ g, home, dx: (rO() - 0.5) * 6, dz: (rO() - 0.2) * 9, rx: (rO() - 0.5) * 2, rz: (rO() - 0.5) * 2, dl: (5 - j) * 0.07 + rO() * 0.15, floor: 0.6 + rO() * 1.4 });
  }
  const oldRoof = new THREE.Mesh(roofGeo, kit.mat(0x9a4a38)); oldRoof.scale.set(30, 5.5, 16); oldRoof.position.set(-1, H, -9); oldRoof.castShadow = true; old.add(oldRoof);
  const bomb = new THREE.Group(); scene.add(bomb);
  { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.4, 6, 12), kit.mat(0x4a5246)); bomb.add(b);
    for (let k = 0; k < 4; k++) { const f = kit.box(bomb, [0.08, 1.2, 1.2], 0x3a4036, [0, 1.6, 0]); f.rotation.y = k * Math.PI / 2; } }
  const dust = [];
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), kit.mat(0xd9ccb5, { unique: true, transparent: true, opacity: 0.8 })); m.userData = { p: V3(-14 + (n % 7) * 4.5, 2 + (n % 3) * 4, -10 + Math.floor(n / 7) * 8), s: 5 + (n % 4) * 1.6 }; scene.add(m); dust.push(m); }
  const lbl1945 = kit.label(scene, '1945', [-1, 34, -6], 5, { color: '#ffd23f' });

  // ---------------- the polite box (two halves, so it can split) ----------------
  const halves = [];
  for (const [x0, x1] of [[-16, -1], [-1, 14]]) {
    const piv = new THREE.Group(); const cx = (x0 + x1) / 2; piv.position.set(cx, 0, -9); scene.add(piv);
    const g = new THREE.Group(); piv.add(g); const w = x1 - x0;
    kit.box(g, [w, H, 18], 0xe9dfc8, [0, 0, 0]);
    kit.box(g, [w + 0.1, 0.8, 18.4], 0xf6f1e6, [0, H - 0.8, 0]);
    const rf = new THREE.Mesh(roofGeo, kit.mat(0xa9503c)); rf.scale.set(w, 5.5, 18); rf.position.y = H; rf.castShadow = true; g.add(rf);
    for (let i = 0; i < 5; i++) for (let f = 0; f < 7; f++) kit.box(g, [1.3, 1.9, 0.25], 0x3d4f60, [-w / 2 + (i + 0.5) * w / 5, 1.2 + f * 3.4, 9.05]);
    halves.push({ piv, g, cx, side: x0 < -2 ? -1 : 1 });
  }
  const outline = [];
  const outMat = kit.mat(0xff3b2f, { unique: true, emissive: 0xff2a1a, emissiveIntensity: 0.8 });
  for (const [a, b] of [[[-16.6, 0.3, 0.6], [14.6, 0.3, 0.6]], [[14.6, 0.3, 0.6], [14.6, 0.3, -18.6]], [[-16.6, 0.3, 0.6], [-16.6, 0.3, -18.6]]]) outline.push(kit.rod(scene, a, b, 0.45, 0, { material: outMat }));
  const meh = kit.person(scene, [-6, 0.15, 3.2], 1); const bubMeh = kit.bubble(scene, 'Meh.', [-6, 2.3, 3.2], 1.6);
  const nouvel = kit.person(scene, [0, 0.15, 3], 1.05); const bubSmall = kit.bubble(scene, 'Too small!', [0, 2.4, 3], 2.6);
  nouvel.children.forEach(c => (c.material = kit.mat(0x2a2a2a)));
  const hat = kit.box(nouvel, [0.5, 0.25, 0.5], 0x111111, [0, 1.7, 0]);

  // ---------------- the Dancing House ----------------
  const FC = V3(-1.5, 0, -1), FR = 4.5;           // Fred: concrete cylinder
  const GC = V3(8.2, 0, -1), GR = 4.4;            // Ginger: glass tower
  const NF = 9, FH = H / NF;
  const house = new THREE.Group(); scene.add(house);
  const concrete = kit.mat(0xc9c0b1, { unique: true });
  const fredBody = new THREE.Mesh(new THREE.CylinderGeometry(FR, FR, H, 40), concrete); fredBody.position.set(FC.x, H / 2, FC.z); fredBody.castShadow = fredBody.receiveShadow = true;
  const fredPiv = new THREE.Group(); fredPiv.add(fredBody); house.add(fredPiv);
  const mainBlock = kit.box(fredPiv, [10, H, 17], 0xc9c0b1, [-11, 0, -9.5], { material: concrete });
  const backBlock = kit.box(fredPiv, [20, H, 11], 0xc9c0b1, [4, 0, -12.5], { material: concrete });
  kit.box(fredPiv, [10.2, 0.6, 17.2], 0xb3aa9b, [-11, H, -9.5]);
  // Ginger: stacked glass slices (lean + pinched waist), pivot at its base
  const ginPiv = new THREE.Group(); ginPiv.position.copy(GC); house.add(ginPiv);
  const NS = 18, SH = H / NS;
  const glass = kit.mat(0x9cc9e4, { unique: true, transparent: true, opacity: 0.55, roughness: 0.12, metalness: 0.35 });
  const sliceGeo = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true), ringGeo = new THREE.CylinderGeometry(1.02, 1.02, 1, 28, 1, true), slabGeo = new THREE.CylinderGeometry(0.96, 0.96, 1, 28);
  const ringMat = kit.mat(0x59626b), slabMat = kit.mat(0xf2efe8);
  const slices = [];
  for (let j = 0; j < NS; j++) {
    const g = new THREE.Group(); ginPiv.add(g);
    const s = new THREE.Mesh(sliceGeo, glass); s.scale.y = SH; s.position.y = SH / 2;
    const r = new THREE.Mesh(ringGeo, ringMat); r.scale.y = 0.18; r.position.y = SH - 0.09;
    g.add(s, r);
    if (j % 2 === 1) { const f = new THREE.Mesh(slabGeo, slabMat); f.scale.y = 0.25; f.position.y = SH - 0.2; g.add(f); }
    g.position.y = j * SH; slices.push(g);
  }
  const gTop = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.4, 28), ringMat); gTop.position.y = H + 0.2; gTop.castShadow = true; ginPiv.add(gTop);
  const ginRadius = (u, pinch) => GR * (1 - pinch * 0.34 * Math.exp(-Math.pow((u - 0.52) / 0.16, 2))) * (1 + 0.14 * pinch * u);
  const ginLean = u => -2.3 * u * u;
  const setGinger = (pinch, lift) => {
    slices.forEach((g, j) => {
      const u = (j + 0.5) / NS, r = ginRadius(u, pinch);
      const hide = j < 2 ? lift : 0;
      g.scale.set(r * (1 - hide) + 1e-3, 1, r * (1 - hide) + 1e-3); g.visible = hide < 0.98;
      g.position.x = ginLean(u);
    });
    const r = ginRadius(1, pinch); gTop.scale.set(r * 1.02, 1, r * 1.02); gTop.position.x = ginLean(1);
  };
  // tilted pillars under Ginger (they become the entrance)
  const pillars = [];
  for (const [a, tilt] of [[0.5, 1.2], [2.3, -0.9], [3.9, 1.0], [5.3, -1.2]]) {
    const top = [Math.sin(a) * 3.2, 2 * SH, Math.cos(a) * 3.2], bot = [Math.sin(a) * 3.2 + tilt, 0, Math.cos(a) * 3.2 + tilt * 0.4];
    pillars.push(kit.rod(ginPiv, bot, top, 0.42, 0xd2cabc, { shadow: true }));
  }
  const entrants = []; for (let n = 0; n < 5; n++) entrants.push(kit.person(scene, [0, 0.15, 0], 1));

  // facade: 9 rows x 11 columns = 99 panels; one window per panel
  const cols = [];
  for (let c = 0; c < 4; c++) cols.push({ p: V3(-16 + 1.25 + c * 2.5, 0, -1), n: V3(0, 0, 1), w: 2.4 });
  for (let k = 0; k < 7; k++) { const th = THREE.MathUtils.degToRad(-80 + 20 * k); cols.push({ p: V3(FC.x + FR * Math.sin(th), 0, FC.z + FR * Math.cos(th)), n: V3(Math.sin(th), 0, Math.cos(th)), w: 1.5 }); }
  const rP = rng(99), cells = [];
  for (let r = 0; r < NF; r++) for (let c = 0; c < 11; c++) {
    const col = cols[c], tan = V3(col.n.z, 0, -col.n.x);
    const wave = 0.5 * Math.sin(c * 0.95 + r * 0.7), out = 0.32 + 0.2 * Math.sin(c * 1.3 + r * 0.8);
    cells.push({ r, c, col, tan, wave, out, jy: (rP() - 0.5) * 0.9, jx: (rP() - 0.5) * col.w * 0.35, sw: col.w * (0.9 + rP() * 0.14), shade: [0xe9e1d0, 0xdcd3c1, 0xf0e9db, 0xd2c8b5][Math.floor(rP() * 4)], tilt: (rP() - 0.5) * 0.12 });
  }
  const panelMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.3), kit.mat(0xffffff, { unique: true }), 99);
  const winMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.5), kit.mat(0x34495c, { roughness: 0.25, metalness: 0.2 }), 99);
  const frameMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.4), kit.mat(0xf7f4ee), 99);
  const colr = new THREE.Color();
  cells.forEach((e, i) => panelMesh.setColorAt(i, colr.set(e.shade)));
  [panelMesh, winMesh, frameMesh].forEach(m => { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; fredPiv.add(m); });
  const _o = new THREE.Object3D();
  const placeCell = (mesh, i, pos, n, sc, tilt = 0) => { _o.position.copy(pos); _o.rotation.set(tilt, Math.atan2(n.x, n.z), 0); _o.scale.set(...sc); _o.updateMatrix(); mesh.setMatrixAt(i, _o.matrix); };
  const nPanels = t => Math.floor(99 * prog(t, T0(15) + 0.35, D(15) * 0.72, ease.linear) + 1e-6);
  function updateFacade(t) {
    const sc = prog(t, T0(13) + 0.3, 1.6, ease.inOut), np = t < T0(15) ? 0 : nPanels(t);
    cells.forEach((e, i) => {
      const yc = e.r * FH + FH / 2;
      // panels
      const pt = T0(15) + 0.35 + (i / 99) * D(15) * 0.72, pk = t < T0(15) ? 0 : prog(t, pt, 0.35, ease.back);
      const pp = e.col.p.clone().addScaledVector(e.col.n, e.out).setY(yc + e.wave * 0.7);
      placeCell(panelMesh, i, pp, e.col.n, [e.sw * Math.max(pk, 1e-3), (FH - 0.22) * Math.max(pk, 1e-3), 1], e.tilt * pk);
      // windows: aligned grid -> scattered + popped out
      const wp = e.col.p.clone().addScaledVector(e.col.n, lerp(0.15, e.out + 0.4, sc)).addScaledVector(e.tan, e.jx * sc).setY(yc + (e.wave * 0.7 + e.jy * 0.5) * sc);
      const wk = t < T0(11) ? 0 : prog(t, T0(11) + 0.15 + e.r * 0.18, 0.3, ease.back);
      placeCell(winMesh, i, wp, e.col.n, [0.95 * Math.max(wk, 1e-3), 1.15 * Math.max(wk, 1e-3), 1]);
      placeCell(frameMesh, i, wp.clone().addScaledVector(e.col.n, -0.08), e.col.n, [1.25 * Math.max(wk, 1e-3), 1.45 * Math.max(wk, 1e-3), 1]);
    });
    [panelMesh, winMesh, frameMesh].forEach(m => (m.instanceMatrix.needsUpdate = true));
    return np;
  }

  // Medusa: twisted stainless mesh crown on Fred, open at the top, 7 m across
  const MC = V3(FC.x, H, FC.z), MH = 5.2;
  const medusa = new THREE.Group(); medusa.position.copy(MC); fredPiv.add(medusa);
  const steel = kit.mat(0xc3cad0, { metalness: 0.55, roughness: 0.35 });
  const medPt = (f, i, u) => { const a = i / 14 * Math.PI * 2 + f * u * 1.25; const r = lerp(2.2, 3.5, u) + 0.45 * Math.sin(u * Math.PI); return [Math.sin(a) * r, u * MH, Math.cos(a) * r]; };
  const medRods = [];
  for (const f of [1, -1]) for (let i = 0; i < 14; i++) for (let s = 0; s < 6; s++) medRods.push({ m: kit.rod(medusa, medPt(f, i, s / 6), medPt(f, i, (s + 1) / 6), 0.07, 0, { material: steel }), s });
  const medRings = [];
  for (const [u, rr] of [[0, 2.2], [1, 3.5], [0.5, 3.3]]) { const tr = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.11, 6, 40), steel); tr.rotation.x = Math.PI / 2; tr.position.y = u * MH; medusa.add(tr); medRings.push({ m: tr, u }); }
  const dim7 = kit.rod(scene, [MC.x - 3.5, MC.y + MH + 0.9, MC.z + 0.3], [MC.x + 3.5, MC.y + MH + 0.9, MC.z + 0.3], 0.12, 0xffd23f, { emissive: 0xffd23f, emissiveIntensity: 0.6 });
  const lbl7 = kit.label(scene, '7 m', [MC.x, MC.y + MH + 2.6, MC.z + 0.3], 2.2, { color: '#ffd23f' });

  // labels for the dancing couple, floors, counters, titles
  const lblFred = kit.label(scene, 'FRED', [-2.5, 28.6, 2], 3.6);
  const lblGinger = kit.label(scene, 'GINGER', [7.5, 32.6, 2], 3.6);
  const sameH = kit.rod(scene, [-38, H + 0.3, 1.2], [14, H + 0.3, 1.2], 0.2, 0xff3b2f, { emissive: 0xff2a1a, emissiveIntensity: 0.7 });
  const lblFloors = kit.label(scene, '+2 FLOORS', [-3, 31, 2], 3.2, { color: '#ffd23f' });
  const slabsN = [], slabsD = [];
  const glowA = kit.mat(0xffb03a, { unique: true, emissive: 0xff9a1a, emissiveIntensity: 0.9 }), glowB = kit.mat(0x52d1ff, { unique: true, emissive: 0x30b8ff, emissiveIntensity: 0.9 });
  for (let f = 1; f < 7; f++) slabsN.push(kit.box(scene, [20.2, 0.45, 0.6], 0, [-26, 4 + (f - 1) * (H - 4.2) / 6, 0.35], { material: glowA }));
  for (let f = 1; f < NF; f++) slabsD.push(kit.box(scene, [9.9, 0.45, 0.6], 0, [-11, f * FH, -0.65], { material: glowB }));
  const counter = kit.person(scene, [-12.5, 0.15, 4.4], 1); counter.rotation.y = Math.PI;
  const bubCount = kit.bubble(scene, '8… 9?!', [-12.5, 2.4, 4.4], 2.2);
  const lbl99 = liveLabel(scene, [-9, 30.5, 3], 3.4, { color: '#ffd23f', maxChars: 3 });
  const lbl1996 = kit.label(scene, '1996', [-6, 21, 7], 4.2, { color: '#ffd23f' });
  const title = kit.label(scene, 'DANCING HOUSE', [1, 42, -1], 8);
  const sub = kit.label(scene, 'Prague · 1996', [1, 36, -1], 4.2);

  // Gus
  const gus = kit.pigeon(scene, 1.15); gus.visible = false;
  const gA = 0.7, rim = V3(MC.x + Math.sin(gA) * 3.5, MC.y + MH + 0.05, MC.z + Math.cos(gA) * 3.5);
  const bubGus = kit.bubble(scene, 'Whoa!', [0, 0, 0], 1.4);
  const bubNest = kit.bubble(scene, 'Nest!', [0, 0, 0], 1.4);
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4);

  // ---------------- occluders + shot checks ----------------
  const occ = [];
  [rowL.group, rowR.group, rowS.group, house].forEach(o => o.traverse(x => x.isMesh && !x.isSprite && x.material !== glass && x.material !== steel && occ.push(x)));

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b, dur) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a, dur); };
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const tImpact = (at(/1945/) ?? T0(1) + 1.6) + 0.1;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));

    // S0-S1: the gap, the old house and its collapse
    const gapOn = t < T0(1) || (t >= tImpact + 1.6 && t < T0(2) + 0.6);
    gap.visible = gapOn;
    weeds.forEach((m, n) => { const k = t < T0(1) ? 1 : prog(t, tImpact + 1.8 + n * 0.02, 0.5, ease.back); m.scale.setScalar(Math.max(1e-3, k * m.userData.s)); m.rotation.z = Math.sin(t * 2 + n) * 0.08; });
    show(lblGap, t, 1.6, T0(1));
    old.visible = t >= T0(1) && t < tImpact + 1.9;
    chunks.forEach(c => {
      const k = t - tImpact - c.dl;
      if (k <= 0) { c.g.position.copy(c.home); c.g.rotation.set(0, 0, 0); return; }
      const y = Math.max(c.floor, c.home.y - 4.9 * k * k);
      const kk = clamp(k / 1.1);
      c.g.position.set(c.home.x + c.dx * kk, y, c.home.z + c.dz * kk); c.g.rotation.set(c.rx * kk, 0, c.rz * kk);
    });
    oldRoof.visible = t < tImpact + 0.05;
    bomb.visible = t >= T0(1) + 0.2 && t < tImpact;
    { const k = prog(t, tImpact - 1.1, 1.1, ease.in); bomb.position.set(-1 + 4 * (1 - k), lerp(46, H + 2, k), -6); bomb.scale.setScalar(1.7); bomb.rotation.z = 0.15 * (1 - k); }
    dust.forEach((m, n) => { const k = clamp((t - tImpact - n * 0.04) / 2.2); m.visible = k > 0 && k < 1; m.position.copy(m.userData.p).add(V3(0, k * 6, 0)); m.scale.setScalar(m.userData.s * (0.3 + k)); m.material.opacity = 0.85 * (1 - k); });
    show(lbl1945, t, tImpact - 0.2, tImpact + 2.6);

    // S2-S6: polite box rises, Nouvel walks off, split + twist
    const boxOn = t >= T0(2) && t < T0(7) + 1.4;
    const rise = prog(t, T0(2) + 0.15, 1.3, ease.out);
    const sinkk = prog(t, T0(7) + 0.1, 1.2, ease.inOut);
    halves.forEach(h => {
      h.piv.visible = boxOn;
      const split = prog(t, T0(5) + 1.2, 1.2, ease.inOut);
      h.piv.position.x = h.cx + h.side * split * (h.side > 0 ? 3.2 : 1.2);
      h.piv.position.z = -9 + split * 2;
      h.g.scale.set(1, Math.max(1e-3, rise * (1 - sinkk)), 1);
      h.piv.rotation.y = h.side * Math.PI * 2 * prog(t, T0(6) - 0.1, 1.0, ease.inOut);
      h.g.position.y = h.side * 0 + Math.sin(prog(t, T0(6) - 0.1, 1.0) * Math.PI) * 2.5;
    });
    const ol = t >= T0(4) && t < T0(5) + 0.4;
    outline.forEach(r => (r.visible = ol)); outMat.emissiveIntensity = 0.4 + 0.8 * Math.abs(Math.sin(t * 6));
    meh.visible = t >= T0(3) - 0.2 && t < T0(5); meh.rotation.y = Math.sin(t * 3) * 0.3;
    show(bubMeh, t, T0(3) + 0.1, T0(4) + 0.6);
    nouvel.visible = t >= T0(3) && t < T0(5);
    { const k = clamp((t - T0(4) - 0.2) / 3.2); nouvel.position.set(lerp(-2, 13, k), 0.15 + Math.abs(Math.sin(t * 8)) * 0.1, 3); nouvel.rotation.y = 0; }
    bubSmall.position.set(nouvel.position.x + 0.2, 2.4, 3); show(bubSmall, t, T0(4) + 0.5, T0(5));

    // S7+: the Dancing House
    const grow = prog(t, T0(7) + 0.1, 1.4, ease.out);
    house.visible = t >= T0(7);
    fredPiv.scale.set(1, Math.max(1e-3, grow), 1);
    const lift = prog(t, T0(9) + 0.3, 1.2, ease.inOut), pinch = prog(t, T0(9) + 2.3, 1.6, ease.inOut);
    ginPiv.scale.set(1, Math.max(1e-3, prog(t, T0(7) + 0.5, 1.4, ease.out)), 1);
    setGinger(pinch, lift);
    pillars.forEach((p, n) => kit.growRod(p, t < T0(9) ? 0 : prog(t, T0(9) + 0.4 + n * 0.15, 0.7, ease.out)));
    const sway = (t >= T0(7) + 1.5 && t < T0(9)) || (t >= T0(18) && t < T0(19)) ? 1 : 0;
    ginPiv.rotation.z = sway * 0.035 * Math.sin((t - T0(7)) * 2.4);
    fredPiv.rotation.y = 0;
    entrants.forEach((p, n) => { p.visible = t >= T0(9) + 1.0; const k = wrap((t * 0.28 + n / 5), 0, 1); p.position.set(GC.x - 1.5 + (n % 3) * 1.2, 0.15, lerp(7, -3.5, k)); p.rotation.y = Math.PI; });
    show(lblFred, t, T0(8) + 0.05, T0(9));
    show(lblGinger, t, T0(8) + 0.5, T0(9));

    // S10 floors x-ray
    const xr = t >= T0(10) && t < T0(11);
    slabsN.forEach((m, n) => { m.visible = xr && t > T0(10) + 0.3 + n * 0.12; });
    slabsD.forEach((m, n) => { m.visible = xr && t > T0(10) + 1.0 + n * 0.12; });
    sameH.visible = xr && t > T0(10) + 2.0; if (sameH.visible) kit.growRod(sameH, prog(t, T0(10) + 2.0, 0.6));
    show(lblFloors, t, T0(10) + 1.6, T0(11));

    // S11-S15 windows + panels
    const np = updateFacade(t);
    counter.visible = t >= T0(11) - 0.3 && t < T0(13);
    counter.rotation.y = Math.PI + Math.sin(t * 5) * 0.25;
    show(bubCount, t, T0(11) + 1.3, T0(13));
    lbl99.visible = t >= T0(15) + 0.35 && t < T0(16); if (lbl99.visible) lbl99.userData.set(String(Math.max(1, np)));

    // S16 Medusa
    const mk = t < T0(16) ? 0 : prog(t, T0(16) + 0.2, 2.2, ease.out);
    medusa.visible = mk > 0;
    medRods.forEach(r => kit.growRod(r.m, clamp(mk * 6 - r.s)));
    medRings.forEach(r => { r.m.visible = mk * 6 > r.u * 6 + 0.5; });
    medusa.rotation.y = (1 - mk) * 2.2;
    dim7.visible = t >= T0(16) + 2.6 && t < T0(17); if (dim7.visible) kit.growRod(dim7, prog(t, T0(16) + 2.6, 0.5));
    show(lbl7, t, at(/^seven/, T0(16)) ?? T0(16) + 2.8, T0(17));

    // S17 Gus gag, S19-S20 Gus on the rim
    let gOn = false;
    const tg = t - T0(17);
    if (t >= T0(17) && t < T0(18)) {
      gOn = true;
      if (tg < 1.6) { const k = ease.out(tg / 1.6); gus.position.set(lerp(rim.x + 18, rim.x, k), lerp(rim.y + 10, rim.y, k), lerp(rim.z + 9, rim.z, k)); gus.rotation.y = Math.PI + 0.5; gus.userData.flap(t, k < 0.97); }
      else if (tg < 2.9) { const k = prog(tg, 1.6, 1.3); gus.position.copy(rim).add(V3(0, Math.abs(Math.sin(tg * 6)) * 0.15, 0)); gus.rotation.y = lerp(Math.PI + 0.5, Math.PI / 2 + gA, k); gus.userData.flap(t, false); }
      else if (tg < 3.4) { const k = prog(tg, 2.9, 0.5, ease.out); gus.position.set(lerp(rim.x, MC.x + 0.6, k), rim.y + Math.sin(k * Math.PI) * 1.4, lerp(rim.z, MC.z + 0.8, k)); gus.userData.flap(t, true); }
      else { const k = clamp((tg - 3.4) / 0.6); gus.position.set(MC.x + 0.6, Math.max(MC.y + 0.3, rim.y - 4.9 * Math.pow(tg - 3.4, 2) * 1.6), MC.z + 0.8); gus.rotation.z = (1 - k) * 0.8 * Math.sin(t * 20); gus.userData.flap(t, k < 1); }
    } else if (t >= T0(19)) {
      gOn = true; const k = prog(t, T0(19) + 0.4, 1.4, ease.out);
      gus.position.set(lerp(rim.x - 12, rim.x, k), lerp(rim.y + 12, rim.y, k), lerp(rim.z + 10, rim.z, k)); gus.rotation.set(0, lerp(0.3, gA - Math.PI / 2 + 0.6, k) + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    if (!(t >= T0(17) + 3.4 && t < T0(18))) gus.rotation.z = 0;
    gus.visible = gOn;
    bubNest.position.copy(rim).add(V3(-0.4, 1.9, 0)); show(bubNest, t, T0(17) + 1.7, T0(17) + 2.9, 0.3);
    bubGus.position.set(MC.x + 0.6, rim.y + 1.6, MC.z + 0.8); show(bubGus, t, T0(17) + 3.0, T0(18), 0.3);
    bubNext.position.copy(rim).add(V3(-0.4, 1.9, 0)); show(bubNext, t, T0(20) + 0.5, 1e9, 0.4);

    // S18-S19 opening + titles
    show(lbl1996, t, (at(/1996/, T0(18)) ?? T0(18) + 1.0), T0(19));
    show(title, t, T0(19) + 0.5, T0(20) - 0.25);
    show(sub, t, T0(19) + 1.0, T0(20) - 0.25);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const R = rim, M = MC;
  dir.add({ t0: 0, from: { pos: [-80, 4.5, 8], look: [-50, 6.5, 0] }, to: { pos: [-26, 9, 20], look: [-1, 7, -6] }, ease: ease.linear, push: 0, drift: 0.12 })                  // S0 hook along the embankment
    .add({ t0: T0(1), from: { pos: [30, 10, 38], look: [-1, 22, -8] }, to: { pos: [-14, 7, 30], look: [-1, 9, -8] }, drift: 0.2 })                                                  // S1 1945
    .add({ t0: T0(2), orbit: { center: [-1, 0, -8], radius: 46, radius2: 38, height: 10, height2: 22, a0: 0.75, a1: -0.25, lookY: 13 }, push: 0 })                            // S2 polite box
    .add({ t0: T0(3), from: { pos: [-11, 2.6, 9.5], look: [-5, 3.5, 2] }, to: { pos: [10, 10, 25], look: [3, 2.5, -2] }, ease: ease.inOut, push: 0, drift: 0.15 })                   // S3-S4 meh + too small
    .add({ t0: T0(5), orbit: { center: [-1, 0, -8], radius: 56, radius2: 46, height: 24, height2: 28, a0: -0.45, a1: 0.45, lookY: 15 }, push: 0 })                            // S5-S6 split + twist
    .add({ t0: T0(7), from: { pos: [34, 6, 34], look: [2, 13, -2] }, to: { pos: [14, 10, 40], look: [2, 17, -2] }, drift: 0.12 })                                                  // S7-S8 the couple
    .add({ t0: T0(8), orbit: { center: [3, 0, -1], radius: 42, radius2: 33, height: 14, height2: 21, a0: -0.55, a1: 0.2, lookY: 18 }, push: 0 })        // S8 Fred + Ginger labels
    .add({ t0: T0(9), from: { pos: [17, 1.8, 15], look: [8, 3.5, -1] }, to: { pos: [19, 5, 17], look: [7, 15, -1] }, push: 0.12, drift: 0.25 })                                    // S9 legs + waist
    .add({ t0: T0(10), from: { pos: [-34, 12, 44], look: [-12, 13, -2] }, to: { pos: [-10, 16, 40], look: [-8, 14, -2] } })                                                       // S10 floors
    .add({ t0: T0(11), from: { pos: [-34, 4, 24], look: [-8, 11, -1] }, to: { pos: [-22, 7, 21], look: [-6, 12, -1] }, drift: 0.12 })                                            // S11-S12 aligned windows
    .add({ t0: T0(13), from: { pos: [-30, 18, 22], look: [-8, 13, -1] }, to: { pos: [-6, 12, 25], look: [-5, 13, -1] }, drift: 0.1 })                                               // S13 scatter
    .add({ t0: T0(14), from: { pos: [-26, 22, 12], look: [-12, 17, -1] }, to: { pos: [-10, 18, 16], look: [0, 15, -1] }, ease: ease.linear, push: 0, drift: 0.05 })                   // S14 fly along
    .add({ t0: T0(15), orbit: { center: [-5, 0, -1], radius: 34, radius2: 28, height: 12, height2: 19, a0: -0.75, a1: 0.25, lookY: 13 }, push: 0 })                           // S15 panels
    .add({ t0: T0(16), orbit: { center: [M.x, M.y, M.z], radius: 17, radius2: 13, height: 7, height2: 4.5, a0: 0.1, a1: 1.3, lookY: 3 }, push: 0 })                           // S16 Medusa
    .add({ t0: T0(17), from: { pos: [R.x + 9, R.y + 3.5, R.z + 8], look: [R.x - 1, R.y - 0.5, R.z - 1] }, to: { pos: [R.x + 6, R.y - 0.5, R.z + 6.5], look: [M.x + 0.5, M.y + 1.5, M.z + 0.5] }, push: 0, drift: 0.2 }) // S17 Gus
    .add({ t0: T0(18), from: { pos: [-42, 2.4, 19.5], look: [-8, 10, -2] }, to: { pos: [26, 4, 21], look: [3, 12, -2] }, drift: 0.1 })                                              // S18 1996
    .add({ t0: T0(19), from: { pos: [-40, 20, 68], look: [0, 20, -2] }, to: { pos: [R.x + 4.5, R.y + 1.6, R.z + 5.5], look: [R.x - 0.5, R.y + 0.6, R.z - 0.5] }, ease: ease.inOut, push: 0, drift: 0.35 }); // S19-S20 golden hero -> Gus

  // shot clearance check against the static buildings
  {
    // sample each shot; the look target sits just behind a facade, so stop the ray 4 m short of it
    house.visible = true; fredPiv.scale.set(1, 1, 1); scene.updateMatrixWorld(true);
    const cuts = dir.cutTimes().concat([END]);
    dir.shots.forEach((s, i) => { if (!s.from) return; for (const u of [0.05, 0.5, 0.95]) {
      const tt = lerp(cuts[i], cuts[i + 1], u); dir.apply(tt);
      const look = V3(...s.from.look).lerp(V3(...s.to.look), (s.ease || ease.cruise)(u)), cp = camera.position.clone();
      if (!kit.isClear(occ, cp.toArray(), look.toArray(), 4)) console.error(`dancing-house: shot ${i} blocked @${tt.toFixed(1)}`); } });
  }

  // punch-zooms on punchlines and numbers
  dir.punch([T0(3), T0(6), T0(8) + 0.1, T0(12), T0(14), tImpact - 0.1, at(/^99/), at(/^seven/, T0(16)), at(/1996/, T0(18)), T0(19) + 0.5, T0(17) + 3.4]
    .filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(3) + 0.1, T0(4) + 0.5, T0(8) + 0.05, T0(8) + 0.5, T0(10) + 1.6, T0(11) + 1.3, T0(19) + 0.5, T0(17) + 1.7, T0(17) + 3.0, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tImpact, type: 'thud' }, { t: T0(7) + 1.4, type: 'thud' }, { t: T0(13) + 1.9, type: 'ding' }, { t: T0(15) + 0.35 + D(15) * 0.72, type: 'ding' }, { t: T0(16) + 2.4, type: 'ding' });
  const t1996 = at(/1996/, T0(18)); if (t1996) sfx.push({ t: t1996, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
