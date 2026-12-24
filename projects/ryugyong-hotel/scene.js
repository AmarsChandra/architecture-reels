// Ryugyong Hotel, Pyongyang — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.05; camera.far = Math.max(camera.far, 3000); camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -120, right: 120, top: 160, bottom: -40, near: 1, far: 600 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- city ----------------
  kit.plane(scene, [4000, 4000], 0x9aa18a, [0, -0.02, 0]);
  kit.plane(scene, [160, 160], 0xbdb7a8, [0, -0.01, 0]);
  for (let k = -80; k <= 80; k += 8) { kit.box(scene, [160, 0.03, 0.3], 0xa59f90, [0, 0.0, k]); kit.box(scene, [0.3, 0.03, 160], 0xa59f90, [k, 0.0, 0]); }
  kit.city(scene, [-700, -700, 700, -150], { seed: 41, minH: 15, maxH: 70, cell: 40, fill: 0.6 });
  kit.city(scene, [150, -150, 700, 700], { seed: 42, minH: 12, maxH: 60, cell: 40, fill: 0.55 });
  kit.city(scene, [-700, 150, 150, 700], { seed: 43, minH: 12, maxH: 55, cell: 40, fill: 0.55 });
  kit.city(scene, [-700, -150, -150, 150], { seed: 44, minH: 12, maxH: 55, cell: 40, fill: 0.55 });
  kit.plane(scene, [4000, 90], 0x5f8fb0, [0, 0.01, 260]);
  for (let n = 0; n < 30; n++) { const a = n * 0.21, r = 64 + (n % 3) * 5; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 2.4 + (n % 3) * 0.5); }
  const skyClouds = []; for (let n = 0; n < 34; n++) { const g = new THREE.Group(); for (let q = 0; q < 4; q++) { const m = new THREE.Mesh(new THREE.SphereGeometry(9 + q * 2, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x666666 })); m.position.set(q * 10 - 15, Math.sin(q * 2) * 3, (q % 2) * 6); m.scale.y = 0.55; g.add(m); } g.userData = { x: (rnd() - 0.5) * 900, y: 140 + rnd() * 120, z: (rnd() - 0.5) * 900, v: 10 + rnd() * 8 }; scene.add(g); skyClouds.push(g); }
  on(t => skyClouds.forEach(g => { const u = g.userData; g.position.set(((u.x + t * u.v) % 900 + 900) % 900 - 450, u.y, u.z); }));
  { const tg = new THREE.ConeGeometry(0.8, 2.2, 4), pg = new THREE.CircleGeometry(3, 6);
    const tm = [kit.mat(0x6f9a4a), kit.mat(0x8fae5a), kit.mat(0xd0a84a)], pm = [new THREE.MeshStandardMaterial({ color: 0xa9b38a }), new THREE.MeshStandardMaterial({ color: 0x8f9a72 }), new THREE.MeshStandardMaterial({ color: 0xc7c1ae })];
    for (let n = 0; n < 900; n++) { const a = rnd() * 6.283, r = 55 + rnd() * 110, x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > 34 && x < 46 && z > 112 && z < 128) continue;
      const m = new THREE.Mesh(tg, tm[n % 3]); m.position.set(x, 1.0, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x + 2, 0.02, z + 2); q.scale.setScalar(0.7 + rnd()); scene.add(q); } } }
  // lamp post for Gus
  kit.box(scene, [0.4, 6, 0.4], 0x333333, [40, 0, 120]); kit.box(scene, [2, 0.35, 0.6], 0x333333, [39.4, 6, 120]);

  // ---------------- plain block + rivals (S1-S3) ----------------
  const block = kit.box(scene, [30, 55, 20], 0xc8c4bb, [0, 0, 0], { unique: true }); block.visible = false;
  const rivals = []; for (const [x, z, h] of [[-60, -40, 50], [60, -30, 58], [-70, 30, 46], [66, 40, 52], [0, -75, 60]]) { const b = kit.box(scene, [22, h, 18], 0xb9b5ac, [x, 0, z], { unique: true }); b.visible = false; rivals.push(b); }
  const sameLbl = L('SAME OLD BLOCK', [0, 66, 12], 7, { color: '#ffffff' });

  // ---------------- the pyramid ----------------
  const H = 110, LB = 40, LT = 5, W = 17, NB = 24;
  const Lr = y => LB - (LB - LT) * y / H;
  const mkTex = (bg, win, lines) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 128, 128); g.fillStyle = win; for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 16 + 3, j * 32 + 10, 10, 14); g.fillStyle = lines; for (let j = 0; j < 4; j++) g.fillRect(0, j * 32, 128, 4); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.08, 0.06); return t; };
  const concM = new THREE.MeshStandardMaterial({ map: mkTex('#a9a59c', '#3e3b38', '#8b877e'), roughness: 0.9 });
  const glassTex = mkTex('#6f9fbf', '#9fd2ee', '#4f7a96');
  const glassMats = []; for (let i = 0; i < NB; i++) glassMats.push(new THREE.MeshStandardMaterial({ map: glassTex, roughness: 0.15, metalness: 0.6, emissive: 0x000000 }));
  const wings = [], bands = [];
  const ANG = [Math.PI / 2 + 0.35, Math.PI / 2 + 0.35 + 2 * Math.PI / 3, Math.PI / 2 + 0.35 + 4 * Math.PI / 3];
  const wingRoot = new THREE.Group(); scene.add(wingRoot);
  for (let k = 0; k < 3; k++) { const w = new THREE.Group(); w.rotation.y = ANG[k]; wingRoot.add(w); wings.push(w);
    for (let i = 0; i < NB; i++) { const y0 = H * i / NB, y1 = H * (i + 1) / NB; const s = new THREE.Shape(); s.moveTo(-6, y0); s.lineTo(Lr(y0), y0); s.lineTo(Lr(y1), y1); s.lineTo(-6, y1); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2);
      const m = new THREE.Mesh(g, concM); m.castShadow = true; m.receiveShadow = true; m.userData = { i, k }; w.add(m); bands.push(m);
      if (i % 2 === 0) { const ledge = kit.box(w, [Lr(y1) + 6.4, 0.5, W + 0.6], 0x8b877e, [Lr(y1) / 2 - 3, y1 - 0.25, 0]); ledge.userData.band = m; m.userData.ledge = ledge; } } }
  // top cone + spinning rings + spire
  const top = new THREE.Group(); top.position.y = H; scene.add(top);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(4, 13, 18, 3), concM); cone.position.y = 9; cone.rotation.y = 0.35; cone.castShadow = true; top.add(cone);
  const rings = []; for (let r = 0; r < 4; r++) { const g = new THREE.Group(); g.position.y = 4 + r * 3.6; top.add(g); const tor = new THREE.Mesh(new THREE.CylinderGeometry(11.6 - r * 2.0, 11.6 - r * 2.0, 2.2, 24), concM); g.add(tor); for (let q = 0; q < 12; q++) { const a = q / 12 * Math.PI * 2; kit.box(g, [1.2, 1.2, 0.3], 0x3e3b38, [Math.cos(a) * (11.7 - r * 2.0), -0.6, Math.sin(a) * (11.7 - r * 2.0)]).rotation.y = -a + Math.PI / 2; } rings.push(g); }
  const spire = kit.box(top, [1.2, 10, 1.2], 0x7d7a74, [0, 18, 0]);
  top.visible = false;
  // crane stuck on top
  const craneHolder = new THREE.Group(); craneHolder.position.set(0, H + 18, 0); scene.add(craneHolder);
  const crane = kit.crane(craneHolder, [0, 0], 14, 20); craneHolder.visible = false; crane.top.rotation.y = 0.8;
  // coins / money (S7)
  const coins = []; for (let n = 0; n < 16; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 1.1, 20), kit.mat(0xf2c33a)); c.position.set(62, 0.55 + n * 1.15, 60); c.visible = false; scene.add(c); coins.push(c); }
  // doom clouds + lightning (S9)
  const clouds = new THREE.Group(); scene.add(clouds); clouds.visible = false;
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(10 + (n % 3) * 4, 14, 10), new THREE.MeshStandardMaterial({ color: 0x4a4e57 })); m.position.set(-60 + n * 9, 150 + Math.sin(n * 1.7) * 6, -20 + Math.cos(n * 2.3) * 14); m.scale.y = 0.6; clouds.add(m); }
  const bolt = new THREE.Group(); scene.add(bolt); bolt.visible = false; { let p = V3(20, 145, 0); for (let i = 0; i < 6; i++) { const q = p.clone().add(V3((i % 2 ? -1 : 1) * 4, -6, 0)); kit.rod(bolt, p.toArray(), q.toArray(), 0.6, 0xfff27a); p = q; } }
  // labels
  const lb = {
    tall: L('330 m', [-48, 60, 30], 14, { color: '#ffd23a' }), wings: L('3 WINGS', [0, 130, 30], 14, { color: '#ffffff' }), spin: L('SPINNING FLOORS', [0, 152, 20], 5, { color: '#7fe08a' }),
    y1987: L('1987', [0, 158, 20], 16), y1992: L('1992', [0, 150, 20], 12), broke: L('NO MONEY', [62, 26, 60], 8, { color: '#ff7a59' }),
    years: L('YEARS LATER…', [0, 150, 20], 6, { color: '#ffffff' }), doom: L('HOTEL OF DOOM', [0, 70, 45], 16, { color: '#ff5a4a' }),
    y2008: L('2008', [0, 160, 20], 16), glass: L('GLASS', [-40, 70, 34], 12, { color: '#6fd3ff' }), nobody: L('NOBODY HOME', [0, 0, 0], 3, { color: '#ffd23a' }),
    show: L('LIGHT SHOW', [0, 162, 20], 16, { color: '#ff8af0' }),
  };
  const dimBar = new THREE.Group(); scene.add(dimBar); dimBar.visible = false; kit.box(dimBar, [0.8, H + 28, 0.8], 0xffd23a, [-48, 0, 30]); kit.box(dimBar, [6, 0.8, 0.8], 0xffd23a, [-48, 0, 30]); kit.box(dimBar, [6, 0.8, 0.8], 0xffd23a, [-48, H + 28, 30]);

  // ---------------- Gus ----------------
  const gus = kit.pigeon(scene, 1.6);
  const DOORW = (() => { const a = ANG[0]; return V3(Math.cos(a) * (LB + 2), 0, -Math.sin(a) * (LB + 2)); })();
  const door = kit.box(scene, [5, 7, 1], 0x2a2a2a, [0, 0, 0]); door.position.copy(DOORW).multiplyScalar((LB - 0.2) / (LB + 2)); door.rotation.y = ANG[0] + Math.PI / 2;
  const helloB = B('Hello?', [0, 0, 0], 2.2), zzzB = B('zzz', [0, 0, 0], 2.0), nextB = B('Next?', [0, 0, 0], 2.4);
  const echo = L('…hello …hello', [0, 0, 0], 2.4, { color: '#ffffff' });
  const title = L('RYUGYONG HOTEL', [0, 0, 0], 3.2), sub = L('Pyongyang · 330 m', [0, 0, 0], 1.9);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const PEAK = V3(0, H + 28.1, 0);

  on(t => {
    block.visible = t >= T0(1) + 0.4 && t < T0(4) + 1.2; if (block.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.4, 0.7, ease.back) : 1 - prog(t, T0(4) + 0.2, 0.9, ease.inOut); block.scale.set(1, Math.max(0.01, k), 1); }
    rivals.forEach((b, n) => { b.visible = t >= T0(3) + 0.6 + n * 0.3 && t < T0(4) + 1.2; if (b.visible) { const k = t < T0(4) ? prog(t, T0(3) + 0.6 + n * 0.3, 0.6, ease.back) : 1 - prog(t, T0(4) + 0.2, 0.9); b.scale.set(1, Math.max(0.01, k), 1); } });
    show(sameLbl, t, T0(3) + 1.6, T0(4));
    // pyramid: S4 quick reveal (wings lean in), S6 re-build floor by floor, held as shell S7-S9, glass S10
    let reveal = 0; // number of bands visible (0..NB)
    if (t >= T0(4) + 0.9 && t < T0(6)) reveal = NB * prog(t, T0(4) + 0.9, 2.2, ease.out);
    else if (t >= T0(6) && t < T0(7)) reveal = NB * prog(t, T0(6) + 0.6, D(6) - 0.8, ease.inOut);
    else if (t >= T0(7)) reveal = NB;
    const lean = t >= T0(4) + 0.9 && t < T0(6) ? 1 - prog(t, T0(4) + 0.9, 2.2, ease.out) : 0;
    wings.forEach((w, k) => { w.rotation.z = -lean * 0.5; w.position.set(Math.cos(ANG[k]) * lean * 20, 0, -Math.sin(ANG[k]) * lean * 20); });
    const glassK = t >= T0(10) ? prog(t, T0(10) + 1.0, 3.2, ease.inOut) : 0;
    const led = t >= T0(14) && t < T0(15) ? prog(t, T0(14) + 0.6, 1.0) : 0;
    bands.forEach(m => { const i = m.userData.i; m.visible = i < reveal; if (m.userData.ledge) m.userData.ledge.visible = m.visible && glassK < (i + 1) / NB; m.material = glassK > i / NB ? glassMats[i] : concM;
      const gm = glassMats[i]; if (led > 0) { const hsl = (t * 0.25 + i / NB * 0.8) % 1; gm.emissive.setHSL(hsl, 1, 0.35 * led); } else gm.emissive.setHex(0x000000); });
    top.visible = reveal >= NB - 0.01 && t >= T0(5) - 0.4; if (top.visible && t < T0(6)) pop(top, t, T0(5) - 0.4, 0.6); else top.scale.setScalar(1);
    cone.material = glassK > 0.98 ? glassMats[NB - 1] : concM; rings.forEach(r => r.children[0].material = cone.material);
    rings.forEach((r, n) => { r.rotation.y = t >= T0(5) && t < T0(6) ? (t - T0(5)) * (n % 2 ? 1.2 : -0.9) : 0; });
    craneHolder.visible = t >= T0(6) + 1.0 && t < T0(10) + 2.0; if (craneHolder.visible) { craneHolder.position.y = t < T0(7) ? H * prog(t, T0(6) + 0.6, D(6) - 0.8, ease.inOut) + 2 : H + 18; crane.top.rotation.y = t < T0(7) ? 0.8 + Math.sin(t * 1.5) * 0.8 : 0.8 + Math.sin(T0(7) * 1.5) * 0.8; }
    dimBar.visible = t >= T0(4) + 2.2 && t < T0(5); if (dimBar.visible) dimBar.scale.set(1, prog(t, T0(4) + 2.2, 0.8, ease.out), 1);
    show(lb.tall, t, T0(4) + 2.8, T0(5)); show(lb.wings, t, T0(4) + 0.9, T0(4) + 2.8); show(lb.spin, t, T0(5) + 1.0, T0(6));
    show(lb.y1987, t, T0(6) + 0.3, T0(7)); show(lb.y1992, t, T0(7) + 0.3, T0(7) + 2.0); show(lb.broke, t, T0(7) + 2.2, T0(8));
    coins.forEach((c, n) => { c.visible = t >= T0(7) && t < T0(8); if (c.visible) { const k = prog(t, T0(7) + 0.8, 2.0); c.visible = n / coins.length >= k; } });
    show(lb.years, t, T0(8) + 0.4, T0(9));
    clouds.visible = t >= T0(9) && t < T0(10); if (clouds.visible) { clouds.position.x = Math.sin(t * 0.5) * 8; }
    bolt.visible = t >= T0(9) && t < T0(10) && (Math.sin(t * 7) > 0.85 || (t > T0(9) + 0.9 && t < T0(9) + 1.15));
    show(lb.doom, t, T0(9) + 2.6, T0(10));
    show(lb.y2008, t, T0(10) + 0.3, T0(11)); show(lb.glass, t, T0(10) + 2.2, T0(11)); show(lb.show, t, T0(14) + 1.4, T0(15));
    // Gus
    gus.visible = false; helloB.visible = false; zzzB.visible = false; nextB.visible = false; echo.visible = false; lb.nobody.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.set(39.4, 6.25, 120); gus.rotation.set(0, 0.6 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(11) && t < T0(13)) { gus.visible = true; const k = prog(t, T0(11), 1.4, ease.out); const tgt = DOORW.clone().multiplyScalar(1.15); gus.position.copy(tgt).add(V3(0, lerp(12, 0, k), 0)).add(DOORW.clone().normalize().multiplyScalar(lerp(14, 0, k))); gus.rotation.set(0, ANG[0] + Math.PI / 2 + Math.PI, 0); gus.userData.flap(t, k < 0.98);
      helloB.position.copy(gus.position).add(V3(0, 3.6, 0)); show(helloB, t, T0(12) + 0.3, T0(12) + 2.2); echo.position.copy(door.position).add(V3(0, 10, 0)); show(echo, t, T0(12) + 1.4, T0(13)); lb.nobody.position.copy(door.position).add(V3(0, 15, 0)); show(lb.nobody, t, T0(12) + 2.4, T0(13)); }
    else if (t >= T0(13) && t < T0(14)) { gus.visible = true; const k = prog(t, T0(13), 1.6, ease.inOut); gus.position.copy(DOORW.clone().multiplyScalar(1.15)).lerp(PEAK, k); gus.position.y += Math.sin(k * Math.PI) * 20; gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); zzzB.position.copy(gus.position).add(V3(0.6, 3.6, 0.6)); show(zzzB, t, T0(13) + 2.0, T0(14)); }
    else if (t >= T0(16) - 0.3) { gus.visible = true; const k = prog(t, T0(16) - 0.3, 1.0, ease.out); gus.position.copy(PEAK).add(V3(lerp(9, 0, k), lerp(8, 0, k), lerp(9, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.5, 4.2, 0.5)); show(nextB, t, T0(16) + 0.6, 1e9); }
    setGolden(Math.max(prog(t, T0(14), 1.2) * 0.85, prog(t, T0(15) - 0.2, 1.6)));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const dw = DOORW;
  dir.add({ t0: 0, orbit: { center: [39.4, 6, 120], radius: 6, radius2: 26, height: 1.5, height2: 7, a0: -2.2, a1: 0.5, lookY: 1 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 96, radius2: 72, height: 15, height2: 30, a0: 1.60, a1: -0.80, lookY: 28 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [0, 25, 100], look: [0, 30, 0] }, to: { pos: [0, 28, 72], look: [0, 32, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 85, radius2: 62, height: 25, height2: 45, a0: -1.4, a1: 1.1, lookY: 25 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 152, radius2: 132, height: 20, height2: 45, a0: 1.23, a1: -0.73, lookY: 62 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 60, radius2: 55, height: 140, height2: 125, a0: -1.10, a1: 1.30, lookY: 122 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 144, radius2: 120, height: 15, height2: 60, a0: -0.73, a1: 1.23, lookY: 58 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [130, 30, 70], look: [50, 25, 50] }, to: { pos: [80, 14, 115], look: [60, 12, 58] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 96, radius2: 76, height: 130, height2: 110, a0: 0.95, a1: -1.15, lookY: 118 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 0, 0], radius: 185, radius2: 165, height: 10, height2: 30, a0: -0.88, a1: 0.78, lookY: 75 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 170, radius2: 140, height: 30, height2: 60, a0: 1.20, a1: -1.20, lookY: 60 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [dw.x * 1.15 + 30, 18, dw.z * 1.15 + 30], look: [dw.x * 1.15, 4, dw.z * 1.15] }, to: { pos: [dw.x * 1.15 + 12, 6, dw.z * 1.15 + 14], look: [dw.x * 1.15, 2, dw.z * 1.15] }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [dw.x * 1.15, 0, dw.z * 1.15], radius: 22, radius2: 15, height: 6, height2: 9, a0: 0.2, a1: 1.6, lookY: 6 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [PEAK.x, PEAK.y, PEAK.z], radius: 40, radius2: 14, height: 8, height2: 4, a0: -0.8, a1: 0.9, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, 0], radius: 185, radius2: 160, height: 72, height2: 76, a0: -1.02, a1: 0.92, lookY: 62 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 0, 0], radius: 184, radius2: 164, height: 72, height2: 76, a0: -0.45, a1: 0.45, lookY: 65 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [PEAK.x, PEAK.y, PEAK.z], radius: 15, radius2: 9, height: 4, height2: 2.6, a0: 0.0, a1: 3.0, lookY: 0.8 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(15) && t < T0(16)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.6, T0(16)); show(sub, t, T0(15) + 1.1, T0(16)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), T0(4) + 2.8, at(/^1987/), at(/^1992/), T0(9) + 0.9, T0(9) + 2.6, at(/^2008/), T0(11), T0(13) + 2.0, T0(14) + 1.4].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(3) + 0.6, T0(3) + 0.9, T0(3) + 1.2, T0(3) + 1.5, T0(3) + 1.8, T0(4) + 0.9, T0(4) + 2.8, T0(5) + 1.0, T0(7) + 2.2, T0(8) + 0.4, T0(10) + 2.2, T0(12) + 0.3, T0(12) + 2.4, T0(13) + 2.0, T0(14) + 1.4, T0(15) + 0.6, T0(16) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 3.0, type: 'thud' }, { t: T0(9) + 0.9, type: 'thud' }, { t: at(/^1987/) || T0(6), type: 'ding' }, { t: at(/^2008/) || T0(10), type: 'ding' }, { t: T0(14) + 1.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
