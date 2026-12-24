// Watts Towers, Los Angeles — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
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
  const setRod = (m, A, Bp) => { const d = Bp.clone().sub(A), len = Math.max(1e-3, d.length()); m.position.copy(A); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.scale.set(1, len, 1); };
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 21; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- neighbourhood ----------------
  kit.plane(scene, [3000, 3000], 0xa9b47a, [0, -0.03, 0]);
  kit.plane(scene, [30, 30], 0xd9c9a2, [0, -0.01, -1]);
  kit.plane(scene, [600, 9], 0x55595e, [0, 0.0, -30]);
  for (let x = -290; x < 290; x += 6) kit.box(scene, [3, 0.03, 0.3], 0xf2f2f2, [x, 0.01, -30]);
  // railway in front of the lot
  kit.plane(scene, [600, 5], 0x8a7f72, [0, 0.0, 22]);
  for (const z of [21.3, 22.7]) kit.box(scene, [600, 0.22, 0.16], 0x6d6f73, [0, 0.12, z]);
  { const g = new THREE.BoxGeometry(0.35, 0.12, 2.6), m = new THREE.InstancedMesh(g, kit.mat(0x5a4632), 480), o = new THREE.Object3D(); for (let n = 0; n < 480; n++) { o.position.set(-288 + n * 1.2, 0.06, 22); o.updateMatrix(); m.setMatrixAt(n, o.matrix); } scene.add(m); }
  // dry grass tufts + patches
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6);
    const tm = [kit.mat(0x8a9a4a), kit.mat(0xa8a05a), kit.mat(0x6f8a3e)], pm = [new THREE.MeshStandardMaterial({ color: 0x9aa86a }), new THREE.MeshStandardMaterial({ color: 0xc2b98a }), new THREE.MeshStandardMaterial({ color: 0x8c9e5c })];
    for (let n = 0; n < 900; n++) { const a = rnd() * 6.283, r = 17 + rnd() * 60, x = Math.cos(a) * r, z = Math.sin(a) * r * 0.8 - 1; if (Math.abs(z - 22) < 3.2 || Math.abs(z + 30) < 5) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  const boxHouse = (x, z, c, ry = 0) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); kit.box(g, [8, 4, 7], c, [0, 0, 0]); kit.box(g, [8.6, 0.4, 7.6], 0x8a6a52, [0, 4, 0]); for (const wx of [-2.4, 2.4]) kit.box(g, [1.6, 1.3, 0.1], 0x2b3a4a, [wx, 1.4, 3.52]); kit.box(g, [1.2, 2.2, 0.1], 0x6b4a2e, [0, 0, 3.52]); return g; };
  const HC = [0xe9d8b8, 0xd8c8e0, 0xc9e0d0, 0xf0c8a8, 0xe0e0d0];
  for (let n = 0; n < 16; n++) { const x = -105 + n * 14; boxHouse(x, -42, HC[n % 5]); boxHouse(x + 5, 36, HC[(n + 2) % 5], Math.PI); }
  for (const [x, z] of [[-55, -8], [-58, 8], [55, -10], [58, 6], [-70, -20], [70, -20]]) boxHouse(x, z, HC[(x + z + 400) % 5], x < 0 ? Math.PI / 2 : -Math.PI / 2);
  const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, h, 7), kit.mat(0x8a6a4a)); tr.position.y = h / 2; g.add(tr); for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 4.2, 4), kit.mat(0x4f8a3a)); lf.position.set(Math.cos(k * 0.9) * 1.6, h - 0.3, Math.sin(k * 0.9) * 1.6); lf.rotation.set(Math.sin(k * 0.9) * 1.25, 0, -Math.cos(k * 0.9) * 1.25); g.add(lf); } return g; };
  const palms = []; for (const [x, z, h] of [[-36, -20, 13], [-62, 16, 15], [38, -22, 14], [64, 16, 12], [-24, -38, 16], [26, -38, 13], [-48, 30, 14], [52, 28, 16]]) palms.push(palm(x, z, h));
  for (const [x, z] of [[-30, -46], [30, -46], [-62, 0], [64, -4], [-20, 44], [24, 44]]) kit.tree(scene, [x, 0, z], 2.2);
  // drifting clouds
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 60 + (n % 3) * 9, -110 + (n % 4) * 50); c.userData.x = c.position.x; clouds.add(c); }

  // ---------------- the lot: house, wall ----------------
  const house = new THREE.Group(); scene.add(house); house.visible = false;
  kit.box(house, [6, 3.4, 5], 0xf0e6cc, [-10, 0, 9]); kit.box(house, [6.6, 0.35, 5.6], 0x8a6a52, [-10, 3.4, 9]); kit.box(house, [1.2, 2.2, 0.1], 0x6b4a2e, [-10, 0, 11.52]); kit.box(house, [1.5, 1.2, 0.1], 0x2b3a4a, [-12, 1.3, 11.52]); kit.box(house, [1.5, 1.2, 0.1], 0x2b3a4a, [-8, 1.3, 11.52]);
  const wall = new THREE.Group(); scene.add(wall); wall.visible = false;
  { const W = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), m = kit.box(wall, [len, 1.2, 0.35], 0xcfc6b0, [0, 0, 0]); m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); };
    W(-15, 14, -2, 14); W(2, 14, 15, 14); W(15, 14, 15, -16); W(15, -16, -15, -16); W(-15, -16, -15, 14);
    for (let n = 0; n < 40; n++) { const x = n < 20 ? -14.6 + n * 0.62 : 2.4 + (n - 20) * 0.62; kit.box(wall, [0.22, 0.16, 0.38], [0xe8455a, 0x3fa7d6, 0xf2c33a, 0x5fbf5a][n % 4], [x, 1.2, 14]); } }

  // ---------------- towers ----------------
  const MORTAR = new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.8 });
  const PAL = [0xe8455a, 0x3fa7d6, 0xf2c33a, 0xffffff, 0xe07a3a, 0xb05ad6, 0xfaf3e0, 0x3fa7d6];
  const GLASS = new THREE.MeshStandardMaterial({ color: 0x3fbf5a, emissive: 0x1f9a3a, emissiveIntensity: 0.5, transparent: true, opacity: 0.9 });
  const BITMAT = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const bitGeo = new THREE.BoxGeometry(0.26, 0.26, 0.12), dummy = new THREE.Object3D();
  const makeTower = (cx, cz, H, R0, nR, nRib) => {
    const g = new THREE.Group(); g.position.set(cx, 0, cz); scene.add(g);
    const rr = y => R0 * Math.pow(Math.max(0, 1 - y / H), 1.15) + 0.14;
    const ribs = [], TS = 40;
    for (let i = 0; i < nRib; i++) { const th = i / nRib * 6.283, pts = []; for (let k = 0; k <= 12; k++) { const y = H * k / 12; pts.push(V3(Math.cos(th) * rr(y), y, Math.sin(th) * rr(y))); }
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), TS, 0.09 + R0 * 0.012, 5), MORTAR); m.castShadow = true; g.add(m); ribs.push(m); }
    { const pts = []; for (let k = 0; k <= 120; k++) { const y = H * 0.92 * k / 120, th = k / 120 * 6.283 * 3.2; pts.push(V3(Math.cos(th) * (rr(y) + 0.05), y, Math.sin(th) * (rr(y) + 0.05))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.11, 5), MORTAR); m.castShadow = true; g.add(m); ribs.push(m); m.userData.TS = 120; }
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1, 6), MORTAR); mast.geometry.translate(0, 0.5, 0); g.add(mast);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), MORTAR); cap.position.y = H; g.add(cap);
    const rings = [], bits = [], glass = [];
    for (let k = 1; k <= nR; k++) { const y = H * Math.pow(k / (nR + 0.6), 0.92), r = rr(y);
      const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.1 + R0 * 0.01, 5, Math.max(12, Math.round(r * 10))), MORTAR); m.rotation.x = Math.PI / 2; m.position.y = y; m.castShadow = true; g.add(m); m.userData.y = y; rings.push(m);
      if (k % 3 === 0) for (let s = 0; s < 4; s++) { const a = s * 1.571 + k; const sp = kit.rod(g, [0, y, 0], [Math.cos(a) * r, y, Math.sin(a) * r], 0.05, 0x9a958a); sp.material = MORTAR; sp.userData.y = y; rings.push(sp); }
      const nb = Math.max(4, Math.round(6.283 * r * 2.3)); for (let i = 0; i < nb; i++) { const a = (i + rnd() * 0.5) / nb * 6.283, yy = y + (rnd() - 0.5) * 0.25; const b = { p: V3(Math.cos(a) * (r + 0.1), yy, Math.sin(a) * (r + 0.1)), a, c: PAL[(i * 7 + k * 3) % PAL.length], y, off: V3(rnd() - 0.5, rnd() * 0.6, rnd() - 0.5).normalize().multiplyScalar(14 + rnd() * 10), d: rnd() }; (i % 5 === 2 ? glass : bits).push(b); } }
    const mk = (arr, mat) => { const im = new THREE.InstancedMesh(bitGeo, mat, Math.max(1, arr.length)); if (mat === BITMAT) arr.forEach((b, i) => im.setColorAt(i, new THREE.Color(b.c))); im.frustumCulled = false; g.add(im); return im; };
    const imB = mk(bits, BITMAT), imG = mk(glass, GLASS);
    const T = { g, H, R0, rr, ribs, rings, mast, cap, bits, glass, imB, imG, revealY: H + 1, decoK: () => 1 };
    T.reveal = k => { const Y = k * (H + 0.6); T.revealY = Y; g.visible = k > 0.001; ribs.forEach(m => { const ts = m.userData.TS || TS; m.geometry.setDrawRange(0, Math.floor(clamp(k, 0, 1) * ts) * 5 * 6); }); rings.forEach(m => { m.visible = m.userData.y <= Y; }); mast.scale.y = Math.max(0.01, Math.min(Y, H)); cap.visible = k >= 0.999; };
    T.decorate = (t, fn) => { for (const [arr, im] of [[bits, imB], [glass, imG]]) { arr.forEach((b, i) => { const k = b.y <= T.revealY ? fn(b, t) : 0; dummy.position.copy(b.p).addScaledVector(b.off, 1 - k); dummy.rotation.set(0, -b.a, (1 - k) * 6); dummy.scale.setScalar(k < 0.01 ? 0.0001 : 1); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix); }); im.instanceMatrix.needsUpdate = true; } };
    return T;
  };
  const T1 = makeTower(-3, -3, 30, 4.2, 22, 8);   // tallest (99.5 ft)
  const T2 = makeTower(4.5, -8, 29, 4.0, 21, 8);
  const T3 = makeTower(7, 3, 17, 3.0, 13, 6);
  const small = []; { const P = [[-9, -9, 6], [-11, 1, 4], [-6, 6, 3.5], [0, 8, 5], [11, -2, 4.5], [11, -12, 7], [-1, -13, 5.5], [-8, -14, 3.5], [12, 9, 3], [-12, -4, 5], [3, 1, 3.2], [-5, 1.5, 4], [8, -14, 3.8], [-13, 8, 3]];
    P.forEach(([x, z, h], n) => small.push(makeTower(x, z, h, 0.7 + h * 0.13, Math.round(h * 1.1), 5))); }
  const others = [T2, T3, ...small];
  const ALL = [T1, ...others];
  const TOP = V3(-3, 30.35, -3);
  // ghost outline (S6)
  const ghost = new THREE.Mesh(new THREE.ConeGeometry(4.3, 30, 12, 10, true), new THREE.MeshBasicMaterial({ color: 0xffe9a0, wireframe: true, transparent: true, opacity: 0.6 })); ghost.position.set(-3, 15, -3); scene.add(ghost); ghost.visible = false;
  // measuring pole (S11)
  const pole = kit.rod(scene, [-8.5, 0, -3], [-8.5, 30, -3], 0.12, 0xffd23a); pole.visible = false;
  const ticks = []; for (let k = 0; k <= 6; k++) { const m = kit.box(scene, [1.0, 0.12, 0.12], 0xffd23a, [-8.5, k * 5, -3], { center: true }); m.visible = false; ticks.push(m); }

  // ---------------- Rodia + props ----------------
  const rodia = kit.person(scene, [0, 0, 0], 1.05); kit.box(rodia, [0.6, 0.18, 0.6], 0x4a3a2a, [0, 1.72, 0]); rodia.visible = false;
  const props = new THREE.Group(); scene.add(props); props.visible = false;
  const pCrane = new THREE.Group(); pCrane.position.set(-5, 0, 4); props.add(pCrane); pCrane.scale.setScalar(0.32); kit.crane(pCrane, [0, 0], 13, 9).top.rotation.y = 0.7;
  const pHelp = new THREE.Group(); pHelp.position.set(-1.5, 0, 4); props.add(pHelp); for (const dx of [-0.7, 0, 0.7]) kit.person(pHelp, [dx, 0, (dx * 7) % 0.4], 0.9);
  const pPlan = new THREE.Group(); pPlan.position.set(2, 0, 4); props.add(pPlan); { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.2, 12), kit.mat(0x3f7fd6)); r.rotation.z = Math.PI / 2; r.position.y = 0.3; pPlan.add(r); kit.box(pPlan, [1.6, 0.04, 1.2], 0xdfe9ff, [0, 0.62, 0]); }
  const pCash = new THREE.Group(); pCash.position.set(5.5, 0, 4); props.add(pCash); for (let k = 0; k < 6; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.12, 16), kit.mat(0xf2c33a)); c.position.set((k % 2) * 0.1, 0.06 + k * 0.13, 0); pCash.add(c); }
  const pItems = [pCrane, pHelp, pPlan, pCash];
  const xs = pItems.map(p => L('✗', [p.position.x, 1.4, 4.6], 2.2, { color: '#ff4a3a' }));
  const pTxt = ['NO CRANE', 'NO HELP', 'NO PLANS', 'NO MONEY'].map((s, i) => L(s, [pItems[i].position.x, i % 2 ? 4.0 : 5.4, 4], 0.75, { color: '#ffffff' }));
  // rods (S4)
  const pile = []; for (let k = 0; k < 6; k++) { const m = kit.rod(scene, [-4.5, 0.12 + (k % 3) * 0.14, 19.2 + k * 0.22], [-4.5 + 6, 0.12 + (k % 3) * 0.14, 19.2 + k * 0.22 + 0.4], 0.07, 0x7a4a2e); m.visible = false; pile.push(m); }
  const RODMAT = kit.mat(0x8a4a2e);
  const bendRod = new THREE.Mesh(new THREE.BufferGeometry(), RODMAT); scene.add(bendRod); bendRod.visible = false;
  const bendPts = b => { const pts = [], rho = 3.3 / (b * Math.PI * 0.65 + 1e-3); for (let k = 0; k <= 24; k++) { const u = k / 24 * 6; if (u < 2.7) pts.push(V3(0.5, 0.36, 20 + u)); else { const d = u - 2.7; pts.push(V3(0.5, 0.36 + rho * (1 - Math.cos(d / rho)), 22.7 + rho * Math.sin(d / rho))); } } return pts; };
  let lastB = -1; const setBend = b => { b = Math.round(b * 40) / 40; if (b === lastB) return; lastB = b; bendRod.geometry.dispose(); bendRod.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bendPts(b)), 24, 0.08, 6); };
  const bent = []; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.08, 6, 20, Math.PI * 0.9), RODMAT); m.position.set(4 + k * 0.7, 0.1, 19.6 + k * 0.5); m.rotation.set(-Math.PI / 2, 0, k * 0.4); m.visible = false; scene.add(m); bent.push(m); }
  // arch demo (S5): rod -> mesh -> mortar
  const AC = V3(8.5, 0, 18), archCurve = new THREE.CatmullRomCurve3(Array.from({ length: 17 }, (_, k) => { const a = Math.PI * k / 16; return V3(AC.x + Math.cos(a) * 2.2, AC.y + Math.sin(a) * 2.6, AC.z); }));
  const archRod = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 40, 0.08, 6), RODMAT); scene.add(archRod);
  const archMesh = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 40, 0.2, 8), new THREE.MeshBasicMaterial({ color: 0x555555, wireframe: true })); scene.add(archMesh);
  const archMortar = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 40, 0.26, 10), MORTAR); archMortar.castShadow = true; scene.add(archMortar);
  const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.35, 0.7, 14), kit.mat(0x777777)); bucket.position.set(11.6, 0.35, 18.8); scene.add(bucket);
  const archAll = [archRod, archMesh, archMortar, bucket];
  // demolition (S12)
  const notice = new THREE.Group(); notice.position.set(5, 0, 15.6); scene.add(notice); notice.visible = false; kit.box(notice, [0.2, 2.2, 0.2], 0x555555, [-1, 0, 0]); kit.box(notice, [0.2, 2.2, 0.2], 0x555555, [1, 0, 0]); kit.box(notice, [2.8, 1.5, 0.15], 0xd8322a, [0, 1.6, 0]); kit.box(notice, [2.3, 0.25, 0.17], 0xffffff, [0, 2.3, 0]); kit.box(notice, [2.3, 0.25, 0.17], 0xffffff, [0, 1.9, 0]);
  const dozer = new THREE.Group(); scene.add(dozer); dozer.visible = false; kit.box(dozer, [3.2, 1.4, 2.4], 0xf2c33a, [0, 0.5, 0]); kit.box(dozer, [1.6, 1.4, 2.0], 0xf2c33a, [0.4, 1.9, 0]); kit.box(dozer, [1.5, 1.1, 1.9], 0x2b3a4a, [0.4, 2.0, 0]); kit.box(dozer, [3.6, 0.6, 2.7], 0x333333, [0, 0, 0]); kit.box(dozer, [0.3, 1.5, 3.2], 0x888888, [-2.2, 0, 0]);
  // load test (S13-14): truck crane, cable
  const truck = new THREE.Group(); truck.position.set(13, 0, -1); scene.add(truck); truck.visible = false;
  kit.box(truck, [7, 1.4, 2.6], 0xd8402e, [1, 0.5, 0]); kit.box(truck, [2, 1.6, 2.4], 0xd8402e, [5.4, 0.5, 0]); kit.box(truck, [1.6, 0.9, 2.42], 0x2b3a4a, [5.6, 1.1, 0]);
  for (const [x, z] of [[-1.5, 1.3], [-1.5, -1.3], [3, 1.3], [3, -1.3], [5.6, 1.3], [5.6, -1.3]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14), kit.mat(0x222222)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.55, z); truck.add(w); }
  const BOOM0 = V3(-1, 1.9, 0), BOOM1 = V3(-3.6, 13, 0); kit.rod(truck, [BOOM0.x, BOOM0.y, BOOM0.z], [BOOM1.x, BOOM1.y, BOOM1.z], 0.32, 0xf2c33a);
  const cable = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x222222); cable.visible = false;
  const dang = [kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x222222), kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.07, 0x222222)]; dang.forEach(d => d.visible = false);
  const crowd = []; for (let n = 0; n < 16; n++) { const p = kit.person(scene, [-9 + n * 1.2 + (n % 3) * 0.2, 0, 16.6 + (n % 3) * 0.9], 1.0); p.visible = false; crowd.push(p); }
  const wowB = B('Wow!', [-6, 3.4, 17], 1.0), prettyB = B('So pretty!', [5, 3.4, 17.5], 1.0);
  const sparks = []; for (let n = 0; n < 22; n++) { const s = L('✦', [0, 0, 0], 1.0, { color: '#fff6a0' }); sparks.push(s); }

  // ---------------- labels ----------------
  const lbl = {
    y1921: L('1921', [6, 5.4, 12], 2.2), lot: L('TINY LOT', [6, 3.8, 12], 1.2, { color: '#ffd23a' }),
    tracks: L('TRAIN TRACKS = VISE', [0.5, 4.6, 22], 1.0, { color: '#ffd23a' }),
    mesh: L('WIRE MESH', [8.5, 5.0, 18], 0.8, { color: '#ffffff' }), mortar: L('+ MORTAR', [8.5, 4.0, 18], 0.8, { color: '#ffd23a' }),
    q: L('?', [-3, 32, -3], 4.0, { color: '#ffd23a' }), ladder: L('ITS OWN LADDER', [-3, 33, -3], 2.0, { color: '#ffd23a' }),
    bottles: L('BROKEN BOTTLES', [-3, 35.0, -3], 2.0, { color: '#7fe08a' }), tiles: L('TILES & PLATES', [-3, 31.6, -3], 2.0, { color: '#ffffff' }), shells: L('25,000+ SEASHELLS', [-3, 28.1, -3], 2.0, { color: '#ffd23a' }),
    sevenUp: L('7 UP', [-3, 10.4, -3], 1.4, { color: '#7fe08a' }),
    years: L('33 YEARS', [1, 38.5, -3], 3.2), count: L('17 TOWERS', [1, 33.6, -3], 2.4, { color: '#ffd23a' }),
    m30: L('≈ 30 m', [-8.5, 33.2, -3], 2.2, { color: '#ffd23a' }), hand: L('ALL BY HAND', [-3, 35.6, -3], 1.4, { color: '#ffffff' }),
    y1957: L('1957', [5, 9.6, 13], 2.4), tear: L('TEAR IT DOWN!', [5, 7.6, 13], 1.5, { color: '#ff4a3a' }),
    y1959: L('1959', [10, 28.5, -1], 2.8), pull: L('10,000 LB PULL', [10, 24.6, -1], 1.6, { color: '#ffd23a' }),
    snap: L('SNAP!', [5, 20, -2], 2.4, { color: '#ff7a59' }), saved: L('SAVED!', [10, 26, -1], 3.0, { color: '#7fe08a' }),
  };
  const gus = kit.pigeon(scene, 0.9);
  const nextB = B('Next?', [0, 0, 0], 1.3), topB = B('Best seat!', [0, 0, 0], 1.0);
  const title = L('WATTS TOWERS', [0, 0, 0], 3.0), sub = L('Los Angeles · 1921', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const GUS0 = V3(6, 1.2, 14);
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (2 + n % 3) + 170) % 340) - 170; });
    palms.forEach((p, n) => { p.rotation.z = Math.sin(t * 1.1 + n) * 0.02; });
    // lot
    house.visible = t >= T0(1) + 0.3; if (house.visible) pop(house, t, T0(1) + 0.3, 0.6);
    wall.visible = t >= T0(1) + 0.8; if (wall.visible) { const k = prog(t, T0(1) + 0.8, 0.8, ease.back); wall.scale.set(1, Math.max(0.01, k), 1); }
    show(lbl.y1921, t, 0.5, T0(1)); show(lbl.lot, t, 1.4, T0(1));
    // S3 props
    props.visible = t >= T0(3) && t < T0(4) + 0.6; pItems.forEach((p, i) => { const a = T0(3) + 0.3 + i * 0.6; p.visible = t >= a; if (p.visible) { const out = prog(t, T0(4) - 0.1, 0.6, ease.inOut); kit.popScale(p, prog(t, a, 0.45, ease.back) * (1 - out)); } });
    xs.forEach((x, i) => show(x, t, T0(3) + 0.8 + i * 0.6, T0(4))); pTxt.forEach((x, i) => show(x, t, T0(3) + 0.5 + i * 0.6, T0(4)));
    // S4 bending
    pile.forEach(m => m.visible = t >= T0(4) && t < T0(6));
    bendRod.visible = t >= T0(4) && t < T0(6); if (bendRod.visible) setBend(prog(t, T0(4) + 1.0, D(4) - 1.6, ease.inOut));
    bent.forEach((m, k) => { m.visible = t >= T0(4) + 1.2 + k * 0.9 && t < T0(6); if (m.visible) pop(m, t, T0(4) + 1.2 + k * 0.9); });
    show(lbl.tracks, t, T0(4) + 1.4, T0(5));
    // S5 arch
    archAll.forEach(m => m.visible = t >= T0(5) && t < T0(6) + 0.2);
    archMesh.geometry.setDrawRange(0, Math.floor(prog(t, T0(5) + 0.6, 1.4) * 40) * 8 * 6);
    archMortar.geometry.setDrawRange(0, Math.floor(prog(t, T0(5) + 2.2, 1.6) * 40) * 10 * 6);
    show(lbl.mesh, t, T0(5) + 0.7, T0(6)); show(lbl.mortar, t, T0(5) + 2.3, T0(6));
    // towers
    T1.reveal(t < T0(7) ? 0 : prog(t, T0(7) + 0.3, D(7) - 0.4, ease.inOut));
    const os = T0(10) + 0.3; others.forEach((T, i) => T.reveal(prog(t, os + i * 0.22, i < 2 ? 2.0 : 0.8, ease.out)));
    const dk = (b, tt) => prog(tt, T0(8) + 0.2 + (b.y / 30) * D(8) * 0.55 + b.d * 0.6, 0.8, ease.out);
    T1.decorate(t, dk); others.forEach(T => T.decorate(t, (b, tt) => tt >= T0(8) ? 1 : 0));
    GLASS.emissiveIntensity = 0.5 + (t >= T0(9) && t < T0(10) ? 0.6 + 0.4 * Math.sin(t * 5) : 0) + (t >= T0(16) ? 0.4 + 0.3 * Math.sin(t * 4) : 0);
    ghost.visible = t >= T0(6) + 0.4 && t < T0(7) + 0.4; if (ghost.visible) ghost.material.opacity = 0.6 * (1 - prog(t, T0(7), 0.4));
    show(lbl.q, t, T0(6) + 1.0, T0(7)); show(lbl.ladder, t, T0(7) + 1.6, T0(8));
    show(lbl.bottles, t, T0(8) + 1.4, T0(9)); show(lbl.tiles, t, T0(8) + 2.4, T0(9)); show(lbl.shells, t, T0(8) + 3.4, T0(9));
    show(lbl.sevenUp, t, T0(9) + 1.8, T0(10)); show(lbl.years, t, T0(10) + 1.0, T0(11)); show(lbl.count, t, T0(10) + 2.6, T0(11));
    pole.visible = t >= T0(11) && t < T0(12); if (pole.visible) kit.growRod(pole, prog(t, T0(11) + 0.2, 1.8, ease.out));
    ticks.forEach((m, k) => { m.visible = pole.visible && prog(t, T0(11) + 0.2, 1.8, ease.out) * 30 >= k * 5; });
    show(lbl.m30, t, T0(11) + 1.6, T0(12)); show(lbl.hand, t, T0(11) + 2.6, T0(12));
    // Rodia
    rodia.visible = (t >= T0(3) && t < T0(8));
    if (rodia.visible) {
      if (t < T0(4)) { rodia.position.set(0.5, 0, 6.5); rodia.rotation.y = Math.sin(t * 2) * 0.4; }
      else if (t < T0(5)) { rodia.position.set(1.3, 0, 24.5 + Math.sin(t * 3) * 0.15); rodia.rotation.y = Math.PI; }
      else if (t < T0(6)) { rodia.position.set(11, 0, 19.6); rodia.rotation.y = -Math.PI / 2 + 0.4; }
      else if (t < T0(7)) { rodia.position.set(-0.4, 0, 0.6); rodia.rotation.y = 2.4 + Math.sin(t) * 0.2; }
      else { const y = Math.max(0, T1.revealY - 1.9), r = T1.rr(y) + 0.3, a = 0.78; rodia.position.set(-3 + Math.cos(a) * r, y, -3 + Math.sin(a) * r); rodia.rotation.y = -a + Math.PI / 2 + Math.PI; rodia.rotation.z = Math.sin(t * 6) * 0.08; }
    }
    // S12 demolition
    notice.visible = t >= T0(12) + 0.4 && t < T0(15); if (notice.visible) { pop(notice, t, T0(12) + 0.4); notice.rotation.x = -1.45 * prog(t, T0(14) + 1.8, 0.6, ease.in); }
    dozer.visible = t >= T0(12) && t < T0(13) + 0.6; if (dozer.visible) { dozer.position.set(lerp(26, 12, prog(t, T0(12), D(12) - 0.4, ease.out)), 0, 17.6); dozer.rotation.y = 0; dozer.position.y = Math.abs(Math.sin(t * 14)) * 0.06; }
    show(lbl.y1957, t, T0(12) + 0.6, T0(13)); show(lbl.tear, t, T0(12) + 1.5, T0(13));
    // S13-14 load test
    truck.visible = t >= T0(13) && t < T0(15) + 0.5; if (truck.visible) pop(truck, t, T0(13), 0.5);
    const pullK = t < T0(14) ? prog(t, T0(13) + 1.4, D(13) - 1.4, ease.inOut) : 1;
    const SNAPT = T0(14) + 1.4;
    const lean = t < SNAPT ? -0.012 * pullK : -0.012 * Math.exp(-(t - SNAPT) * 2.5) * Math.cos((t - SNAPT) * 9);
    T1.g.rotation.z = (t >= T0(13)) ? lean : 0;
    truck.rotation.z = t < SNAPT ? 0.05 * pullK + (pullK > 0.9 ? Math.sin(t * 30) * 0.004 : 0) : 0.05 * Math.max(0, 1 - (t - SNAPT) * 3);
    const tip = BOOM1.clone().applyMatrix4(truck.matrixWorld); truck.updateMatrixWorld();
    const hold = V3(-3 + T1.rr(22) * Math.cos(lean) + 22 * Math.sin(-lean), 22, -3);
    cable.visible = t >= T0(13) + 0.8 && t < SNAPT; if (cable.visible) { const k = prog(t, T0(13) + 0.8, 0.6, ease.out); setRod(cable, tip, tip.clone().lerp(hold, k)); }
    dang.forEach((d, i) => { d.visible = t >= SNAPT && t < T0(15) + 0.5; if (d.visible) { const A = i ? tip : hold.clone(), sw = Math.sin((t - SNAPT) * 4 + i) * Math.exp(-(t - SNAPT)) * 0.9; setRod(d, A, A.clone().add(V3(sw * (i ? 1 : -1), -4, 0))); } });
    show(lbl.y1959, t, T0(13) + 0.4, T0(14)); show(lbl.pull, t, T0(13) + 1.4, T0(14));
    show(lbl.snap, t, SNAPT, SNAPT + 1.2); show(lbl.saved, t, T0(14) + 2.6, T0(15));
    crowd.forEach((p, n) => { p.visible = t >= T0(13) + n * 0.06 && t < T0(17); if (p.visible) { pop(p, t, T0(13) + n * 0.06); p.rotation.y = Math.PI + Math.sin(n) * 0.3; p.position.y = (t > SNAPT && t < T0(16)) ? Math.abs(Math.sin(t * 7 + n)) * 0.45 : 0; } });
    show(wowB, t, T0(15) + 0.5, T0(16)); show(prettyB, t, T0(15) + 1.4, T0(16));
    sparks.forEach((s, n) => { s.visible = t >= T0(16) + 0.8 && t < T0(17); if (s.visible) { const a = n * 0.29 + t * 0.6, r = 5 + (n % 4) * 3; s.position.set(-1 + Math.cos(a) * r, 2 + (n % 7) * 4 + Math.sin(t * 3 + n) * 0.6, -3 + Math.sin(a) * r); } });
    // Gus
    gus.visible = false; nextB.visible = false; topB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GUS0); gus.rotation.set(0, 0.5 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(15) && t < T0(17)) { gus.visible = true;
      const k = prog(t, T0(15) + 0.2, T0(16) + 1.4 - T0(15) - 0.2, ease.inOut), A = GUS0, Bp = TOP;
      const a = k * 6.283 * 1.25; gus.position.set(lerp(A.x, Bp.x, k) + Math.sin(a) * 6 * Math.sin(k * Math.PI), lerp(A.y, Bp.y, k) + Math.sin(k * Math.PI) * 4, lerp(A.z, Bp.z, k) + Math.cos(a) * 6 * Math.sin(k * Math.PI) );
      gus.rotation.set(0, a + Math.PI / 2, 0); gus.userData.flap(t, k < 0.99);
      topB.position.copy(gus.position).add(V3(0.3, 2.0, 0.3)); show(topB, t, T0(16) + 2.0, T0(17)); }
    else if (t >= T0(18) - 0.3) { gus.visible = true; const k = prog(t, T0(18) - 0.3, 1.0, ease.out); gus.position.copy(TOP).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(18) + 0.6, 1e9); }
    setGolden(prog(t, T0(17) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [GUS0.x, GUS0.y + 0.4, GUS0.z], radius: 4, radius2: 15, height: 1.0, height2: 3.5, a0: -2.2, a1: 0.6, lookY: 0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [-8, 0, 6], radius: 21, radius2: 16, height: 5, height2: 6, a0: 0.9, a1: -0.6, lookY: 1.5 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-4, 4.5, 25], look: [-8, 2, 6] }, to: { pos: [-6, 3.5, 18], look: [-9, 2, 6] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [12, 3.5, 17], look: [1, 2, 4] }, to: { pos: [-6, 4, 17], look: [0, 2, 4] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0.5, 0.8, 22], radius: 8, radius2: 6.5, height: 2.5, height2: 1.8, a0: 1.3, a1: -0.4, lookY: 0.3 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [8.5, 1.4, 18], radius: 7, radius2: 5.5, height: 1.4, height2: 1.0, a0: -0.8, a1: 0.9, lookY: 0.4 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [9, 1.4, 12], look: [-2, 5, -2] }, to: { pos: [7, 1.0, 10], look: [-3, 10, -3] }, push: 0 })
    .add({ t0: T0(7), from: { pos: [10, 2, 10], look: [-3, 2, -3] }, to: { pos: [12, 27, 12], look: [-3, 25, -3] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [-3, 0, -3], radius: 34, radius2: 28, height: 14, height2: 18, a0: -0.9, a1: 1.3, lookY: 19 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [-3, 7, -3], radius: 9, radius2: 6.5, height: 1.2, height2: 0.4, a0: 0.2, a1: 1.6, lookY: 0.8 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [1, 0, -3], radius: 48, radius2: 40, height: 22, height2: 26, a0: 1.3, a1: -0.9, lookY: 23 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [7, 1.5, 10], look: [-3, 4, -3] }, to: { pos: [14, 8, 20], look: [-4, 25, -3] }, push: 0 })
    .add({ t0: T0(12), from: { pos: [16, 4, 32], look: [5, 4.5, 12] }, to: { pos: [9, 3.5, 27], look: [5, 4.5, 12] }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [5, 0, -2], radius: 47, radius2: 41, height: 12, height2: 14, a0: 0.8, a1: 1.7, lookY: 12 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [3, 0, -2], radius: 44, radius2: 38, height: 14, height2: 12, a0: 1.8, a1: 0.5, lookY: 12 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [-2, 2.6, 30], look: [0, 3.5, 16] }, to: { pos: [-7, 6, 31], look: [-3, 12, 0] }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, -3], radius: 38, radius2: 30, height: 12, height2: 18, a0: -1.2, a1: 1.3, lookY: 16 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, -3], radius: 50, radius2: 44, height: 12, height2: 15, a0: -0.4, a1: 0.3, lookY: 16 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [TOP.x, TOP.y, TOP.z], radius: 7, radius2: 4.5, height: 2.0, height2: 1.4, a0: 0.0, a1: 3.6, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(17) && t < T0(18)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(17) + 0.6, T0(18)); show(sub, t, T0(17) + 1.1, T0(18)); });
  dir.punch([T0(2), T0(3) + 0.8, T0(4) + 1.4, T0(5) + 2.3, T0(8) + 1.4, T0(10) + 2.6, T0(12) + 0.6, T0(13) + 1.4, T0(14) + 1.4, T0(16) + 1.4].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.4, T0(1) + 0.3, T0(1) + 0.8, T0(3) + 0.3, T0(3) + 0.9, T0(3) + 1.5, T0(3) + 2.1, T0(4) + 1.4, T0(5) + 0.7, T0(5) + 2.3, T0(6) + 1.0, T0(7) + 1.6, T0(8) + 1.4, T0(8) + 2.4, T0(8) + 3.4, T0(9) + 1.8, T0(10) + 1.0, T0(10) + 2.6, T0(11) + 1.6, T0(12) + 0.6, T0(12) + 1.5, T0(13) + 0.4, T0(13) + 1.4, T0(14) + 2.6, T0(15) + 0.5, T0(15) + 1.4, T0(16) + 2.0, T0(17) + 0.6, T0(18) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(14) + 1.4, type: 'thud' }, { t: T0(14) + 2.6, type: 'ding' }, { t: T0(16) + 1.4, type: 'ding' }, { t: T0(12) + 0.4, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
