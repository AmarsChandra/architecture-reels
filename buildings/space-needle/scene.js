// Space Needle, Seattle — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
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
  scene.fog.near = 500; scene.fog.far = 2600; camera.far = 5000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 1400 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- world: Seattle Center ----------------
  const HOLE = 30;                                         // ground opening over the foundation pit
  const world = new THREE.Group(); scene.add(world);
  const gMat = kit.mat(P.grass);
  for (const [w, d, x, z] of [[6000, 3000 - HOLE, 0, 1500 + HOLE / 2], [6000, 3000 - HOLE, 0, -1500 - HOLE / 2], [3000 - HOLE, HOLE * 2, 1500 + HOLE / 2, 0], [3000 - HOLE, HOLE * 2, -1500 - HOLE / 2, 0]])
    { const m = kit.plane(world, [w, d], 0, [x, -0.05, z]); m.material = gMat; }
  const lid = kit.plane(world, [HOLE * 2, HOLE * 2], P.concrete, [0, -0.04, 0]);
  const plaza = new THREE.Mesh(new THREE.RingGeometry(HOLE + 0.1, 70, 48), kit.mat(P.concrete)); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; world.add(plaza);
  kit.water(world, [3000, 6000], [-1900, -0.6, 0]);                                   // Elliott Bay / Puget Sound
  kit.city(world, [150, 300, 1200, 1300], { seed: 62, minH: 20, maxH: 200, cell: 55, fill: 0.7 });
  kit.city(world, [-380, -900, 900, -200], { seed: 63, minH: 8, maxH: 40, cell: 45, fill: 0.6 });
  kit.city(world, [-380, 160, 140, 900], { seed: 64, minH: 8, maxH: 50, cell: 45, fill: 0.55 });
  const rainier = new THREE.Mesh(new THREE.ConeGeometry(900, 1300, 10), kit.mat(0x9aa4b0)); rainier.position.set(1700, 0, 3400); scene.add(rainier);
  const snow = new THREE.Mesh(new THREE.ConeGeometry(360, 520, 10), kit.mat(0xffffff)); snow.position.set(1700, 1300 - 260 - 0.01, 3400); scene.add(snow);
  const rT = rng(5); for (let i = 0; i < 80; i++) { const a = rT() * Math.PI * 2, r = 80 + rT() * 70; kit.tree(world, [Math.cos(a) * r, 0, Math.sin(a) * r], 2 + rT() * 1.5); }
  // monorail
  const MZ = 95;
  for (let x = -400; x <= 400; x += 40) kit.box(world, [2.5, 9, 2.5], 0xd9d4cb, [x, 0, MZ]);
  kit.box(world, [820, 1.6, 2.2], 0xd9d4cb, [0, 9, MZ]);
  const mono = new THREE.Group(); world.add(mono);
  kit.box(mono, [36, 4, 3.4], 0xe8402f, [0, 10.6, 0]); kit.box(mono, [36.2, 1.3, 3.5], 0x2d3a46, [0, 12.6, 0]);
  on(t => mono.position.set(-400 + ((t * 16) % 800), 0, MZ));
  const crowd = kit.crowd(world, 200, [-68, -68, 68, 68], 0, 8).filter(p => Math.hypot(p.position.x, p.position.z) > HOLE + 4 && Math.hypot(p.position.x, p.position.z) < 68);
  crowd.forEach((p, n) => { p.userData.a0 = Math.atan2(p.position.z, p.position.x); p.userData.r0 = Math.hypot(p.position.x, p.position.z); p.userData.v = (n % 2 ? 1 : -1) * 0.03; });
  on(t => crowd.forEach((p, n) => { const U = p.userData, a = U.a0 + U.v * t; p.position.set(Math.cos(a) * U.r0, Math.abs(Math.sin(t * 9 + n)) * 0.12, Math.sin(a) * U.r0); }));

  // ---------------- the Needle ----------------
  const needle = new THREE.Group(); scene.add(needle);
  const steel = kit.mat(0xf1efe9), steelD = kit.mat(0xdcd8cf);
  const WAIST = 112, SAU = 150, TOP = 184;
  const legs = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const a = i * Math.PI * 2 / 3, pts = [[0, 20, 0.15], [60, 11, 0.12], [WAIST, 4.5, 0.05], [SAU, 12, 0.11]];
    const P3 = pts.map(([y, r, da]) => V3(Math.cos(a + s * da * (1 + 3 / r)) * r, y, Math.sin(a + s * da * (1 + 3 / r)) * r));
    for (let k = 0; k < 3; k++) { const m = kit.rod(needle, P3[k].toArray(), P3[k + 1].toArray(), 0.9, 0, { material: steel, shadow: true }); m.userData.k = k; legs.push(m); }
  }
  const coreM = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, SAU + 6, 12), steelD); coreM.position.y = (SAU + 6) / 2; coreM.castShadow = true; needle.add(coreM);
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(10, 10, 2.5, 24), steel); halo.position.y = 30; halo.castShadow = true; needle.add(halo);
  const top = new THREE.Group(); top.position.y = SAU; needle.add(top);
  const tcyl = (r1, r2, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 48), mat); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; top.add(m); return m; };
  const underMat = new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.85, transparent: true });
  const under = tcyl(21, 8, 6, 0, underMat);
  const glassBand = tcyl(21.5, 21.5, 6, 6, new THREE.MeshStandardMaterial({ color: 0x5f88a8, roughness: 0.2, transparent: true, opacity: 0.85 }));
  const roofC = tcyl(4, 22, 6, 12, kit.mat(0xf2a43a));
  const spire = kit.rod(top, [0, 18, 0], [0, TOP - SAU, 0], 0.7, 0xf1efe9, { shadow: true });
  // glass floor ring (The Loupe)
  const loupe = new THREE.Group(); loupe.position.y = 6.1; top.add(loupe);
  const lC = document.createElement('canvas'); lC.width = lC.height = 256; const lg = lC.getContext('2d');
  lg.fillStyle = 'rgba(190,225,245,0.35)'; lg.fillRect(0, 0, 256, 256); lg.strokeStyle = '#2d3238'; lg.lineWidth = 5;
  for (let n = 0; n < 16; n++) { const a = n / 16 * Math.PI * 2; lg.beginPath(); lg.moveTo(128 + Math.cos(a) * 50, 128 + Math.sin(a) * 50); lg.lineTo(128 + Math.cos(a) * 128, 128 + Math.sin(a) * 128); lg.stroke(); }
  const lT = new THREE.CanvasTexture(lC); lT.colorSpace = THREE.SRGBColorSpace;
  const loupeM = new THREE.Mesh(new THREE.RingGeometry(9, 21, 48, 1), new THREE.MeshBasicMaterial({ map: lT, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  loupeM.rotation.x = -Math.PI / 2; loupe.add(loupeM);
  const lFloor = new THREE.Mesh(new THREE.RingGeometry(9, 21, 48, 1), kit.mat(0xd8d2c6)); lFloor.rotation.x = -Math.PI / 2; lFloor.position.y = 6.05; top.add(lFloor);
  // elevators
  const cabs = [0, 1].map(n => kit.box(needle, [2.2, 3, 2.2], 0xf2b632, [Math.cos(n * Math.PI + 0.5) * 4.2, 0, Math.sin(n * Math.PI + 0.5) * 4.2], { center: true, unique: true, emissive: 0xffa400, emissiveIntensity: 0.4 }));
  // foundation pit
  const pit = new THREE.Group(); scene.add(pit); pit.visible = false;
  const dirt = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, side: THREE.DoubleSide, roughness: 1 });
  const PD = 9.1, PW = 18.3;
  const pitBottom = new THREE.Mesh(new THREE.PlaneGeometry(HOLE * 2, HOLE * 2), dirt); pitBottom.rotation.x = -Math.PI / 2; pitBottom.position.y = -PD - 3; pit.add(pitBottom);
  for (let k = 0; k < 4; k++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(HOLE * 2, PD + 3), dirt); w.position.set(Math.sin(k * Math.PI / 2) * HOLE, -(PD + 3) / 2, Math.cos(k * Math.PI / 2) * HOLE); w.rotation.y = k * Math.PI / 2; pit.add(w); }
  const fMat = new THREE.MeshStandardMaterial({ color: 0xbdb8ae, roughness: 0.9 });
  const found = new THREE.Mesh(new THREE.CylinderGeometry(PW, PW, PD, 32), fMat); found.castShadow = found.receiveShadow = true; pit.add(found);
  const bolts = [];
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    const a = i * Math.PI * 2 / 3 + s * 0.15 * (1 + 3 / 20);
    for (let b = 0; b < 12; b++) { const ba = a + (b - 5.5) * 0.012, rr = 20 + ((b % 3) - 1) * 0.7;
      const m = kit.rod(scene, [Math.cos(ba) * rr, -PD, Math.sin(ba) * rr], [Math.cos(ba) * rr, 0.6, Math.sin(ba) * rr], 0.12, 0xc9b037, { shadow: false }); m.visible = false; bolts.push(m); }
  }
  // ---------------- props ----------------
  const napC = document.createElement('canvas'); napC.width = napC.height = 256; const ng = napC.getContext('2d');
  ng.fillStyle = '#fbfbf6'; ng.fillRect(0, 0, 256, 256); ng.strokeStyle = '#c9d6e2'; ng.lineWidth = 3; for (let k = 16; k < 256; k += 32) { ng.strokeRect(k, k, 256 - 2 * k, 256 - 2 * k); }
  ng.strokeStyle = '#1d4f91'; ng.lineWidth = 7; ng.beginPath(); ng.ellipse(128, 95, 55, 62, 0, 0, Math.PI * 2); ng.stroke();
  ng.beginPath(); ng.moveTo(128, 157); ng.bezierCurveTo(110, 190, 150, 210, 128, 245); ng.stroke();
  const napT = new THREE.CanvasTexture(napC); napT.colorSpace = THREE.SRGBColorSpace;
  const napkin = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 8, 8), new THREE.MeshStandardMaterial({ map: napT, side: THREE.DoubleSide })); scene.add(napkin);
  const napBase = Float32Array.from(napkin.geometry.attributes.position.array);
  const balloon = new THREE.Group(); scene.add(balloon); balloon.visible = false;
  const bal = new THREE.Mesh(new THREE.SphereGeometry(26, 32, 20), kit.mat(0xe8402f)); bal.scale.y = 1.12; bal.castShadow = true; balloon.add(bal);
  for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(26.2, 32, 20, k / 8 * Math.PI * 2, 0.15), kit.mat(0xffffff)); s.scale.y = 1.12; balloon.add(s); }
  const tether = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.4, 0x333333); tether.visible = false;
  const xBal = L('✕', [0, 150, 0], 40, { color: '#ff4a2e', stroke: '#ffffff' });
  const streaks = []; for (let n = 0; n < 40; n++) { const m = kit.box(scene, [16, 0.4, 0.4], 0xffffff, [0, 0, 0], { center: true }); m.castShadow = false; m.visible = false; streaks.push({ m, y: 20 + (n * 37) % 160, z: -80 + (n * 53) % 160, x0: (n * 97) % 400 }); }
  const lbl605 = L('605 FT', [0, 0, 0], 22);
  const dimBar = kit.rod(scene, [-45, 0, 20], [-45, TOP, 20], 0.8, 0xffffff); dimBar.visible = false;
  const lblTop = L('TOP-HEAVY!', [0, TOP + 6, 0], 16, { color: '#ffb3a6' });
  const lbl30 = L('30 FT DEEP', [0, 0, 0], 4.2), lbl120 = L('120 FT ACROSS', [0, 0, 0], 4.2);
  const trucks = [];
  for (let n = 0; n < 14; n++) { const g = new THREE.Group(); scene.add(g); kit.box(g, [3, 3, 2.6], 0xffffff, [3.5, 0, 0]); kit.box(g, [6, 1, 2.6], 0x555b61, [-0.5, 0, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.0, 5, 10), kit.mat(0xf2c14e)); drum.rotation.z = Math.PI / 2 - 0.25; drum.position.set(-1, 2.6, 0); drum.castShadow = true; g.add(drum);
    g.userData.drum = drum; g.visible = false; trucks.push(g); }
  const lbl467 = L('467 TRUCKS', [0, 26, 0], 8), lbl12 = L('12 HOURS', [0, 17, 0], 6);
  const lbl72 = L('72 BOLTS × 30 FT', [0, 0, 0], 5);
  const cog = new THREE.Group(); scene.add(cog); cog.visible = false;
  const cgC = document.createElement('canvas'); cgC.width = cgC.height = 64; const cgx = cgC.getContext('2d');
  for (let q = 0; q < 4; q++) { cgx.fillStyle = q % 2 ? '#111' : '#ffd23a'; cgx.beginPath(); cgx.moveTo(32, 32); cgx.arc(32, 32, 32, q * Math.PI / 2, (q + 1) * Math.PI / 2); cgx.fill(); }
  const cgT = new THREE.CanvasTexture(cgC); cgT.colorSpace = THREE.SRGBColorSpace;
  const cogDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: cgT, depthTest: false })); cogDisc.scale.set(7, 7, 1); cogDisc.renderOrder = 9; cog.add(cogDisc);
  const lbl5 = L('5 FT', [0, 0, 0], 8);
  const lbl200 = L('200 MPH', [0, TOP + 14, 0], 16), lbl91 = L('M 9.1', [0, 48, 0], 14);
  const queue = []; for (let n = 0; n < 40; n++) { const p = kit.person(scene, [0, 0, 0], 1.6); p.visible = false; queue.push(p); }
  const lbl41 = L('41 SEC', [0, 0, 0], 8);
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const stars = [0, 1, 2].map(n => { const m = kit.box(scene, [0.5, 0.5, 0.5], 0xffd23a, [0, 0, 0], { center: true, unique: true, emissive: 0xffd23a, emissiveIntensity: 0.8 }); m.visible = false; return m; });
  const lbl400 = L('≈ 400 DAYS', [0, 110, 0], 24);
  const fw = []; for (let n = 0; n < 6; n++) { const g = new THREE.Group(); scene.add(g); g.visible = false;
    for (let k = 0; k < 14; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(3.2, 6, 4), new THREE.MeshBasicMaterial({ color: [0xff5a3d, 0xffd23a, 0x6cc3ff, 0xff7ad9, 0x7dff9a, 0xffffff][n] })); m.userData.d = V3(Math.sin(k * 2.4) * Math.cos(k * 1.1), Math.cos(k * 2.4), Math.sin(k * 1.1) * Math.sin(k * 2.4)).normalize(); g.add(m); }
    g.userData.c = V3(Math.cos(n * 1.05) * 70, 170 + (n % 3) * 35, Math.sin(n * 1.05) * 70); fw.push(g); }
  const title = L('SPACE NEEDLE', [0, 0, 0], 16), sub = L('Seattle · 1962', [0, 0, 0], 8);
  const nextB = B('Next?', [0, 0, 0], 2.6);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const legsT = T0(4) + 0.2;
  let dirRef = null;
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(220, 420, 300);
    setGolden(prog(t, T0(18) - 0.2, 1.6));
    // S0 napkin flutters down, sketch → balloon
    napkin.visible = t < T0(1) + 0.4;
    if (napkin.visible) { const k = prog(t, 0, T0(1) + 0.4, ease.linear);
      const a = napkin.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) a[i + 2] = napBase[i + 2] + Math.sin(napBase[i] * 4 + t * 6) * 0.08 + Math.sin(napBase[i + 1] * 3 + t * 5) * 0.06;
      napkin.geometry.attributes.position.needsUpdate = true; napkin.geometry.computeVertexNormals();
      napkin.scale.setScalar(lerp(16, 20, k)); napkin.position.set(lerp(-14, 0, k), lerp(50, 42, k), lerp(28, 12, k)); napkin.lookAt(camera.position); napkin.rotateX(-0.3 + Math.sin(t * 1.3) * 0.2); napkin.rotateZ(Math.sin(t * 1.7) * 0.15); }
    // S1-S3 balloon
    const bIn = prog(t, T0(1), 1.0, ease.back), fly = prog(t, T0(3) + 2.4, 1.6, ease.in);
    balloon.visible = tether.visible = t >= T0(1) && t < T0(4) + 0.3;
    const wind = t >= T0(2) ? prog(t, T0(2), 0.8) : 0;
    const bx = Math.sin(t * 2.2) * 14 * wind + fly * 160, by = 110 + Math.sin(t * 1.4) * 3 + fly * 90;
    balloon.position.set(bx, by, 0); balloon.scale.setScalar(Math.max(0.01, bIn)); balloon.rotation.z = -Math.sin(t * 2.2) * 0.15 * wind;
    tether.visible = balloon.visible && fly < 0.05;
    if (tether.visible) { tether.position.set(0, 0, 0); const top_ = V3(bx, by - 29 * bIn, 0); tether.quaternion.setFromUnitVectors(V3(0, 1, 0), top_.clone().normalize()); tether.scale.y = top_.length(); }
    const shake = (t >= T0(3) && t < T0(4)) || (t >= T0(12) && t < T0(13)) ? Math.sin(t * 40) * 0.35 : 0;
    world.position.set(shake, 0, shake * 0.6);
    show(xBal, t, T0(3) + 2.6, T0(4)); xBal.position.set(60, 150, 0);
    streaks.forEach(s => { s.m.visible = (t >= T0(2) && t < T0(4)) || (t >= T0(12) && t < T0(13)); s.m.position.set(-200 + ((s.x0 + t * 160) % 400), s.y, s.z); });
    // S4 legs rise, top drops on
    needle.visible = t >= T0(4);
    legs.forEach((m, n) => { const k = prog(t, legsT + m.userData.k * 0.7 + (n % 6) * 0.04, 0.7, ease.out); kit.growRod(m, k); });
    coreM.scale.y = Math.max(0.001, prog(t, legsT, 2.0, ease.out)); coreM.position.y = (SAU + 6) / 2 * coreM.scale.y;
    halo.visible = t >= legsT + 1.0;
    const drop = prog(t, legsT + 2.2, 0.8, ease.in);
    top.visible = t >= legsT + 2.2; top.position.y = SAU + (1 - drop) * 60;
    kit.growRod(spire, prog(t, legsT + 3.0, 0.6, ease.out));
    dimBar.visible = t >= T0(4) + 3.4 && t < T0(5); if (dimBar.visible) kit.growRod(dimBar, prog(t, T0(4) + 3.4, 0.5, ease.out));
    lbl605.position.set(-45, TOP * 0.55, 20); show(lbl605, t, T0(4) + 3.6, T0(5));
    // S5 sway
    const sway = t >= T0(5) && t < T0(6) ? Math.sin((t - T0(5)) * 4.5) * 0.05 : 0; needle.rotation.z = sway;
    show(lblTop, t, T0(5) + 0.5, T0(6));
    // S6-S9 foundation
    const under_ = t >= T0(6) && t < T0(12);
    lid.visible = !under_; pit.visible = under_;
    const pour = prog(t, T0(7) + 0.4, D(7) + D(8) - 0.6, ease.inOut);
    found.scale.y = Math.max(0.01, pour); found.position.y = -PD - 3 + 3 + PD * pour / 2 - (0) ; found.position.y = -PD + PD * pour / 2;
    found.visible = t >= T0(7) + 0.4;
    lbl30.position.set(PW + 4, -PD / 2, 6); show(lbl30, t, T0(7) + 1.6, T0(8));
    lbl120.position.set(0, 4, PW + 6); show(lbl120, t, T0(7) + 3.2, T0(8));
    trucks.forEach((g, n) => { g.visible = t >= T0(8) && t < T0(9); const u = ((t - T0(8)) * 0.18 + n / trucks.length) % 1; const a = u * Math.PI * 2;
      g.position.set(Math.cos(a) * 40, 0, Math.sin(a) * 40); g.rotation.y = -a - Math.PI / 2; g.userData.drum.rotation.y = t * 4; });
    show(lbl467, t, T0(8) + 0.4, T0(9)); show(lbl12, t, T0(8) + 1.8, T0(9));
    bolts.forEach((m, n) => { m.visible = t >= T0(9) && t < T0(12); const k = prog(t, T0(9) + 0.2 + (n % 12) * 0.05, 0.9, ease.out); m.position.y = -PD - 12 * (1 - k) + 0.0; });
    lbl72.position.set(25, 8, 10); show(lbl72, t, T0(9) + 0.8, T0(10));
    // S10-S11 centre of gravity
    const cgOn = t >= T0(10) && t < T0(12);
    cog.visible = cgOn; const cgK = prog(t, T0(11) + 0.4, 2.4, ease.inOut); cog.position.set(0, lerp(120, 1.5, cgK), 0);
    underMat.opacity = 1;
    lbl5.position.set(14, 6, 0); show(lbl5, t, T0(11) + 2.9, T0(12));
    // S12 wind + quake
    show(lbl200, t, T0(12) + 1.4, T0(13)); show(lbl91, t, T0(12) + 3.2, T0(13));
    // S13 queue
    queue.forEach((p, n) => { p.visible = t >= T0(13) && t < T0(15); p.position.set(10 + n * 1.6, 0, 22 + Math.sin(n) * 0.6); p.rotation.y = Math.PI / 2; p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.15; });
    // S14 lifts
    cabs.forEach((m, n) => { const k = t >= T0(14) ? clamp((t - T0(14) - 0.2 - n * 0.4) / 2.2) : 0; m.position.y = lerp(2, SAU - 2, ease.inOut(k)); });
    lbl41.position.set(9, cabs[0].position.y + 4, 9); show(lbl41, t, T0(14) + 1.2, T0(15));
    // S15-S16 The Loupe
    const loupeOn = t >= T0(15) && t < T0(17);
    loupe.rotation.y = loupeOn ? (t - T0(15)) * 0.35 : 0; loupeM.visible = loupeOn; lFloor.visible = !loupeOn;
    under.visible = !loupeOn;
    gus.visible = false; stars.forEach(s => (s.visible = false));
    if (t >= T0(16) && t < T0(17)) {
      gus.visible = true; const k = prog(t, T0(16), 0.8, ease.out), wob = Math.sin(t * 7) * 0.12;
      gus.position.set(15, SAU + 6.3 + lerp(5, 0, k), 0); gus.rotation.set(0, Math.PI / 2 + wob, k * 0.25 * Math.sin(t * 3)); gus.userData.flap(t, k < 0.98);
      stars.forEach((s, n) => { s.visible = t > T0(16) + 2.0; const b = t * 3 + n * 2.1; s.position.copy(gus.position).add(V3(Math.cos(b) * 1.4, 2.4, Math.sin(b) * 1.4)); s.rotation.set(b, b, 0); });
    } else if (t >= T0(18) + 0.5) {
      gus.visible = true; const k = prog(t, T0(18) + 0.5, 1.6, ease.out);
      gus.position.set(lerp(-30, 0, k), TOP + 0.5 + lerp(20, 0, k), lerp(25, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    // S17 400 days + fireworks
    show(lbl400, t, T0(17) + 0.6, T0(18));
    fw.forEach((g, n) => { const u = ((t - T0(17) - n * 0.6) % 2.2) / 2.2; g.visible = t >= T0(17) + n * 0.6 && t < T0(18) && u < 0.8;
      g.children.forEach(m => m.position.copy(g.userData.c).addScaledVector(m.userData.d, u * 55)); });
    // titles pinned to the screen
    if (t >= T0(18) && t < T0(19) && dirRef) {
      dirRef.apply(t); camera.updateMatrixWorld();
      const f = V3(0, 0, 0); camera.getWorldDirection(f); const up = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 100).addScaledVector(up, 34);
      sub.position.copy(camera.position).addScaledVector(f, 100).addScaledVector(up, 20);
    }
    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
    nextB.position.set(1.2, TOP + 3.2, 0.5); show(nextB, t, T0(19) + 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera); dirRef = dir;
  dir.add({ t0: 0, orbit: { center: [-7, 30, 20], radius: 44, radius2: 24, height: 26, height2: 12, a0: -1.6, a1: 0.5, lookY: 15 }, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 170, radius2: 110, height: 90, height2: 120, a0: -1.2, a1: 0.4, lookY: 70 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [140, 70, 50], look: [0, 105, 0] }, to: { pos: [50, 125, 100], look: [10, 110, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 200, radius2: 240, height: 70, height2: 140, a0: 0.4, a1: 1.0, lookY: 120 }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 120, radius2: 175, height: 60, height2: 110, a0: -1.2, a1: 0.9, lookY: 60 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 170, radius2: 130, height: 90, height2: 140, a0: 2.0, a1: 3.3, lookY: 115 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [40, 90, 60], look: [0, 20, 0] }, to: { pos: [36, 18, 48], look: [0, -6, 0] }, push: 0, drift: 0.3 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 58, radius2: 50, height: 30, height2: 24, a0: 0.6, a1: 1.5, lookY: -5 }, push: 0 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 85, radius2: 70, height: 26, height2: 34, a0: 2.0, a1: 2.9, lookY: 0 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [48, 10, 40], look: [18, -2, 6] }, to: { pos: [38, 6, 30], look: [16, 0, 4] }, drift: 0.5 })
    .add({ t0: T0(10), from: { pos: [130, 60, 150], look: [0, 80, 0] }, to: { pos: [110, 50, 120], look: [0, 70, 0] }, push: 0.1 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 150, radius2: 110, height: 90, height2: 30, a0: 0.8, a1: 1.5, lookY: 50 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [0, 0, 0], radius: 210, radius2: 160, height: 100, height2: 140, a0: -1.4, a1: 0.4, lookY: 115 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [84, 3, 34], look: [30, 4, 22] }, to: { pos: [66, 5, 38], look: [10, 30, 6] }, drift: 0.4 })
    .add({ t0: T0(14), from: { pos: [30, 20, 34], look: [0, 30, 0] }, to: { pos: [30, 130, 34], look: [0, 140, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(15), orbit: { center: [0, SAU, 0], radius: 75, radius2: 45, height: 40, height2: 18, a0: 0.2, a1: 1.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [7, SAU + 10.5, 8], look: [15, SAU + 6, 0] }, to: { pos: [9, SAU + 9.5, 6], look: [15, SAU + 5.5, -1] }, push: 0, drift: 0.6 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 220, radius2: 170, height: 100, height2: 150, a0: -0.4, a1: 1.4, lookY: 120 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 300, radius2: 240, height: 60, height2: 120, a0: 3.4, a1: 2.6, lookY: 110 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [0, TOP, 0], radius: 12, radius2: 9, height: 7, height2: 5, a0: -0.4, a1: 1.2, lookY: 0.8 }, push: 0 });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), at(/^605/), T0(6), at(/^30$/), at(/^120/), at(/^467/), at(/^72/), T0(10), at(/^five$/i), at(/^200/), at(/^9/), at(/^41/), at(/^400/), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1), T0(3) + 2.6, T0(4) + 3.6, T0(5) + 0.5, T0(7) + 1.6, T0(7) + 3.2, T0(8) + 0.4, T0(8) + 1.8, T0(9) + 0.8, T0(11) + 2.9, T0(12) + 1.4, T0(12) + 3.2, T0(14) + 1.2, T0(17) + 0.6, T0(18) + 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: legsT + 3.0, type: 'thud' }, { t: T0(9) + 1.1, type: 'thud' }, { t: T0(10), type: 'ding' }, { t: T0(17) + 0.6, type: 'ding' });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
