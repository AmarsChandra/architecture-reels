// Puzzling World, Wanaka — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 57; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const canvasTex = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  // ---------------- Wanaka: grass, lake, mountains ----------------
  kit.plane(scene, [3000, 3000], 0x9cbf6a, [0, -0.03, 0]);
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(900, 260), new THREE.MeshStandardMaterial({ color: 0x4f9fd0, roughness: 0.25, metalness: 0.1 })); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.0, -200); scene.add(w); }
  for (const [x, z, r, h] of [[-260, -380, 120, 150], [-90, -420, 140, 190], [80, -400, 130, 170], [250, -370, 120, 150], [420, -330, 110, 130], [-420, -330, 110, 130]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), kit.mat(0x6f7f8a)); m.position.set(x, h / 2 - 5, z); scene.add(m); const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.38, h * 0.38, 7), kit.mat(0xf6f8fa)); c.position.set(x, h - 5 - h * 0.19 + 0.5, z); scene.add(c); }
  kit.plane(scene, [40, 12], 0x7d8085, [0, -0.01, 24]);
  kit.plane(scene, [3, 30], 0xd9c9a2, [0, -0.005, 8]);
  for (const [x, c] of [[-14, 0xe8455a], [-7, 0x3f8fc4], [7, 0xf2c33a], [14, 0x2f6b4f]]) kit.car(scene, [x, 0, 25], c, Math.PI / 2);
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6);
    const tm = [kit.mat(0x5f8f3e), kit.mat(0x7aa84a), kit.mat(0xe0c25a)], pm = [new THREE.MeshStandardMaterial({ color: 0x8eb45a }), new THREE.MeshStandardMaterial({ color: 0xb3cf7a }), new THREE.MeshStandardMaterial({ color: 0x7ca24a })];
    for (let n = 0; n < 1700; n++) { const x = (rnd() - 0.5) * 130, z = -45 + rnd() * 95; if ((Math.abs(x) < 21 && z > 17 && z < 31) || (x > 12 && x < 42 && z > -12 && z < 16) || (Math.abs(x + 4) < 15 && z < -11 && z > -23)) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  for (const [x, z] of [[-34, -26], [-46, 14], [46, -22], [50, 24], [-30, 30], [30, -34], [-52, -8]]) kit.tree(scene, [x, 0, z], 2.2);
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 30 + (n % 3) * 7, -90 + (n % 4) * 35); c.userData.x = c.position.x; clouds.add(c); }
  // visitor centre
  { const g = new THREE.Group(); g.position.set(-4, 0, -17); scene.add(g); kit.box(g, [26, 5, 9], 0xf2e6c8, [0, 0, 0]); kit.box(g, [27, 0.5, 10], 0x3f7fd6, [0, 5, 0]); for (let k = 0; k < 6; k++) kit.box(g, [2.4, 2.2, 0.1], [0xe8455a, 0xf2c33a, 0x3fa7d6, 0x5fbf5a][k % 4], [-10 + k * 4, 1.4, 4.52]); const s = kit.label(scene, 'PUZZLING WORLD', [-4, 6.8, -12.3], 1.4, { color: '#ffd23a' }); s.renderOrder = 0; }

  // ---------------- the tower ----------------
  const W = 4.5, H = 14, A = W / Math.SQRT2, LEAN = (90 - 53) * Math.PI / 180;
  const towerTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#f0e2c0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d6c49a'; g.lineWidth = 2; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 16) % 2 ? 0 : 16; x < w; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } } });
  const tilt = new THREE.Group(); scene.add(tilt); tilt.visible = false;
  const body = new THREE.Group(); body.position.set(-A, 0, 0); body.rotation.y = Math.PI / 4; tilt.add(body);
  const WINM = new THREE.MeshStandardMaterial({ color: 0x2b3a4a, emissive: 0xffd27a, emissiveIntensity: 0 });
  { const bm = new THREE.MeshStandardMaterial({ map: towerTex, roughness: 0.8 }); const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, W), bm); m.position.y = H / 2; m.castShadow = true; m.receiveShadow = true; body.add(m);
    kit.box(body, [W + 0.4, 0.5, W + 0.4], 0xc8322a, [0, H, 0]); const roof = new THREE.Mesh(new THREE.ConeGeometry(W * 0.78, 3.2, 4), kit.mat(0xc8322a)); roof.rotation.y = Math.PI / 4; roof.position.y = H + 0.5 + 1.6; roof.castShadow = true; body.add(roof);
    for (const [fx, fz, ry] of [[0, 1, 0], [1, 0, Math.PI / 2], [0, -1, Math.PI], [-1, 0, -Math.PI / 2]]) for (const y of [2.2, 5.4, 8.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.6, 0.12), WINM); w.position.set(fx * (W / 2 + 0.03), y, fz * (W / 2 + 0.03)); w.rotation.y = ry; body.add(w); } }
  // clock on the face that looks towards +x+z
  const clock = new THREE.Group(); clock.position.set(0, H - 2.0, W / 2 + 0.08); body.add(clock);
  { const f = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), kit.mat(0xffffff)); clock.add(f); const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.14, 8, 32), kit.mat(0x333333)); clock.add(rim); for (let k = 0; k < 12; k++) { const tk = kit.box(clock, [0.12, 0.3, 0.05], 0x333333, [Math.sin(k * 0.5236) * 1.2, Math.cos(k * 0.5236) * 1.2, 0.02], { center: true }); tk.rotation.z = -k * 0.5236; } }
  const hourH = new THREE.Group(), minH = new THREE.Group(); hourH.position.z = 0.06; minH.position.z = 0.09; clock.add(hourH, minH); kit.box(hourH, [0.16, 0.75, 0.04], 0x222222, [0, 0.32, 0], { center: true }); kit.box(minH, [0.1, 1.15, 0.04], 0x222222, [0, 0.52, 0], { center: true });
  const TOPL = V3(-A, H + 3.6, 0); // apex (tilt-local)
  // straight 'normal' clock tower for S1-S3 is the same tower, unleaned
  // protractor (S4)
  const prot = new THREE.Group(); scene.add(prot); prot.visible = false;
  const arc = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.14, 6, 40, 53 * Math.PI / 180), new THREE.MeshBasicMaterial({ color: 0xffd23a })); prot.add(arc);
  prot.rotation.y = Math.PI; prot.position.set(0, 0.15, 3.2);
  // ghost Pisa (S5)
  const pisa = new THREE.Group(); pisa.position.set(-16, 0, 0); scene.add(pisa); pisa.visible = false;
  { const pm = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 }); for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 1.9, 20), pm); c.position.y = 1 + k * 2.0; pisa.add(c); const r = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.15, 6, 24), pm); r.rotation.x = Math.PI / 2; r.position.y = 2 + k * 2.0; pisa.add(r); } const top = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.8, 16), pm); top.position.y = 17; pisa.add(top); pisa.rotation.z = 4 * Math.PI / 180; }

  // ---------------- tilted house ----------------
  const TH = new THREE.Group(); TH.position.set(-24, 0, 2); scene.add(TH);
  const thIn = new THREE.Group(); thIn.rotation.z = 15 * Math.PI / 180; thIn.position.y = 1.6; TH.add(thIn);
  kit.box(TH, [10, 1.8, 7], 0x8a7a5a, [0, 0, 0]);
  const thFront = []; { const wc = 0xf0d8b0; kit.box(thIn, [9, 0.3, 6], 0xa87a4a, [0, 0, 0]); kit.box(thIn, [9, 5, 0.3], wc, [0, 0, -3]); kit.box(thIn, [0.3, 5, 6], wc, [-4.5, 0, 0]); kit.box(thIn, [0.3, 5, 6], wc, [4.5, 0, 0]); kit.box(thIn, [9.6, 0.4, 6.6], 0x6a4a3a, [0, 5, 0]);
    const r = new THREE.Mesh(new THREE.ConeGeometry(6.2, 2.8, 4), kit.mat(0x6a4a3a)); r.rotation.y = Math.PI / 4; r.scale.z = 0.72; r.position.y = 6.6; thIn.add(r);
    const fw = new THREE.Mesh(new THREE.BoxGeometry(9, 5, 0.3), new THREE.MeshStandardMaterial({ color: wc, transparent: true, opacity: 1 })); fw.position.set(0, 2.5, 3); thIn.add(fw); thFront.push(fw); kit.box(fw, [1.4, 2.4, 0.1], 0x6b4a2e, [-2.4, -2.5, 0.16]); kit.box(fw, [1.6, 1.2, 0.1], 0x2b3a4a, [2, -0.6, 0.16], { center: true });
    // inside: picture, table, shelf, water channel - all square to the tilted floor
    kit.box(thIn, [2.0, 1.4, 0.1], 0xe8455a, [-1.5, 2.6, -2.8]); kit.box(thIn, [1.6, 1.2, 0.1], 0x3fa7d6, [2.0, 2.8, -2.8]);
    kit.box(thIn, [2.2, 0.15, 1.2], 0x8a5a3a, [0, 1.0, -1.2]); for (const [x, z] of [[-1, -0.7], [1, -0.7], [-1, -1.7], [1, -1.7]]) kit.box(thIn, [0.12, 1.0, 0.12], 0x8a5a3a, [x, 0, z - 0]);
    kit.box(thIn, [8, 0.25, 0.6], 0x7aa0c0, [0, 0.16, 1.6]); }
  const water = []; for (let n = 0; n < 10; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), new THREE.MeshStandardMaterial({ color: 0x4fb0ff, emissive: 0x1a5a9a, emissiveIntensity: 0.5 })); m.visible = false; thIn.add(m); water.push(m); }
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.35, 14, 10), kit.mat(0xf2c33a)); ball.visible = false; thIn.add(ball);
  const guests = []; for (let n = 0; n < 3; n++) { const p = kit.person(TH, [-2 + n * 2, 1.6 + 0.3 + Math.tan(15 * Math.PI / 180) * (-2 + n * 2), 0.6], 0.9); p.visible = false; p.userData.x = -2 + n * 2; guests.push(p); }

  // ---------------- maze (S12+) ----------------
  const maze = new THREE.Group(); maze.position.set(14, 0, -10); scene.add(maze); maze.visible = false;
  const NC = 10, CS = 2.6; const mazeWalls = [];
  { const vis = Array.from({ length: NC }, () => Array(NC).fill(false)), wallsH = Array.from({ length: NC + 1 }, () => Array(NC).fill(true)), wallsV = Array.from({ length: NC }, () => Array(NC + 1).fill(true));
    const stack = [[0, 0]]; vis[0][0] = true; while (stack.length) { const [i, j] = stack[stack.length - 1]; const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => [i + di, j + dj, di, dj]).filter(([a, b]) => a >= 0 && b >= 0 && a < NC && b < NC && !vis[a][b]); if (!nb.length) { stack.pop(); continue; } const [a, b, di, dj] = nb[Math.floor(rnd() * nb.length)]; if (di) wallsV[j][Math.max(i, a)] = false; else wallsH[Math.max(j, b)][i] = false; vis[a][b] = true; stack.push([a, b]); }
    wallsH[NC][0] = false; wallsH[0][NC - 1] = false;
    const wm = kit.mat(0xb8864e), add = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.2, d), wm); m.geometry.translate(0, 1.1, 0); m.position.set(x, 0, z); m.castShadow = true; maze.add(m); mazeWalls.push(m); m.userData.d = Math.hypot(x - NC * CS / 2, z - NC * CS / 2); };
    for (let j = 0; j <= NC; j++) for (let i = 0; i < NC; i++) if (wallsH[j][i]) add(i * CS + CS / 2, j * CS, CS + 0.3, 0.3);
    for (let j = 0; j < NC; j++) for (let i = 0; i <= NC; i++) if (wallsV[j][i]) add(i * CS, j * CS + CS / 2, 0.3, CS + 0.3); }

  // ---------------- people, labels, Gus ----------------
  const walkers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 1.0); p.visible = false; p.userData.n = n; walkers.push(p); }
  const duckers = []; for (let n = 0; n < 4; n++) { const p = kit.person(scene, [3 + n * 1.6, 0, 7 + (n % 2)], 1.0); p.visible = false; duckers.push(p); }
  const yawnB = B('zzz', [-3, 3.2, 10], 0.9), helpB = B('Help!', [0, 0, 0], 1.0), wheeB = B('Wheee!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3);
  const sparks = []; for (let n = 0; n < 14; n++) sparks.push(L('✦', [0, 0, 0], 0.9, { color: '#fff6a0' }));
  const lbl = {
    nz: L('NEW ZEALAND', [0, 7.5, 10], 1.6, { color: '#ffd23a' }),
    straight: L('STRAIGHT', [-1.6, 20.5, 2], 2.0, { color: '#ffffff' }), boring: L('BORING', [-1.6, 18.2, 2], 1.6, { color: '#ffd23a' }),
    d53: L('53°', [-7.5, 5.5, 4.5], 2.6, { color: '#ffd23a' }), corner: L('ONE CORNER!', [2.6, 1.6, 4], 1.4, { color: '#ffffff' }),
    pisa: L('PISA ≈ 4°', [-16, 20.5, 0], 1.8, { color: '#ffffff' }), wanaka: L('WANAKA 53°', [7, 18.5, 0], 1.8, { color: '#ffd23a' }),
    uhoh: L('UH-OH…', [3, 17, 3], 2.0, { color: '#ff7a59' }), balanced: L('BALANCED', [3, 17.5, 3], 2.0, { color: '#7fe08a' }),
    back: L('BACKWARDS!', [8.5, 18.5, 4], 1.8, { color: '#ff7a59' }),
    d15: L('15°', [-24, 11, 5], 2.4, { color: '#ffd23a' }), uphill: L('UPHILL?!', [-24, 7.4, 6], 1.15, { color: '#7fd0ff' }), wobbly: L('WOBBLY!', [-24, 7.4, 6], 1.15, { color: '#ff7a59' }),
    y1973: L('1973', [27, 9.5, 3], 2.8), weeks: L('BUILT IN 6 WEEKS', [27, 6.8, 3], 1.6, { color: '#ffd23a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const title = L('PUZZLING WORLD', [0, 0, 0], 3.0), sub = L('Wanaka, New Zealand', [0, 0, 0], 1.8);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const GUS0 = V3(0.5, 5.6, -12.4), GOUT = V3(14, 2.25, 16);
  const MZ = (i, j) => V3(14 + i * CS + CS / 2, 0, -10 + j * CS + CS / 2);
  const gusMazePath = [MZ(0, 9), MZ(0, 8), MZ(1, 8), MZ(1, 7), MZ(2, 7), MZ(2, 6), MZ(1, 6), MZ(1, 5)];
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    // tower: appears straight in S1, tips in S4
    tilt.visible = t >= T0(1) + 0.3; if (tilt.visible) { const k = prog(t, T0(1) + 0.3, 0.8, ease.back); tilt.scale.set(1, Math.max(0.01, k), 1); }
    let lean = LEAN * prog(t, T0(4) + 0.4, 1.6, ease.inOut);
    if (t < T0(4) + 0.4) { lean = 0; }
    if (t >= T0(6) && t < T0(7)) lean += Math.sin(t * 6) * 0.04 * (1 - prog(t, T0(7) - 0.8, 0.8));
    // unleaned tower stands centred on its corner: slide so the corner stays put
    tilt.rotation.z = -lean;
    show(lbl.nz, t, 0.6, T0(1)); show(lbl.straight, t, T0(1) + 1.2, T0(2) + 1.0); show(lbl.boring, t, T0(3) + 1.6, T0(4));
    prot.visible = t >= T0(4) + 1.8 && t < T0(5); if (prot.visible) { pop(prot, t, T0(4) + 1.8); arc.geometry.dispose(); arc.geometry = new THREE.TorusGeometry(5.5, 0.28, 6, 40, Math.max(0.01, 53 * Math.PI / 180 * prog(t, T0(4) + 1.8, 0.8))); }
    show(lbl.d53, t, T0(4) + 2.2, T0(5)); show(lbl.corner, t, T0(4) + 3.0, T0(5));
    pisa.visible = t >= T0(5) + 0.4 && t < T0(6); if (pisa.visible) pop(pisa, t, T0(5) + 0.4, 0.6);
    show(lbl.pisa, t, T0(5) + 2.4, T0(6)); show(lbl.wanaka, t, T0(5) + 1.0, T0(6));
    show(lbl.uhoh, t, T0(6) + 0.6, T0(7)); show(lbl.balanced, t, T0(7) + 1.0, T0(8));
    duckers.forEach((p, n) => { p.visible = t >= T0(6) && t < T0(7) + 0.5; if (p.visible) { pop(p, t, T0(6) + n * 0.1); p.scale.y *= (t > T0(6) + 1.0 + n * 0.1) ? 0.6 + 0.1 * Math.sin(t * 8 + n) : 1; } });
    // clock: forwards normally, spins backwards in S8
    const back = t >= T0(8) ? -(prog(t, T0(8) + 0.4, D(8) - 0.4) * 50 + Math.max(0, t - T0(9)) * 0.6) : 0;
    minH.rotation.z = -(t * 0.05) - back * 6.283 * -1 * -1; minH.rotation.z = -t * 0.05 + (t >= T0(8) ? -back * 2.0 : 0); hourH.rotation.z = minH.rotation.z / 12 - 1.2;
    show(lbl.back, t, T0(8) + 1.4, T0(9));
    // walkers (S3) ignore the straight tower
    walkers.forEach(p => { const n = p.userData.n; p.visible = t >= T0(3) && t < T0(4) + 0.6; if (p.visible) { pop(p, t, T0(3) + n * 0.1); p.position.set(-14 + ((t - T0(3)) * 2.2 + n * 3.2) % 28, 0, 9 + (n % 2) * 1.3); p.rotation.y = Math.PI / 2; } });
    show(yawnB, t, T0(3) + 1.4, T0(4));
    // tilted house (S9-S11): front wall fades for the cutaway
    const cut = t >= T0(9) + 1.0 && t < T0(12) ? 1 - prog(t, T0(12) - 0.6, 0.6) : 0;
    thFront.forEach(m => { m.material.opacity = 1 - 0.9 * Math.min(1, cut * 2); m.material.depthWrite = cut < 0.05; m.children.forEach(c => c.visible = cut < 0.05); });
    show(lbl.d15, t, T0(9) + 0.8, T0(10)); show(lbl.uphill, t, T0(10) + 1.8, T0(11)); show(lbl.wobbly, t, T0(11) + 0.8, T0(12));
    // ball and water travel towards the house's "uphill" end (which is really downhill)
    ball.visible = t >= T0(10) && t < T0(12); if (ball.visible) { const u = ((t - T0(10)) * 0.35) % 1; ball.position.set(3.5 - u * 7, 0.5, 0.2); ball.rotation.z = u * 20; }
    water.forEach((m, n) => { m.visible = t >= T0(10) + 0.5 && t < T0(12); if (m.visible) { const u = ((t - T0(10)) * 0.5 + n / 10) % 1; m.position.set(3.8 - u * 7.6, 0.38, 1.6); } });
    guests.forEach((p, n) => { p.visible = t >= T0(10) && t < T0(12); if (p.visible) { pop(p, t, T0(10) + n * 0.15); p.rotation.z = t >= T0(11) ? Math.sin(t * 4 + n) * 0.28 : 0.12; p.position.x = p.userData.x + (t >= T0(11) ? Math.sin(t * 2 + n) * 0.6 : 0); p.position.y = 1.9 + Math.tan(15 * Math.PI / 180) * p.position.x; } });
    // maze rises in S12
    maze.visible = t >= T0(12); if (maze.visible) mazeWalls.forEach(m => { const k = prog(t, T0(12) + 0.3 + m.userData.d * 0.07, 0.6, ease.back); m.scale.set(1, Math.max(0.01, k), 1); });
    show(lbl.y1973, t, T0(12) + 0.4, T0(13)); show(lbl.weeks, t, T0(12) + 1.6, T0(13));
    sparks.forEach((s, n) => { s.visible = t >= T0(15) + 0.5 && t < T0(16); if (s.visible) { const a = n * 0.45 + t * 0.7, r = 6 + (n % 3) * 1.5; s.position.set(2 + Math.cos(a) * r, 3 + (n % 5) * 3 + Math.sin(t * 3 + n) * 0.4, Math.sin(a) * r); } });
    WINM.emissiveIntensity = prog(t, T0(15), 1.4) * 0.9;
    // Gus
    gus.visible = false; helpB.visible = false; wheeB.visible = false; nextB.visible = false; gus.rotation.z = 0;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(GUS0); gus.rotation.set(0, 0.2 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(13) && t < T0(15)) { gus.visible = true; tilt.updateMatrixWorld();
      const apex = tilt.localToWorld(TOPL.clone()).add(V3(0, 0.3, 0));
      const t1 = T0(13) + 0.2, t2 = T0(14) + 0.3, t3 = T0(14) + 2.2;
      if (t < t2) { const k = prog(t, t1, t2 - t1, ease.inOut); gus.position.copy(GUS0).lerp(apex, k); gus.position.y += Math.sin(k * Math.PI) * 6; gus.rotation.set(0, Math.atan2(apex.x - GUS0.x, apex.z - GUS0.z), 0); gus.userData.flap(t, k < 0.99); }
      else if (t < t3) { const k = prog(t, t2, t3 - t2, ease.in); const y = lerp(H + 0.6, -1.5, k); const p = tilt.localToWorld(V3(-2 * A - 0.25 + (y < 0 ? 0 : 0), Math.max(0, y), 0)); if (y < 0) p.y = Math.max(0, p.y + y * 2); gus.position.copy(p).add(V3(0, 0.35, 1.2)); gus.rotation.set(0, Math.PI / 2, -0.7); gus.userData.flap(t, false); wheeB.position.copy(gus.position).add(V3(0.4, 2.0, 0.4)); show(wheeB, t, t2 + 0.2, t3); }
      else { const u = prog(t, t3, T0(15) - t3), seg = u * (gusMazePath.length - 1), i = Math.min(gusMazePath.length - 2, Math.floor(seg)), f = seg - i;
        const fromP = t < t3 + 0.6 ? tilt.localToWorld(V3(-2 * A, 0, 0)) : null; gus.position.copy(gusMazePath[i]).lerp(gusMazePath[i + 1], f); if (fromP) gus.position.lerp(fromP, 1 - prog(t, t3, 0.6)); gus.position.y = 2.35 + Math.abs(Math.sin(t * 7)) * 0.5; const d = gusMazePath[i + 1].clone().sub(gusMazePath[i]); gus.rotation.set(0, Math.atan2(d.x, d.z), 0); gus.userData.flap(t, false); helpB.position.copy(gus.position).add(V3(0.3, 1.9, 0.3)); show(helpB, t, t3 + 1.0, T0(15)); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(GOUT).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9); }
    setGolden(prog(t, T0(15) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const TC = [3, 0, 0];
  dir.add({ t0: 0, orbit: { center: [GUS0.x, GUS0.y + 0.4, GUS0.z], radius: 3.5, radius2: 14, height: 0.8, height2: 3.0, a0: -0.9, a1: 0.9, lookY: 0.4 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [-3, 0, 0], radius: 30, radius2: 22, height: 6, height2: 8, a0: 1.25, a1: -0.95, lookY: 8 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [-3, 6, 30], look: [-3, 8, 0] }, to: { pos: [-3, 6, 21], look: [-3, 8, 0] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [14, 3, 22], look: [-3, 5, 4] }, to: { pos: [-14, 4, 22], look: [-3, 6, 4] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: TC, radius: 30, radius2: 24, height: 5, height2: 6, a0: -0.63, a1: 0.48, lookY: 6 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [-5, 0, 0], radius: 40, radius2: 34, height: 8, height2: 10, a0: 0.57, a1: -0.47, lookY: 9 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [16, 1.5, 15], look: [4, 7, 0] }, to: { pos: [11, 1.2, 12], look: [4, 9, 0] }, push: 0 })
    .add({ t0: T0(7), orbit: { center: TC, radius: 28, radius2: 22, height: 8, height2: 6, a0: 1.12, a1: -0.83, lookY: 6 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [6.0, 10.5, 1.65], radius: 12, radius2: 7, height: 1.5, height2: 0.5, a0: -0.34, a1: 1.74, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [-24, 3, 2], radius: 24, radius2: 17, height: 5, height2: 4, a0: 1.21, a1: -0.61, lookY: 1.5 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [-24, 3.5, 1], radius: 13, radius2: 9.5, height: 2.5, height2: 1.5, a0: 0.62, a1: -0.62, lookY: 0 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-24, 3.5, 1], radius: 13, radius2: 10, height: 2, height2: 1.5, a0: -0.65, a1: 0.65, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [27, 0, 3], radius: 26, radius2: 20, height: 18, height2: 13, a0: -0.81, a1: 1.01, lookY: 1 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [16, 8, 26], look: [0, 8, -4] }, to: { pos: [12, 11, 22], look: [4, 11, 0] }, push: 0 })
    .add({ t0: T0(14), from: { pos: [-6, 9, 22], look: [2, 9, 0] }, to: { pos: [8, 9, 24], look: [15, 2, -2] }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, -2], radius: 40, radius2: 32, height: 9, height2: 13, a0: -1.28, a1: 1.18, lookY: 6 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, -2], radius: 46, radius2: 40, height: 9, height2: 11, a0: -0.39, a1: 0.39, lookY: 8 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [GOUT.x, GOUT.y, GOUT.z], radius: 7, radius2: 4.5, height: 1.8, height2: 1.2, a0: -0.6, a1: 1.8, lookY: 0.4 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); if (t >= T0(11) && t < T0(12)) camera.rotateZ(Math.sin((t - T0(11)) * 2.2) * 0.14 * Math.min(1, (t - T0(11)) * 2, (T0(12) - t) * 2));
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  dir.punch([T0(2), T0(4) + 2.0, T0(5) + 1.0, T0(6) + 0.6, T0(8) + 1.4, T0(10) + 1.8, T0(12) + 0.4, T0(14) + 0.3].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 0.3, T0(1) + 1.2, T0(3) + 1.4, T0(3) + 1.6, T0(4) + 1.8, T0(4) + 2.2, T0(4) + 3.0, T0(5) + 0.4, T0(5) + 1.0, T0(5) + 2.4, T0(6) + 0.6, T0(7) + 1.0, T0(8) + 1.4, T0(9) + 0.8, T0(10) + 1.8, T0(11) + 0.8, T0(12) + 0.4, T0(12) + 1.6, T0(14) + 0.5, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.0, type: 'thud' }, { t: T0(12) + 0.8, type: 'thud' }, { t: T0(15) + 0.5, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
