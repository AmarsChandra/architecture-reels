// Unisphere, Queens — scene + shot list. One block per script sentence (T0(i) = start of sentence i). 1 unit = 1 m.
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.08; camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 10, far: 600 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1964; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const R = 18.3, BASEH = 6.1, GC = V3(0, BASEH + R, 0), TILT = 0.41, POOL = 46;

  // ---------------- park ----------------
  kit.plane(scene, [3000, 3000], 0x7aa85a, [0, -0.02, 0]);
  const rim = new THREE.Mesh(new THREE.RingGeometry(POOL, POOL + 3, 96), kit.mat(0xd8d2c4)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.3; scene.add(rim);
  const plaza = new THREE.Mesh(new THREE.RingGeometry(POOL + 3, POOL + 16, 96), kit.mat(0xc8c2b4)); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; scene.add(plaza);
  const poolBed = new THREE.Mesh(new THREE.CircleGeometry(POOL, 96), kit.mat(0x5a6a72)); poolBed.rotation.x = -Math.PI / 2; poolBed.position.y = 0.01; scene.add(poolBed);
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x4aa0c8, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.92 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(POOL, 96), waterMat); water.rotation.x = -Math.PI / 2; water.position.y = 0.2; scene.add(water);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; const p = kit.box(scene, [4, 0.04, 200], 0xd8d2c4, [Math.sin(a) * 160, 0, Math.cos(a) * 160]); p.rotation.y = a; }
  const trees = []; for (let n = 0; n < 160; n++) { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 160; const x = Math.sin(a) * r, z = Math.cos(a) * r; let onPath = false; for (let k = 0; k < 8; k++) { const pa = k / 8 * Math.PI * 2; const d = Math.abs(Math.sin(a - pa)) * r; if (d < 5 && Math.cos(a - pa) > 0) onPath = true; } if (onPath) continue; const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 3, 6), kit.mat(0x6a4a2a)); tk.position.y = 1.5; g.add(tk); const cr = new THREE.Mesh(new THREE.SphereGeometry(2.6 + rnd() * 1.4, 8, 6), kit.mat(n % 2 ? 0x4f8a3a : 0x5f9a42)); cr.position.y = 5; g.add(cr); g.userData.n = n; trees.push(g); }
  for (let n = 0; n < 40; n++) { const a = n / 40 * Math.PI * 2 + rnd() * 0.05, r = 600 + rnd() * 200; kit.box(scene, [20 + rnd() * 20, 10 + rnd() * 40, 20 + rnd() * 20], [0xc8c4bc, 0xb0b4bc, 0xd8d0c4][n % 3], [Math.sin(a) * r, 0, Math.cos(a) * r]); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 14; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(10 + k * 3, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 10 - 10, Math.sin(k) * 3, 0); m.scale.y = 0.5; c.add(m); } c.position.set(-400 + n * 60, 110 + (n % 3) * 15, -300 + (n % 4) * 150); c.userData.x = c.position.x; clouds.add(c); }
  const birds = []; for (let n = 0; n < 12; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [1.0, 0.06, 0.3], 0x333333, [xs * 0.5, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 40 + (n % 4) * 10, h: 34 + (n % 5) * 4, s: 0.2 + (n % 3) * 0.05 }; scene.add(b); birds.push(b); }
  const plane = new THREE.Group(); { kit.box(plane, [14, 2, 2], 0xffffff, [0, 0, 0], { center: true }); kit.box(plane, [3, 0.3, 16], 0xffffff, [0, 0, 0], { center: true }); kit.box(plane, [2, 3, 0.3], 0x3a6ab8, [-6, 1.5, 0], { center: true }); } scene.add(plane);
  // fair pavilions
  const pav = new THREE.Group(); scene.add(pav);
  const PC = [0xe84a3a, 0xf2c33a, 0x3a8ad8, 0xffffff, 0x4ab86a, 0xe88ac8];
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2 + Math.PI / 16, r = 95 + (n % 3) * 28; const g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); pav.add(g); const ty = n % 4;
    if (ty === 0) { const d = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(PC[n % 6])); g.add(d); }
    else if (ty === 1) { kit.box(g, [14, 8, 14], PC[n % 6], [0, 0, 0]); kit.box(g, [3, 26, 3], 0xffffff, [5, 0, 5]); }
    else if (ty === 2) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 18, 12), kit.mat(0xd8d8d8)); c.position.y = 9; g.add(c); const s = new THREE.Mesh(new THREE.CylinderGeometry(10, 4, 3, 24), kit.mat(PC[n % 6])); s.position.y = 19; g.add(s); }
    else { const c = new THREE.Mesh(new THREE.ConeGeometry(9, 14, 6), kit.mat(PC[n % 6])); c.position.y = 7; g.add(c); kit.box(g, [16, 3, 16], 0xffffff, [0, 0, 0]); } }
  const flags = []; for (let n = 0; n < 24; n++) { const a = n / 24 * Math.PI * 2, r = POOL + 10; kit.rod(scene, [Math.sin(a) * r, 0, Math.cos(a) * r], [Math.sin(a) * r, 9, Math.cos(a) * r], 0.12, 0xdddddd); const f = kit.box(scene, [0.1, 1.4, 2.2], PC[n % 6], [Math.sin(a) * r, 7.4, Math.cos(a) * r + 1.1]); f.userData.n = n; flags.push(f); }
  const crowd = []; for (let n = 0; n < 60; n++) { const p = kit.person(scene, [0, 0, 0], 1); p.userData = { n, a: rnd() * Math.PI * 2, r: POOL + 5 + rnd() * 9, s: (rnd() - 0.5) * 0.06 }; crowd.push(p); }
  const ads = []; for (let n = 0; n < 6; n++) { const a = n / 6 * Math.PI * 2 + 0.3, r = POOL + 20; const g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); g.rotation.y = a + Math.PI; scene.add(g); for (const x of [-3, 3]) kit.box(g, [0.4, 5, 0.4], 0x555555, [x, 0, 0]); kit.box(g, [9, 4, 0.3], 0x2a4a8a, [0, 4.5, 0]); const l = L('STEEL CO.', [0, 0, 0], 1.4, { color: '#ffffff' }); l.userData.g = g; g.visible = false; ads.push({ g, l }); }

  // ---------------- 1939 ghost ----------------
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, emissive: 0xffffff, emissiveIntensity: 0.3, depthWrite: false });
  const ghost = new THREE.Group(); scene.add(ghost); ghost.visible = false;
  { const s = new THREE.Mesh(new THREE.SphereGeometry(17, 24, 16), ghostMat); s.position.set(-6, 17, -10); ghost.add(s); const sp = new THREE.Mesh(new THREE.ConeGeometry(4, 60, 3), ghostMat); sp.position.set(18, 30, -18); ghost.add(sp); }

  // ---------------- the globe ----------------
  const base = new THREE.Group(); scene.add(base);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 5.5, BASEH, 12), kit.mat(0x8a8e94)); c.position.y = BASEH / 2; base.add(c); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; kit.rod(base, [Math.cos(a) * 7, 0, Math.sin(a) * 7], [Math.cos(a) * 1.5, BASEH + 0.5, Math.sin(a) * 1.5], 0.7, 0x9a9ea4); } const pad = new THREE.Mesh(new THREE.CylinderGeometry(9, 10, 0.8, 24), kit.mat(0xc8c4bc)); pad.position.y = 0.4; base.add(pad); }
  const globe = new THREE.Group(); globe.position.copy(GC); globe.rotation.z = TILT; scene.add(globe);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.25, metalness: 0.75 });
  const grid = new THREE.Group(); globe.add(grid);
  const gridParts = [];
  for (let k = -5; k <= 5; k++) { const lat = k / 6 * Math.PI / 2, r = R * Math.cos(lat); const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.18, 6, 64), steel); m.rotation.x = Math.PI / 2; m.position.y = R * Math.sin(lat); m.userData.k = Math.abs(k) / 5; grid.add(m); gridParts.push(m); }
  for (let k = 0; k < 12; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(R, 0.18, 6, 64), steel); m.rotation.y = k / 12 * Math.PI; m.userData.k = k / 12; grid.add(m); gridParts.push(m); }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 2 * R, 10), steel); grid.add(axle);
  // continents as curved steel patches
  const contMat = new THREE.MeshStandardMaterial({ color: 0xdde2e8, roughness: 0.3, metalness: 0.8, side: THREE.DoubleSide });
  const CONT = [ // [lat, lon, dLat, dLon] in degrees
    [50, -100, 22, 40], [60, -120, 12, 30], [30, -95, 14, 22], [15, -90, 8, 10], [72, -42, 10, 22],
    [-10, -60, 22, 22], [-35, -65, 14, 12], [50, 15, 14, 30], [60, 40, 14, 50], [55, 100, 18, 70], [35, 75, 14, 40],
    [25, 40, 10, 18], [30, 105, 12, 25], [15, 78, 10, 10], [8, 15, 16, 34], [-12, 25, 16, 22], [-28, 25, 10, 14], [-25, 135, 12, 24], [5, 110, 6, 14], [36, 138, 6, 6], [-78, 0, 8, 180],
  ];
  const conts = [];
  CONT.forEach(([la, lo, dla, dlo], i) => { for (let j = 0; j < 3; j++) { const sc = j === 0 ? 1 : 0.6, ola = j === 0 ? 0 : (rnd() - 0.5) * dla * 0.9, olo = j === 0 ? 0 : (rnd() - 0.5) * dlo * 0.9; const L2 = la + ola, O2 = lo + olo, A = dla * sc, Bd = dlo * sc; const g = new THREE.SphereGeometry(R + 0.3 + j * 0.05, 10, 8, (O2 - Bd / 2 + 90) * Math.PI / 180, Bd * Math.PI / 180, clamp(90 - L2 - A / 2, 1, 178) * Math.PI / 180, A * Math.PI / 180); const m = new THREE.Mesh(g, contMat); m.castShadow = true; m.userData.i = i; grid.add(m); conts.push(m); } });
  // solid ball (S2-S4)
  const ballMat = new THREE.MeshStandardMaterial({ color: 0x8a8e94, roughness: 0.6, metalness: 0.3, transparent: true, opacity: 1 });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), ballMat); ball.castShadow = true; ball.position.set(0, R, 0); scene.add(ball); ball.visible = false;
  const cracks = []; for (let n = 0; n < 10; n++) { const a = n / 10 * Math.PI * 2; const c = kit.box(scene, [0.6, 0.06, 8 + rnd() * 8], 0x3a3a3a, [Math.sin(a) * 20, 0.25, Math.cos(a) * 20]); c.rotation.y = a; c.visible = false; cracks.push(c); }
  // icon globe (S1)
  const icon = new THREE.Group(); icon.position.set(0, 26, 0); scene.add(icon); icon.visible = false;
  { const s = new THREE.Mesh(new THREE.SphereGeometry(7, 32, 20), new THREE.MeshStandardMaterial({ color: 0x3a7ad8, emissive: 0x1a3a7a, emissiveIntensity: 0.4 })); icon.add(s); for (let n = 0; n < 9; n++) { const b = new THREE.Mesh(new THREE.SphereGeometry(2 + rnd() * 1.5, 10, 8), kit.mat(0x4ab86a)); const th = rnd() * Math.PI * 2, ph = 0.5 + rnd() * 2; b.position.set(Math.sin(ph) * Math.cos(th) * 5.8, Math.cos(ph) * 5.8, Math.sin(ph) * Math.sin(th) * 5.8); b.scale.set(1, 0.5, 1); b.lookAt(0, 0, 0); icon.add(b); } }
  const hearts = []; for (let n = 0; n < 12; n++) { const h = L('♥', [0, 0, 0], 2.4, { color: ['#ff6a8a', '#ffd23a', '#7fd8ff'][n % 3] }); h.userData.n = n; hearts.push(h); }
  // orbit rings + satellites
  const orbits = []; for (let k = 0; k < 3; k++) { const g = new THREE.Group(); g.position.copy(GC); g.rotation.set([0.5, -0.4, 0.2][k], [0.3, 1.4, 2.4][k], [0.7, 0.9, -0.6][k]); scene.add(g); const rr = [23, 25.5, 28][k]; const ring = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.28, 6, 96), steel); g.add(ring); const sat = new THREE.Group(); g.add(sat); const body = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 10), new THREE.MeshStandardMaterial({ color: 0xffd23a, metalness: 0.6, roughness: 0.3 })); sat.add(body); for (const s of [-1, 1]) kit.box(sat, [0.1, 0.8, 2.4], 0x2a4a8a, [s * 1.4, 0, 0], { center: true }); g.userData = { k, rr, sat }; g.visible = false; orbits.push(g); }
  // fountains
  const jets = []; const jetMat = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.7, emissive: 0xffffff, emissiveIntensity: 0.15 });
  const jetGeo = new THREE.CylinderGeometry(0.15, 0.5, 1, 6); jetGeo.translate(0, 0.5, 0);
  for (let ring = 0; ring < 3; ring++) { const n = [36, 48, 60][ring], r = [14, 26, 38][ring]; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const m = new THREE.Mesh(jetGeo, jetMat); m.position.set(Math.sin(a) * r, 0.2, Math.cos(a) * r); m.userData = { ring, k, h: [9, 7, 5][ring] }; scene.add(m); jets.push(m); } }
  const spray = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 5), jetMat); m.userData = { a: rnd() * Math.PI * 2, r: 12 + rnd() * 28, ph: rnd() }; scene.add(m); spray.push(m); }
  const LAMP = V3(36, 0, 58); kit.rod(scene, [LAMP.x, 0, LAMP.z], [LAMP.x, 5, LAMP.z], 0.14, 0x2a2a2a); kit.box(scene, [1.0, 0.8, 1.0], 0xf4f0e0, [LAMP.x, 5, LAMP.z]);
  const GL = V3(LAMP.x, 5.85, LAMP.z);
  const GTOP = GC.clone().add(V3(-Math.sin(TILT) * (R + 0.4), Math.cos(TILT) * (R + 0.4), 0));

  // ---------------- labels / Gus ----------------
  const lbl = {
    y1964: L('1964', [GL.x, GL.y + 3.6, GL.z], 1.8), fair: L("WORLD'S FAIR", [GL.x, GL.y + 2.4, GL.z], 0.9, { color: '#ffd23a' }),
    peace: L('PEACE', [0, 0, 0], 3.2, { color: '#ffffff' }), under: L('THROUGH UNDERSTANDING', [0, 0, 0], 1.8, { color: '#ffd23a' }), solid: L('SOLID BALL', [0, 0, 0], 3.0), heavy: L('TOO HEAVY', [0, 0, 0], 3.0, { color: '#ff7a5a' }),
    open: L('OPEN STEEL GRID', [0, 0, 0], 2.6, { color: '#ffd23a' }), ft140: L('140 FT TALL', [0, 0, 0], 2.4, { color: '#ffffff' }), cont: L('STEEL CONTINENTS', [0, 0, 0], 2.6, { color: '#ffffff' }),
    base: L('20 FT BASE', [0, 0, 0], 3.0, { color: '#ff7a5a' }), float: L('IT FLOATS!', [0, 0, 0], 3.0, { color: '#9fe0ff' }), orbit: L('3 ORBITS', [0, 0, 0], 3.0, { color: '#ffd23a' }),
    free: L('BUILT FOR FREE', [0, 0, 0], 2.8, { color: '#7fff9a' }), y1995: L('1995 · LANDMARK', [0, 0, 0], 2.6, { color: '#ffd23a' }), dry: L('DRY…', [0, 0, 0], 3.0, { color: '#c8b8a0' }), y2010: L('2010 · BACK ON', [0, 0, 0], 2.6, { color: '#9fe0ff' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const nextB = B('Next?', [0, 0, 0], 1.5), whoaB = B('Whoa!', [0, 0, 0], 1.6);
  const title = L('UNISPHERE', [0, 0, 0], 3.2), sub = L('Queens, New York · 1964', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tBall = T0(2) + 0.3, tOpen = T0(5) + 0.3, tCont = T0(6) + 0.2, tFount = T0(9) + 0.3, tOrb = T0(10) + 0.3, tClose = T0(12) + 0.2, tDry = T0(13) + 0.1, tBack = T0(13) + D(13) * 0.55;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (4 + n % 3) + 450) % 900) - 450; });
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n), Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 10 + n) * 0.6; }); });
    { const k = ((t * 0.03) % 1); plane.position.set(lerp(-500, 500, k), 120 + k * 40, -200); plane.rotation.z = 0.08; }
    trees.forEach(g => { g.rotation.z = Math.sin(t * 1.1 + g.userData.n) * 0.02; });
    flags.forEach(f => { f.rotation.y = Math.sin(t * 3 + f.userData.n) * 0.4; });
    const fairOn = t < tClose; const fk = t < tClose ? 1 : 1 - prog(t, tClose, 0.8);
    pav.visible = fk > 0.01; pav.scale.set(1, Math.max(0.01, fk), 1);
    crowd.forEach(p => { const { n, a, r, s } = p.userData; p.visible = t < tClose + 0.6 || t >= T0(14); const aa = a + t * s; p.position.set(Math.sin(aa) * r, 0, Math.cos(aa) * r); p.rotation.y = aa + (s > 0 ? Math.PI / 2 : -Math.PI / 2); });
    show(lbl.y1964, t, 0.5, T0(1)); show(lbl.fair, t, 1.2, T0(1));
    // S1 icon
    icon.visible = t >= T0(1) && t < tBall; if (icon.visible) { pop(icon, t, T0(1) + 0.1); icon.rotation.y = t * 1.2; }
    hearts.forEach(h => { const n = h.userData.n; h.visible = t >= T0(1) + 0.5 && t < tBall; if (!h.visible) return; const a = n / 12 * Math.PI * 2 + t * 0.8; h.position.set(Math.cos(a) * 12, 26 + Math.sin(t * 3 + n) * 2, Math.sin(a) * 12); });
    show(lbl.peace, t, T0(1) + 0.4, T0(2)); show(lbl.under, t, T0(1) + 1.1, T0(2));
    ghost.visible = t >= T0(2) && t < tBall + 1.2; if (ghost.visible) ghostMat.opacity = 0.5 * (t < tBall ? prog(t, T0(2), 0.3) : 1 - prog(t, tBall + 0.4, 0.8));
    // solid ball
    ball.visible = t >= tBall && t < tOpen + 1.2; if (ball.visible) { pop(ball, t, tBall, 0.6); const sink = t >= T0(4) ? prog(t, T0(4) + 0.3, 0.8, ease.out) * 2.5 : 0; ball.position.y = R - sink + (t >= T0(4) && t < T0(4) + 1.1 ? Math.sin(t * 30) * 0.15 : 0); ballMat.opacity = t < tOpen ? 1 : 1 - prog(t, tOpen, 1.0); ballMat.depthWrite = ballMat.opacity > 0.6; }
    cracks.forEach((c, i) => { c.visible = t >= T0(4) + 0.4 + i * 0.05 && t < tOpen + 0.5; });
    show(lbl.solid, t, tBall + 0.6, T0(3)); show(lbl.heavy, t, T0(4) + 0.6, T0(5));
    // grid grows
    base.visible = t >= tOpen; if (base.visible) base.scale.set(1, Math.max(0.01, prog(t, tOpen, 0.6, ease.back)), 1);
    grid.visible = t >= tOpen; gridParts.forEach(m => { const k = prog(t, tOpen + 0.2 + m.userData.k * 1.2, 0.5, ease.back); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); });
    axle.visible = t >= tOpen + 0.4;
    conts.forEach(m => { const a = tCont + m.userData.i * 0.08; m.visible = t >= a; if (m.visible) { const k = prog(t, a, 0.4, ease.back); m.scale.setScalar(lerp(1.4, 1, Math.min(k, 1))); } });
    globe.rotation.y = t >= tOpen ? (t - tOpen) * 0.08 : 0;
    show(lbl.open, t, tOpen + 0.6, T0(6)); show(lbl.ft140, t, tOpen + 1.6, T0(6)); show(lbl.cont, t, tCont + 0.6, T0(7));
    show(lbl.base, t, T0(7) + 1.0, T0(8)); base.children[0].material.emissive = base.children[0].material.emissive || new THREE.Color(); { const k = t >= T0(7) && t < T0(8) ? 0.5 + 0.5 * Math.sin(t * 8) : 0; base.children[0].material.emissive.setRGB(0.6 * k, 0.2 * k, 0.1 * k); }
    // fountains
    let fOn = 0; if (t >= tFount && t < tDry) fOn = prog(t, tFount, 1.0); if (t >= tDry && t < tBack) fOn = 1 - prog(t, tDry, 0.6); if (t >= tBack) fOn = prog(t, tBack, 0.8) * (t >= T0(14) ? 1.25 : 1);
    jets.forEach(m => { const { ring, k, h } = m.userData; const hh = fOn * h * (1 + 0.25 * Math.sin(t * 3 + k * 0.7 + ring)); m.visible = hh > 0.05; m.scale.set(1, Math.max(0.01, hh), 1); });
    spray.forEach(m => { const { a, r, ph } = m.userData; const k = (t * 0.8 + ph) % 1; m.visible = fOn > 0.2; m.position.set(Math.sin(a) * r, 0.5 + Math.sin(k * Math.PI) * 9 * fOn, Math.cos(a) * r); m.scale.setScalar(0.6 + k); });
    const dry = t >= tDry && t < tBack + 0.6 ? Math.min(prog(t, tDry, 0.8), 1 - prog(t, tBack, 0.6)) : 0; water.visible = dry < 0.95; waterMat.opacity = 0.92 * (1 - dry);
    show(lbl.float, t, tFount + 1.0, T0(10)); whoaB.position.copy(gus.position).add(V3(0, 2, 0));
    // orbits
    orbits.forEach(g => { const { k, rr, sat } = g.userData; g.visible = t >= tOrb + k * 0.3; if (!g.visible) return; pop(g, t, tOrb + k * 0.3, 0.6); const a = t * (0.6 + k * 0.25) + k * 2; sat.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0); sat.rotation.z = a; });
    show(lbl.orbit, t, tOrb + 0.6, T0(11));
    ads.forEach(({ g, l }, n) => { show(g, t, T0(11) + 0.3 + n * 0.12, tClose); l.visible = g.visible; if (l.visible) { l.position.copy(g.position).add(V3(0, 4.7, 0)).addScaledVector(V3(-Math.sin(g.rotation.y - Math.PI), 0, -Math.cos(g.rotation.y - Math.PI)), -0.4); } });
    show(lbl.free, t, T0(11) + 1.0, T0(12));
    show(lbl.y1995, t, tClose + 1.0, T0(13)); show(lbl.dry, t, tDry + 0.6, tBack); show(lbl.y2010, t, tBack + 0.3, T0(14));
    setGolden(prog(t, T0(14) - 0.2, 1.6));
    // Gus
    gus.visible = false; nextB.visible = false; whoaB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GL); gus.rotation.set(0, -2.4 + Math.sin(t * 1.5) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(16) - 0.4) { gus.visible = true; const k = prog(t, T0(16) - 0.4, 1.0, ease.out); gus.position.copy(GTOP).add(V3(lerp(8, 0, k), lerp(6, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.7, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.3, 0.3)); show(nextB, t, T0(16) + 0.5, 1e9); }
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GL.x, GL.y + 0.4, GL.z], radius: 3.5, radius2: 16, height: 0.8, height2: 6, a0: 0.3, a1: 2.0, lookY: 0 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 24, 0], radius: 48, radius2: 34, height: -4, height2: 6, a0: 0.5, a1: 1.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 18, 0], radius: 120, radius2: 90, height: 30, height2: 16, a0: 2.4, a1: 1.3, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 14, 0], radius: 62, radius2: 50, height: 0, height2: 4, a0: 0.9, a1: 1.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 10, 0], radius: 62, radius2: 50, height: 4, height2: 12, a0: 1.8, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 24, 0], radius: 90, radius2: 62, height: 10, height2: 20, a0: -0.4, a1: 1.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 24, 0], radius: 50, radius2: 40, height: 4, height2: 14, a0: 1.6, a1: 3.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 6, 0], radius: 28, radius2: 20, height: -1, height2: 3, a0: 0.4, a1: 1.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 20, 0], radius: 220, radius2: 170, height: 110, height2: 70, a0: 2.6, a1: 1.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 18, 0], radius: 70, radius2: 52, height: -4, height2: 2, a0: 0.0, a1: 1.5, lookY: 0 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 25, 0], radius: 75, radius2: 58, height: 26, height2: 6, a0: 1.8, a1: 3.2, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 10, 0], radius: 110, radius2: 80, height: 14, height2: 30, a0: 3.4, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 20, 0], radius: 170, radius2: 120, height: 60, height2: 40, a0: 0.8, a1: 1.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 14, 0], radius: 80, radius2: 60, height: 30, height2: 12, a0: 2.2, a1: 0.8, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 22, 0], radius: 95, radius2: 70, height: -2, height2: 22, a0: 0.0, a1: 2.0, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 24, 0], radius: 120, radius2: 110, height: 6, height2: 12, a0: 1.0, a1: 0.6, lookY: 14 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [GTOP.x, GTOP.y + 0.5, GTOP.z], radius: 6, radius2: 4.5, height: 1.5, height2: 1, a0: 0.4, a1: 2.4, lookY: 0.3 }, push: 0 });
  const PIN = [[lbl.peace, 12.5], [lbl.under, 9.4], [lbl.solid, 12.5], [lbl.heavy, 12.5], [lbl.open, 12.5], [lbl.ft140, 9.4], [lbl.cont, 12.5], [lbl.base, 12.5], [lbl.float, 12.5], [lbl.orbit, 12.5], [lbl.free, 12.5], [lbl.y1995, 12.5], [lbl.dry, 12.5], [lbl.y2010, 12.5]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(3), T0(1) + 0.4, tBall + 0.6, T0(4) + 0.6, tOpen + 0.6, tCont + 0.6, T0(7) + 1.0, tFount + 1.0, tOrb + 0.6, T0(11) + 1.0, tClose + 1.0, tBack + 0.3].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.2, T0(1) + 0.4, T0(1) + 1.1, tBall + 0.6, T0(4) + 0.6, tOpen + 0.6, tOpen + 1.6, tCont + 0.6, T0(7) + 1.0, tFount + 1.0, tOrb + 0.6, T0(11) + 1.0, tClose + 1.0, tDry + 0.6, tBack + 0.3, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 0.3, type: 'thud' }, { t: tFount, type: 'ding' }, { t: T0(14) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
