// Cube Houses (Kubuswoningen), Rotterdam — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // ---------------- world ----------------
  const YD = 7;                                   // bridge deck level
  const RZ = 11;                                  // road half-width (road runs along x)
  kit.plane(scene, [3000, 3000], 0xd9d2c3, [0, -0.05, 0]);
  kit.plane(scene, [2000, RZ * 2], 0x4a4f55, [0, 0.02, 0]);
  for (const z of [-RZ + 0.4, RZ - 0.4, 0]) kit.plane(scene, [2000, 0.35], 0xf4f1ea, [0, 0.04, z]);
  for (const z of [-4.5, 4.5]) kit.plane(scene, [2000, 1.6], 0x8a7d6b, [0, 0.05, z]);   // tram tracks
  kit.water(scene, [600, 220], [-260, -0.6, -150]);                                         // Oude Haven side
  kit.city(scene, [-420, 60, 420, 420], { seed: 21, minH: 12, maxH: 80, cell: 26, fill: 0.7 });
  kit.city(scene, [120, -420, 520, -60], { seed: 22, minH: 12, maxH: 70, cell: 26, fill: 0.7 });
  kit.city(scene, [-420, -420, -160, -260], { seed: 23, minH: 10, maxH: 40, cell: 24, fill: 0.7 });
  // Blaak station disc + the Pencil tower
  const blaak = new THREE.Group(); blaak.position.set(110, 0, 32); scene.add(blaak);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(24, 24, 2.2, 40), kit.mat(0xd8dde2)); disc.position.y = 22; disc.castShadow = true; blaak.add(disc);
  for (let a = 0; a < 6; a++) kit.rod(blaak, [Math.cos(a) * 10, 0, Math.sin(a) * 10], [Math.cos(a) * 16, 21, Math.sin(a) * 16], 0.5, 0xb9c0c7, { shadow: true });
  const pencil = new THREE.Group(); pencil.position.set(-34, 0, 70); scene.add(pencil);
  const pb = new THREE.Mesh(new THREE.CylinderGeometry(7, 7, 56, 6), kit.mat(0xe9e2d4)); pb.position.y = 28; pb.castShadow = true; pencil.add(pb);
  const pt = new THREE.Mesh(new THREE.ConeGeometry(7.6, 16, 6), kit.mat(0x5a6067)); pt.position.y = 64; pt.castShadow = true; pencil.add(pt);
  for (let y = 4; y < 54; y += 3.5) { const w = new THREE.Mesh(new THREE.CylinderGeometry(7.05, 7.05, 1.0, 6), kit.mat(0x6d8ea8)); w.position.y = y; pencil.add(w); }
  // traffic: cars + trams along the road
  const cars = [];
  for (let n = 0; n < 26; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), x0: n * 45, v: n % 2 ? 13 : -11, z: n % 2 ? -8 : 8 });
  const trams = [0, 1].map(n => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [30, 3.4, 2.6], 0xffffff, [0, 0.4, 0]); kit.box(g, [30.2, 1.0, 2.7], 0xe8402f, [0, 0.6, 0]); kit.box(g, [28, 1.0, 2.7], 0x2d3a46, [0, 2.3, 0]);
    return { g, x0: n * 300, v: n ? 9 : -8, z: n ? -4.5 : 4.5 }; });
  on(t => { cars.forEach(c => { const x = -580 + (((c.x0 + c.v * t) % 1160) + 1160) % 1160; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; });
    trams.forEach(m => { const x = -580 + (((m.x0 + m.v * t) % 1160) + 1160) % 1160; m.g.position.set(x, 0, m.z); }); });
  // boats in the harbour
  const boats = [0, 1, 2, 3].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [10, 1.6, 3.2], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]); kit.box(g, [3, 1.6, 2.4], 0xf4f1ea, [-1, 1, 0]); return g; });
  on(t => boats.forEach((g, n) => g.position.set(-300 + ((n * 90 + t * (3 + n)) % 240), 0, -110 - n * 25)));

  // the bridge / deck the houses stand on
  const ZMIN = -86, ZMAX = 98, XW = 20;
  const deck = new THREE.Group(); scene.add(deck);
  kit.box(deck, [XW * 2, 1.2, RZ * 2 + 4], 0xcfc8bb, [0, YD - 1.2, 0]);                               // span over the road
  kit.box(deck, [XW * 2, YD, -RZ - 2 - ZMIN], 0xd6cfc2, [0, 0, (ZMIN - RZ - 2) / 2]);                // plinth south
  kit.box(deck, [XW * 2, YD, ZMAX - RZ - 2], 0xd6cfc2, [0, 0, (ZMAX + RZ + 2) / 2]);                  // plinth north
  for (const x of [-XW + 1, XW - 1]) kit.box(deck, [0.3, 1.1, ZMAX - ZMIN], 0xf4f1ea, [x, YD, (ZMAX + ZMIN) / 2]);
  for (const z of [-RZ - 1, RZ + 1]) for (const x of [-12, 0, 12]) kit.box(deck, [1.6, YD - 1.2, 1.6], 0xb9b2a6, [x, 0, z]);

  // ---------------- the cubes ----------------
  const E = 8, DIAG = E * Math.sqrt(3), CR = E * Math.sqrt(2 / 3), PH = 5;   // edge, space diagonal, hexagon radius, pylon height
  const YB = YD + PH;                                                         // bottom vertex height
  let Q = new THREE.Quaternion().setFromUnitVectors(V3(1, 1, 1).normalize(), V3(0, 1, 0));
  const v0 = V3(1, -1, -1).applyQuaternion(Q); const az = Math.atan2(v0.z, v0.x);
  Q = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), az).multiply(Q);
  const yellow = kit.mat(0xf2c230), roof = kit.mat(0x6e747b), winM = kit.mat(0x37536b, { roughness: 0.3 }), frameM = kit.mat(0xf6f3ec);
  const faceN = [V3(1, 0, 0), V3(-1, 0, 0), V3(0, 1, 0), V3(0, -1, 0), V3(0, 0, 1), V3(0, 0, -1)];
  function makeCube(edge, mats) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(edge, edge, edge), mats || [roof, yellow, roof, yellow, roof, yellow]);
    body.castShadow = body.receiveShadow = true; g.add(body);
    const wins = [];
    faceN.forEach((n, f) => {
      const up = f % 2 === 0;
      for (const [a, b] of up ? [[0, 0]] : [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) {
        const s = up ? 0.32 : 0.28;
        const fr = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), frameM), w = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), winM);
        const t1 = Math.abs(n.x) ? V3(0, 1, 0) : V3(1, 0, 0), t2 = n.clone().cross(t1);
        const c = n.clone().multiplyScalar(edge / 2).addScaledVector(t1, a * edge).addScaledVector(t2, b * edge);
        fr.position.copy(c); w.position.copy(c).addScaledVector(n, 0.05);
        const sc = V3(1, 1, 1).multiplyScalar(edge * s).sub(V3(Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)).multiplyScalar(edge * s - 0.12));
        fr.scale.copy(sc); w.scale.copy(sc).multiply(V3(Math.abs(n.x) ? 1 : 0.8, Math.abs(n.y) ? 1 : 0.8, Math.abs(n.z) ? 1 : 0.8));
        g.add(fr, w); wins.push(w);
      }
    });
    g.quaternion.copy(Q); g.userData = { body, wins };
    return g;
  }
  function pylon(parent, x, z, h, r = 1.8) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.05, h, 6), kit.mat(0xc9c3b8)); m.position.set(x, YD + h / 2, z); m.rotation.y = Math.PI / 6;
    m.castShadow = m.receiveShadow = true; parent.add(m);
    const door = kit.box(parent, [1.2, 2.2, 0.2], 0x4f5a66, [x, YD, z + r * 0.85]);
    return { m, door };
  }
  // lattice: 3 rows staggered (hexagon footprints touching)
  const dL = Math.sqrt(3) * CR;
  const houses = [];
  for (const j of [-1, 0, 1]) {
    for (let i = -7; i <= 7; i++) {
      const x = j * dL * Math.cos(Math.PI / 6), z = i * dL + j * dL / 2;
      if (z < ZMIN + 6 || z > ZMAX - 22) continue;
      houses.push({ x, z });
    }
  }
  houses.sort((a, b) => Math.abs(a.z) - Math.abs(b.z) || a.x - b.x);
  while (houses.length > 38) houses.pop();
  const demo = houses.filter(hh => hh.x < -1).sort((a, b) => Math.abs(a.z) - Math.abs(b.z))[0];
  const demoMats = [roof, yellow, roof, yellow, roof, yellow].map(m => { const c = m.clone(); c.transparent = true; return c; });
  houses.forEach(hh => {
    hh.cube = makeCube(E, hh === demo ? demoMats : null); hh.cube.position.set(hh.x, YB + DIAG / 2, hh.z); scene.add(hh.cube);
    hh.py = pylon(scene, hh.x, hh.z, PH);
    hh.order = Math.hypot(hh.x, hh.z);
  });
  const sorted = houses.filter(hh => hh !== demo).sort((a, b) => a.order - b.order);
  // super cubes
  const E2 = 13, DIAG2 = E2 * Math.sqrt(3), PH2 = 6.5;
  const winGlow = new THREE.MeshStandardMaterial({ color: 0x37536b, emissive: 0xffb54a, emissiveIntensity: 0 });
  const supers = [ZMAX - 12, ZMIN - 14].map((z, n) => {
    const c = makeCube(E2); c.position.set(0, YD + PH2 + DIAG2 / 2, z); scene.add(c);
    if (n === 0) c.userData.wins.forEach(w => (w.material = winGlow));
    return { cube: c, py: pylon(scene, 0, z, PH2, 2.6), z };
  });
  const SUP = supers[0];
  if (SUP.z - 12 > ZMAX) {}

  // ---------------- props for beats ----------------
  // S1 slab of flats
  const slab = new THREE.Group(); scene.add(slab);
  const chunks = [];
  for (let a = 0; a < 3; a++) for (let b = 0; b < 8; b++) {
    const g = new THREE.Group(); g.position.set(0, YD + a * 6, -70 + b * 20 + 10); slab.add(g);
    kit.box(g, [32, 5.9, 19.9], 0xbfc4ca, [0, 0, 0]);
    kit.box(g, [32.1, 1.5, 20.0], 0x6d8ea8, [0, 2.6, 0], { roughness: 0.3 });
    g.userData.dir = V3((a - 1) * 0.6 + Math.sin(b * 3.1), 0.8 + a * 0.4, (b - 3.5) * 0.35).normalize(); g.userData.p0 = g.position.clone();
    chunks.push(g);
  }
  const gloomMat = new THREE.MeshBasicMaterial({ color: 0x0b0f16, transparent: true, opacity: 0, depthWrite: false });
  const gloom = new THREE.Mesh(new THREE.BoxGeometry(60, YD - 1.3, RZ * 2 + 4), gloomMat); gloom.position.set(0, (YD - 1.3) / 2, 0); scene.add(gloom);
  const walkers = [0, 1, 2, 3, 4, 5].map(() => kit.person(scene, [0, 0, 0], 1));
  const gloomy = B('Gloomy…', [-2, 3.4, RZ - 1.8], 1.6);
  // S4 tree
  const bigTree = kit.tree(scene, [0, YD, 0], 5); bigTree.visible = false;
  // S6 angle
  const diagMat = new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb02e, emissiveIntensity: 1.2 });
  const diag = kit.rod(scene, [demo.x, YB - 2, demo.z], [demo.x, YB + DIAG + 0.6, demo.z], 0.22, 0, { material: diagMat }); diag.visible = false;
  const lbl547 = L('54.7°', [demo.x, YB + DIAG + 3.2, demo.z], 3.2);
  // S7 counters
  const lbl38 = L('38 HOMES', [0, YB + DIAG + 12, -20], 7);
  const lblSup = L('+2 SUPER CUBES', [0, YB + DIAG + 5, -20], 4.5);
  // S8 cafe + strollers on the deck
  const cafe = new THREE.Group(); scene.add(cafe);
  for (let n = 0; n < 6; n++) { const x = [-14.7, -4.9, 4.9][n % 3] + 0.0, z = -30 + Math.floor(n / 3) * 11.3;
    kit.box(cafe, [1.4, 1.0, 1.4], 0xf6f3ec, [x, YD, z]); kit.rod(cafe, [x, YD, z], [x, YD + 3, z], 0.06, 0x555555);
    const u = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.8, 8), kit.mat(n % 2 ? 0xe8402f : 0xffffff)); u.position.set(x, YD + 3.2, z); u.castShadow = true; cafe.add(u); }
  const strollers = [];
  for (let n = 0; n < 18; n++) strollers.push({ p: kit.person(scene, [0, 0, 0], 1), x: -16 + (n % 6) * 6.2, z0: n * 9, v: n % 2 ? 1.3 : -1.1 });
  on(t => strollers.forEach(s => { const z = ZMIN + 6 + (((s.z0 + s.v * t) % 160) + 160) % 160; s.p.position.set(s.x, YD, z); s.p.rotation.y = s.v > 0 ? 0 : Math.PI; }));
  // S9-S15 interior of the demo cube
  const demoC = demo.cube.position.clone();
  const cubeVerts = []; for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) cubeVerts.push(V3(sx, sy, sz).multiplyScalar(E / 2).applyQuaternion(Q).add(demoC));
  const edges = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) if (Math.abs(cubeVerts[i].distanceTo(cubeVerts[j]) - E) < 0.01) edges.push([cubeVerts[i], cubeVerts[j]]);
  function section(y, inset = 0) {
    const pts = [];
    for (const [a, b] of edges) { if ((a.y - y) * (b.y - y) < 0) { const k = (y - a.y) / (b.y - a.y); pts.push(a.clone().lerp(b, k)); } }
    const c = pts.reduce((s, p) => s.add(p), V3(0, 0, 0)).multiplyScalar(1 / pts.length);
    pts.sort((p, q) => Math.atan2(p.z - c.z, p.x - c.x) - Math.atan2(q.z - c.z, q.x - c.x));
    const shape = new THREE.Shape(pts.map(p => new THREE.Vector2(p.x - c.x, -(p.z - c.z)).multiplyScalar(1 - inset)));
    const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2); geo.translate(c.x, y, c.z);
    return geo;
  }
  const edgeRods = new THREE.Group(); scene.add(edgeRods); edgeRods.visible = false;
  for (const [a, b] of edges) kit.rod(edgeRods, a.toArray(), b.toArray(), 0.12, 0xffffff);
  for (const v of cubeVerts) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), kit.mat(0xffffff)); m.position.copy(v); edgeRods.add(m); }
  const floorYs = [YB + DIAG * 0.3, YB + DIAG * 0.55, YB + DIAG * 0.78];
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xd9b98c, emissive: 0xffc46b, emissiveIntensity: 0, side: THREE.DoubleSide });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xe8402f, emissive: 0xe8402f, emissiveIntensity: 0.5, side: THREE.DoubleSide });
  const floors = floorYs.map(y => { const m = new THREE.Mesh(section(y), floorMat); m.receiveShadow = true; scene.add(m); m.visible = false; return m; });
  const reds = floorYs.slice(0, 2).map(y => { const m = new THREE.Mesh(section(y - 0.05), redMat); scene.add(m); m.visible = false; return m; });
  const inner = floorYs.slice(0, 2).map(y => { const m = new THREE.Mesh(section(y + 0.06, 0.14), floorMat); scene.add(m); m.visible = false; return m; });
  const resident = kit.person(scene, [demoC.x + 1, floorYs[0], demoC.z], 1.0); resident.visible = false;
  const bumper = kit.person(scene, [0, 0, 0], 1.0); bumper.visible = false;
  const lbl3F = L('3 FLOORS', [demoC.x, YB + DIAG + 6, demoC.z], 3.6);
  const lbl100 = L('≈ 100 M²', [demoC.x, YB + DIAG + 6, demoC.z], 3.6);
  const lblQ = L('¼ TOO LOW', [demoC.x, YB + DIAG + 6, demoC.z], 3.6, { color: '#ffb3a6' });
  // furniture
  const furn = new THREE.Group(); scene.add(furn); furn.visible = false;
  const f0 = floorYs[0];
  const shelf = kit.box(furn, [3.2, 3.4, 0.5], 0x9a6b45, [demoC.x - 1.5, f0, demoC.z - 2.4]); shelf.rotation.x = -0.6;
  kit.box(furn, [3.0, 0.8, 1.2], 0x4f8fd6, [demoC.x + 1.2, f0, demoC.z + 0.6]);
  kit.box(furn, [3.0, 1.2, 0.4], 0x4f8fd6, [demoC.x + 1.2, f0, demoC.z + 1.1]);
  kit.box(furn, [1.4, 0.7, 1.4], 0xf6f3ec, [demoC.x - 0.8, f0, demoC.z + 1.6]);
  const lblShow = L('SHOW HOME', [demoC.x, YB + DIAG + 6, demoC.z], 3.6);
  const queue = [0, 1, 2, 3, 4, 5, 6].map(n => kit.person(scene, [demoC.x - 3, YD, demoC.z + 3.2], 1)); queue.forEach(p => (p.visible = false));
  // Gus + feathers
  const gus = kit.pigeon(scene, 1.3); gus.visible = false;
  const feathers = []; for (let n = 0; n < 10; n++) feathers.push(kit.box(scene, [0.5, 0.06, 0.25], n % 2 ? 0xffffff : 0x8d95a3, [0, 0, 0], { center: true }));
  const gh = houses.filter(hh => hh !== demo && hh.x < -1).sort((a, b) => Math.abs(a.z - 12) - Math.abs(b.z - 12))[0];
  const gTop = gh.cube.position.clone().add(V3(0, DIAG / 2, 0));
  // steepest-descent direction down one upper face: towards that face's centre
  const upFaces = [V3(1, 0, 0), V3(0, 1, 0), V3(0, 0, 1)].map(n => n.applyQuaternion(Q));
  const camSide = V3(-1, 0, 0.35).normalize();
  const fN = upFaces.sort((a, b) => b.dot(camSide) - a.dot(camSide))[0];
  const fC = gh.cube.position.clone().addScaledVector(fN, E / 2);
  const slideDir = fC.clone().sub(gTop).normalize();
  const edgeP = gTop.clone().addScaledVector(slideDir, fC.distanceTo(gTop) * 2);
  const whoa = B('Whoa!', [0, 0, 0], 2.2);
  // hostel
  const lblHostel = L('HOSTEL', [0, SUP.cube.position.y + DIAG2 / 2 + 6, SUP.z], 6);
  const packers = [0, 1, 2, 3, 4].map(n => { const g = kit.person(scene, [0, 0, 0], 1); kit.box(g, [0.55, 0.7, 0.35], [0xe86a5c, 0x4f8fd6, 0x6cc3a0][n % 3], [0, 0.65, -0.32]); return g; });
  const title = L('CUBE HOUSES', [0, YB + DIAG + 22, 10], 13);
  const sub = L('Rotterdam · 1984', [0, YB + DIAG + 13, 10], 6);
  const nextB = B('Next?', [0, 0, 0], 2.6);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const cubeRot = new THREE.Quaternion();
  on(t => {
    sun.target.position.set(0, 0, 0);
    setGolden(prog(t, T0(19) - 0.2, 1.6));

    // S1-S4 slab: rises, gloom, explodes
    const sr = prog(t, T0(1) + 0.2, 1.4, ease.out), boom = prog(t, T0(4) + 0.1, 1.2, ease.out);
    slab.visible = t >= T0(1) && t < T0(4) + 1.3;
    chunks.forEach((g, n) => {
      g.scale.y = Math.max(0.01, sr);
      g.position.copy(g.userData.p0).addScaledVector(g.userData.dir, boom * 120);
      g.position.y = YD + (g.userData.p0.y - YD) * sr + boom * 40 - boom * boom * 60;
      g.rotation.set(boom * (n % 3), boom * 2, boom * ((n % 5) - 2));
    });
    gloomMat.opacity = t >= T0(2) && t < T0(4) + 0.3 ? 0.55 * prog(t, T0(2), 0.6) : 0; gloom.visible = gloomMat.opacity > 0;
    walkers.forEach((p, n) => { p.visible = t >= T0(2) && t < T0(4) + 0.5; p.position.set(-14 + n * 3.2 + (t - T0(2)) * 0.9, 0, RZ - 1.3 - (n % 2) * 1.0); p.rotation.y = Math.PI / 2; });
    show(gloomy, t, T0(3) + 0.6, T0(4));
    // S4 tree pops, shrinks into the pylon in S5
    bigTree.visible = t >= T0(4) + 0.6 && t < T0(5) + 0.9;
    if (bigTree.visible) { const k = prog(t, T0(4) + 0.6, 0.6, ease.back) * (1 - prog(t, T0(5), 0.8)); bigTree.scale.setScalar(Math.max(0.01, 5 * k)); bigTree.rotation.y = t * 0.5; }
    // houses: demo pylon S5, demo cube S6, rest S7
    const pyK = prog(t, T0(5) + 0.4, 0.8, ease.out);
    houses.forEach(hh => {
      const isD = hh === demo;
      const tp = isD ? T0(5) + 0.4 : T0(7) + 0.3 + sorted.indexOf(hh) * (D(7) - 0.8) / sorted.length;
      const k = isD ? pyK : prog(t, tp, 0.35, ease.back);
      hh.py.m.visible = hh.py.door.visible = k > 0.001; hh.py.m.scale.y = Math.max(0.01, k); hh.py.m.position.y = YD + PH * k / 2;
      if (isD) {
        const drop = prog(t, T0(6) + 0.2, 0.7, ease.in), rot = prog(t, T0(6) + 1.0, 1.4, ease.inOut);
        hh.cube.visible = t >= T0(6) + 0.2;
        cubeRot.slerpQuaternions(new THREE.Quaternion(), Q, rot);
        hh.cube.quaternion.copy(cubeRot);
        hh.cube.position.set(hh.x, lerp(YB + DIAG / 2 + 30, YB + E / 2 + 2, drop) + (DIAG / 2 - E / 2 - 2) * rot, hh.z);
      } else {
        const kc = prog(t, tp + 0.15, 0.4, ease.back);
        hh.cube.visible = kc > 0.001; hh.cube.scale.setScalar(Math.max(0.001, kc));
      }
    });
    supers.forEach((s, n) => { const tp = T0(7) + D(7) - 0.4 + n * 0.25, k = prog(t, tp, 0.45, ease.back);
      s.cube.visible = s.py.m.visible = s.py.door.visible = k > 0.001; s.cube.scale.setScalar(Math.max(0.001, k)); });
    diag.visible = t >= T0(6) + 2.2 && t < T0(7); if (diag.visible) kit.growRod(diag, prog(t, T0(6) + 2.2, 0.5, ease.out));
    show(lbl547, t, T0(6) + 2.6, T0(7));
    show(lbl38, t, T0(7) + 0.6, T0(8)); show(lblSup, t, T0(7) + D(7) - 0.3, T0(8));
    cafe.visible = t >= T0(8);
    strollers.forEach(s => (s.p.visible = t >= T0(8)));

    // S9-S15 inside the demo cube
    const xr = t >= T0(9) + 0.3 && t < T0(16) ? prog(t, T0(9) + 0.3, 0.5) : 0;
    demoMats.forEach(m => { m.opacity = 1 - 0.78 * xr; m.depthWrite = xr < 0.5; });
    demo.cube.children.forEach(o => { if (o !== demo.cube.userData.body) o.visible = xr < 0.5; });
    edgeRods.visible = xr > 0.3;
    houses.forEach(hh => { if (hh !== demo && Math.hypot(hh.x - demo.x, hh.z - demo.z) < 14 && xr > 0.5) hh.cube.visible = false; });
    resident.visible = xr > 0.3 && t < T0(11); resident.rotation.z = Math.sin(t * 2.5) * 0.35; resident.position.y = floorYs[0];
    floors.forEach((m, n) => { m.visible = t >= T0(11) + 0.3 + n * 0.5 && xr > 0; if (m.visible) { const k = prog(t, T0(11) + 0.3 + n * 0.5, 0.4, ease.back); m.scale.set(1, 1, 1); m.position.y = (1 - k) * 6; } });
    floorMat.emissiveIntensity = t >= T0(12) && t < T0(13) ? 0.35 + 0.25 * Math.sin((t - T0(12)) * 8) : 0;
    const redOn = t >= T0(13) + 0.3 && t < T0(14);
    reds.forEach(m => (m.visible = redOn)); inner.forEach(m => (m.visible = redOn));
    bumper.visible = redOn;
    if (redOn) { const k = Math.abs(Math.sin((t - T0(13)) * 3)); const p = demoC.clone().lerp(cubeVerts.find(v => Math.abs(v.y - demoC.y) < E * 0.4 && v.y < demoC.y) || demoC, 0.55); bumper.position.set(p.x, floorYs[0], p.z); bumper.rotation.x = -0.3 * k; }
    show(lbl3F, t, T0(11) + 1.6, T0(12));
    show(lbl100, t, T0(12) + 0.3, T0(13));
    show(lblQ, t, T0(13) + 0.6, T0(14));
    furn.visible = t >= T0(14) + 0.2 && xr > 0; if (furn.visible) furn.scale.setScalar(Math.max(0.01, prog(t, T0(14) + 0.2, 0.5, ease.back)));
    furn.position.set(demoC.x * (1 - furn.scale.x), floorYs[0] * (1 - furn.scale.y), demoC.z * (1 - furn.scale.z));
    show(lblShow, t, T0(15) + 1.8, T0(16));
    queue.forEach((p, n) => { p.visible = t >= T0(15) + 1.0 && t < T0(16); p.position.set(demoC.x - 6 - n * 1.3 + Math.max(0, (t - T0(15) - 1) * 0.4), YD, demoC.z - 1.5); });

    // Gus
    gus.visible = false; feathers.forEach(f => (f.visible = false));
    if (t >= T0(16) && t < T0(17)) {
      gus.visible = true; const a = (t - T0(16)) * 1.6;
      gus.position.set(Math.cos(a) * 18, YB + DIAG + 10 + Math.sin(a * 2), 12 + Math.sin(a) * 18); gus.rotation.y = -a; gus.userData.flap(t, true);
    } else if (t >= T0(17) && t < T0(18)) {
      gus.visible = true;
      const land = prog(t, T0(17), 0.9, ease.out), sl = prog(t, T0(17) + 1.2, 1.1, ease.in), fall = clamp((t - T0(17) - 2.3) / 0.9);
      let p;
      if (sl <= 0) p = gTop.clone().add(V3(lerp(-20, 0, land), lerp(14, 0.1, land), lerp(10, 0, land)));
      else if (fall <= 0) p = gTop.clone().lerp(edgeP, sl);
      else p = edgeP.clone().addScaledVector(slideDir, fall * 4).add(V3(0, -fall * fall * 9, 0));
      gus.position.copy(p);
      gus.rotation.set(fall * 6, Math.atan2(-slideDir.z, slideDir.x), sl > 0 ? -0.6 : 0);
      gus.userData.flap(t, land < 0.98 || fall > 0);
      feathers.forEach((f, n) => { const u = t - (T0(17) + 2.3 + (n % 3) * 0.15); f.visible = u > 0 && u < 1.2;
        f.position.copy(edgeP).add(V3(Math.sin(n * 2.1) * u * 3, u * 2 - u * u * 2, Math.cos(n * 1.3) * u * 3)); f.rotation.set(u * 5 + n, u * 3, n); });
    } else if (t >= T0(19) + 0.5) {
      gus.visible = true; const k = prog(t, T0(19) + 0.5, 1.4, ease.out);
      gus.position.copy(gTop).add(V3(lerp(-30, 0, k), lerp(20, 0.1, k), lerp(20, 0, k))); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    whoa.position.copy(gTop).addScaledVector(slideDir, 3).add(V3(0, 3.5, 0)); show(whoa, t, T0(17) + 1.3, T0(18));
    // hostel
    winGlow.emissiveIntensity = t >= T0(18) ? 0.4 + 0.8 * prog(t, T0(18) + 0.4, 0.8) : 0;
    show(lblHostel, t, T0(18) + 0.8, T0(19));
    packers.forEach((p, n) => { p.visible = t >= T0(18) && t < T0(19); const u = ((t - T0(18)) * 0.12 + n * 0.17) % 1; p.position.set(-4 + n * 1.8, YD, SUP.z - 30 + u * 22); });
    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));
    nextB.position.copy(gTop).add(V3(1.2, 3, 0.5)); show(nextB, t, T0(20) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const dc = demoC, gt = gTop;
  dir.add({ t0: 0, from: { pos: [-120, 2.2, -2], look: [-60, 3, 6] }, to: { pos: [-34, 5, 2], look: [20, 9, 0] }, ease: ease.linear, push: 0, drift: 0.35 })
    .add({ t0: T0(1), from: { pos: [-95, 22, 75], look: [0, 14, 0] }, to: { pos: [-70, 34, 60], look: [0, 18, 0] } })
    .add({ t0: T0(2), from: { pos: [-40, 3, 22], look: [0, 3.5, 0] }, to: { pos: [-28, 2.5, 18], look: [5, 3.5, 4] }, drift: 0.2 })
    .add({ t0: T0(3), from: { pos: [-34, 2.2, 3], look: [0, 2.6, RZ - 2] }, to: { pos: [-16, 2.0, 4], look: [6, 2.6, RZ - 2] }, drift: 0.5 })
    .add({ t0: T0(4), from: { pos: [-70, 30, 70], look: [0, 16, 0] }, to: { pos: [-40, 18, 40], look: [0, 14, 0] }, drift: 0.3 })
    .add({ t0: T0(5), from: { pos: [dc.x - 16, YD + 3, dc.z + 14], look: [dc.x, YD + 3, dc.z] }, to: { pos: [dc.x - 10, YD + 7, dc.z + 10], look: [dc.x, YD + 5, dc.z] }, drift: 0.4 })
    .add({ t0: T0(6), orbit: { center: [dc.x, 0, dc.z], radius: 26, radius2: 20, height: YB + 6, height2: YB + 10, a0: -1.4, a1: 0.7, lookY: YB + DIAG / 2 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-75, 50, -70], look: [0, YB, 5] }, to: { pos: [-90, 34, 40], look: [0, YB, 10] }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-4.9, YD + 2.2, -55], look: [-4.9, YD + 4, -10] }, to: { pos: [-4.9, YD + 2.4, -24], look: [-2, YD + 5, 10] }, push: 0, drift: 0.12 })
    .add({ t0: T0(9), from: { pos: [dc.x - 26, YB + 14, dc.z + 6], look: [dc.x, YB + DIAG / 2, dc.z] }, to: { pos: [dc.x - 18, YB + 12, dc.z + 3], look: [dc.x, YB + DIAG / 2, dc.z] }, drift: 0.7 })
    .add({ t0: T0(10), from: { pos: [dc.x - 17, YB + 14, dc.z + 3], look: [dc.x, YB + DIAG / 2, dc.z] }, to: { pos: [dc.x - 11, YB + 11, dc.z + 1], look: [dc.x, YB + DIAG / 2, dc.z] }, push: 0.1 })
    .add({ t0: T0(11), orbit: { center: [dc.x, YB, dc.z], radius: 19, radius2: 16, height: 17, height2: 13, a0: -2.1, a1: -1.2, lookY: DIAG * 0.5 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [dc.x, YB, dc.z], radius: 16, radius2: 14, height: 15, height2: 12, a0: -0.9, a1: -2.1, lookY: DIAG * 0.38 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [dc.x - 17, YB + 6, dc.z - 3], look: [dc.x, YB + DIAG * 0.35, dc.z] }, to: { pos: [dc.x - 13, YB + 4, dc.z + 3], look: [dc.x, YB + DIAG * 0.33, dc.z] }, drift: 0.3 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 12], radius: 60, radius2: 48, height: YB + DIAG + 22, height2: YB + DIAG + 16, a0: -1.4, a1: -0.6, lookY: YB + DIAG }, push: 0 })
    .add({ t0: T0(17), from: { pos: gt.clone().add(camSide.clone().multiplyScalar(22)).add(V3(0, 4, 6)).toArray(), look: gt.clone().add(V3(0, -3, 0)).toArray() }, to: { pos: gt.clone().add(camSide.clone().multiplyScalar(16)).add(V3(0, 1, 5)).toArray(), look: gt.clone().add(V3(0, -5, 0)).toArray() }, push: 0, drift: 0.25 })
    .add({ t0: T0(18), from: { pos: [-40, YD + 8, SUP.z - 40], look: [0, SUP.cube.position.y, SUP.z] }, to: { pos: [-26, YD + 12, SUP.z - 20], look: [0, SUP.cube.position.y + 3, SUP.z] }, drift: 0.7 })
    .add({ t0: T0(19), from: { pos: [-110, 25, -90], look: [0, YB + 6, 0] }, to: { pos: [-70, 38, 30], look: [0, YB + 10, 10] }, ease: ease.inOut, push: 0, drift: 0.2 })
    .add({ t0: T0(20), orbit: { center: gt.toArray(), radius: 11, radius2: 8, height: 6, height2: 4, a0: -2.4, a1: -0.7, lookY: 0.8 }, push: 0 });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), at(/^54/), at(/^38/), T0(10), at(/^100/), at(/quarter/i), T0(14), T0(17) + 2.3, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.6, T0(4) + 0.6, T0(6) + 2.6, T0(7) + 0.6, T0(7) + D(7) - 0.3, T0(11) + 1.6, T0(12) + 0.3, T0(13) + 0.6, T0(14) + 0.2, T0(15) + 1.8, T0(17) + 1.3, T0(18) + 0.8, T0(19) + 0.6, T0(20) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.1, type: 'thud' }, { t: T0(6) + 0.9, type: 'thud' }, { t: T0(17) + 3.1, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(18) + 0.4, type: 'ding' });
  console.error(`cube-houses: ${houses.length} houses + ${supers.length} super cubes`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
