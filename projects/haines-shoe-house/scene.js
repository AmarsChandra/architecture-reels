// Haines Shoe House, Pennsylvania — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, Director } = anim;
  const P = style.PALETTE;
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
  Object.assign(sun.shadow.camera, { left: -50, right: 50, top: 50, bottom: -50, near: 1, far: 300 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- countryside ----------------
  kit.plane(scene, [3000, 3000], 0x9cc46e, [0, -0.02, 0]);
  kit.plane(scene, [3000, 10], 0x3b4046, [0, 0.0, 22]);
  for (let x = -1500; x < 1500; x += 8) kit.box(scene, [3.5, 0.02, 0.25], 0xf2c230, [x, 0.01, 22]);
  kit.plane(scene, [40, 30], 0xb7b09c, [0, 0.005, 2]);
  for (let x = -60; x <= 60; x += 3) { kit.box(scene, [0.25, 1.4, 0.25], 0xf4f1ea, [x, 0, 16]); }
  kit.box(scene, [120, 0.2, 0.15], 0xf4f1ea, [0, 1.1, 16]); kit.box(scene, [120, 0.2, 0.15], 0xf4f1ea, [0, 0.6, 16]);
  for (const [x, z, r] of [[-120, -140, 60], [40, -170, 70], [170, -90, 50], [-200, -60, 55]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12), kit.mat(0x86b35c)); m.scale.y = 0.35; m.position.set(x, -4, z); scene.add(m); }
  for (let n = 0; n < 40; n++) { const x = -90 + ((n * 47) % 180), z = -14 - ((n * 31) % 60); if (Math.abs(x) < 22 && z > -20) continue; kit.tree(scene, [x, 0, z], 1.8 + (n % 3) * 0.5); }
  for (let n = 0; n < 16; n++) kit.tree(scene, [-80 + n * 11, 0, 34 + (n % 3) * 4], 2);
  const cars = []; for (let n = 0; n < 10; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData = { n, x: 0 }; cars.push(c); }
  let lastT = 0;
  on(t => { const dt = Math.max(0, Math.min(0.1, t - lastT)); lastT = t;
    const slow = t >= T0(11) + 1.5 && t < T0(12) + 0.5; const sp = t < T0(5) ? 26 : slow ? 2 : 14;
    cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1; if (c.userData.x === 0) c.userData.x = -120 + n * 24;
      c.userData.x += d * sp * dt; if (c.userData.x > 120) c.userData.x -= 240; if (c.userData.x < -120) c.userData.x += 240; c.position.set(c.userData.x, 0, 22 + (d > 0 ? 2.5 : -2.5)); }); });

  // ---------------- billboard (S1-S4) ----------------
  const bb = new THREE.Group(); bb.position.set(0, 0, 8); scene.add(bb); bb.visible = false;
  for (const x of [-6, 6]) kit.box(bb, [0.5, 6, 0.5], 0x6b4a2e, [x, 0, 0]);
  const bC = document.createElement('canvas'); bC.width = 512; bC.height = 192; const bg = bC.getContext('2d');
  bg.fillStyle = '#fffaf0'; bg.fillRect(0, 0, 512, 192); bg.fillStyle = '#d9473a'; bg.font = '900 120px sans-serif'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillText('SHOES!', 256, 100);
  const bT = new THREE.CanvasTexture(bC); bT.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Group(); board.position.set(0, 6, 0); bb.add(board);
  const bm = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 0.4), [kit.mat(0xcfc8b8), kit.mat(0xcfc8b8), kit.mat(0xcfc8b8), kit.mat(0xcfc8b8), new THREE.MeshStandardMaterial({ map: bT }), kit.mat(0xcfc8b8)]); bm.position.y = 3; bm.castShadow = true; board.add(bm);
  const zzz = L('IGNORED', [0, 15, 10], 3.4, { color: '#c9c9c9' });
  const wizLbl = L('THE SHOE WIZARD', [6, 4.2, 16], 1.1, { color: '#c9a7ff' });

  // ---------------- the boot ----------------
  const prof = new THREE.Shape();
  prof.moveTo(0, 0); prof.lineTo(22, 0); prof.quadraticCurveTo(25, 0.2, 24.6, 2.6); prof.quadraticCurveTo(24.2, 4.4, 21, 4.9); prof.lineTo(16, 5.6); prof.quadraticCurveTo(11.5, 6.6, 10.2, 9); prof.lineTo(9.5, 12.5); prof.lineTo(0.5, 12.5); prof.quadraticCurveTo(-0.6, 8, -0.6, 4); prof.quadraticCurveTo(-0.6, 0.6, 0, 0);
  const upGeo = new THREE.ExtrudeGeometry(prof, { depth: 7, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 5, curveSegments: 18 }); upGeo.translate(0, 0, -3.5);
  const boot = new THREE.Group(); boot.position.set(-12, 0, 0); scene.add(boot); boot.visible = false;
  const upM = new THREE.MeshStandardMaterial({ color: 0xe9dcc2, roughness: 0.75, transparent: true, opacity: 1 });
  const upper = new THREE.Mesh(upGeo, upM); upper.position.y = 1.3; upper.castShadow = true; upper.receiveShadow = true; boot.add(upper);
  const soleS = new THREE.Shape(); soleS.moveTo(-1.8, 0); soleS.lineTo(23, 0); soleS.quadraticCurveTo(26.8, 0.1, 26.4, 1.6); soleS.lineTo(-1.8, 1.6); soleS.lineTo(-1.8, 0);
  const soleG = new THREE.ExtrudeGeometry(soleS, { depth: 10.4, bevelEnabled: false }); soleG.translate(0, 0, -5.2);
  const sole = new THREE.Mesh(soleG, kit.mat(0x4a3222)); sole.castShadow = true; boot.add(sole);
  const collar = kit.box(boot, [9.6, 0.3, 7.6], 0x2b211a, [5.0, 13.85, 0]);
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xb98a52)); toeCap.scale.set(4.6, 3.4, 4.6); toeCap.position.set(21.6, 1.3, 0); toeCap.rotation.z = -0.15;
  // windows + door on both sides
  const winM = new THREE.MeshStandardMaterial({ color: 0x24323d, emissive: 0xffc861, emissiveIntensity: 0 });
  const winPos = [[3, 3.2], [7.2, 3.2], [12, 3.2], [16.6, 3.2], [3, 5.6], [7.2, 5.6], [11.6, 5.6], [3, 8.0], [6.8, 8.0], [3, 10.4], [6.6, 10.4], [4.8, 12.4]];
  for (const sz of [-1, 1]) { for (const [x, y] of winPos) { kit.box(boot, [1.5, 1.5, 0.2], 0xf4f1ea, [x, y - 0.75, sz * 4.55], { center: false }); const w = kit.box(boot, [1.1, 1.1, 0.24], 0, [x, y - 0.55, sz * 4.57], { material: winM }); }
    kit.box(boot, [1.8, 2.8, 0.24], 0x6b4a2e, [1.4, 1.6, sz * 4.58]); }
  // stitching + laces (S10)
  const stitches = []; for (const sz of [-1, 1]) for (let x = -0.5; x < 23; x += 0.9) { const m = kit.box(boot, [0.5, 0.12, 0.1], 0xffffff, [x, 2.0, sz * 4.62]); m.visible = false; m.userData.x = x; stitches.push(m); }
  const eyelets = []; for (let k = 0; k < 6; k++) { const u = k / 5; eyelets.push(V3(lerp(16.4, 10.0, u), lerp(7.0, 13.2, u), 0)); }
  const laceSeg = []; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const a = eyelets[k].clone(); a.z = s * 3.4; const b = (eyelets[k + 1] || eyelets[k].clone().add(V3(0, 0, 0))).clone(); b.z = -s * 3.4; if (k === 5) continue;
    const m = kit.rod(boot, [a.x, a.y, a.z], [b.x, b.y, b.z], 0.22, 0xd9473a); m.visible = false; m.userData.k = k; laceSeg.push(m); }
  for (const e of eyelets) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.12, 6, 12), kit.mat(0xc9c9c9)); m.position.set(e.x, e.y, s * 3.4); m.rotation.x = Math.PI / 2; boot.add(m); }
  const bow = new THREE.Group(); bow.position.copy(eyelets[5]).add(V3(-0.2, 0.4, 0)); boot.add(bow); bow.visible = false;
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.22, 6, 16), kit.mat(0xd9473a)); m.position.z = s * 1.0; m.scale.set(1, 0.6, 1); m.rotation.y = Math.PI / 2; bow.add(m); }
  // floors (x-ray)
  const floors = [[1.6, 0.5, 22.4], [3.9, 0.5, 21.0], [6.2, 0.5, 14.8], [8.5, 0.5, 10.8], [10.8, 0.5, 10.0]].map(([y, x0, x1], k) => { const m = kit.box(boot, [x1 - x0, 0.35, 7.6], 0xd9a441, [(x0 + x1) / 2, y, 0], { unique: true }); m.visible = false; m.userData = { y, k }; return m; });
  const lbl5 = L('5 LEVELS', [-6, 16, 6], 3.4), smallerLbl = L('SMALLER & SMALLER', [-6, 16, 6], 2.6, { color: '#ffd23a' });
  const qLbl = L('?', [-6, 8, 6], 7, { color: '#ffd23a' });
  // dimension bars (S6)
  const barL = kit.box(scene, [1, 0.3, 0.3], 0xffd23a, [0, 0.3, 7.6], { unique: true, center: true }), barH = kit.box(scene, [0.3, 1, 0.3], 0xffd23a, [-15.2, 0, 6.4], { unique: true });
  const lbl48 = L('48 FT', [0, 2.4, 8.4], 3), lbl25 = L('25 FT', [-18.6, 13, 6.4], 3);
  const lbl1948 = L('1948', [0, 20, 6], 6), stopLbl = L('STOP!', [16, 6, 22], 3.4, { color: '#ff6a4a' });
  // Gus + hat
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const hat = new THREE.Group(); scene.add(hat); hat.visible = false;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 16), kit.mat(0x6c4fa0)); cone.position.y = 0.7; hat.add(cone);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 18), kit.mat(0x6c4fa0)); hat.add(brim);
  for (let k = 0; k < 4; k++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.12), new THREE.MeshBasicMaterial({ color: 0xffd23a })); st.position.set(Math.cos(k * 1.6) * 0.3, 0.35 + k * 0.22, Math.sin(k * 1.6) * 0.3); hat.add(st); }
  const fitB = B('Perfect fit!', [0, 0, 0], 1.3), nopeB = B('…nope.', [0, 0, 0], 1.3), nextB = B('Next?', [0, 0, 0], 1.6);
  const guests = []; for (let n = 0; n < 6; n++) { const p = kit.person(scene, [-13.5 + n * 1.2, 0, 7.2 + (n % 2)], 1.0); p.visible = false; guests.push(p); }
  const bags = []; for (let n = 0; n < 4; n++) { const m = kit.box(scene, [0.7, 0.6, 0.35], [0xd9473a, 0x2f6fb3, 0xf2c230, 0x3d9b5a][n], [-12.8 + n * 1.3, 0, 6.6]); m.visible = false; bags.push(m); }
  const rentLbl = L('BOOK A NIGHT', [0, 19, 6], 4, { color: '#ffd23a' });
  const title = L('HAINES SHOE HOUSE', [0, 0, 0], 3.2), sub = L('Pennsylvania · 1948', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const W = (x, y, z) => V3(x - 12, y, z);   // boot profile coords -> world
  const toeTop = W(20, 7.15, 0), collarTop = W(5, 14.1, 0);
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(-60, 120, 90);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // billboard
    bb.visible = t >= T0(1) && t < T0(5) + 0.4;
    if (bb.visible) { const up = prog(t, T0(1) + 0.1, 0.7, ease.back), poof = prog(t, T0(4) + 1.6, 0.5, ease.in); bb.scale.setScalar(Math.max(0.01, up * (1 - poof)));
      board.rotation.z = t >= T0(3) ? -0.18 * prog(t, T0(3) + 1.2, 1.2, ease.out) : 0; board.rotation.x = t >= T0(3) ? 0.12 * prog(t, T0(3) + 1.2, 1.2) : 0; }
    show(zzz, t, T0(3) + 2.0, T0(4)); show(wizLbl, t, T0(4) + 0.4, T0(5));
    // boot
    const rise = t < T0(5) ? 0 : prog(t, T0(5) + 0.3, 1.4, ease.back); boot.visible = rise > 0.01; boot.scale.set(1, Math.max(0.01, rise), 1);
    const xr = t >= T0(7) && t < T0(10) ? Math.min(prog(t, T0(7) + 0.2, 0.6), 1 - prog(t, T0(10) - 0.5, 0.5)) : 0;
    upM.opacity = 1 - 0.72 * xr; upM.depthWrite = xr < 0.05;
    floors.forEach(m => { const k = t < T0(8) ? 0 : prog(t, T0(8) + 0.3 + m.userData.k * 0.45, 0.5, ease.out); m.visible = xr > 0.05 && k > 0.01; m.position.y = m.userData.y + (1 - k) * 8;
      const hl = t >= T0(9) && t < T0(10) ? (Math.floor((t - T0(9)) * 2.2) % 5 === m.userData.k ? 1 : 0) : 0; m.material.color.setHex(hl ? 0xff7a2e : 0xd9a441); });
    show(qLbl, t, T0(7) + 1.4, T0(8)); show(lbl5, t, T0(8) + 2.6, T0(9)); show(smallerLbl, t, T0(9) + 0.6, T0(10));
    // laces / stitching
    const lk = t < T0(10) ? 0 : prog(t, T0(10) + 0.2, 2.2);
    laceSeg.forEach(m => { const v = lk * 5 - m.userData.k; m.visible = v > 0; m.scale.y = m.userData.len * clamp(v, 0.01, 1); });
    bow.visible = lk >= 1; if (bow.visible) pop(bow, t, T0(10) + 2.4);
    const sk = t < T0(10) ? 0 : prog(t, T0(10) + 1.0, 2.0); stitches.forEach(m => m.visible = m.userData.x < -1 + sk * 25);
    // dims
    const dk = t >= T0(6) && t < T0(7) ? prog(t, T0(6) + 0.3, 1.0, ease.out) : 0;
    barL.visible = barH.visible = dk > 0.01; barL.scale.set(Math.max(0.01, dk * 28.4), 1, 1); barL.position.x = -13.8 + dk * 14.2; barH.scale.set(1, Math.max(0.01, dk * 15.2), 1);
    show(lbl48, t, T0(6) + 0.7, T0(7)); show(lbl25, t, T0(6) + 2.0, T0(7));
    show(lbl1948, t, T0(11) + 0.4, T0(12)); show(stopLbl, t, T0(11) + 2.4, T0(12));
    // finale guests
    const fin = t >= T0(15) && t < T0(16) + 0.4; winM.emissiveIntensity = t >= T0(15) ? 0.9 * prog(t, T0(15) + 0.3, 0.8) : 0;
    guests.forEach((p, n) => { p.visible = fin; if (fin) { p.position.y = Math.abs(Math.sin(t * 5 + n)) * 0.2; p.rotation.y = Math.sin(t * 2 + n) * 0.5; } });
    bags.forEach((m, n) => { m.visible = fin; if (fin) pop(m, t, T0(15) + 0.6 + n * 0.2); });
    show(rentLbl, t, T0(15) + 1.4, T0(16));
    // Gus
    gus.visible = false; hat.visible = false;
    if (t < T0(5)) { gus.visible = true; gus.position.set(6, 1.4, 16); gus.rotation.set(0, 0.3 + Math.sin(t * 2) * 0.15, 0); gus.userData.flap(t, false);
      if (t < 2.2) { const k = prog(t, 0, 2.2, ease.out); gus.position.add(V3(lerp(-10, 0, k), lerp(5, 0, k), lerp(4, 0, k))); gus.userData.flap(t, k < 0.98); } }
    else if (t >= T0(13) && t < T0(15)) { gus.visible = true;
      if (t < T0(14)) { const k = prog(t, T0(13), 1.6, ease.out); gus.position.copy(W(14, 8, 8)).lerp(collarTop.clone().add(V3(0, 0.6, 0)), k); gus.position.y += Math.sin(k * Math.PI) * 3; gus.rotation.set(0, -1.2, 0); gus.userData.flap(t, k < 0.98);
        if (k >= 1) { const u = t - T0(13) - 1.6; gus.position.y += Math.abs(Math.sin(u * 5)) * 0.6; } }
      else { const u = t - T0(14), k = prog(u, 0, 1.3); gus.position.copy(collarTop).add(V3(lerp(0, 4, k), 0.6 + 3.5 * Math.sin(k * Math.PI) - k * 0.2, lerp(0, 6, k))); gus.rotation.set(0, -1.2, k * 6.3); gus.userData.flap(t, false);
        if (k >= 1) gus.position.copy(collarTop).add(V3(4, 0.4, 6)).setY(Math.max(1.6, 14.5 - (u - 1.3) * 22)); } }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(toeTop).add(V3(lerp(6, 0, k), lerp(5, 0, k), lerp(6, 0, k))); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); }
    if (gus.visible && t >= T0(4) + 0.4) { hat.visible = true; hat.position.copy(gus.position).add(V3(0.45, 1.18, 0).applyEuler(gus.rotation)); hat.rotation.copy(gus.rotation); }
    if (t >= T0(4) && t < T0(5)) { hat.visible = true; hat.position.copy(gus.position).add(V3(0.45, 1.18 + 6 * (1 - prog(t, T0(4) + 0.4, 0.8, ease.out)), 0)); hat.rotation.set(0, t * 3, 0); }
    fitB.position.copy(gus.position).add(V3(0.3, 2.2, 0.3)); show(fitB, t, T0(13) + 1.8, T0(14));
    nopeB.position.copy(collarTop).add(V3(4.4, 3.6, 6.4)); show(nopeB, t, T0(14) + 0.9, T0(15));
    nextB.position.copy(gus.position).add(V3(0.3, 2.4, 0.3)); show(nextB, t, T0(17) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [4, 0, 19], radius: 7, radius2: 16, height: 1.0, height2: 4, a0: -1.8, a1: 0.5, lookY: 1.4 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), from: { pos: [26, 3, 30], look: [0, 8, 8] }, to: { pos: [12, 6, 26], look: [0, 9, 8] }, push: 0 })
    .add({ t0: T0(2), from: { pos: [8, 8, 26], look: [0, 9, 8] }, to: { pos: [3, 9, 18], look: [0, 9, 8] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [-24, 1.2, 30], look: [4, 4, 16] }, to: { pos: [16, 2, 32], look: [2, 7, 8] }, push: 0 })
    .add({ t0: T0(4), orbit: { center: [6, 0, 16], radius: 11, radius2: 6, height: 3, height2: 2.2, a0: 0.9, a1: -0.7, lookY: 2.2 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 33, radius2: 30, height: 5, height2: 14, a0: -0.9, a1: 0.5, lookY: 6 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-30, 8, 31], look: [-2, 7, 0] }, to: { pos: [10, 12, 31], look: [-2, 8, 0] }, push: 0 })
    .add({ t0: T0(7), orbit: { center: [0, 0, 0], radius: 38, radius2: 26, height: 10, height2: 16, a0: 0.7, a1: -0.4, lookY: 6 }, push: 0 })
    .add({ t0: T0(8), from: { pos: [-12, 14, 28], look: [-2, 6, 0] }, to: { pos: [10, 10, 24], look: [-2, 6, 0] }, push: 0 })
    .add({ t0: T0(9), orbit: { center: [-4, 0, 0], radius: 30, radius2: 22, height: 6, height2: 12, a0: -0.5, a1: 0.6, lookY: 7 }, push: 0 })
    .add({ t0: T0(10), from: { pos: [24, 16, 20], look: [-1, 10, 0] }, to: { pos: [8, 18, 10], look: [-1, 10, 0] }, push: 0 })
    .add({ t0: T0(11), from: { pos: [44, 3, 30], look: [0, 6, 10] }, to: { pos: [22, 5, 29], look: [0, 7, 10] }, push: 0 })
    .add({ t0: T0(12), from: { pos: [10, 14, 26], look: [-2, 10, 6] }, to: { pos: [6, 13, 18], look: [-4, 11, 4] }, push: 0 })
    .add({ t0: T0(13), from: { pos: [12, 12, 24], look: [-5, 12, 2] }, to: { pos: [2, 17, 12], look: [-7, 14, 0] }, push: 0 })
    .add({ t0: T0(14), from: { pos: [3, 17, 13], look: [-6, 14, 2] }, to: { pos: [12, 9, 24], look: [-6, 6, 6] }, push: 0 })
    .add({ t0: T0(15), orbit: { center: [-6, 0, 0], radius: 40, radius2: 26, height: 5, height2: 10, a0: 0.5, a1: -0.5, lookY: 5 }, push: 0 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 52, radius2: 42, height: 9, height2: 15, a0: -0.5, a1: 0.4, lookY: 7 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [toeTop.x, toeTop.y + 0.6, toeTop.z], radius: 9, radius2: 6, height: 2.5, height2: 1.6, a0: 0.0, a1: 2.0, lookY: 0.6 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(1) + 0.1, T0(2), T0(4) + 1.6, T0(5) + 0.3, T0(6) + 0.7, T0(8) + 2.6, T0(10) + 2.4, at(/^1948/), T0(14) + 0.3, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.1, T0(3) + 2.0, T0(4) + 0.4, T0(4) + 1.6, T0(6) + 0.7, T0(6) + 2.0, T0(7) + 1.4, T0(8) + 0.3, T0(8) + 0.75, T0(8) + 1.2, T0(8) + 1.65, T0(8) + 2.1, T0(9) + 0.6, T0(10) + 2.4, T0(11) + 0.4, T0(13) + 1.8, T0(14) + 0.9, T0(15) + 1.4, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(5) + 1.2, type: 'thud' }, { t: T0(14) + 0.3, type: 'thud' }, { t: T0(11) + 0.4, type: 'ding' }, { t: T0(15) + 0.4, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
