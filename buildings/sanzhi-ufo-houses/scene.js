// Sanzhi UFO houses, New Taipei — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();
  let sd = 1978; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  // ---------------- beach, sea, hills ----------------
  kit.plane(scene, [3000, 3000], 0x6fae55, [0, -0.05, -1500]);
  kit.plane(scene, [3000, 46], 0xecd9a8, [0, -0.02, 0]);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(3000, 1500), new THREE.MeshStandardMaterial({ color: 0x3f8fbf, roughness: 0.3 })); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.01, 773); scene.add(sea);
  const ripG = new THREE.RingGeometry(0.6, 0.9, 16), ripM = new THREE.MeshBasicMaterial({ color: 0xcfeeff, transparent: true, opacity: 0.55 });
  const rips = []; for (let n = 0; n < 340; n++) { const m = new THREE.Mesh(ripG, ripM); m.rotation.x = -Math.PI / 2; m.position.set((rnd() - 0.5) * 220, 0.01, 25 + rnd() * 110); m.userData.p = rnd(); scene.add(m); rips.push(m); }
  const waves = []; for (let n = 0; n < 3; n++) { const w = kit.box(scene, [400, 0.08, 0.8], 0xffffff, [0, 0, 26 + n * 3]); waves.push(w); }
  for (let n = 0; n < 14; n++) { const a = -1.3 + n * 0.2, r = 190; const m = new THREE.Mesh(new THREE.SphereGeometry(32 + rnd() * 22, 12, 8), kit.mat([0x4f8a4a, 0x5a9a52, 0x47804a][n % 3])); m.position.set(Math.sin(a) * r, -10, -Math.cos(a) * r); m.scale.y = 0.65; scene.add(m); }
  { const tg = new THREE.ConeGeometry(0.25, 0.8, 4), tm = [kit.mat(0x6fa84a), kit.mat(0x8ab85a)];
    for (let n = 0; n < 900; n++) { const x = (rnd() - 0.5) * 200, z = -24 - rnd() * 70; const m = new THREE.Mesh(tg, tm[n % 2]); m.position.set(x, 0.3, z); m.scale.setScalar(0.6 + rnd()); scene.add(m); }
    const pg = new THREE.SphereGeometry(0.18, 5, 4), pm = [kit.mat(0xd8c08a), kit.mat(0xf4ead0), kit.mat(0xb8a070)];
    for (let n = 0; n < 700; n++) { const m = new THREE.Mesh(pg, pm[n % 3]); m.position.set((rnd() - 0.5) * 200, 0.02, -22 + rnd() * 44); m.scale.set(1 + rnd(), 0.4, 1 + rnd()); scene.add(m); } }
  const palms = []; for (const [x, z] of [[-52, -14], [-46, 8], [50, -12], [56, 6], [-62, -2], [64, -6], [14, -18], [-20, -19]]) { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.45, 10, 7), kit.mat(0x8a6a4a)); tr.position.y = 5; tr.rotation.z = 0.08; g.add(tr); for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(0.6, 5, 4), kit.mat(0x4f8a3a)); lf.position.set(Math.cos(k * 0.9) * 1.9 + 0.4, 9.7, Math.sin(k * 0.9) * 1.9); lf.rotation.set(Math.sin(k * 0.9) * 1.25, 0, -Math.cos(k * 0.9) * 1.25); g.add(lf); } palms.push(g); }
  const clouds = new THREE.Group(); scene.add(clouds); for (let n = 0; n < 12; n++) { const c = new THREE.Group(); for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(5 + k * 1.5, 12, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.25 })); m.position.set(k * 5 - 5, Math.sin(k) * 1.5, 0); m.scale.y = 0.55; c.add(m); } c.position.set(-150 + n * 27, 40 + (n % 3) * 7, -110 + (n % 4) * 60); c.userData.x = c.position.x; clouds.add(c); }
  const gulls = []; for (let n = 0; n < 22; n++) { const b = new THREE.Group(); for (const xs of [-1, 1]) { const w = kit.box(b, [0.9, 0.06, 0.3], 0xffffff, [xs * 0.45, 0, 0], { center: true }); w.userData.xs = xs; } b.userData = { n, r: 34 + (n % 4) * 9, h: 17 + (n % 5) * 2.5, s: 0.22 + (n % 3) * 0.06 }; scene.add(b); gulls.push(b); }
  const POST = V3(4, 2.45, 20); kit.box(scene, [0.6, 2.4, 0.6], 0x8a6a4a, [4, 0, 20]);

  // ---------------- saucers ----------------
  const COLS = [0xf4a0bc, 0x8ac8f2, 0x9ade9a, 0xf8e070];
  const prof = [[0, -1.1], [1.4, -1.02], [2.8, -0.7], [3.8, -0.15], [4.0, 0.05], [3.6, 0.45], [2.6, 0.85], [1.2, 1.08], [0, 1.15]].map(([x, y]) => new THREE.Vector2(x, y));
  const saucerG = new THREE.LatheGeometry(prof, 28);
  const winG = new THREE.SphereGeometry(1, 10, 8), winM = new THREE.MeshStandardMaterial({ color: 0x223a55, roughness: 0.2, metalness: 0.3 });
  const legM = kit.mat(0xb8b8b0), conM = new THREE.MeshStandardMaterial({ color: 0x8a8a86, roughness: 0.9 });
  const mkTop = (mat) => { const top = new THREE.Group(); const body = new THREE.Mesh(saucerG, mat); body.castShadow = true; top.add(body);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; const w = new THREE.Mesh(winG, winM); w.position.set(Math.sin(a) * 3.55, 0.3, Math.cos(a) * 3.55); w.rotation.y = a; w.rotation.x = -0.45; w.scale.set(0.62, 0.3, 0.12); top.add(w); }
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.25, 12), mat); hatch.position.y = 1.15; top.add(hatch); return top; };
  const N = 10, ups = [];
  const saucers = [];
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group(); g.position.set(-36 + i * 8, 0, (i % 2 ? 3 : -2) + (rnd() - 0.5) * 2); g.rotation.y = rnd() * 6; scene.add(g);
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45, transparent: true, opacity: 1 });
    const base = new THREE.Group(); g.add(base);
    for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 3.4, 6), legM); l.position.set(Math.sin(a) * 2.2, 1.7, Math.cos(a) * 2.2); l.rotation.set(Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15); l.castShadow = true; base.add(l); }
    for (let k = 0; k < 6; k++) kit.box(base, [1.2, 0.18, 0.7], 0xc8c8c0, [4.2, k * 0.55, 0.0 + k * 0.0], {}).position.x = 4.6 - k * 0.45;
    const top = mkTop(mat); top.position.y = 4.2; g.add(top);
    const shell = new THREE.Mesh(saucerG, conM); shell.scale.setScalar(0.86); shell.visible = false; top.add(shell);
    let up = null, upMat = null;
    if (i === 2 || i === 5 || i === 8) { upMat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45 }); up = new THREE.Group(); g.add(up); const col = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.0, 10), legM); col.position.y = 6.6; up.add(col);
      for (let k = 0; k < 10; k++) { const a = k * 0.62; const st = kit.box(up, [1.1, 0.15, 0.6], 0xe0e0d8, [Math.cos(a) * 4.6, 4.6 + k * 0.42, Math.sin(a) * 4.6], { center: true }); st.rotation.y = -a; }
      const t2 = mkTop(upMat); t2.position.y = 8.6; up.add(t2); up.visible = false; up.userData.top = t2; }
    const col = new THREE.Color(COLS[i % 4]);
    saucers.push({ g, top, mat, base, shell, up, upMat, col, i });
  }
  const GREY = new THREE.Color(0xf2f2ee), DIRT = new THREE.Color(0x8f8a78);
  // cabins (S1-S4)
  const cabins = saucers.map(({ g }) => { const c = new THREE.Group(); c.position.copy(g.position); scene.add(c); kit.box(c, [5, 3, 4], 0xc89a6a, [0, 0, 0]); const r = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3), kit.mat(0x7a4a2a)); r.rotation.x = -Math.PI / 2; r.rotation.y = 0; r.scale.set(3.4, 4.4, 1.4); r.rotation.order = 'YXZ'; r.position.y = 3.7; r.rotation.z = 0; r.castShadow = true; c.add(r); kit.box(c, [1, 1.9, 0.1], 0x5a3a22, [0, 0, 2.05]); kit.box(c, [1, 0.8, 0.1], 0x9fd0ff, [1.6, 1.2, 2.05]); c.visible = false; return c; });
  // officers
  const officers = []; for (let n = 0; n < 5; n++) { const p = kit.person(scene, [0, 0, 0], 0.95); kit.box(p, [0.7, 0.2, 0.7], 0xf4f4f4, [0, 1.9, 0]); p.visible = false; p.userData.n = n; officers.push(p); }
  // crane
  const crane = new THREE.Group(); crane.position.set(18, 0, -10); scene.add(crane); crane.visible = false;
  { kit.box(crane, [1.2, 18, 1.2], 0xf2b81a, [0, 0, 0]); const jib = new THREE.Group(); jib.position.y = 18; crane.add(jib); kit.box(jib, [16, 0.8, 0.8], 0xf2b81a, [4, 0, 0], { center: true }); kit.box(jib, [2, 1.6, 1.4], 0x555555, [-3, 0, 0], { center: true }); kit.rod(jib, [10, 0, 0], [10, -9, 0], 0.05, 0x333333); kit.box(jib, [1.4, 0.8, 1.4], 0x777777, [10, -9.6, 0], { center: true }); crane.userData.jib = jib; }
  const cash = []; for (let n = 0; n < 16; n++) cash.push(L('$', [0, 0, 0], 1.3, { color: '#7fe08a' }));
  // decay
  const weeds = []; for (let n = 0; n < 160; n++) { const m = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 4), kit.mat(n % 2 ? 0x5a8a3a : 0x6f9a42)); const s = saucers[n % N]; const a = rnd() * 6.283, r = 1 + rnd() * 4; m.position.set(s.g.position.x + Math.cos(a) * r, 0.7, s.g.position.z + Math.sin(a) * r); m.visible = false; m.userData.n = n; scene.add(m); weeds.push(m); }
  const ghosts = []; for (let n = 0; n < 6; n++) ghosts.push(L('BOO', [0, 0, 0], 1.2, { color: '#e8e8ff' }));
  // photographers
  const photogs = []; for (let n = 0; n < 4; n++) { const p = kit.person(scene, [-14 + n * 9, 0, 11 + (n % 2) * 2], 0.95); kit.box(p, [0.5, 0.35, 0.3], 0x222222, [0, 1.4, -0.35]); p.rotation.y = Math.PI; p.visible = false; photogs.push(p); }
  const flashes = photogs.map(() => L('✸', [0, 0, 0], 2.0, { color: '#ffffff' }));
  // bulldozers
  const dozers = [0, 1].map(k => { const d = new THREE.Group(); scene.add(d); kit.box(d, [4, 1.8, 2.6], 0xf2c01a, [0, 0.5, 0]); kit.box(d, [1.8, 1.4, 2.2], 0x333333, [-0.6, 2.3, 0]); kit.box(d, [0.4, 1.6, 3.4], 0x777777, [2.5, 0.1, 0]); for (const zs of [-1, 1]) kit.box(d, [4.4, 0.9, 0.6], 0x222222, [0, 0, zs * 1.4]); d.visible = false; d.userData.k = k; return d; });
  const dust = []; for (let n = 0; n < 24; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xd8c8a0, transparent: true, opacity: 0.6 })); m.visible = false; m.userData.n = n; scene.add(m); dust.push(m); }

  // ---------------- labels, Gus ----------------
  const lbl = {
    y1978: L('1978', [POST.x - 2.6, POST.y + 2.4, POST.z], 2.0), tw: L('TAIWAN', [POST.x - 2.6, POST.y + 1.0, POST.z], 0.9, { color: '#ffd23a' }),
    future: L('MAKE IT FUTURISTIC', [0, 14, 0], 2.0, { color: '#7fd8ff' }), futuro: L('FUTURO · 1968', [0, 14, 0], 2.4, { color: '#ffd23a' }),
    oval: L('OVAL WINDOWS', [0, 14, 0], 2.2, { color: '#ffffff' }), concrete: L('CONCRETE INSIDE', [0, 14, 0], 2.2, { color: '#ff9a6a' }),
    stack: L('STACKED!', [0, 14, 0], 2.6, { color: '#ffd23a' }), candy: L('CANDY COLOURS', [0, 14, 0], 2.6, { color: '#ff8ac0' }),
    y1980: L('1980', [0, 14, 0], 3.0), broke: L('BANKRUPT', [0, 14, 0], 2.4, { color: '#ff5a4a' }), aband: L('ABANDONED', [0, 14, 0], 2.4, { color: '#c8c8b0' }),
    save: L('SAVE ONE?', [0, 14, 0], 2.4, { color: '#7fff9a' }), y2008: L('2008', [0, 14, 0], 3.0), flat: L('FLATTENED', [0, 14, 0], 2.4, { color: '#ff5a4a' }),
  };
  const gus = kit.pigeon(scene, 0.8);
  const wowB = B('Whoa!', [0, 0, 0], 1.0), nextB = B('Next?', [0, 0, 0], 1.3);
  const title = L('SANZHI UFO HOUSES', [0, 0, 0], 2.7), sub = L('New Taipei, Taiwan · 1978', [0, 0, 0], 1.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  const HERO = saucers[4];
  const tMorph = T0(4) + 0.4, tStop = T0(10) + 0.6, tDoz = T0(13) + 0.4, tLift = T0(14) + 0.9;
  const dozX = t => lerp(-58, 52, prog(t, tDoz, D(13) + 0.3));
  const tmp = new THREE.Color();
  on(t => {
    clouds.children.forEach((c, n) => { c.position.x = ((c.userData.x + t * (3 + n % 3) + 170) % 340) - 170; });
    rips.forEach(m => { const k = (t * 0.55 + m.userData.p) % 1; m.scale.setScalar(0.4 + k * 2.6); });
    waves.forEach((w, n) => { const k = (t * 0.3 + n / 3) % 1; w.position.z = 34 - k * 12; w.scale.y = 1; });
    palms.forEach((p, n) => { p.rotation.z = Math.sin(t * 1.1 + n) * 0.025; });
    gulls.forEach(b => { const { n, r, h, s } = b.userData; const a = t * s + n * 0.5; b.position.set(Math.cos(a) * r, h + Math.sin(t * 2 + n) * 0.8, Math.sin(a) * r * 0.6); b.rotation.y = -a; b.children.forEach(w => { w.rotation.z = w.userData.xs * Math.sin(t * 11 + n) * 0.6; }); });
    show(lbl.y1978, t, 0.5, T0(1)); show(lbl.tw, t, 1.3, T0(1));
    // cabins
    cabins.forEach((c, i) => { const a = T0(1) + 0.3 + i * 0.12; c.visible = t >= a && t < tMorph + 0.6; if (c.visible) kit.popScale(c, Math.max(0.01, t < tMorph ? prog(t, a, 0.45, ease.back) : 1 - prog(t, tMorph + i * 0.03, 0.4, ease.in))); });
    officers.forEach(p => { const n = p.userData.n; p.visible = t >= T0(3) && t < T0(4) + 0.5; if (p.visible) { pop(p, t, T0(3) + n * 0.12); p.position.set(-14 + n * 4 + (t - T0(3)) * 1.2, 0, 9); p.rotation.y = Math.PI / 2; } });
    show(lbl.future, t, T0(3) + 0.8, T0(4));
    // saucers
    const decay = prog(t, T0(11), D(11) + D(12) * 0.5) * (t < tLift - 0.4 ? 1 : 0);
    saucers.forEach(s => { const { g, top, mat, base, shell, up, upMat, col, i } = s; const a = tMorph + 0.2 + i * 0.1; g.visible = t >= a; if (!g.visible) return;
      // squash by bulldozer, restored for finale
      const bx = dozX(t); let sq = 1; if (t >= tDoz && t < tLift - 0.5 && bx > g.position.x - 2) sq = Math.max(0.08, 1 - prog(bx, g.position.x - 2, 4)); if (t >= tLift - 0.5) sq = Math.min(1, prog(t, tLift - 0.5, 0.4, ease.back) + 0.08);
      kit.popScale(g, prog(t, a, 0.5, ease.back)); if (t > a + 0.5) g.scale.set(1, sq, 1);
      // colour
      const ck = prog(t, T0(9) + 0.2 + i * 0.12, 0.4); tmp.copy(GREY).lerp(col, ck).lerp(DIRT, decay * 0.75); mat.color.copy(tmp); if (upMat) { const c2 = new THREE.Color(COLS[(i + 1) % 4]); upMat.color.copy(GREY).lerp(c2, ck).lerp(DIRT, decay * 0.75); }
      // cutaway
      const cut = s === HERO && t >= T0(6) + 0.3 && t < T0(7) + 0.3; mat.opacity = cut ? 0.28 : 1; mat.depthWrite = !cut; shell.visible = cut;
      if (up) { up.visible = t >= T0(8) + 0.2; if (up.visible) { const k = prog(t, T0(8) + 0.2 + (i % 3) * 0.3, 0.7, ease.back); up.scale.set(1, Math.max(0.01, k), 1); } }
      // lift-off
      base.visible = t < tLift + 1.5;
      if (t >= tLift) { const u = t - tLift - i * 0.12; const ly = u > 0 ? (s === HERO ? Math.min(12, u * u * 1.6) : Math.min(34, u * u * 1.4)) : 0; top.position.y = 4.2 + ly; top.rotation.y = u > 0 ? u * 3 : 0; if (up) { up.position.y = ly * 1.3; up.rotation.y = -top.rotation.y; } } else { top.position.y = 4.2; top.rotation.y = 0; if (up) { up.position.y = 0; up.rotation.y = 0; } }
    });
    show(lbl.futuro, t, tMorph + 0.8, T0(5)); show(lbl.oval, t, T0(5) + 0.8, T0(6)); show(lbl.concrete, t, T0(6) + 0.8, T0(7) + 0.3);
    show(lbl.stack, t, T0(8) + 1.0, T0(9)); show(lbl.candy, t, T0(9) + 0.8, T0(10));
    crane.visible = t >= T0(8) && t < T0(13) + 0.5; if (crane.visible) { pop(crane, t, T0(8)); crane.userData.jib.rotation.y = t < tStop ? Math.sin(t * 0.8) * 0.8 : Math.sin(tStop * 0.8) * 0.8; crane.rotation.z = t > T0(11) ? -Math.min(0.06, (t - T0(11)) * 0.02) : 0; }
    cash.forEach((c, n) => { const a = tStop + n * 0.08; c.visible = t >= a && t < a + 3; if (c.visible) { const u = t - a; c.position.set(18 + Math.sin(n * 2.3) * (2 + u * 4), 5 + u * 5 + Math.sin(u * 4 + n) * 0.5, -10 + Math.cos(n * 2.3) * (2 + u * 4)); } });
    show(lbl.y1980, t, T0(10) + 0.2, T0(11)); show(lbl.broke, t, tStop, T0(11));
    weeds.forEach(m => { const a = T0(11) + 0.3 + (m.userData.n % 40) * 0.04; m.visible = t >= a && t < tDoz + 1.5; if (m.visible) m.scale.set(1, Math.max(0.01, prog(t, a, 0.8, ease.out)), 1); });
    ghosts.forEach((g, n) => { g.visible = t >= T0(11) + 1 && t < T0(12) + 0.5; if (g.visible) { const s = saucers[n * 2 % N]; g.position.set(s.g.position.x + Math.sin(t * 1.5 + n) * 2, 8 + Math.sin(t * 2 + n) * 1, s.g.position.z); } });
    show(lbl.aband, t, T0(11) + 0.8, T0(12));
    photogs.forEach((p, n) => { show(p, t, T0(12) + n * 0.15, T0(13) + 0.3); }); flashes.forEach((f, n) => { const k = ((t - T0(12)) * 1.6 + n * 0.37) % 1; f.visible = photogs[n].visible && k < 0.18; if (f.visible) f.position.copy(photogs[n].position).add(V3(0, 1.6, -0.8)); });
    show(lbl.save, t, T0(12) + 1.2, T0(13));
    dozers.forEach(d => { const k = d.userData.k; d.visible = t >= tDoz - 0.3 && t < tLift - 0.5; if (d.visible) d.position.set(dozX(t) - k * 12, 0, k ? 4 : -2); });
    dust.forEach(m => { const n = m.userData.n; const s = saucers[n % N]; const a = tDoz + (s.g.position.x + 60) / 110 * (D(13) + 0.3) + (n >= N ? 0.25 : 0); m.visible = t >= a && t < a + 1.4; if (m.visible) { const u = t - a; m.position.set(s.g.position.x + (n % 3 - 1) * 1.5, 1 + u * 1.5, s.g.position.z); m.scale.setScalar(1 + u * 2.5); m.material.opacity = 0.6 * (1 - u / 1.4); } });
    show(lbl.y2008, t, T0(13) + 0.2, T0(14)); show(lbl.flat, t, T0(13) + 1.4, T0(14));
    // Gus
    gus.visible = false; wowB.visible = false; nextB.visible = false;
    if (t < T0(1)) { gus.visible = true; gus.position.copy(POST); gus.rotation.set(0, Math.PI + Math.sin(t * 1.6) * 0.4, 0); gus.userData.flap(t, false); }
    else if (t >= T0(5) && t < T0(6)) { gus.visible = true; const hp = HERO.g.position; gus.position.set(hp.x + 1.2, 4.2 + 1.15 + 0.12, hp.z + 0.4); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, false); wowB.position.copy(gus.position).add(V3(1.6, 1.0, 0)); show(wowB, t, T0(5) + 0.4, T0(6)); }
    else if (t >= T0(15) - 0.5) { gus.visible = true; HERO.top.updateMatrixWorld(); const tp = V3(0, 1.3, 0).applyMatrix4(HERO.top.matrixWorld); const k = prog(t, T0(15) - 0.5, 0.9, ease.out); gus.position.copy(tp).add(V3(lerp(4, 0, k), lerp(4, 0, k), lerp(4, 0, k))); gus.rotation.set(0, 0.3, 0); gus.userData.flap(t, k < 0.98); nextB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(nextB, t, T0(15) + 0.5, 1e9); }
    setGolden(prog(t, T0(14) - 0.2, 1.6));
  });

  // ---------------- camera ----------------
  const H = HERO.g.position;
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [POST.x, POST.y + 0.4, POST.z], radius: 3.2, radius2: 15, height: 0.6, height2: 3, a0: 0.6, a1: -2.2, lookY: -0.6 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 3, 0], radius: 50, radius2: 36, height: 9, height2: 12, a0: 1.21, a1: -0.81, lookY: 0 }, push: 0 })
    .add({ t0: T0(2), orbit: { center: [H.x, 2, H.z], radius: 20, radius2: 14, height: 2, height2: 2, a0: -0.6, a1: 0.7, lookY: 0 }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [-6, 2, 6], radius: 22, radius2: 16, height: 3, height2: 5, a0: 1.52, a1: 0.08, lookY: 1 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 4, 0], radius: 56, radius2: 40, height: 10, height2: 14, a0: -1.43, a1: 1.33, lookY: 0 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [H.x, 4.5, H.z], radius: 13, radius2: 10, height: 1.5, height2: 3.5, a0: -0.87, a1: 0.87, lookY: 0.5 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [H.x, 4.2, H.z], radius: 12, radius2: 10, height: 6, height2: 7.5, a0: -0.55, a1: 0.55, lookY: 0 }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 5, 0], radius: 46, radius2: 36, height: 14, height2: 10, a0: 0.78, a1: -0.38, lookY: 0 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [saucers[5].g.position.x, 6, saucers[5].g.position.z], radius: 26, radius2: 18, height: 3, height2: 7, a0: -1.88, a1: 0.58, lookY: 1 }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [0, 5, 0], radius: 52, radius2: 40, height: 6, height2: 12, a0: 1.68, a1: -0.78, lookY: 1 }, push: 0 })
    .add({ t0: T0(10), orbit: { center: [10, 7, -4], radius: 40, radius2: 30, height: 5, height2: 9, a0: -0.65, a1: 0.95, lookY: 3 }, push: 0 })
    .add({ t0: T0(11), orbit: { center: [-8, 4, 0], radius: 34, radius2: 24, height: 3, height2: 5, a0: 1.35, a1: -0.25, lookY: 1 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 3, 6], radius: 32, radius2: 24, height: 4, height2: 6, a0: -1.19, a1: 0.69, lookY: 1 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 3, 0], radius: 54, radius2: 44, height: 16, height2: 12, a0: 0.7, a1: -0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 10, 0], radius: 58, radius2: 46, height: 2, height2: 6, a0: -1.01, a1: 1.01, lookY: 6 }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [0, 18, 0], radius: 66, radius2: 56, height: 2, height2: 4, a0: 0.7, a1: -0.6, lookY: 8 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [H.x, 4.2 + 12 + 1.3, H.z], radius: 8, radius2: 5, height: 2.0, height2: 1.0, a0: -0.4, a1: 2.4, lookY: 0.4 }, push: 0 });
  const PIN = [[lbl.future, 12.5], [lbl.futuro, 12.5], [lbl.oval, 12.5], [lbl.concrete, 12.5], [lbl.stack, 12.5], [lbl.candy, 12.5], [lbl.y1980, 12.5], [lbl.broke, 9.2], [lbl.aband, 12.5], [lbl.save, 12.5], [lbl.y2008, 12.5], [lbl.flat, 9.2]];
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t); camera.rotateZ(Math.sin(t * 0.9) * 0.045);
    camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
    PIN.forEach(([l, up]) => { if (l.visible) l.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, up); });
    if (t >= T0(15) && t < T0(16)) { title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.8); } } };
  on(t => { show(title, t, T0(15) + 0.4, T0(16)); show(sub, t, T0(15) + 0.9, T0(16)); });
  dir.punch([T0(2), tMorph + 0.8, T0(6) + 0.8, T0(8) + 1.0, T0(9) + 0.8, tStop, T0(13) + 1.4, tLift].map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.5, 1.3, T0(1) + 0.3, T0(1) + 0.8, T0(3) + 0.8, tMorph + 0.3, tMorph + 0.8, T0(5) + 0.4, T0(5) + 0.8, T0(6) + 0.8, T0(8) + 0.3, T0(8) + 1.0, T0(9) + 0.8, T0(10) + 0.2, T0(11) + 0.8, T0(12) + 1.2, T0(13) + 0.2, T0(15) + 0.4, T0(16) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tStop, type: 'thud' }, { t: T0(13) + 1.4, type: 'thud' }, { t: tLift, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
