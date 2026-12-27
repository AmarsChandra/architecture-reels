// Harbin Opera House — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, M1, M2, M0, LOB, duneH, duneN, inLobby, inWinCut, shellGeometry, instanced, setInst, craneBird, pine, BOX } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0, fb = null) => (W.find(w => w.s >= after - 0.05 && re.test(w.w)) || {}).s ?? fb;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const UP = V3(0, 1, 0);
  const setT = (m, f) => { if (m.transparent !== f) { m.transparent = f; m.needsUpdate = true; } };
  const qN = n => new THREE.Quaternion().setFromUnitVectors(UP, n);

  // ---------------- world: snowy island, frozen Songhua river, city across, wetland behind ----------------
  const SNOW = 0xe9eef3, ICE = 0x9cc4dc;
  kit.plane(scene, [3000, 3000], SNOW, [0, -0.3, 0]);
  kit.box(scene, [3000, 0.6, 170], ICE, [0, -0.55, 175]);                       // frozen river z 90..260
  kit.box(scene, [3000, 0.8, 3], 0x8f959b, [0, -0.6, 90]);                     // embankment
  kit.plane(scene, [3000, 9], 0x4d5258, [0, -0.2, 82]);                        // riverside road
  for (let x = -1500; x < 1500; x += 12) kit.box(scene, [5, 0.04, 0.35], 0xf4f2ec, [x, -0.18, 82]);
  kit.plane(scene, [260, 12], 0xb9b4ab, [10, -0.22, 72]);                      // plaza
  kit.city(scene, [-700, 270, 700, 700], { seed: 9, minH: 10, maxH: 90, cell: 26, fill: 0.78 });
  // onion-dome nod to old Harbin (St. Sophia) across the river
  const soph = new THREE.Group(); soph.position.set(-120, 0, 300); scene.add(soph);
  kit.box(soph, [22, 20, 22], 0x9c5a3c, [0, 0, 0]);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(9, 14, 10), kit.mat(0x3f7a5a)); dome.scale.y = 1.3; dome.position.y = 28; dome.castShadow = true; soph.add(dome);

  // wetland: reed beds, frozen ponds, pines
  const rR = rng(21), reeds = [];
  for (let n = 0; n < 2600; n++) {
    let x = -420 + rR() * 840, z = -330 + rR() * 300;
    if (rR() < 0.35) { x = (rR() < 0.5 ? -1 : 1) * (130 + rR() * 250); z = -60 + rR() * 140; }
    if (((x - M0.x) / (M0.rx + 6)) ** 2 + ((z - M0.z) / (M0.rz + 6)) ** 2 < 1) continue;
    reeds.push({ p: V3(x, 0, z), s: V3(1, 1.6 + rR() * 1.8, 1), q: new THREE.Quaternion().setFromAxisAngle(V3(1, 0, 0.4).normalize(), (rR() - 0.5) * 0.3) });
  }
  const reedGeo = new THREE.ConeGeometry(0.35, 1, 4); reedGeo.translate(0, 0.5, 0);
  const reedIM = instanced(scene, reedGeo, kit.mat(0xc49a5c, { unique: true }), reeds); reedIM.castShadow = false;
  for (const [x, z, w, d] of [[-160, -150, 90, 40], [90, -200, 120, 50], [260, -120, 70, 60], [-300, -60, 60, 90]]) kit.box(scene, [w, 0.2, d], ICE, [x, -0.25, z]);
  const rP = rng(33);
  for (let n = 0; n < 90; n++) { const x = -500 + rP() * 1000, z = -380 + rP() * 120; pine(kit, scene, [x, 0, z], 1.4 + rP() * 1.2); }
  for (let n = 0; n < 24; n++) { const x = (n % 2 ? -1 : 1) * (125 + rP() * 60), z = -70 + rP() * 150; pine(kit, scene, [x, 0, z], 1.2 + rP() * 0.8); }

  // red-crowned cranes over the wetland
  const birds = [];
  for (let n = 0; n < 7; n++) birds.push({ g: craneBird(kit, scene, 1.6), ph: n * 1.7, z: -50 - n * 9, y: 9 + (n % 3) * 4, x0: n * 40 });
  on(t => birds.forEach(b => { const x = -160 + ((b.x0 + t * 7) % 340); b.g.position.set(x, b.y + Math.sin(t * 2 + b.ph) * 0.8, b.z + Math.sin(t * 0.5 + b.ph) * 6); b.g.userData.flap(t, b.ph); }));

  // cars on the riverside road
  const cars = [];
  for (let n = 0; n < 14; n++) cars.push({ c: kit.car(scene, [0, -0.2, 0], P.cars[n % P.cars.length]), dir: n % 2 ? 1 : -1, x0: n * 37, v: 9 + (n % 4) * 2 });
  on(t => cars.forEach(c => { const x = -220 + (((c.x0 + c.dir * c.v * t) % 440) + 440) % 440; c.c.position.set(x, -0.2, 82 + c.dir * 2.2); c.c.rotation.y = c.dir > 0 ? 0 : Math.PI; }));

  // plaza walkers
  const walkers = kit.crowd(scene, 50, [-70, 73, 90, 77], -0.2, 4);
  on(t => walkers.forEach((p, n) => { const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); const d = n % 2 ? 1 : -1; p.position.x = -70 + ((((x0 + 70) + d * t * (1.3 + (n % 4) * 0.3)) % 160) + 160) % 160; p.position.y = -0.2 + Math.abs(Math.sin(t * 8 + n)) * 0.1; }));

  // ---------------- hook: skaters, sledders and ice sculptures on the frozen river ----------------
  const skaters = [];
  const rS = rng(8), coats = [0xd8443a, 0x3f7fd0, 0xf2c14e, 0x2fa37a, 0x8a5bd1, 0xffffff];
  for (let n = 0; n < 70; n++) {
    const g = new THREE.Group(); scene.add(g);
    const p = kit.person(g, [0, 0, 0], 1); p.children[0].material = kit.mat(coats[n % coats.length]);
    kit.box(g, [0.9, 0.05, 0.12], 0xcfd6dc, [0.1, 0, 0.15]); kit.box(g, [0.9, 0.05, 0.12], 0xcfd6dc, [0.1, 0, -0.15]);
    skaters.push({ g, x0: -120 + rS() * 240, z: n % 2 ? 150 + rS() * 16 : 112 + rS() * 40, v: (rS() < 0.5 ? -1 : 1) * (5 + rS() * 6), ph: rS() * 6 });
  }
  const sleds = [];
  for (let n = 0; n < 6; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [2.2, 0.35, 1.0], 0xd8443a, [0, 0, 0]);
    const kid = kit.person(g, [0.2, 0.3, 0], 0.75); kid.children[0].material = kit.mat(coats[(n + 2) % coats.length]);
    sleds.push({ g, x0: n * 45, z: 128 + (n % 3) * 11, v: 12 + n });
  }
  const sculpt = [];
  const iceMat = kit.mat(0x9fd3f0, { unique: true, transparent: true, opacity: 0.8, roughness: 0.15, emissive: 0x4fa3d8, emissiveIntensity: 0.35 });
  for (let n = 0; n < 12; n++) {
    const g = new THREE.Group(); g.position.set(-100 + n * 17, -0.3, 136 + (n % 3) * 5); g.scale.setScalar(0.5); scene.add(g);
    const h = 5 + (n % 3) * 3;
    kit.box(g, [6, h, 6], 0, [0, 0, 0], { material: iceMat });
    kit.box(g, [3, h * 0.6, 3], 0, [0, h, 0], { material: iceMat });
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 4), iceMat); tip.position.y = h * 1.6 + 1.5; g.add(tip);
    sculpt.push(g);
  }
  on(t => {
    skaters.forEach(s => { const x = -130 + (((s.x0 + 130 + s.v * t) % 260) + 260) % 260; s.g.position.set(x, -0.25, s.z + Math.sin(t * 2.4 + s.ph) * 1.2); s.g.rotation.y = (s.v > 0 ? 0 : Math.PI) + Math.cos(t * 2.4 + s.ph) * 0.35; s.g.rotation.z = Math.sin(t * 2.4 + s.ph) * 0.12; });
    sleds.forEach(s => { const x = -140 + ((s.x0 + s.v * t) % 280); s.g.position.set(x, -0.1, s.z); });
    iceMat.emissiveIntensity = 0.3 + 0.15 * Math.sin(t * 3);
  });

  // snowfall that travels with the camera (always some close detail in frame)
  scene.add(camera);
  const flakes = [], rF = rng(77);
  for (let n = 0; n < 520; n++) flakes.push({ x: rF() * 2 - 1, y: rF() * 2 - 1, z: 2 + rF() * 22, v: 0.5 + rF() * 0.6, s: 0.035 + rF() * 0.05 });
  const flakeIM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), flakes.length);
  flakeIM.frustumCulled = false; camera.add(flakeIM);
  const setSnow = (t, amt) => {
    flakeIM.visible = amt > 0;
    if (!amt) return;
    flakes.forEach((f, n) => {
      const half = f.z * 0.5;
      const yy = ((((f.y + 1) / 2 - t * f.v * 0.18 * amt) % 1) + 1) % 1 * 2 - 1, xx = ((((f.x + 1) / 2 + t * 0.06) % 1) + 1) % 1 * 2 - 1;
      setInst(flakeIM, n, V3(xx * half, yy * half, -f.z), null, f.s * f.z * 0.15 * (n < flakes.length * amt ? 1 : 0.001));
    });
    flakeIM.instanceMatrix.needsUpdate = true;
  };

  // ---------------- the building: one height-field shell that morphs box -> dunes ----------------
  const shellGeo = shellGeometry(-100, 116, -74, 74, 2);
  const shellMat = kit.mat(0xb9bdc1, { unique: true, roughness: 0.6 });
  const lobbyMat = kit.mat(0xb9bdc1, { unique: true, roughness: 0.6 });
  const cutMat = kit.mat(0xb9bdc1, { unique: true, roughness: 0.6 });
  const shell = new THREE.Mesh(shellGeo, [shellMat, lobbyMat, cutMat]); shell.castShadow = shell.receiveShadow = true; scene.add(shell);
  const CONCRETE = new THREE.Color(0xb9bdc1), WHITE = new THREE.Color(0xc4ccd4), GLASS = new THREE.Color(0xa9d4ec);

  // snow heap on the flat roof + thermometer
  const heap = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xfafcfd, { unique: true }));
  heap.position.set(BOX.x, BOX.H, BOX.z); heap.castShadow = heap.receiveShadow = true; scene.add(heap);
  const therm = new THREE.Group(); therm.position.set(BOX.x + 62, BOX.H, BOX.z + 38); scene.add(therm);
  kit.box(therm, [2.2, 16, 2.2], 0xf4f4f4, [0, 0, 0]);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(2.2, 12, 10), kit.mat(0xd8262e)); bulb.position.y = 1.2; therm.add(bulb);
  const merc = kit.box(therm, [1.0, 13, 2.4], 0xd8262e, [0, 1.5, 0]);
  const lumps = [], rL = rng(13);
  for (let n = 0; n < 160; n++) lumps.push({ p: V3(BOX.x - 70 + rL() * 140, BOX.H, BOX.z - 44 + rL() * 88), q: null, s: V3(1, 1, 1), d: rL() * 0.85, r: 1.5 + rL() * 2.5 });
  const lumpIM = instanced(scene, new THREE.IcosahedronGeometry(1, 1), kit.mat(0xffffff, { unique: true }), lumps);
  const lblCold = kit.label(scene, '-18 °C', [BOX.x + 62, BOX.H + 21.5, BOX.z + 38], 5.5, { color: '#7fd0ff' });

  // aluminium panels (instanced) on the finished dunes
  const panels = [];
  for (let x = -98; x <= 114; x += 4) for (let z = -72; z <= 72; z += 4) {
    const h = duneH(x, z); if (h < 0.8 || inLobby(x, z) || inLobby(x + 2, z + 2) || inLobby(x - 2, z - 2)) continue;
    const n = duneN(x, z);
    panels.push({ p: V3(x, h + 0.08, z).addScaledVector(n, 0.05), q: qN(n), s: V3(1, 1, 1), d: (x + 100) / 216 + 0.08 * Math.sin(z * 0.15) });
  }
  const panelMat = kit.mat(0xf6f8fa, { unique: true, roughness: 0.35, metalness: 0.15 });
  const panelIM = instanced(scene, new THREE.BoxGeometry(3.7, 0.22, 3.7), panelMat, panels);
  let panelState = -1;
  const setPanels = t => {
    const st = t < T0(5) ? 0 : t > T0(5) + 3.6 ? 2 : t;
    if (st === panelState) return; panelState = st;
    panels.forEach((it, n) => { const k = st === 2 ? 1 : st === 0 ? 0 : prog(t, T0(5) + 0.2 + it.d * 3.0, 0.4, ease.back); setInst(panelIM, n, it.p, it.q, k); });
    panelIM.instanceMatrix.needsUpdate = true;
  };

  // glass lobby: pyramids, diagrid, interior floor + people, snow on glass, drains
  const pyr = [];
  for (let x = LOB.x - LOB.rx; x <= LOB.x + LOB.rx; x += 3) for (let z = LOB.z - LOB.rz; z <= LOB.z + LOB.rz; z += 3) {
    if (((x - LOB.x) / (LOB.rx - 1.5)) ** 2 + ((z - LOB.z) / (LOB.rz - 1.5)) ** 2 > 1) continue;
    const n = duneN(x, z), q = qN(n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 4));
    pyr.push({ p: V3(x, duneH(x, z) + 0.15, z), q, n, d: ((z - (LOB.z + LOB.rz)) / (-2 * LOB.rz)) + ((x - LOB.x) / LOB.rx) * 0.15 });
  }
  const pyrMat = kit.mat(0xe4f5ff, { unique: true, transparent: true, opacity: 0.85, roughness: 0.08, metalness: 0.3, emissive: 0x7fc6ee, emissiveIntensity: 0.35 });
  const pyrIM = instanced(scene, new THREE.ConeGeometry(2.05, 1.1, 4), pyrMat, pyr); pyrIM.castShadow = false;
  const snowIM = instanced(scene, new THREE.BoxGeometry(2.9, 1, 2.9), kit.mat(0xffffff, { unique: true }), pyr);
  const diag = [], diagMat = kit.mat(0x5b6570, { unique: true, metalness: 0.5, roughness: 0.4 });
  for (const sgn of [1, -1]) for (let c = -60; c <= 60; c += 4.5) {
    let prev = null;
    for (let s = -40; s <= 40; s += 2) {
      const x = LOB.x + s, z = LOB.z + sgn * s + c;
      const inside = inLobby(x, z);
      const pt = inside ? V3(x, duneH(x, z) + 0.35, z) : null;
      if (pt && prev) diag.push({ r: kit.rod(scene, prev.toArray(), pt.toArray(), 0.16, 0, { material: diagMat }), d: ((z - (LOB.z + LOB.rz)) / (-2 * LOB.rz)) });
      prev = pt;
    }
  }
  const lobbyFloor = new THREE.Mesh(new THREE.CircleGeometry(1, 40), kit.mat(0xa8a29a)); lobbyFloor.rotation.x = -Math.PI / 2; lobbyFloor.scale.set(LOB.rx, LOB.rz, 1); lobbyFloor.position.set(LOB.x, 0.05, LOB.z); lobbyFloor.receiveShadow = true; scene.add(lobbyFloor);
  const lobbyPeople = kit.crowd(scene, 34, [LOB.x - 9, LOB.z - 10, LOB.x + 9, LOB.z + 14], 0.05, 12);
  const drain = kit.box(scene, [26, 0.5, 1.6], 0x2c3238, [LOB.x, -0.2, LOB.z + LOB.rz + 1.6]);
  const drainGlow = kit.box(scene, [24, 0.2, 0.8], 0, [LOB.x, 0.25, LOB.z + LOB.rz + 1.6], { material: kit.mat(0x5fc8ff, { unique: true, emissive: 0x3fb0ff, emissiveIntensity: 0 }) });
  const drops = [], dropMat = kit.mat(0x4fb2ea, { unique: true, emissive: 0x2f8fd0, emissiveIntensity: 0.6, roughness: 0.1 });
  const rD = rng(5);
  for (let n = 0; n < 46; n++) {
    let x = LOB.x + (rD() - 0.5) * LOB.rx * 1.4, z = LOB.z + (rD() - 0.2) * LOB.rz * 1.1; const path = [];
    for (let k = 0; k < 60; k++) {
      path.push(V3(x, duneH(x, z) + 0.6, z));
      if (!inLobby(x, z)) break;
      const nn = duneN(x, z); const g = V3(nn.x, 0, nn.z); if (g.length() < 0.02) g.set(0, 0, 1); g.normalize(); x += g.x * 1.2; z += g.z * 1.2;
    }
    path.push(V3(x, 0.4, LOB.z + LOB.rz + 1.6));
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 6), dropMat); m.visible = false; scene.add(m);
    drops.push({ m, path, ph: rD() });
  }
  const lblDrain = kit.label(scene, 'HIDDEN DRAINS', [LOB.x, 10, LOB.z + LOB.rz - 3], 2.4);

  // ---------------- grand theatre: Manchurian-ash bowl inside the big mound ----------------
  const HX = M1.x, HZ = M1.z;
  const hall = new THREE.Group(); hall.position.set(HX, 0, HZ); scene.add(hall);
  const prof = [[6, 0.4], [16, 0.9], [22, 4], [25, 10], [25.5, 17], [23, 24], [19, 27]].map(([r, y]) => new THREE.Vector2(r, y));
  const woodMat = kit.mat(0xc27f45, { unique: true, roughness: 0.7 }); woodMat.side = THREE.DoubleSide;
  const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 40), woodMat); bowl.castShadow = bowl.receiveShadow = true; hall.add(bowl);
  const hallFloor = new THREE.Mesh(new THREE.CircleGeometry(16, 40), kit.mat(0x9a6034)); hallFloor.rotation.x = -Math.PI / 2; hallFloor.position.y = 0.5; hallFloor.receiveShadow = true; hall.add(hallFloor);
  const ribMat = kit.mat(0x8f5528, { unique: true });
  const ribs = [];
  for (let k = 1; k < prof.length * 3 - 2; k++) {
    const f = k / 3, i = Math.floor(f), u = f - i, a = prof[i], b = prof[Math.min(prof.length - 1, i + 1)];
    const r = lerp(a.x, b.x, u), y = lerp(a.y, b.y, u);
    const tor = new THREE.Mesh(new THREE.TorusGeometry(r - 0.15, 0.18, 5, 48), ribMat); tor.rotation.x = Math.PI / 2; tor.position.y = y; hall.add(tor); ribs.push(tor);
  }
  kit.box(hall, [16, 1.4, 6], 0xd7a36d, [0, 0.4, -14]);                       // stage
  kit.box(hall, [17, 9, 0.6], 0x9e1f2a, [0, 1.8, -17.2]);                    // curtain
  const performers = [kit.person(hall, [-3, 1.8, -14]), kit.person(hall, [3, 1.8, -13.5])];
  const seats = [], aud = [];
  for (let row = 0; row < 10; row++) {
    const R = 6 + row * 1.3, y = 1.0 + row * 1.1, n = Math.floor(R * 2.27 / 1.1);
    kit.box(hall, [R * 2.1, 0.3, 1.2], 0xa86a38, [0, y - 0.55, -11 + R * 0.55]).visible = false; // (kept hidden: tiers drawn by seat arcs)
    for (let k = 0; k < n; k++) {
      const a = -1.135 + 2.27 * (k + 0.5) / n, x = Math.sin(a) * R, z = -11 + Math.cos(a) * R;
      seats.push({ p: V3(HX + x, y, HZ + z), q: new THREE.Quaternion().setFromAxisAngle(UP, a), row });
    }
  }
  const seatIM = instanced(scene, new THREE.BoxGeometry(0.9, 0.9, 0.9), kit.mat(0xa3222c, { unique: true }), seats);
  const audGeo = new THREE.CylinderGeometry(0.22, 0.3, 1.1, 6); audGeo.translate(0, 0.95, 0);
  const headGeo = new THREE.SphereGeometry(0.22, 8, 6); headGeo.translate(0, 1.75, 0);
  const audIM = instanced(scene, audGeo, kit.mat(0x1d1d1d, { unique: true }), seats);
  const headIM = instanced(scene, headGeo, kit.mat(0x1d1d1d, { unique: true }), seats);
  const skyMat = kit.mat(0xdff2ff, { unique: true, transparent: true, opacity: 0.75, emissive: 0xbfe6ff, emissiveIntensity: 0.6 });
  const skylight = new THREE.Mesh(new THREE.CircleGeometry(17, 40), skyMat); skylight.rotation.x = Math.PI / 2; skylight.position.set(HX, 27.5, HZ); scene.add(skylight);
  const lblAsh = kit.label(scene, 'MANCHURIAN ASH', [HX, 33, HZ + 12], 3.4);
  const lbl1600 = kit.label(scene, '1,600', [HX, 13, HZ - 15], 4.5);
  let audState = -1;
  const setAud = t => {
    const st = t < T0(13) ? 0 : t > T0(13) + 3.2 ? 2 : t;
    if (st === audState) return; audState = st;
    seats.forEach((s, n) => { const k = st === 2 ? 1 : st === 0 ? 0 : prog(t, T0(13) + 0.2 + (n / seats.length) * 2.6, 0.25, ease.back); setInst(audIM, n, s.p, s.q, k); setInst(headIM, n, s.p, s.q, k); });
    audIM.instanceMatrix.needsUpdate = true; headIM.instanceMatrix.needsUpdate = true;
  };

  // ---------------- small theatre: room with a giant window onto the wetland ----------------
  const SX = M2.x, SW = -6;                         // window plane z
  const room = new THREE.Group(); scene.add(room);
  const roomWood = kit.mat(0xb8743f, { unique: true });
  const roomParts = [
    kit.box(room, [0.6, 13, 27], 0, [SX - 13, 0, SW + 13.5], { material: roomWood }),
    kit.box(room, [0.6, 13, 27], 0, [SX + 13, 0, SW + 13.5], { material: roomWood }),
    kit.box(room, [26.6, 0.6, 27], 0, [SX, 13, SW + 13.5], { material: roomWood }),
    kit.box(room, [26.6, 13, 0.6], 0, [SX, 0, SW + 27], { material: roomWood }),
  ];
  roomParts.forEach(m => (m.castShadow = false));
  kit.box(room, [26, 0.3, 27], 0x5a4030, [SX, 0, SW + 13.5]);
  kit.box(room, [24, 1.4, 6], 0xd7a36d, [SX, 0, SW + 3]);                    // stage
  const mull = kit.mat(0x30363c);
  for (let x = -12; x <= 12; x += 4) kit.box(room, [0.35, 11.6, 0.4], 0, [SX + x, 1.4, SW], { material: mull });
  for (const y of [1.4, 7, 12.6]) kit.box(room, [26, 0.4, 0.4], 0, [SX, y, SW], { material: mull });
  const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(26, 11.6), kit.mat(0xd6eefc, { unique: true, transparent: true, opacity: 0.12, roughness: 0.05 })); winGlass.position.set(SX, 7.2, SW); winGlass.raycast = () => {}; room.add(winGlass);
  const sill = kit.box(room, [26, 0.4, 1.6], 0xdfe3e6, [SX, 1.2, SW - 1]);
  const smallSeats = [];
  for (let row = 0; row < 8; row++) for (let k = 0; k < 22; k++) smallSeats.push({ p: V3(SX - 10.5 + k, 1 + row * 0.85, SW + 9 + row * 1.9), q: null });
  instanced(room, new THREE.BoxGeometry(0.85, 0.85, 0.85), kit.mat(0x2f4f8a, { unique: true }), smallSeats.map(s => ({ p: s.p.clone().add(V3(0, -0.3, 0.3)) })));
  const sAudIM = instanced(room, audGeo, kit.mat(0x1d1d1d, { unique: true }), smallSeats);
  const sHeadIM = instanced(room, headGeo, kit.mat(0x1d1d1d, { unique: true }), smallSeats);
  const dancer = kit.person(room, [SX, 1.4, SW + 3], 1.05);
  const stageLight = kit.box(room, [24, 0.3, 0.6], 0, [SX, 12.3, SW + 5], { material: kit.mat(0xfff2c4, { unique: true, emissive: 0xffe08a, emissiveIntensity: 1.2 }) });
  const lbl400 = kit.label(scene, '400 SEATS', [SX, 10.6, SW + 2], 1.6);
  const bravo = kit.bubble(scene, 'Bravo!', [SX - 4, 4.6, SW + 13], 1.5);
  const bravoGuy = smallSeats[14];

  // ---------------- public roof path spiralling up the big mound ----------------
  const NP = 260, pathPts = [], pathSide = [];
  for (let k = 0; k <= NP; k++) {
    const s = k / NP, ang = Math.PI * 0.32 + s * Math.PI * 1.75, r = lerp(0.97, 0.2, Math.pow(s, 0.9));
    const x = M1.x + Math.cos(ang) * M1.rx * r, z = M1.z + Math.sin(ang) * M1.rz * r;
    pathPts.push(V3(x, duneH(x, z) + 0.55, z));
  }
  const ppos = [], pidx = [];
  pathPts.forEach((p, k) => {
    const nx = pathPts[Math.min(NP, k + 1)], pv = pathPts[Math.max(0, k - 1)], tg = nx.clone().sub(pv).setY(0).normalize();
    const side = V3(-tg.z, 0, tg.x).multiplyScalar(1.8); pathSide.push(side);
    for (const sg of [-1, 1]) { const x = p.x + side.x * sg, z = p.z + side.z * sg; ppos.push(x, duneH(x, z) + 0.55, z); }
    if (k < NP) { const a = k * 2; pidx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  });
  const pathGeo = new THREE.BufferGeometry(); pathGeo.setAttribute('position', new THREE.Float32BufferAttribute(ppos, 3)); pathGeo.setIndex(pidx); pathGeo.computeVertexNormals();
  const pathMat = kit.mat(0x8e939a, { unique: true, roughness: 0.9 }); pathMat.side = THREE.DoubleSide;
  const pathMesh = new THREE.Mesh(pathGeo, pathMat); pathMesh.receiveShadow = true; scene.add(pathMesh);
  const pathAt = s => { const f = clamp(s) * NP, i = Math.min(NP - 1, Math.floor(f)); return pathPts[i].clone().lerp(pathPts[i + 1], f - i); };
  const platY = duneH(M1.x, M1.z) + 0.3;
  const plat = new THREE.Group(); plat.position.set(M1.x, platY, M1.z); scene.add(plat);
  const platDisc = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 0.5, 32), kit.mat(0x8e939a)); platDisc.receiveShadow = true; plat.add(platDisc);
  const rail = new THREE.Mesh(new THREE.TorusGeometry(9, 0.12, 5, 48), kit.mat(0x30363c)); rail.rotation.x = Math.PI / 2; rail.position.y = 1.1; plat.add(rail);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; kit.box(plat, [0.15, 1.1, 0.15], 0x30363c, [Math.cos(a) * 9, 0, Math.sin(a) * 9]); }
  const hikers = [];
  for (let n = 0; n < 22; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.children[0].material = kit.mat(coats[n % coats.length]); hikers.push({ p, s0: n / 22 }); }
  const platPeople = kit.crowd(plat, 6, [-6, -6, 6, 6], 0.25, 41);
  const lblPath = kit.label(scene, 'PUBLIC ROOF PATH', [0, 0, 0], 2.6);

  // ---------------- people in front for the "freezer" beat ----------------
  const shiv = [];
  for (let n = 0; n < 7; n++) { const p = kit.person(scene, [-36 + n * 1.5, -0.2, 70 + (n % 2) * 1.2], 1); p.children[0].material = kit.mat(coats[n % coats.length]); shiv.push(p); }
  const brr = kit.bubble(scene, 'Brr!', [-31, 2.4, 70.5], 1.3);

  // ---------------- Gus + titles ----------------
  const gus = kit.pigeon(scene, 1.0);
  const title = kit.label(scene, 'HARBIN OPERA HOUSE', [8, 68, 0], 13);
  const sub = kit.label(scene, 'Harbin · MAD Architects · 2015', [8, 53, 0], 6);
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6);

  // ---------------- timeline ----------------
  const interior = t => (t >= T0(12) && t < T0(14)) || (t >= T0(15) && t < T0(17));
  on(t => {
    setGolden(prog(t, T0(18) - 0.3, 1.6));
    const inside = interior(t);
    setSnow(t, inside ? 0 : t < T0(5) ? 1 : t >= T0(9) && t < T0(11) ? 0.9 : 0.45);

    // S1 box drops in; S4 melts into dunes
    shell.visible = t >= T0(1);
    shell.position.y = 70 * (1 - prog(t, T0(1) + 0.15, 0.55, ease.in));
    shellGeo.userData.morph(prog(t, T0(4) + 0.2, D(4) - 0.2, ease.inOut));
    // concrete -> white as the panels arrive
    const wk = prog(t, T0(5) + 0.2, 3.0, ease.linear);
    shellMat.color.copy(CONCRETE).lerp(WHITE, wk); cutMat.color.copy(shellMat.color);
    // lobby faces turn to glass in S8
    const gk = prog(t, T0(8) + 0.2, 1.0);
    lobbyMat.color.copy(shellMat.color).lerp(GLASS, gk); setT(lobbyMat, gk > 0 || (t >= T0(11) && t < T0(14))); lobbyMat.opacity = 1 - 0.7 * gk; lobbyMat.depthWrite = gk < 0.5; lobbyMat.roughness = lerp(0.6, 0.1, gk);
    // x-ray S11-S13
    const xr = t >= T0(11) && t < T0(14) ? prog(t, T0(11) + 0.1, 0.6) : 0;
    setT(shellMat, xr > 0); shellMat.opacity = 1 - 0.82 * xr; shellMat.depthWrite = xr < 0.5;
    setT(cutMat, xr > 0); cutMat.opacity = shellMat.opacity; cutMat.depthWrite = xr < 0.5;
    if (xr > 0) { lobbyMat.opacity = Math.min(lobbyMat.opacity, 1 - 0.82 * xr); }
    cutMat.visible = !(t >= T0(15) && t < T0(17));
    shell.castShadow = !inside && xr === 0;

    heap.visible = t >= T0(3) && t < T0(4) + 0.6;
    const hk = prog(t, T0(3) + 0.2, D(3) * 0.8, ease.out) * (1 - prog(t, T0(4), 0.6));
    heap.scale.set(70 * Math.max(0.01, Math.min(1, hk * 3)), Math.max(0.01, 14 * hk), 42 * Math.max(0.01, Math.min(1, hk * 3)));
    therm.visible = t >= T0(3) && t < T0(4);
    lumpIM.visible = t >= T0(3) && t < T0(4) + 0.4;
    if (lumpIM.visible) { lumps.forEach((l, n) => { const k = prog(t, T0(3) + 0.2 + l.d * (D(3) - 0.6), 0.5, ease.in); const fade = 1 - prog(t, T0(4), 0.4); setInst(lumpIM, n, V3(l.p.x, l.p.y + 40 * (1 - k) + hk * 14 * 0.3, l.p.z), null, l.r * fade * (k > 0 ? 1 : 0.001), l.r * 0.6 * fade, l.r * fade); }); lumpIM.instanceMatrix.needsUpdate = true; }
    merc.scale.y = Math.max(0.05, 1 - 0.85 * prog(t, T0(3) + 0.3, 2.2));
    vis(lblCold, t, T0(3) + 1.0, T0(4)); if (lblCold.visible) pop(lblCold, t, T0(3) + 1.0);

    panelIM.visible = t >= T0(5) && xr === 0 && !(t >= T0(15) && t < T0(17));
    if (panelIM.visible) setPanels(t);

    // lobby glass, interior, snow on glass, drains
    const lobbyOn = t >= T0(8);
    lobbyFloor.visible = lobbyOn; lobbyPeople.forEach((p, n) => { p.visible = lobbyOn; const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 0.8 + n) * 2.5; });
    pyrIM.visible = lobbyOn && xr === 0;
    if (t >= T0(8) && t < T0(8) + 2.6) { pyr.forEach((it, n) => setInst(pyrIM, n, it.p, it.q, prog(t, T0(8) + 0.4 + it.d * 1.8, 0.35, ease.back))); pyrIM.instanceMatrix.needsUpdate = true; }
    else if (lobbyOn) { pyr.forEach((it, n) => setInst(pyrIM, n, it.p, it.q, 1)); pyrIM.instanceMatrix.needsUpdate = true; }
    diag.forEach(d => { kit.growRod(d.r, t >= T0(8) && xr === 0 ? prog(t, T0(8) + 0.2 + d.d * 1.6, 0.5) : 0); });
    const snowOn = t >= T0(9) && t < T0(11);
    snowIM.visible = snowOn;
    if (snowOn) {
      pyr.forEach((it, n) => { const grow = prog(t, T0(9) + 0.1 + (n % 7) * 0.08, 1.0, ease.out), melt = prog(t, T0(10) + 0.3 + it.d * 1.4, 0.9); const h = 1.6 * grow * (1 - melt); setInst(snowIM, n, it.p.clone().addScaledVector(it.n, 0.3 + h / 2), it.q, (1 - melt * 0.6), h, (1 - melt * 0.6)); });
      snowIM.instanceMatrix.needsUpdate = true;
    }
    drops.forEach(d => {
      const on = t >= T0(10) + 0.4 && t < T0(11) + 0.1; d.m.visible = on; if (!on) return;
      const u = (((t - T0(10)) * 0.9 + d.ph) % 1), f = u * (d.path.length - 1), i = Math.floor(f);
      d.m.position.copy(d.path[i]).lerp(d.path[Math.min(d.path.length - 1, i + 1)], f - i);
    });
    drainGlow.material.emissiveIntensity = t >= T0(10) && t < T0(11) ? 0.8 + 0.8 * Math.sin(t * 9) : 0;
    vis(lblDrain, t, T0(10) + 1.0, T0(11)); if (lblDrain.visible) pop(lblDrain, t, T0(10) + 1.0);

    // grand hall
    const hallOn = t >= T0(11) && t < T0(14);
    hall.visible = hallOn; seatIM.visible = hallOn; audIM.visible = hallOn; headIM.visible = hallOn; skylight.visible = t >= T0(13) && t < T0(14);
    if (hallOn) setAud(t);
    ribs.forEach((r, n) => { const k = prog(t, T0(12) + 0.1 + n * 0.12, 0.4, ease.back); r.scale.setScalar(t < T0(12) ? 1 : Math.max(0.01, k)); });
    skyMat.emissive.setHSL(lerp(0.58, 0.09, prog(t, T0(13), D(13))), 0.8, 0.6);
    performers.forEach((p, n) => { p.position.x = (n ? 3 : -3) + Math.sin(t * 2 + n * 2) * 2; });
    vis(lblAsh, t, T0(12) + 1.0, T0(13)); if (lblAsh.visible) pop(lblAsh, t, T0(12) + 1.0);
    vis(lbl1600, t, at(/^1/, T0(13), T0(13) + 0.5) ?? T0(13) + 0.5, T0(14)); if (lbl1600.visible) pop(lbl1600, t, at(/^1/, T0(13), T0(13) + 0.5));

    // small theatre
    room.visible = t >= T0(11) && t < T0(17);
    dancer.position.x = SX + Math.sin(t * 1.6) * 7; dancer.rotation.y = t * 3; dancer.position.y = 1.4 + Math.abs(Math.sin(t * 4)) * 0.5;
    stageLight.material.emissiveIntensity = 1 + 0.4 * Math.sin(t * 6);
    const tAud = t >= T0(16) + 1.4 ? 1 : 0;
    smallSeats.forEach((s, n) => { const turn = tAud * Math.sin(Math.min(1, (t - T0(16) - 1.4) * 3) * Math.PI / 2) * 0.35 * Math.sin(n); const bob = Math.abs(Math.sin(t * 6 + n)) * 0.12 * tAud; setInst(sAudIM, n, V3(s.p.x, s.p.y + bob, s.p.z), new THREE.Quaternion().setFromAxisAngle(UP, turn), 1); setInst(sHeadIM, n, V3(s.p.x, s.p.y + bob, s.p.z), null, 1); });
    sAudIM.instanceMatrix.needsUpdate = true; sHeadIM.instanceMatrix.needsUpdate = true;
    vis(lbl400, t, (at(/^400/, T0(15)) ?? T0(15) + 2) , T0(16)); if (lbl400.visible) pop(lbl400, t, at(/^400/, T0(15), T0(15) + 2));
    bravo.position.set(bravoGuy.p.x, bravoGuy.p.y + 2.3, bravoGuy.p.z);
    vis(bravo, t, T0(16) + 2.2, T0(17)); if (bravo.visible) pop(bravo, t, T0(16) + 2.2);

    // freezer beat
    shiv.forEach((p, n) => { p.visible = t >= T0(5) && t < T0(7); const x0 = p.userData.x0 ?? (p.userData.x0 = p.position.x); p.position.x = x0 + Math.sin(t * 47 + n) * 0.07; p.rotation.z = Math.sin(t * 39 + n * 2) * 0.05; });
    vis(brr, t, T0(6) + 0.8, T0(7) + 0.3); if (brr.visible) pop(brr, t, T0(6) + 0.8);

    // roof path
    const pk = prog(t, T0(17) + 0.1, 2.4, ease.out);
    pathMesh.visible = t >= T0(17) && xr === 0;
    pathGeo.setDrawRange(0, t >= T0(18) ? Infinity : Math.floor(pk * NP) * 6);
    hikers.forEach((h, n) => { const s = clamp((((h.s0 + (t - T0(17)) * 0.035) % 1) + 1) % 1, 0, 0.999); h.p.visible = t >= T0(17) && s < pk; const p = pathAt(s); const sd = pathSide[Math.min(NP, Math.floor(s * NP))]; h.p.position.copy(p).addScaledVector(sd, (n % 2 ? 0.45 : -0.45)); h.p.position.y += Math.abs(Math.sin(t * 7 + n)) * 0.12; });
    plat.visible = t >= T0(17);
    platPeople.forEach((p, n) => { const a = t * 0.3 + n; p.position.set(Math.cos(a) * 5, 0.25, Math.sin(a) * 5); });
    const lp = pathAt(0.62); lblPath.position.set(lp.x, lp.y + 7, lp.z);
    vis(lblPath, t, T0(17) + 0.8, T0(18)); if (lblPath.visible) pop(lblPath, t, T0(17) + 0.8);

    // Gus: window sill gag (S16), summit (S19)
    let gusOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16), 1.5, ease.out);
      gus.scale.setScalar(2.0);
      gus.position.set(SX + lerp(22, 2, k), 1.6 + lerp(12, 0, k), SW - 1 + lerp(-26, 0, k)); gus.rotation.y = lerp(-0.9, Math.PI / 2 + 0.2, k) + (k > 0.98 ? Math.sin(t * 3) * 0.3 : 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(19) - 0.2) {
      gusOn = true; const k = prog(t, T0(19) - 0.2, 1.3, ease.out);
      gus.scale.setScalar(1.4);
      gus.position.set(M1.x + lerp(30, 1.5, k), platY + 0.25 + lerp(16, 0, k), M1.z + lerp(24, 3, k)); gus.rotation.y = 0.6 + (k > 0.98 ? Math.sin(t * 2.5) * 0.25 : 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    next.position.set(M1.x + 1.5, platY + 3.4, M1.z + 3); vis(next, t, T0(19) + 1.1, 1e9); if (next.visible) pop(next, t, T0(19) + 1.1);

    vis(title, t, T0(18) + 0.6, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.6);
    vis(sub, t, T0(18) + 1.1, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const lob = [LOB.x, duneH(LOB.x, LOB.z), LOB.z];
  const sp = (x, z, dy) => [x, duneH(x, z) + dy, z];
  dir.add({ t0: 0, from: { pos: [-115, 2.2, 172], look: [-90, 2.5, 145] }, to: { pos: [25, 3.6, 168], look: [50, 2.5, 140] }, ease: ease.linear, push: 0, drift: 0.45 })                         // S0 hook
    .add({ t0: T0(1), from: { pos: [150, 14, 150], look: [20, 22, 0] }, to: { pos: [105, 30, 112], look: [8, 16, 0] }, drift: 0.5 })                                                                 // S1 box drop
    .add({ t0: T0(2), from: { pos: [120, 46, 90], look: [70, 32, 40] }, to: { pos: [96, 40, 62], look: [40, 34, 10] }, push: 0.1, drift: 0.3 })
    .add({ t0: T0(3), from: { pos: [BOX.x + 104, 40, BOX.z + 80], look: [BOX.x + 62, 38, BOX.z + 38] }, to: { pos: [BOX.x + 40, 37, BOX.z + 58], look: [BOX.x + 30, 33, BOX.z + 18] }, push: 0.1, drift: 0.6 })                                                    // S2-S3 roof + snow
    .add({ t0: T0(4), orbit: { center: [8, 0, 0], radius: 170, radius2: 132, height: 20, height2: 12, a0: 1.2, a1: -0.45, lookY: 18 }, push: 0 })                                                    // S4 melt
    .add({ t0: T0(5), from: { pos: sp(-104, 40, 12), look: sp(-70, 20, 2) }, to: { pos: sp(-14, 58, 9), look: sp(10, 25, 3) }, push: 0.05, drift: 0.2 })                                         // S5 panels wave
    .add({ t0: T0(6), from: { pos: [-22, 2.6, 82], look: [-33, 2.2, 68] }, to: { pos: [-29, 2.0, 77.5], look: [-33, 3.0, 62] }, push: 0.05, drift: 0.35 })                                       // S6 freezer
    .add({ t0: T0(7), from: { pos: [52, 9, 84], look: [17, 8, 34] }, to: { pos: [2, 24, 66], look: [17, 7, 30] }, drift: 0.3 })                                                         // S7-S8 glass lobby
    .add({ t0: T0(9), from: { pos: [lob[0] + 18, lob[1] + 16, lob[2] + 26], look: [lob[0], lob[1], lob[2] + 4] }, to: { pos: [lob[0] - 8, lob[1] + 9, lob[2] + 30], look: [lob[0], lob[1] - 4, lob[2] + 12] }, drift: 0.2 }) // S9-S10 snow/drains
    .add({ t0: T0(11), orbit: { center: [HX, 0, HZ], radius: 75, radius2: 30, height: 62, height2: 44, a0: 1.1, a1: -0.4, lookY: 6 }, push: 0 })               // S11-S12 x-ray bowl
    .add({ t0: T0(13), from: { pos: [HX + 14, 15, HZ + 8], look: [HX, 3, HZ - 14] }, to: { pos: [HX - 12, 10, HZ + 3], look: [HX + 1, 4, HZ - 15] }, push: 0.05, drift: 0.3 })                       // S13 seats
    .add({ t0: T0(14), from: { pos: [-40, 70, 110], look: [20, 20, 10] }, to: { pos: [70, 46, 90], look: [46, 18, 6] }, push: 0, drift: 0.1 })                                               // S14 fly
    .add({ t0: T0(15), from: { pos: [SX + 7, 9.5, SW + 22], look: [SX, 5.5, SW - 8] }, to: { pos: [SX - 5, 7.5, SW + 15], look: [SX + 1, 5, SW - 8] }, push: 0.05, drift: 0.1 })                   // S15 small theatre
    .add({ t0: T0(16), from: { pos: [SX + 9, 8.5, SW + 17], look: [SX + 2, 3, SW - 1] }, to: { pos: [SX + 6, 6.5, SW + 13], look: [SX + 2, 2.8, SW - 1] }, push: 0, drift: 0.12 })                  // S16 Gus
    .follow(T0(17), (t, u) => { const s = lerp(0.12, 0.7, u), p = pathAt(s), o = V3(p.x - M1.x, 0, p.z - M1.z).normalize(); return { pos: [p.x + o.x * 26, p.y + 13, p.z + o.z * 26], look: [p.x, p.y + 2, p.z] }; })
    .add({ t0: T0(18), from: { pos: [160, 26, 150], look: [8, 30, 0] }, to: { pos: [92, 44, 98], look: [8, 40, 0] }, push: 0, drift: 0.3 })                                                      // S18 hero
    .add({ t0: T0(19), orbit: { center: [M1.x, platY, M1.z], radius: 17, radius2: 11, height: 7, height2: 4.5, a0: 0.2, a1: 1.7, lookY: 1.5 }, push: 0 });                                         // S19 Gus summit
  dir.punch([T0(2), at(/^-?18/, T0(3)), T0(7), at(/^thousand/i, T0(5)), T0(11), at(/^1/, T0(13)), at(/^400/, T0(15)), T0(16) + 1.5, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // labels on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing checks: close shots must not be blocked
  scene.updateMatrixWorld(true);
  const occ = []; [room, hall].forEach(o => o.traverse(x => x.isMesh && occ.push(x)));
  const chk = (name, tt, target, extra = []) => { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ.concat(extra), camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  shellGeo.userData.morph(1);
  for (const tt of [T0(5) + 0.3, T1(5) - 0.2]) chk('panels', tt, sp(-40, 30, 1), [shell]);
  for (const tt of [T0(9) + 0.3, T1(10) - 0.2]) chk('lobby', tt, [lob[0], lob[1] + 1, lob[2] + 6], [shell]);
  for (const tt of [T0(17) + 0.3, T0(18) - 0.3]) chk('path', tt, pathAt(lerp(0.12, 0.7, (tt - T0(17)) / D(17))).toArray(), [shell]);
  chk('gus-sill', T0(16) + 2, [SX + 2, 2.5, SW - 1]);
  chk('summit', T1(19) - 0.1, [M1.x + 1.5, platY + 1, M1.z + 3], [shell]);
  shellGeo.userData.morph(0);

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.7, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(11), type: 'ding' }, { t: T0(16) + 1.5, type: 'thud' });
  [T0(3) + 1.0, T0(5) + 0.5, T0(6) + 0.8, T0(8) + 0.5, T0(10) + 1.0, T0(12) + 1.0, at(/^1/, T0(13)), at(/^400/, T0(15)), T0(16) + 2.2, T0(17) + 0.8, T0(18) + 0.6, T0(19) + 1.1]
    .filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));

  console.error(`harbin: ${panels.length} panels, ${pyr.length} pyramids, ${diag.length} diagrid rods, ${seats.length} seats, ${reeds.length} reeds, ${dir.shots.length} shots`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
