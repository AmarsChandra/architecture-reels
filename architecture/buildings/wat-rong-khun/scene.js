// Wat Rong Khun (White Temple), Chiang Rai — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  let sd = 2070; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- grounds ----------------
  kit.plane(scene, [3000, 3000], 0x7fb85a, [0, -0.03, 0]);
  const pond = new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x5a9ab0, roughness: 0.25 })); pond.rotation.x = -Math.PI / 2; pond.scale.set(1.2, 1, 1); pond.position.set(0, -0.005, 4); scene.add(pond);
  kit.plane(scene, [5, 40], 0xe8e8e0, [0, 0.0, 56]);
  const lotus = []; for (let n = 0; n < 40; n++) { const a = rnd() * 6.283, r = 14 + rnd() * 14; const x = Math.cos(a) * r * 1.2, z = 4 + Math.sin(a) * r; if (Math.abs(x) < 5 && z > 8) continue; const pad = new THREE.Mesh(new THREE.CircleGeometry(0.9, 10), kit.mat(0x3f8a3a)); pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.02, z); scene.add(pad); if (n % 3 === 0) { const fl = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 6), kit.mat(0xf8a8c8)); fl.position.set(x, 0.3, z); scene.add(fl); } lotus.push(pad); }
  const palms = []; for (const [x, z] of [[-42, 20], [44, 24], [-48, -10], [50, -16], [-34, -36], [36, -40], [-56, 34], [58, 40]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 11, 7), kit.mat(0x8a6a4a)); tr.position.y = 5.5; g.add(tr); for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.6, 5, 4), kit.mat(0x4f8a3a)); lf.position.set(Math.cos(k * 0.9) * 1.9, 10.7, Math.sin(k * 0.9) * 1.9); lf.rotation.set(Math.sin(k * 0.9) * 1.25, 0, -Math.cos(k * 0.9) * 1.25); g.add(lf); } palms.push(g); }
  { const tg = new THREE.ConeGeometry(0.25, 0.7, 4), pg = new THREE.CircleGeometry(1.0, 6), fg = new THREE.SphereGeometry(0.18, 6, 4);
    const tm = [kit.mat(0x5f9f3e), kit.mat(0x7ab84a), kit.mat(0x4a8a3a)], pm = [new THREE.MeshStandardMaterial({ color: 0x76b04a }), new THREE.MeshStandardMaterial({ color: 0x98c86a }), new THREE.MeshStandardMaterial({ color: 0x6aa040 })], fm = [kit.mat(0xffffff), kit.mat(0xf2d23a), kit.mat(0xe87aa0)];
    for (let n = 0; n < 1700; n++) { const x = (rnd() - 0.5) * 170, z = -80 + rnd() * 160; if (Math.abs(x) < 3 && z > 30) continue; if ((x / 1.2) ** 2 + (z - 4) ** 2 < 33 * 33) continue;
      const fl = n % 5 === 0; const m = new THREE.Mesh(fl ? fg : tg, fl ? fm[n % 3] : tm[n % 3]); m.position.set(x, fl ? 0.25 : 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m);
      if (n % 2 === 0) { const q = new THREE.Mesh(pg, pm[n % 3]); q.rotation.x = -Math.PI / 2; q.position.set(x, 0.005, z + 0.5); q.scale.setScalar(0.6 + rnd() * 1.4); scene.add(q); } } }
  // hills
  for (let n = 0; n < 12; n++) { const a = -1.3 + n * 0.22, r = 200; const m = new THREE.Mesh(new THREE.SphereGeometry(30 + rnd() * 20, 12, 8), kit.mat([0x5a8a4a, 0x4f7f42, 0x6a9a52][n % 3])); m.position.set(Math.sin(a) * r, -8, -Math.cos(a) * r); m.scale.y = 0.6; scene.add(m); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 36 + (n % 3) * 7, -100 + (n % 4) * 40); c.userData.x = c.position.x; clouds.add(c); }
  const POST = V3(5, 2.45, 40); kit.box(scene, [0.6, 2.4, 0.6], 0xf4f4ee, [5, 0, 40]); { const c = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.01, 8), kit.mat(0xf4f4ee)); }

  // ---------------- temple builder ----------------
  const prism = (parent, w, h, len, y, mat, z = 0) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), mat); m.rotation.x = -Math.PI / 2; m.scale.set(w / 1.732, len, h / 1.5); m.position.set(0, y + h / 3, z); m.castShadow = true; parent.add(m); return m; };
  const mkTemple = (o) => { const g = new THREE.Group(); const { W, Lz, H, tiers, wall, roof, tip, plat } = o;
    if (plat) kit.box(g, [W + 4, 1.4, Lz + 4], plat, [0, 0, 0]);
    const y0 = plat ? 1.4 : 0;
    const body = kit.box(g, [W, H, Lz], 0xffffff, [0, y0, 0]); body.material = wall; body.castShadow = true;
    const tierG = [];
    for (let k = 0; k < tiers; k++) { const tg = new THREE.Group(); g.add(tg); const w = W + 2.4 - k * 1.2, h = 5.2 - k * 0.5, len = Lz + 1.5 - k * 3.2, y = y0 + H - 0.2 + k * 1.7;
      prism(tg, w, h, len, y, roof);
      // flame tips along the front and back gable rakes + ridge
      for (const zs of [-1, 1]) for (const xs of [-1, 1]) for (let j = 1; j <= 4; j++) { const f = j / 5; const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.0, 5), tip); c.position.set(xs * (w / 2) * (1 - f), y + h * f, zs * (len / 2 + 0.05)); c.rotation.z = -xs * 0.6; tg.add(c); }
      for (const zs of [-1, 1]) { const ch = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.14, 6, 12, Math.PI * 1.2), tip); ch.position.set(0, y + h + 0.5, zs * (len / 2 + 0.2)); ch.rotation.set(0, Math.PI / 2, zs > 0 ? 0.3 : 2.6); tg.add(ch); }
      for (let j = 0; j < 6; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.9, 5), tip); c.position.set(0, y + h + 0.3, -len / 2 + (j + 0.5) * len / 6); tg.add(c); }
      tierG.push(tg); }
    // side eaves
    for (const xs of [-1, 1]) { const e = kit.box(g, [1.6, 0.25, Lz + 2], 0xffffff, [xs * (W / 2 + 0.6), y0 + H - 0.6, 0]); e.material = roof; e.rotation.z = xs * 0.35; }
    // columns along front
    for (let j = 0; j < 4; j++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, H, 10), wall); c.position.set(-W / 2 + 1 + j * (W - 2) / 3, y0 + H / 2, Lz / 2 + 1.0); c.castShadow = true; g.add(c); }
    kit.box(g, [2.2, 3.4, 0.1], o.door ?? 0xd8c070, [0, y0, Lz / 2 + 0.06]);
    g.userData = { tierG, y0, H, W, Lz }; return g; };

  // white temple
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf6f8ff, roughness: 0.6 });
  const whiteRoof = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, emissive: 0xaab8ff, emissiveIntensity: 0.05 });
  const tipM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const white = mkTemple({ W: 11, Lz: 20, H: 6, tiers: 3, wall: whiteM, roof: whiteRoof, tip: tipM, plat: 0xf0f0f0, door: 0xe8eef8 }); scene.add(white); white.visible = false;
  const spire = new THREE.Group(); spire.position.set(0, white.userData.y0 + white.userData.H + 3 * 1.7 + 4.8, 0); scene.add(spire); spire.visible = false;
  { for (let k = 0; k < 5; k++) { const r = 1.1 - k * 0.18; const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 0.8, 10), tipM); m.position.y = k * 0.75; spire.add(m); } const tp = new THREE.Mesh(new THREE.ConeGeometry(0.35, 3.2, 8), tipM); tp.position.y = 5.3; spire.add(tp); }
  // mirror chips
  const mirMs = [0, 1, 2, 3, 4, 5].map(() => new THREE.MeshBasicMaterial({ color: 0xbfe0ff }));
  const chips = new THREE.Group(); scene.add(chips); chips.visible = false;
  { const { y0, H, W, Lz } = white.userData; for (let n = 0; n < 220; n++) { const side = n % 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), mirMs[n % 6]); const u = rnd() - 0.5, v = rnd();
      if (side === 0) { m.position.set(u * W, y0 + v * H, Lz / 2 + 0.03); } else if (side === 1) { m.position.set(u * W, y0 + v * H, -Lz / 2 - 0.03); m.rotation.y = Math.PI; } else { const xs = side === 2 ? 1 : -1; m.position.set(xs * (W / 2 + 0.03), y0 + v * H, u * Lz); m.rotation.y = xs * Math.PI / 2; } m.rotation.z = Math.PI / 4; chips.add(m); }
    for (let n = 0; n < 120; n++) { const k = n % 3; const tg = white.userData.tierG[k]; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), mirMs[(n + 3) % 6]); const w = W + 2.4 - k * 1.2, h = 5.2 - k * 0.5, len = Lz + 1.5 - k * 3.2, y = y0 + H - 0.2 + k * 1.7; const f = rnd(), xs = n % 2 ? 1 : -1; m.position.set(xs * (w / 2) * (1 - f) + xs * 0.12, y + h * f + 0.1, (rnd() - 0.5) * len); m.rotation.set(-Math.PI / 2, xs * (Math.PI / 2 - Math.atan2(h, w / 2)), 0); m.rotation.order = 'YXZ'; m.rotation.y = xs * Math.atan2(w / 2, h) * 0; m.lookAt(m.position.clone().add(V3(xs * h, w / 2, 0))); chips.add(m); } }
  // bridge + hands
  const BZ0 = 13, BZ1 = 35;
  const bridge = new THREE.Group(); scene.add(bridge); bridge.visible = false;
  { kit.box(bridge, [2.6, 0.4, BZ1 - BZ0], 0xf6f8ff, [0, 1.4, (BZ0 + BZ1) / 2]); for (const xs of [-1, 1]) { kit.box(bridge, [0.2, 0.9, BZ1 - BZ0], 0xffffff, [xs * 1.3, 1.8, (BZ0 + BZ1) / 2]); for (let j = 0; j < 12; j++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.7, 5), tipM); c.position.set(xs * 1.3, 3.05, BZ0 + j * (BZ1 - BZ0) / 11); bridge.add(c); } }
    for (let k = 0; k < 4; k++) kit.box(bridge, [2.6, 0.35 * (k + 1), 0.8], 0xf0f0f0, [0, 0, BZ1 + 3.2 - k * 0.8]);
    for (const xs of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 4, 8), tipM); p.position.set(xs * 1.6, 2, BZ1 + 0.5); bridge.add(p); } }
  const pit = new THREE.Mesh(new THREE.RingGeometry(3, 10, 40, 1, Math.PI, Math.PI), kit.mat(0x3a4a5a)); pit.rotation.x = -Math.PI / 2; pit.position.set(0, 0.03, 24); scene.add(pit); pit.visible = false;
  const pit2 = new THREE.Mesh(new THREE.RingGeometry(3, 10, 40, 1, 0, Math.PI), kit.mat(0x3a4a5a)); pit2.rotation.x = -Math.PI / 2; pit2.position.set(0, 0.03, 24); scene.add(pit2); pit2.visible = false;
  const hands = []; for (let n = 0; n < 110; n++) { const a = rnd() * 6.283, r = 3.6 + rnd() * 6; const x = Math.cos(a) * r, z = 24 + Math.sin(a) * r; if (Math.abs(x) < 1.8) continue; const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.set((rnd() - 0.5) * 0.5, rnd() * 6, (rnd() - 0.5) * 0.5); const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.6, 6), tipM); arm.position.y = 0.8; g.add(arm); const palm = kit.box(g, [0.42, 0.45, 0.16], 0xffffff, [0, 1.6, 0]); for (let f = 0; f < 4; f++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.4, 4), tipM); c.position.set(-0.15 + f * 0.1, 2.25, 0); g.add(c); } g.visible = false; g.userData = { n, h: 0.8 + rnd() * 0.6, s: rnd() }; scene.add(g); hands.push(g); }
  // old wooden temple (S1-S3)
  const old = mkTemple({ W: 10, Lz: 16, H: 5, tiers: 2, wall: kit.mat(0x8a5a3a), roof: kit.mat(0xb8402e), tip: kit.mat(0x2f6a3a), plat: 0x9a8a78, door: 0x5a3a22 }); scene.add(old); old.visible = false;
  // golden restroom building
  const GOLD = V3(28, 0, -10);
  const goldM = new THREE.MeshStandardMaterial({ color: 0xe8b830, metalness: 0.6, roughness: 0.3, emissive: 0x6a4a00, emissiveIntensity: 0.3 });
  const gold = mkTemple({ W: 7, Lz: 10, H: 4.5, tiers: 2, wall: goldM, roof: goldM, tip: goldM, plat: 0xd8a830, door: 0x8a5a1a }); gold.position.copy(GOLD); gold.rotation.y = -0.5; scene.add(gold); gold.visible = false;
  { const s = kit.label(gold, 'WC', [0, 6.6, 6.8], 1.2, { color: '#ffffff' }); s.renderOrder = 0; }
  // quake debris, cracks, scaffold, workers
  const cracks = []; for (let n = 0; n < 10; n++) { const g = new THREE.Group(); const { y0, H, W, Lz } = white.userData; const side = n % 2 ? 1 : -1; g.position.set(side * (W / 2 + 0.06), y0 + 1 + rnd() * (H - 2), -Lz / 2 + 2 + rnd() * (Lz - 4)); g.rotation.y = side * Math.PI / 2; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 1.0), kit.mat(0x333333)); m.position.set(k * 0.3 - 0.45, -k * 0.6, 0); m.rotation.z = k % 2 ? 0.6 : -0.6; g.add(m); } g.visible = false; scene.add(g); cracks.push(g); }
  const chunks = []; for (let n = 0; n < 18; n++) { const m = kit.box(scene, [0.8, 0.6, 0.7], 0xf4f4f4, [0, 0, 0], { center: true }); m.visible = false; m.userData = { a: rnd() * 6.283, v: 2 + rnd() * 3 }; chunks.push(m); }
  const scaffold = new THREE.Group(); scene.add(scaffold); scaffold.visible = false;
  { const { y0, H, W, Lz } = white.userData; for (const xs of [-1, 1]) for (let j = 0; j <= 6; j++) { const z = -Lz / 2 + j * Lz / 6; kit.rod(scaffold, [xs * (W / 2 + 1.2), 0, z], [xs * (W / 2 + 1.2), y0 + H + 3, z], 0.08, 0xc08a3a); } for (const xs of [-1, 1]) for (const y of [2, 4.5, 7, 9.5]) kit.rod(scaffold, [xs * (W / 2 + 1.2), y, -Lz / 2], [xs * (W / 2 + 1.2), y, Lz / 2], 0.07, 0xc08a3a); }
  const workers = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 0.85); kit.box(p, [0.7, 0.25, 0.7], 0xf2c33a, [0, 1.85, 0]); p.visible = false; p.userData.n = n; workers.push(p); }
  // future buildings
  const futures = []; const FP = [[-26, -8, 0.5], [-30, 14, 0.9], [24, 16, -0.9], [-12, -30, 0.2], [12, -32, -0.2], [0, -44, 0], [34, -28, -0.6]];
  const ghostM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, emissive: 0xbfd8ff, emissiveIntensity: 0.3, depthWrite: false });
  FP.forEach(([x, z, r], n) => { const g = mkTemple({ W: 6 + (n % 3), Lz: 9 + (n % 2) * 3, H: 4, tiers: 2, wall: ghostM, roof: ghostM, tip: ghostM, plat: null }); g.position.set(x, 0, z); g.rotation.y = r; g.visible = false; g.userData.n = n; scene.add(g); futures.push(g); });
  const sparks = []; for (let n = 0; n < 30; n++) sparks.push(L('✦', [0, 0, 0], 1.0, { color: '#ffffff' }));

  const ripG = new THREE.RingGeometry(0.5, 0.75, 16), ripM = new THREE.MeshBasicMaterial({ color: 0xd8f0ff, transparent: true, opacity: 0.6 });
  const rips = []; for (let n = 0; n < 330; n++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 29; const px = Math.cos(a) * r * 1.2, pz = 4 + Math.sin(a) * r; if (Math.hypot(px, pz - 24) < 11.5) continue; const m = new THREE.Mesh(ripG, ripM); m.rotation.x = -Math.PI / 2; m.position.set(px, 0.012, pz); m.userData.p = rnd(); scene.add(m); rips.push(m); }
  const birds = []; for (let n = 0; n < 14; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0x333333, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 30 + (n % 4) * 8, h: 18 + (n % 5) * 2.5, s: 0.25 + (n % 3) * 0.06 }; scene.add(b); birds.push(b); }
  on(t => { rips.forEach(m => { const k = (t * 0.6 + m.userData.p) % 1; m.scale.setScalar(0.4 + k * 2.6); }); ripM.opacity = 0.55;
    birds.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.45; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 12 + n) * 0.6; }); });
    mirMs.forEach((m, k) => { const f = Math.max(0, Math.sin(t * 7.3 + k * 1.7)); m.color.setRGB(0.6 + f * 0.4, 0.8 + f * 0.2, 1); }); });
  // ---------------- labels, Gus ----------------
  const lbl = {
    y1997: L('1997', [POST.x - 2.2, POST.y + 4.6, POST.z], 2.0), thai: L('CHIANG RAI', [POST.x - 2.2, POST.y + 1.9, POST.z], 0.9, { color: '#ffd23a' }),
    oldL: L('OLD + CRUMBLING', [0, 18, 4], 1.8, { color: '#ffb07a' }), newL: L('SOMETHING NEW?', [0, 20, 4], 2.2, { color: '#ffffff' }),
    pure: L('PURE WHITE', [0, 24, 4], 2.6, { color: '#ffffff' }), mirror: L('MIRROR GLASS', [0, 21, 4], 2.4, { color: '#bfe0ff' }),
    hands: L('REACHING HANDS', [0, 8.5, 26], 1.6, { color: '#ffd23a' }), roofs: L('LAYERED ROOFS', [0, 25, 0], 2.4, { color: '#ffd23a' }),
    toilet: L('THE TOILETS!', [GOLD.x, 11, GOLD.z], 2.0, { color: '#ffd23a' }),
    y2014: L('2014', [0, 27, 0], 3.0), quake: L('EARTHQUAKE!', [0, 23.5, 0], 2.4, { color: '#ff5a4a' }), rebuild: L('REBUILD', [0, 24, 0], 2.6, { color: '#7fff9a' }),
    nine: L('9 BUILDINGS', [0, 24, -10], 2.6, { color: '#ffd23a' }), y2070: L('UNTIL 2070?', [0, 20.5, -10], 2.2, { color: '#ffffff' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const hmB = B('Hmm…', [0, 0, 0], 1.0), eekB = B('Eek!', [0, 0, 0], 0.9), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('WAT RONG KHUN', [0, 0, 0], 3.0), sub = L('Chiang Rai, Thailand · 1997', [0, 0, 0], 1.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const tQuake = T0(10) + 0.5, tFall = tQuake + 0.8;
  const TOPW = spire.position.clone().add(V3(0, 6.95, 0));
  const SPY = spire.position.y;
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    palms.forEach((p, n) => { p.rotation.z = Math.sin(t * 1.1 + n) * 0.02; });
    show(lbl.y1997, t, 0.5, T0(1)); show(lbl.thai, t, 1.3, T0(1));
    const shake = t >= tQuake && t < tQuake + 2.2 ? 1 - prog(t, tQuake, 2.2) : 0;
    // old temple
    old.visible = t >= T0(1) + 0.3 && t < T0(4) + 0.6; if (old.visible) { const k = t < T0(4) ? prog(t, T0(1) + 0.3, 0.7, ease.back) : 1 - prog(t, T0(4), 0.6, ease.in); kit.popScale(old, Math.max(0.01, k)); old.rotation.z = t > T0(3) ? Math.sin(t * 3) * 0.01 : 0; }
    show(lbl.oldL, t, T0(1) + 1.2, T0(2)); show(lbl.newL, t, T0(3) + 0.6, T0(4));
    // white temple rises S4
    white.visible = t >= T0(4) + 0.3; if (white.visible) { const k = prog(t, T0(4) + 0.3, 1.0, ease.out); white.scale.set(1, Math.max(0.01, k), 1); white.position.x = Math.sin(t * 47) * 0.2 * shake; white.userData.tierG.forEach((tg, j) => { const a = t < T0(8) ? T0(4) + 0.9 + j * 0.25 : T0(8) + 0.2 + j * 0.4; const kk = prog(t, a, 0.6, ease.back); tg.scale.set(1, Math.max(0.01, t < T0(8) ? kk : 0.35 + 0.65 * kk), 1); }); }
    spire.visible = t >= T0(4) + 1.6 && !(t >= tFall + 1.2 && t < T0(11) + 1.5); if (spire.visible) { if (t >= T0(11) + 1.5) { spire.rotation.set(0, 0, 0); spire.position.set(0, SPY, 0); spire.scale.set(1, Math.max(0.01, prog(t, T0(11) + 1.5, 1.0, ease.out)), 1); } else if (t < tFall) { pop(spire, t, T0(4) + 1.6); spire.position.set(Math.sin(t * 43) * 0.3 * shake, SPY, 0); spire.rotation.z = Math.sin(t * 30) * 0.06 * shake; } else { const u = t - tFall; spire.scale.setScalar(1); spire.rotation.z = -Math.min(1.6, u * u * 2.4); spire.position.set(u * 4, SPY - Math.max(0, 6 * u * u), 0); } }
    show(lbl.pure, t, T0(4) + 1.0, T0(5));
    chips.visible = t >= T0(5) + 0.2; if (chips.visible) { chips.scale.setScalar(Math.min(1, prog(t, T0(5) + 0.2, 0.6))); chips.position.x = white.position.x; chips.scale.y = white.scale.y; }
    show(lbl.mirror, t, T0(5) + 0.8, T0(6));
    bridge.visible = pit.visible = pit2.visible = t >= T0(6) + 0.1; if (bridge.visible) bridge.scale.set(1, 1, Math.max(0.01, prog(t, T0(6) + 0.1, 0.8, ease.out)));
    hands.forEach(g => { const { n, h, s } = g.userData; const a = T0(6) + 0.6 + (n % 30) * 0.05; g.visible = t >= a; if (g.visible) { const k = prog(t, a, 0.6, ease.back); g.scale.set(1, Math.max(0.01, k * h), 1); g.rotation.y += Math.sin(t * 2 + s * 9) * 0.002; } });
    show(lbl.hands, t, T0(6) + 1.4, T0(7));
    show(lbl.roofs, t, T0(8) + 0.8, T0(9));
    gold.visible = t >= T0(9) + 0.1; if (gold.visible) pop(gold, t, T0(9) + 0.1, 0.6); show(lbl.toilet, t, T0(9) + 1.4, T0(10));
    // quake
    cracks.forEach((c, n) => { c.visible = t >= tQuake + 0.3 + n * 0.1 && t < T0(11) + 2.4; });
    chunks.forEach((m, n) => { const a = tFall + 0.9 + (n % 6) * 0.05; m.visible = t >= a && t < a + 1.6; if (m.visible) { const u = t - a; m.position.set(6 + Math.cos(m.userData.a) * (1 + u * 3), Math.max(1.7, 6 + m.userData.v * u - 9.8 * u * u), Math.sin(m.userData.a) * (1 + u * 3)); m.rotation.set(u * 5, u * 3, 0); } });
    show(lbl.y2014, t, T0(10) + 0.2, T0(11)); show(lbl.quake, t, tQuake, T0(11));
    scaffold.visible = t >= T0(11) + 0.2 && t < T0(12) + 0.4; if (scaffold.visible) scaffold.scale.set(1, Math.max(0.01, prog(t, T0(11) + 0.2, 0.8, ease.out)), 1);
    workers.forEach(p => { const n = p.userData.n; p.visible = scaffold.visible; if (p.visible) { pop(p, t, T0(11) + 0.4 + n * 0.1); const xs = n % 2 ? 1 : -1; p.position.set(xs * 6.7, [2, 4.5, 7][n % 3] + 0.05, -6 + ((t * 1.2 + n * 3) % 12)); p.rotation.y = 0; } });
    show(lbl.rebuild, t, T0(11) + 1.0, T0(12));
    futures.forEach(g => { const n = g.userData.n; show(g, t, T0(12) + 0.3 + n * 0.2, T0(13) + 0.5); if (g.visible) g.position.y = Math.sin(t * 2 + n) * 0.15; });
    show(lbl.nine, t, T0(12) + 0.8, T0(13)); show(lbl.y2070, t, T0(12) + 2.0, T0(13));
    sparks.forEach((s, n) => { s.visible = (t >= T0(5) + 0.4 && t < T0(7)) || (t >= T0(13) + 0.4 && t < T0(14)); if (s.visible) { const a = n * 0.35 + t * 0.5, r = 12 + (n % 3) * 4; s.position.set(Math.cos(a) * r, 3 + (n % 5) * 3 + Math.sin(t * 3 + n) * 0.5, Math.sin(a) * r); } });
    whiteRoof.emissiveIntensity = 0.05 + prog(t, T0(13) + 0.3, 1.2) * 0.35;
    // Gus
    gus.visible = false; hmB.visible = false; eekB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(POST); gus.rotation.set(0, -0.8 + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(3) && t < T0(4)) { gus.visible = true; gus.position.set(3.5, 1.45, 14); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, false); hmB.position.set(3.5, 3.4, 14); show(hmB, t, T0(3) + 0.4, T0(4)); }
    else if (t >= T0(7) && t < T0(8) + 0.4) { gus.visible = true; const k = prog(t, T0(7), D(7) + 0.4); gus.position.set(0, 1.85 + Math.abs(Math.sin(t * 9)) * 0.15, lerp(BZ1 + 1, BZ1 - 9, k)); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, false); eekB.position.copy(gus.position).add(V3(0, 1.6, 0)); show(eekB, t, T0(7) + 0.2, T0(8) + 0.4); }
    else if (t >= T0(15) - 0.3) { gus.visible = true; const k = prog(t, T0(15) - 0.3, 1.0, ease.out); gus.position.copy(TOPW).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(15) + 0.6, 1e9); }
    setGolden(prog(t, T0(13) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [POST.x, POST.y + 0.4, POST.z], radius: 3.2, radius2: 15, height: 0.6, height2: 3, a0: -0.8, a1: 2.0, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 5, 0], radius: 34, radius2: 24, height: 5, height2: 8, a0: 1.5, a1: -1.0, lookY: 1 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [0, 5, 0], radius: 34, radius2: 24, height: 2, height2: 1, a0: -0.6, a1: 0.5, lookY: 1 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [2, 3, 12], radius: 15, radius2: 10, height: 2, height2: 4, a0: 1.2, a1: -0.9, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 6, 0], radius: 44, radius2: 30, height: 6, height2: 16, a0: -1.9, a1: 1.3, lookY: 3 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 5, 2], radius: 30, radius2: 20, height: 1, height2: 6, a0: 2.2, a1: -0.4, lookY: 1 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 2, 24], radius: 26, radius2: 18, height: 10, height2: 6, a0: -1.2, a1: -0.1, lookY: -1 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [0, 3.4, BZ1 + 7], look: [0, 2.2, BZ1 - 4] }, to: { pos: [0, 3.6, BZ1 - 2], look: [0, 3, BZ0] }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 10, 0], radius: 34, radius2: 24, height: 2, height2: 8, a0: 1.2, a1: -0.4, lookY: 2 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [GOLD.x, 4, GOLD.z], radius: 22, radius2: 15, height: 3, height2: 5, a0: -0.5, a1: 0.6, lookY: 2 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [0, 8, 0], radius: 38, radius2: 30, height: 4, height2: 7, a0: 1.6, a1: 0.7, lookY: 3 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [0, 6, 0], radius: 32, radius2: 24, height: 6, height2: 9, a0: -1.4, a1: -0.4, lookY: 2 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 3, -10], radius: 70, radius2: 56, height: 30, height2: 22, a0: 0.7, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 6, 2], radius: 46, radius2: 32, height: 6, height2: 12, a0: -1.2, a1: 1.1, lookY: 4 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 6, 0], radius: 58, radius2: 46, height: 8, height2: 11, a0: -0.6, a1: 0.6, lookY: 9 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [TOPW.x, TOPW.y, TOPW.z], radius: 8, radius2: 4.5, height: 2.4, height2: 1.0, a0: -0.4, a1: 2.8, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.oldL, 12.5], [lbl.newL, 12.5], [lbl.pure, 12.5], [lbl.mirror, 12.5], [lbl.roofs, 12.5], [lbl.y2014, 12.5], [lbl.quake, 9.0], [lbl.rebuild, 12.5], [lbl.nine, 12.5], [lbl.y2070, 9.2]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    const sh = t >= tQuake && t < tQuake + 2.2 ? 1 - prog(t, tQuake, 2.2) : 0; if (sh > 0) { camera.position.x += Math.sin(t * 61) * 0.5 * sh; camera.position.y += Math.sin(t * 53) * 0.35 * sh; }
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(14) && t < T0(15)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(14) + 0.6, T0(15)); show(sub, t, T0(14) + 1.1, T0(15)); });
  dir.punch([T0(2), T0(4) + 1.0, T0(5) + 0.8, T0(6) + 1.4, T0(8) + 0.8, T0(9) + 1.4, tFall, T0(12) + 0.8].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 1.2, T0(3) + 0.6, T0(4) + 1.0, T0(5) + 0.8, T0(6) + 1.4, T0(8) + 0.2, T0(8) + 0.6, T0(8) + 1.0, T0(9) + 0.1, T0(9) + 1.4, T0(10) + 0.2, T0(11) + 1.0, T0(12) + 0.8, T0(12) + 2.0, T0(14) + 0.6, T0(15) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tQuake, type: 'thud' }, { t: tFall + 0.9, type: 'thud' }, { t: T0(13) + 0.3, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
