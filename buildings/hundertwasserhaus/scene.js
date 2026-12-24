// Hundertwasserhaus, Vienna — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const R = rng(77);
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 500 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- street ----------------
  const W = 54, DP = 16, H = 30, FL = H / 9, FZ = DP / 2;
  kit.plane(scene, [3000, 3000], 0xcfc8b8, [0, -0.02, 0]);
  kit.plane(scene, [3000, 14], 0x3b4046, [0, 0.0, 52]);
  for (let x = -1500; x < 1500; x += 10) kit.box(scene, [4.5, 0.02, 0.3], 0xffffff, [x, 0.01, 52]);
  kit.city(scene, [-300, -300, 300, -30], { seed: 71, minH: 14, maxH: 34, cell: 26, fill: 0.85 });
  kit.city(scene, [-300, -30, -48, 40], { seed: 72, minH: 14, maxH: 34, cell: 26, fill: 0.85 });
  kit.city(scene, [48, -30, 300, 40], { seed: 73, minH: 14, maxH: 34, cell: 26, fill: 0.85 });
  kit.city(scene, [-300, 66, 300, 300], { seed: 74, minH: 14, maxH: 34, cell: 26, fill: 0.85 });
  const cars = []; for (let n = 0; n < 8; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData.n = n; cars.push(c); }
  on(t => cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1; c.position.set(d * (-130 + ((n * 37 + t * 10) % 260)), 0, 52 + (d > 0 ? 3 : -3)); }));

  // ---------------- the building ----------------
  const bld = new THREE.Group(); scene.add(bld); bld.visible = false;
  const shellM = kit.mat(0xd9d5cc, { unique: true });
  kit.box(bld, [W, H, DP], 0, [0, 0, 0], { material: shellM });
  kit.box(bld, [40, 6, 10], 0, [0, H, -3], { material: shellM });
  const towers = [-1, 1].map(sx => { const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 40, 24), shellM); m.position.set(sx * 29, 20, 2); m.castShadow = true; bld.add(m); return m; });
  // patches of colour on the front
  const PAL = [0xd9473a, 0xf2c230, 0x2f6fb3, 0xf4f1ea, 0x3d9b5a, 0xe98bb0, 0xc07a3a, 0x6c4fa0, 0xf08a2b];
  const patches = [];
  for (let r = 0; r < 9; r++) { let x = -W / 2; while (x < W / 2 - 0.1) { const w = Math.min(W / 2 - x, 4 + R() * 6); const m = kit.box(bld, [w, FL, 0.3], 0xb9b6ae, [x + w / 2, r * FL, FZ + 0.15], { unique: true });
      m.userData = { c: new THREE.Color(PAL[Math.floor(R() * PAL.length)]), g: new THREE.Color(0xb9b6ae), d: (x + W / 2) / W * 0.6 + r * 0.12 + R() * 0.3 }; patches.push(m); x += w; } }
  const towerColM = towers.map(m => { m.material = kit.mat(0xd9d5cc, { unique: true }); return m.material; });
  // windows
  const wins = [];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 12; c++) { const g = new THREE.Group(); const bx = -W / 2 + 2.25 + c * 4.5, by = r * FL + FL / 2; g.position.set(bx, by, FZ + 0.35); bld.add(g);
    const fr = kit.box(g, [2.2, 2.2, 0.3], 0x8a8780, [0, 0, 0], { center: true, unique: true }); const gl = kit.box(g, [1.6, 1.6, 0.3], 0x2a3a4a, [0, 0, 0.12], { center: true });
    const sz = 0.55 + R() * 0.9, asp = 0.6 + R() * 0.9;
    g.userData = { bx, by, fr, n: r * 12 + c, sx: sz * asp, sy: sz / asp, ox: (R() - 0.5) * 1.6, oy: (R() - 0.5) * 0.8, rz: R() < 0.2 ? (R() - 0.5) * 0.5 : 0, fc: new THREE.Color(PAL[Math.floor(R() * PAL.length)]) }; wins.push(g); }
  // terraces, soil, trees
  const soil = [kit.box(bld, [W - 2, 0.8, 6], 0x6b4a2e, [0, H, 5]), kit.box(bld, [38, 0.8, 9], 0x6b4a2e, [0, H + 6, -3.5])];
  soil.forEach(s => s.visible = false);
  const roofTrees = [];
  const addTree = (x, y, z, s, d) => { const g = new THREE.Group(); g.position.set(x, y, z); bld.add(g); kit.tree(g, [0, 0, 0], s); g.userData.d = d; g.visible = false; roofTrees.push(g); return g; };
  for (let k = 0; k < 15; k++) addTree(-24 + k * 3.4 + R() * 0.8, H + 0.8, 4 + R() * 2.5, 0.9 + R() * 0.6, 0.1 + k * 0.08);
  for (let k = 0; k < 20; k++) addTree(-17 + (k % 10) * 3.8 + R(), H + 6.8, -6 + Math.floor(k / 10) * 4.5, 1.0 + R() * 0.7, 1.2 + k * 0.06);
  const ledges = [];
  for (let k = 0; k < 14; k++) { const w = wins[Math.floor(R() * 96) + 12]; const x = w.userData.bx, y = w.userData.by - FL / 2 + 0.1;
    const l = kit.box(bld, [3.4, 0.35, 1.8], 0xa8a39a, [x, y, FZ + 0.9]); l.visible = false; ledges.push(l); addTree(x, y + 0.35, FZ + 1.1, 0.6 + R() * 0.3, 2.4 + k * 0.08); }
  const tenants = [3, 27, 50, 77].map((i, k) => { const w = wins[i]; const g = new THREE.Group(); g.position.set(w.userData.bx, w.userData.by - 0.4, FZ + 0.4); g.rotation.x = Math.PI / 2 - 0.35; bld.add(g); kit.tree(g, [0, 0, 0], 1.0); g.visible = false; g.userData.d = k * 0.5; return g; });
  // domes
  const domePts = [[0, 0], [3.6, 0], [4.8, 1.6], [5.0, 3.2], [4.2, 5.2], [2.4, 7.2], [0.9, 8.8], [0.3, 10.4], [0, 11.4]].map(([r, y]) => new THREE.Vector2(r, y));
  const domeM = new THREE.MeshStandardMaterial({ color: 0xe2b443, metalness: 0.75, roughness: 0.28, emissive: 0x3a2a00 });
  const domes = towers.map(tw => { const m = new THREE.Mesh(new THREE.LatheGeometry(domePts, 28), domeM); m.position.set(tw.position.x, 40, tw.position.z); m.castShadow = true; bld.add(m); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 10), domeM); ball.position.y = 11.8; m.add(ball); return m; });

  // ---------------- flashback plot: grass ----------------
  const grass = kit.box(scene, [60, 0.2, 22], 0x7fb05a, [0, 0, 0], { unique: true }); grass.visible = false;
  const plotTrees = []; for (let k = 0; k < 9; k++) { const g = new THREE.Group(); g.position.set(-24 + k * 6, 0.2, (k % 2 ? -4 : 4)); kit.tree(g, [0, 0, 0], 2.0); g.visible = false; scene.add(g); plotTrees.push(g); }
  const noGrass = L('BYE BYE, GRASS', [0, 38, 10], 5, { color: '#ffb3a6' });
  const lbl250 = L('≈ 250 TREES & BUSHES', [0, 48, 6], 5), tenantLbl = L('TREE TENANTS', [0, 34, 14], 5, { color: '#b6ff7a' });

  // ---------------- S0 ruler + paint ----------------
  const ruler = new THREE.Group(); ruler.position.set(-1, 3.2, 30); scene.add(ruler);
  const halves = [-1, 1].map(sx => { const g = new THREE.Group(); ruler.add(g); kit.box(g, [5, 0.4, 1.2], 0xf2c230, [sx * 2.5, 0, 0], { center: true }); for (let k = 0; k < 9; k++) kit.box(g, [0.08, 0.42, k % 2 ? 0.4 : 0.7], 0x3a2a10, [sx * (0.4 + k * 0.55), 0.01, -0.3], { center: true }); return g; });
  const splats = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), kit.mat(PAL[n % PAL.length], { unique: true })); m.visible = false; scene.add(m);
    m.userData = { v: V3((R() - 0.5) * 8, 3 + R() * 4, (R() - 0.5) * 6), t0: 1.7 + R() * 0.8, land: null }; splats.push(m); }
  const brush = new THREE.Group(); scene.add(brush); kit.rod(brush, [0, 0, 0], [0, 2.4, 0], 0.09, 0x8b5a2b); const tip = kit.box(brush, [0.32, 0.6, 0.32], 0xd9473a, [0, 2.3, 0]);

  // ---------------- floor demo (S9-S14) ----------------
  const RC = V3(0, 0, 36);
  const room = new THREE.Group(); room.position.copy(RC); scene.add(room); room.visible = false;
  kit.box(room, [18, 0.4, 10], 0x8a7a66, [0, 0, 0]);
  const floorGeo = new THREE.PlaneGeometry(18, 10, 48, 16); floorGeo.rotateX(-Math.PI / 2);
  const floorBase = floorGeo.attributes.position.array.slice();
  const fC = document.createElement('canvas'); fC.width = 128; fC.height = 64; const fg = fC.getContext('2d'); fg.fillStyle = '#c58f5a'; fg.fillRect(0, 0, 128, 64); fg.fillStyle = '#a8743f'; for (let k = 0; k < 8; k++) fg.fillRect(0, k * 8, 128, 1);
  const fT = new THREE.CanvasTexture(fC); fT.colorSpace = THREE.SRGBColorSpace; fT.wrapS = fT.wrapT = THREE.RepeatWrapping; fT.repeat.set(3, 2);
  const floor = new THREE.Mesh(floorGeo, new THREE.MeshStandardMaterial({ map: fT, roughness: 0.7, side: THREE.DoubleSide })); floor.position.y = 1.0; floor.receiveShadow = true; room.add(floor);
  kit.box(room, [18, 6, 0.4], 0xe98bb0, [0, 0, -5.2]); kit.box(room, [0.4, 6, 10.4], 0xf2c230, [-9.2, 0, 0]);
  const terr = kit.box(room, [6, 0.6, 10], 0x6b4a2e, [12, 0.3, 0]); const roomTree = new THREE.Group(); roomTree.position.set(12, 0.9, 0); room.add(roomTree); kit.tree(roomTree, [0, 0, 0], 2.6);
  const xFlat = L('✕', [0, 6, 36], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const waveAmp = t => (t < T0(10) ? 0 : prog(t, T0(10) + 0.2, 1.2, ease.inOut)) * (t >= T0(15) ? 0 : 1);
  const floorY = (x, z, t) => 1.0 + 0.8 * waveAmp(t) * Math.sin(x * 0.7 + t * 1.2) * Math.cos(z * 0.35);

  // Gus etc
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const whoaB = B('Whoa…', [0, 0, 0], 1.6), helpB = B('I meant to do that.', [0, 0, 0], 1.6), nextB = B('Next?', [0, 0, 0], 2.2);
  const crowd = []; for (let n = 0; n < 40; n++) { const p = kit.person(scene, [-24 + (n % 13) * 4 + R(), 0, 16 + Math.floor(n / 13) * 4 + R() * 2], 1.2); p.rotation.y = Math.PI; p.visible = false; crowd.push(p); }
  const lbl1985 = L('1985', [0, 44, 14], 10);
  const title = L('HUNDERTWASSERHAUS', [0, 0, 0], 3.0), sub = L('Vienna · 1985', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const domeTop = V3(29, 40 + 12.6, 2);
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(-80, 160, 140);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // S0 ruler + paint
    ruler.visible = t < T0(1);
    const snap = prog(t, 1.4, 0.5, ease.out);
    halves.forEach((g, n) => { const sx = n ? 1 : -1; g.rotation.z = -sx * snap * 0.9 + (t > 1.4 ? -sx * (t - 1.4) * 2 : 0); g.position.set(sx * snap * 3 * (1 + (t - 1.4) * 0.6 * (t > 1.4)), -(Math.max(0, t - 1.6) ** 2) * 4, 0); });
    brush.visible = t < T0(1); brush.position.set(3.4, 0, 31.5); brush.rotation.z = 0.5 + Math.sin(t * 8) * 0.4 * (t > 1.6 && t < 3.6);
    splats.forEach(m => { const u = t - m.userData.t0; m.visible = u > 0 && t < T0(1); if (!m.visible) return;
      const p0 = V3(3.4 + 0.8, 2.6, 31.5), y = p0.y + m.userData.v.y * u - 9 * u * u;
      if (y > 0.05) { m.position.set(p0.x + m.userData.v.x * u, y, p0.z + m.userData.v.z * u); m.scale.set(1, 1, 1); } else { m.position.y = 0.05; m.scale.set(1.8, 0.12, 1.8); } });
    // building
    const rise = t < T0(1) ? 0 : prog(t, T0(1) + 0.2, 1.4, ease.out);
    const fb = t >= T0(6) && t < T0(7) ? (t < T0(6) + 1.6 ? prog(t, T0(6) + 0.2, 0.9, ease.in) : 1 - prog(t, T0(6) + 2.0, 0.9, ease.out)) : 0;
    bld.visible = rise > 0.01; bld.scale.set(1, Math.max(0.01, rise * (1 - fb)), 1);
    grass.visible = fb > 0.02 || (t >= T0(6) && t < T0(6) + 2.6); plotTrees.forEach((g, k) => { g.visible = grass.visible && fb > 0.3; g.scale.setScalar(Math.max(0.01, clamp((fb - 0.3) / 0.7, 0, 1))); });
    show(noGrass, t, T0(6) + 2.9, T0(7));
    // S3 wobble, S4 windows, S5 colour
    const wob = t >= T0(3) && t < T0(4) + 0.5 ? prog(t, T0(3) + 0.4, 1.2) : 0;
    wins.forEach(g => { const u = g.userData, k = t < T0(4) ? 0 : prog(t, T0(4) + 0.3 + (u.n % 24) * 0.05 + Math.floor(u.n / 12) * 0.08, 0.6, ease.back);
      g.position.set(u.bx + u.ox * k + Math.sin(t * 22 + u.n) * 0.25 * wob, u.by + u.oy * k + Math.cos(t * 19 + u.n) * 0.2 * wob, FZ + 0.35);
      g.scale.set(lerp(1, u.sx, k), lerp(1, u.sy, k), 1); g.rotation.z = u.rz * k + Math.sin(t * 15 + u.n) * 0.12 * wob;
      u.fr.material.color.setHex(0x8a8780).lerp(u.fc, k); });
    patches.forEach(m => { const k = t < T0(5) ? 0 : prog(t, T0(5) + 0.2 + m.userData.d, 0.4); m.material.color.copy(m.userData.g).lerp(m.userData.c, k); });
    const tk = t < T0(5) ? 0 : prog(t, T0(5) + 1.4, 0.6); towerColM[0].color.setHex(0xd9d5cc).lerp(new THREE.Color(0x2f6fb3), tk); towerColM[1].color.setHex(0xd9d5cc).lerp(new THREE.Color(0xd9473a), tk);
    // S7 soil + trees, S8 tenants
    soil.forEach(s => s.visible = t >= T0(7) + 0.1); ledges.forEach(l => l.visible = t >= T0(7) + 2.3);
    roofTrees.forEach(g => { const k = t < T0(7) ? 0 : prog(t, T0(7) + 0.3 + g.userData.d, 0.5, ease.back); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
    show(lbl250, t, T0(7) + 2.0, T0(8));
    tenants.forEach(g => { const k = t < T0(8) ? 0 : prog(t, T0(8) + 0.3 + g.userData.d, 0.7, ease.back); g.visible = k > 0.01; g.scale.setScalar(Math.max(0.01, k)); });
    show(tenantLbl, t, T0(8) + 1.6, T0(9));
    // domes S12
    domes.forEach((m, n) => { const k = t < T0(12) ? 0 : prog(t, T0(12) + 0.4 + n * 0.5, 0.6, ease.back); m.visible = k > 0.01; m.scale.setScalar(Math.max(0.01, k)); m.rotation.y = t * 0.3; });
    // floor demo
    room.visible = t >= T0(9) && t < T0(15);
    if (room.visible) { const a = floorGeo.attributes.position; for (let i = 0; i < a.count; i++) { const x = floorBase[i * 3], z = floorBase[i * 3 + 2]; a.array[i * 3 + 1] = floorY(x, z, t) - 1.0; } a.needsUpdate = true; floorGeo.computeVertexNormals(); }
    show(xFlat, t, T0(9) + 1.2, T0(10));
    // Gus
    gus.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.set(4.6, 0, 31.2); gus.rotation.set(0, -2.2, 0); gus.userData.flap(t, t > 1.4 && t < 1.9); gus.position.y = t > 1.4 && t < 1.9 ? Math.sin((t - 1.4) / 0.5 * Math.PI) * 0.8 : 0; }
    else if (t >= T0(13) && t < T0(15)) { gus.visible = true;
      if (t < T0(14)) { const k = prog(t, T0(13), D(13)), x = lerp(-7, 4, k), z = 0.5; gus.position.set(RC.x + x, floorY(x, z, t), RC.z + z); gus.rotation.set(Math.sin(t * 7) * 0.25, 0, Math.sin(t * 5.5) * 0.35); gus.userData.flap(t, Math.sin(t * 3) > 0.6); }
      else { const u = t - T0(14), rollK = prog(u, 0, 1.3, ease.in), fly = prog(u, 1.3, 1.0, ease.out);
        const x = lerp(4, 8.6, rollK), y0 = floorY(x, 0.5, t);
        if (fly <= 0) { gus.position.set(RC.x + x, y0 + 0.4, RC.z + 0.5); gus.rotation.set(0, 0, -rollK * 9); }
        else { gus.position.set(RC.x + lerp(8.6, 12, fly), lerp(y0 + 0.4, 4.6, fly) + Math.sin(fly * Math.PI) * 2.2, RC.z + 0.5); gus.rotation.set(0, 0, -rollK * 9 - fly * 3.6); }
        gus.userData.flap(t, fly > 0 && fly < 1); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(domeTop).add(V3(lerp(-10, 0, k), lerp(6, 0, k), lerp(8, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
    whoaB.position.copy(gus.position).add(V3(0.4, 2.8, 0.4)); show(whoaB, t, T0(13) + 1.0, T0(14));
    helpB.position.set(RC.x + 12.6, 8.2, RC.z + 0.8); show(helpB, t, T0(14) + 2.4, T0(15));
    nextB.position.copy(gus.position).add(V3(0.4, 3.0, 0.4)); show(nextB, t, T0(17) + 0.6, 1e9);
    // finale
    crowd.forEach((p, n) => { p.visible = t >= T0(15) && t < T0(16) + 0.5; if (p.visible) p.position.y = Math.abs(Math.sin(t * 4 + n)) * 0.15; });
    show(lbl1985, t, T0(15) + 0.8, T0(16));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [1.5, 0, 30.5], radius: 7, radius2: 12, height: 2.6, height2: 6, a0: 1.3, a1: -1.4, lookY: 2.2 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 82, radius2: 52, height: 10, height2: 22, a0: 0.8, a1: -0.4, lookY: 14 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [26, 10, 48], look: [0, 15, 8] }, to: { pos: [12, 14, 30], look: [0, 15, 8] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-22, 6, 28], look: [-5, 14, 8] }, to: { pos: [9, 10, 23], look: [3, 15, 8] }, push: 0, drift: 0.3 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 62, radius2: 38, height: 8, height2: 18, a0: -0.7, a1: 0.5, lookY: 15 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [32, 4, 30], look: [0, 14, 8] }, to: { pos: [-30, 20, 34], look: [0, 16, 8] }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 90, radius2: 68, height: 32, height2: 42, a0: 0.6, a1: -0.4, lookY: 8 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 76, radius2: 48, height: 42, height2: 54, a0: -0.8, a1: 0.4, lookY: 28 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-20, 18, 28], look: [-6, 16, 8] }, to: { pos: [12, 12, 23], look: [4, 14, 8] }, push: 0 })
    .add({ t0: T0(9), from: { pos: [16, 9, 56], look: [0, 1, 36] }, to: { pos: [7, 5, 46], look: [0, 1, 36] }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 36], radius: 20, radius2: 12, height: 7, height2: 4, a0: -0.7, a1: 0.7, lookY: 1 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [24, 22, 52], look: [0, 30, 0] }, to: { pos: [14, 40, 30], look: [0, 37, 0] }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 72, radius2: 48, height: 40, height2: 52, a0: 0.7, a1: -0.5, lookY: 38 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [-9, 3.2, 45], look: [-6, 1.6, 36] }, to: { pos: [5, 3.2, 45], look: [4, 1.6, 36] }, push: 0 })
    .add({ t0: T0(14), from: { pos: [3, 4, 47], look: [6, 2, 36] }, to: { pos: [20, 8, 55], look: [11, 4, 36] }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 88, radius2: 62, height: 10, height2: 26, a0: -0.6, a1: 0.4, lookY: 18 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 95, radius2: 78, height: 26, height2: 36, a0: 0.5, a1: -0.3, lookY: 20 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [domeTop.x, domeTop.y + 0.8, domeTop.z], radius: 12, radius2: 8, height: 3, height2: 2, a0: 0.0, a1: 2.4, lookY: 0.8 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([1.4, T0(2), T0(4) + 0.3, T0(5) + 0.2, T0(6) + 2.0, T0(7) + 2.0, T0(9) + 1.2, T0(12) + 0.4, T0(14) + 1.3, at(/^1985/), T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, 1.8, 2.2, T0(4) + 0.4, T0(4) + 1.0, T0(5) + 0.3, T0(5) + 0.8, T0(6) + 2.9, T0(7) + 2.0, T0(8) + 0.4, T0(8) + 1.6, T0(9) + 1.2, T0(12) + 0.4, T0(12) + 0.9, T0(13) + 1.0, T0(14) + 2.4, T0(15) + 0.8, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: 1.4, type: 'thud' }, { t: T0(6) + 2.9, type: 'thud' }, { t: T0(14) + 2.3, type: 'thud' }, { t: T0(15) + 0.8, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
