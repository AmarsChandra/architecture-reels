// Atomium — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const labels = [];
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; labels.push(l); return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; labels.push(b); return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // ---------------- world: Heysel plateau, Expo 58 ----------------
  kit.plane(scene, [3000, 3000], P.grass, [0, -0.05, 0]);
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(78, 48), kit.mat(P.concrete)); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.02; plaza.receiveShadow = true; scene.add(plaza);
  for (const [w, d, x, z] of [[14, 260, 0, 200], [260, 14, 200, 0], [260, 14, -200, 0], [14, 260, 0, -200]]) kit.plane(scene, [w, d], P.concrete, [x, 0.01, z]);
  kit.plane(scene, [1600, 16], 0x4a4f55, [0, 0.03, -150]);                     // boulevard
  kit.city(scene, [-700, -800, 700, -420], { seed: 58, minH: 10, maxH: 55, cell: 26, fill: 0.75 });
  kit.city(scene, [-900, 300, -320, 800], { seed: 59, minH: 8, maxH: 40, cell: 26, fill: 0.6 });
  const rT = rng(5);
  for (let i = 0; i < 90; i++) { const a = rT() * Math.PI * 2, r = 92 + rT() * 60; kit.tree(scene, [Math.cos(a) * r, 0, Math.sin(a) * r], 1.4 + rT() * 1.2); }
  // Expo pavilions
  const rP = rng(9), pavC = [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0, 0xffffff, 0x9b7fd1];
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + 0.2, r = 190 + rP() * 90;
    const g = new THREE.Group(); g.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.rotation.y = -a; scene.add(g);
    kit.box(g, [26 + rP() * 20, 8 + rP() * 10, 22 + rP() * 12], pavC[i % pavC.length], [0, 0, 0]);
    if (i % 3 === 0) kit.box(g, [10, 4, 30], 0xf4f1ea, [0, 14, 0]);
  }
  // flag poles round the plaza
  const flags = [];
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, x = Math.cos(a) * 74, z = Math.sin(a) * 74;
    kit.rod(scene, [x, 0, z], [x, 12, z], 0.12, 0xdddddd);
    const f = kit.box(scene, [3, 1.8, 0.1], pavC[i % pavC.length], [x + 1.5, 10, z], { center: true }); flags.push(f);
  }
  on(t => flags.forEach((f, n) => { f.rotation.y = Math.sin(t * 3 + n) * 0.4; }));
  // cars on the boulevard
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), x0: n * 70, v: n % 2 ? 14 : -12, z: n % 2 ? -146 : -154 });
  on(t => cars.forEach(c => { const x = -780 + (((c.x0 + c.v * t) % 1560) + 1560) % 1560; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  // crowd
  const crowd = kit.crowd(scene, 170, [-62, -62, 62, 62], 0, 3).filter(p => Math.hypot(p.position.x, p.position.z) > 16 && Math.hypot(p.position.x, p.position.z) < 70);
  crowd.forEach((p, n) => { p.userData.a0 = Math.atan2(p.position.z, p.position.x); p.userData.r0 = Math.hypot(p.position.x, p.position.z); p.userData.v = (n % 2 ? 1 : -1) * (0.04 + (n % 5) * 0.01); });
  on(t => crowd.forEach((p, n) => { const U = p.userData, a = U.a0 + U.v * t; p.position.set(Math.cos(a) * U.r0, Math.abs(Math.sin(t * 9 + n)) * 0.12, Math.sin(a) * U.r0); }));

  // ---------------- the molecule ----------------
  const A = 46.2, h = A / 2;                 // cube edge (sphere centre to centre)
  const R = 9, R0 = 5;                       // sphere radius: final 18 m, early "model" size
  const PIV = 4;                             // bottom of the bottom sphere
  const FLAT_Y = 24.5, FINAL_Y = 49;         // molecule centre above the pivot
  const pivot = new THREE.Group(); pivot.position.y = PIV; scene.add(pivot);
  const mol = new THREE.Group(); pivot.add(mol);
  const Qfin = new THREE.Quaternion().setFromUnitVectors(V3(1, 1, 1).normalize(), V3(0, 1, 0));
  const Qyaw = new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), 0.35);
  Qfin.premultiply(Qyaw);
  const Qid = new THREE.Quaternion();
  const corners = [];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) corners.push(V3(sx * h, sy * h, sz * h));
  const pts = [...corners, V3(0, 0, 0)];          // 0..7 corners, 8 = centre
  const CEN = 8, BOTI = 0, TOPI = 7;              // (-,-,-) bottom, (+,+,+) top
  const skinOld = new THREE.MeshStandardMaterial({ color: 0x959ba3, roughness: 0.75, metalness: 0.15, flatShading: true });
  const skinNew = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.14, metalness: 0.3, flatShading: true, emissive: 0x505862, emissiveIntensity: 1 });
  const sphGeo = new THREE.IcosahedronGeometry(1, 2);
  const spheres = pts.map((p, i) => {
    const m = new THREE.Mesh(sphGeo, skinOld); m.castShadow = m.receiveShadow = true; m.position.copy(p); m.scale.setScalar(R0); mol.add(m); return m;
  });
  // window band on the top sphere (restaurant)
  const winMat = new THREE.MeshStandardMaterial({ color: 0x2a3440, emissive: 0xff9a2e, emissiveIntensity: 0 });
  const winBand = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 32, 1, true), winMat);
  spheres[TOPI].add(winBand); winBand.scale.set(1.004, 1, 1.004); winBand.quaternion.copy(Qfin).invert(); winBand.position.copy(V3(0, 0.25, 0).applyQuaternion(winBand.quaternion));
  // tubes: 12 edges + 8 corner-to-centre
  const tubes = [];
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) {
    const d = corners[i].clone().sub(corners[j]); if (Math.abs(d.length() - A) < 0.1) tubes.push([i, j]);
  }
  for (let i = 0; i < 8; i++) tubes.push([CEN, i]);
  const tubeMeshes = tubes.map(([i, j]) => {
    const m = kit.rod(mol, pts[i].toArray(), pts[j].toArray(), 1, 0, { material: new THREE.MeshStandardMaterial({ color: 0xc9cdd2, roughness: 0.45, metalness: 0.2, transparent: true }), shadow: true });
    m.userData.ij = [i, j]; return m;
  });
  const tubeR = k => lerp(0.8, 1.65, k);
  const findTube = (i, j) => tubeMeshes.find(m => (m.userData.ij[0] === i && m.userData.ij[1] === j) || (m.userData.ij[0] === j && m.userData.ij[1] === i));

  // set the final pose once to measure world positions
  mol.quaternion.copy(Qfin); mol.position.y = FINAL_Y; scene.updateMatrixWorld(true);
  const W = pts.map(p => mol.localToWorld(p.clone()));
  const lowerI = [1, 2, 4];                                // corners with one "+" → the three lower spheres
  const upperI = [3, 5, 6];
  const TOP = W[TOPI], BOT = W[BOTI], CTR = W[CEN];
  const L1 = W[lowerI[0]];
  console.error(`atomium: top ${TOP.y.toFixed(1)} bot ${BOT.y.toFixed(1)} lower ${lowerI.map(i => W[i].y.toFixed(1))}`);

  // base pavilion under the bottom sphere
  const base = new THREE.Group(); scene.add(base);
  kit.box(base, [16, 4.6, 16], 0xe9e5dc, [0, 0, 0]);
  kit.box(base, [16.4, 1.2, 16.4], 0x6d8ea8, [0, 1.6, 0]);
  base.visible = false;

  // bipods under the three lower spheres (two legs each)
  const bipods = lowerI.map(i => {
    const c = W[i], rad = V3(c.x, 0, c.z).normalize(), tan = V3(-rad.z, 0, rad.x);
    const top = c.clone().add(V3(0, -R + 1, 0)).addScaledVector(rad, 2);
    const legs = [-1, 1].map(s => {
      const foot = V3(c.x, 0, c.z).addScaledVector(rad, 10).addScaledVector(tan, s * 9);
      return kit.rod(scene, top.toArray(), foot.toArray(), 1.1, 0xeef0f2, { shadow: true });
    });
    const climbers = [0, 1, 2, 3].map(n => kit.person(scene, [0, 0, 0], 1.1));
    return { c, top, legs, climbers };
  });

  // ---------------- props for beats ----------------
  // S0: iron crystal block
  const ingotMat = new THREE.MeshStandardMaterial({ color: 0x9aa1a9, roughness: 0.4, metalness: 0.2, transparent: true });
  const ingot = new THREE.Mesh(new THREE.BoxGeometry(A, A, A), ingotMat); ingot.castShadow = true; scene.add(ingot);
  const lbl165 = L('×165 BILLION', [0, 62, 0], 10);
  // S3: crate outline
  const crate = new THREE.Group(); scene.add(crate); crate.visible = false;
  const CH = h + R0 + 1.2;
  for (const [a, b] of [[[-1, -1, -1], [1, -1, -1]], [[-1, 1, -1], [1, 1, -1]], [[-1, -1, 1], [1, -1, 1]], [[-1, 1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, 1, -1]], [[1, -1, -1], [1, 1, -1]], [[-1, -1, 1], [-1, 1, 1]], [[1, -1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, -1, 1]], [[1, -1, -1], [1, -1, 1]], [[-1, 1, -1], [-1, 1, 1]], [[1, 1, -1], [1, 1, 1]]])
    kit.rod(crate, a.map(v => v * CH), b.map(v => v * CH), 0.9, 0xb07a45);
  for (const s of [-1, 1]) kit.rod(crate, [-CH, -CH, s * CH], [CH, CH, s * CH], 0.7, 0xb07a45);
  crate.position.y = PIV + FLAT_Y;
  const meh = B('Meh.', [-18, 4.5, 58], 4);
  const mehGuy = kit.person(scene, [-20, 0, 58], 1.2);
  // S4: diagonal glow
  const diagMat = new THREE.MeshStandardMaterial({ color: 0xffd36b, emissive: 0xffb02e, emissiveIntensity: 1.2, transparent: true, opacity: 0.9 });
  const diag = kit.rod(mol, pts[BOTI].clone().multiplyScalar(1.25).toArray(), pts[TOPI].clone().multiplyScalar(1.25).toArray(), 0.5, 0, { material: diagMat });
  // S5: dimensions
  const lbl18 = L('18 M', [0, 0, 0], 14);
  const dimX = 62, dim = kit.rod(scene, [dimX, 0, 30], [dimX, TOP.y + R, 30], 0.35, 0xffffff);
  const dimTicks = [0, TOP.y + R].map(y => kit.box(scene, [5, 0.4, 0.4], 0xffffff, [dimX, y, 30], { center: true }));
  const lbl102 = L('102 M', [dimX, (TOP.y + R) / 2, 30], 18);
  // S6
  const warn = L('!', [0, TOP.y + R + 12, 0], 26, { color: '#ff4a2e', stroke: '#ffffff' });
  // S9
  const tubeWalk = findTube(lowerI[0], CEN);
  const walkers = [0, 1, 2, 3, 4].map(() => kit.person(scene, [0, 0, 0], 1));
  const lbl20 = L('20 TUBES', [0, 0, 0], 4.2);
  const lbl3 = L('3 M WIDE', [0, 0, 0], 3.2);
  // S10
  const qBub = B('?', [12, 7, 32], 4);
  // S12 lift
  const cab = kit.box(scene, [2.0, 2.6, 2.0], 0xffc94a, [0, 0, 0], { center: true, unique: true, emissive: 0xffa400, emissiveIntensity: 0.6 });
  const riders = [kit.person(scene, [0, 0, 0], 0.7), kit.person(scene, [0, 0, 0], 0.7)];
  const lbl5 = L('5 M/S', [0, 0, 0], 4.2);
  const cTubeA = findTube(BOTI, CEN), cTubeB = findTube(TOPI, CEN);
  // S13 escalator (bottom sphere → a lower sphere)
  const escI = lowerI[1], escTube = findTube(BOTI, escI);
  const EA = W[BOTI], EB = W[escI];
  const escDir = EB.clone().sub(EA).normalize();
  const eStart = EA.clone().addScaledVector(escDir, R - 1), eEnd = EB.clone().addScaledVector(escDir, -(R - 1));
  const steps = [];
  for (let n = 0; n < 22; n++) { const s = kit.box(scene, [1.6, 0.25, 0.7], 0x3a3f47, [0, 0, 0], { center: true }); s.lookAt(0, 0, 0); steps.push(s); }
  const escRiders = [0, 1, 2].map(() => kit.person(scene, [0, 0, 0], 0.9));
  const lbl35 = L('35 M', [0, 0, 0], 4.5);
  // S15 Gus gag
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const refl = kit.pigeon(scene, 1.5); refl.visible = false;
  refl.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; o.castShadow = false; } });
  const feathers = [];
  for (let n = 0; n < 14; n++) feathers.push(kit.box(scene, [0.5, 0.06, 0.25], n % 2 ? 0xffffff : 0x8d95a3, [0, 0, 0], { center: true }));
  const whoBub = B('Who are YOU?!', [0, 0, 0], 2.4);
  // S16 demolition crane + weight
  const cr = kit.crane(scene, [78, 50], 82, 62); cr.group.visible = false;
  const wball = new THREE.Mesh(new THREE.SphereGeometry(3.2, 16, 12), kit.mat(0x2d3238)); wball.castShadow = true; scene.add(wball); wball.visible = false;
  const lbl2400 = L('2,400 T', [0, TOP.y + R + 14, 0], 22);
  const expoOnly = B('Expo only!', [78, 70, 50], 5);
  // S18-19
  const title = L('ATOMIUM', [0, TOP.y + R + 36, 0], 20);
  const sub = L('Brussels · 1958', [0, TOP.y + R + 8, 0], 13);
  const nextB = B('Next?', [0, 0, 0], 3);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const along = (a, b, k) => a.clone().lerp(b, k);
  const worldOf = i => mol.localToWorld(pts[i].clone());

  // ---------------- timeline ----------------
  on(t => {
    focusSun(0, 0);
    setGolden(prog(t, T0(18) - 0.2, 1.6));

    // S0 ingot rises, S1 dissolves
    const rise = prog(t, 0.1, 1.8, ease.out), fade = prog(t, T0(1), 0.8);
    ingot.visible = t < T0(1) + 0.8;
    ingot.scale.set(lerp(0.15, 1, rise), Math.max(0.01, lerp(0.15, 1, rise)), lerp(0.15, 1, rise));
    ingot.position.set(0, PIV + FLAT_Y * lerp(0.2, 1, rise), 0); ingot.rotation.y = t * 1.1;
    ingotMat.opacity = 1 - fade;
    show(lbl165, t, 1.4, T0(1));

    // molecule pose: flat → tipped (S4)
    const tip = prog(t, T0(4) + 0.2, D(4) - 0.3, ease.inOut);
    mol.quaternion.slerpQuaternions(Qid, Qfin, tip);
    mol.position.y = lerp(FLAT_Y, FINAL_Y, ease.out(clamp(tip * 1.25)));
    mol.rotation.y += 0;
    // wobble (S6) about the bottom point
    const wob = t >= T0(6) && t < T0(8) + 0.5 ? Math.sin((t - T0(6)) * 5.5) * 0.07 * (1 - prog(t, T0(7) + 0.3, 1.0)) : 0;
    pivot.rotation.set(wob * 0.7, 0, wob);
    // spheres pop in (S1), swell (S5)
    const swell = prog(t, T0(5) + 0.1, 1.2, ease.back);
    spheres.forEach((m, i) => {
      const a = T0(1) + 0.3 + i * 0.32;
      const k = t < a ? 0 : prog(t, a, 0.4, ease.back);
      m.visible = k > 0.001; m.scale.setScalar(Math.max(0.001, k * lerp(R0, R, swell)));
      // finale: skin swap top → bottom
      const fy = worldOf(i).y, ft = T0(17) + 0.6 + (1 - fy / TOP.y) * 3.6;
      const fk = prog(t, ft, 0.35);
      m.material = t >= ft + 0.17 ? skinNew : skinOld;
      if (t >= ft && t < ft + 0.6) m.scale.multiplyScalar(1 + 0.08 * Math.sin(fk * Math.PI));
    });
    tubeMeshes.forEach((m, n) => {
      const a = T0(1) + 1.2 + n * 0.1;
      kit.growRod(m, t < a ? 0 : prog(t, a, 0.5, ease.out));
      const r = tubeR(swell); m.scale.x = m.scale.z = r;
      m.material.opacity = 1; m.material.depthWrite = true;
    });
    base.visible = t >= T0(5); if (base.visible) base.scale.y = Math.max(0.01, prog(t, T0(5), 0.6, ease.out));

    // S3 crate + meh
    crate.visible = t >= T0(3) && t < T0(4) + 0.2 && Math.floor((t - T0(3)) * 4) % 4 !== 3;
    crate.position.y = PIV + FLAT_Y;
    mehGuy.visible = t < T0(5);
    show(meh, t, T0(3) + 0.5, T0(4));
    // S4 diagonal
    diag.visible = t >= T0(4) + 0.3 && t < T0(5) + 0.4; diagMat.opacity = 0.9 * (0.6 + 0.4 * Math.sin(t * 12));
    if (diag.visible) kit.growRod(diag, prog(t, T0(4) + 0.3, 0.8, ease.out));
    // S5 dimensions
    const L1w = worldOf(lowerI[0]);
    lbl18.position.copy(L1w).add(V3(0, R + 4.5, 0)); show(lbl18, t, T0(5) + 0.8, T0(6));
    const dOn = t >= T0(5) + 1.6 && t < T0(6);
    dim.visible = dOn; dimTicks.forEach(o => (o.visible = dOn)); if (dOn) kit.growRod(dim, prog(t, T0(5) + 1.6, 0.6, ease.out));
    show(lbl102, t, T0(5) + 2.1, T0(6));
    // S6 warning
    show(warn, t, T0(6) + 0.4, T0(7) + 0.3);
    // S7-S8 bipods + climbers
    bipods.forEach((b, n) => {
      const g = prog(t, T0(7) + 0.1 + n * 0.15, 0.35, ease.in);
      b.legs.forEach(l => kit.growRod(l, t < T0(7) ? 0 : g));
      b.climbers.forEach((p, q) => {
        p.visible = t >= T0(8) + 0.3 && t < T0(10);
        const u = (((t - T0(8)) * 0.07 + q / 4) % 1), leg = b.legs[q % 2];
        const foot = leg.position.clone().add(V3(0, 1, 0).applyQuaternion(leg.quaternion).multiplyScalar(leg.userData.len));
        p.position.copy(along(foot, leg.position, u)).add(V3(0, 0.4, 0));
      });
    });
    // S9 tube x-ray + walkers
    const xr9 = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.5) : 0;
    const Lw = worldOf(lowerI[0]), Cw = worldOf(CEN);
    if (xr9 > 0) { tubeWalk.material.opacity = 1 - 0.55 * xr9; tubeWalk.material.depthWrite = xr9 < 0.5; }
    walkers.forEach((p, n) => {
      p.visible = xr9 > 0.3;
      const u = 0.25 + ((((t - T0(9)) * 0.05 + n * 0.11) % 0.5) + 0.5) % 0.5;
      p.position.copy(along(Lw, Cw, u)).add(V3(0, -1.5, 0));
    });
    const mid = along(Lw, Cw, 0.5);
    lbl20.position.copy(mid).add(V3(0, 9.5, 0)); show(lbl20, t, T0(9) + 0.4, T0(10));
    lbl3.position.copy(mid).add(V3(0, 4.2, 0)); show(lbl3, t, T0(9) + 2.6, T0(10));
    // S10
    show(qBub, t, T0(10) + 0.3, T0(11) + 0.3);
    // S12 lift x-ray
    const xr12 = t >= T0(11) + 0.3 && t < T0(13) ? prog(t, T0(11) + 0.3, 0.4) : 0;
    for (const m of [cTubeA, cTubeB]) if (xr12 > 0) { m.material.opacity = 1 - 0.6 * xr12; m.material.depthWrite = xr12 < 0.5; }
    const lift = prog(t, T0(12) + 0.3, D(12) - 0.4, ease.inOut);
    const cy = lerp(BOT.y + R - 1, TOP.y - R + 1, lift);
    cab.visible = xr12 > 0.2; cab.position.set(CTR.x, cy, CTR.z);
    riders.forEach((p, n) => { p.visible = cab.visible; p.position.set(CTR.x + (n ? 0.45 : -0.45), cy - 1.25, CTR.z); });
    lbl5.position.set(CTR.x + 5, cy + 3.5, CTR.z + 5); show(lbl5, t, T0(12) + 0.8, T0(13));
    // S13 escalator
    const xr13 = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.1, 0.4) : 0;
    if (xr13 > 0) { escTube.material.opacity = 1 - 0.55 * xr13; escTube.material.depthWrite = xr13 < 0.5; }
    const down = V3(0, -1.2, 0);
    steps.forEach((s, n) => {
      s.visible = xr13 > 0.2; const u = ((n / steps.length + (t - T0(13)) * 0.18) % 1);
      s.position.copy(along(eStart, eEnd, u)).add(down); s.rotation.set(0, Math.atan2(escDir.x, escDir.z), 0);
    });
    escRiders.forEach((p, n) => { p.visible = xr13 > 0.3; const u = ((0.1 + n * 0.3 + (t - T0(13)) * 0.18) % 1); p.position.copy(along(eStart, eEnd, u)).add(V3(0, -1.1, 0)); });
    lbl35.position.copy(along(eStart, eEnd, 0.5)).add(V3(0, 6.5, 0)); show(lbl35, t, T0(13) + 1.4, T0(14));
    // S14 restaurant windows
    winMat.emissiveIntensity = t >= T0(14) ? 0.2 + 0.8 * prog(t, T0(14), 0.6) : 0;
    // S15 Gus vs reflection
    const gusSide = V3(0.55, 0, 1).normalize();
    gus.visible = false; refl.visible = false;
    feathers.forEach(f => (f.visible = false));
    if (t >= T0(2) - 0.4 && t < T0(4)) {                    // lands on the flat cube
      gus.visible = true; const k = prog(t, T0(2) - 0.4, 1.0, ease.out);
      const tc = worldOf(TOPI);
      gus.position.set(tc.x + lerp(30, 0, k), tc.y + R0 * 0.85 + lerp(20, 0, k), tc.z + lerp(25, 0, k)); gus.rotation.y = 0.8; gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(15) && t < T0(16)) {
      gus.visible = refl.visible = true;
      const k = prog(t, T0(15), 1.0, ease.out);
      const peck = t > T0(15) + 1.0 ? Math.max(0, Math.sin((t - T0(15)) * 9)) : 0;
      const dist = R + lerp(14, 1.4 - 0.7 * peck, k);
      const ang = Math.atan2(gusSide.x, gusSide.z);
      gus.position.copy(TOP).addScaledVector(gusSide, dist).add(V3(0, -1.2, 0));
      gus.rotation.set(0, Math.atan2(gusSide.z, -gusSide.x), 0); gus.userData.flap(t, true);
      const rd = R - 0.2 - 0.9 * (dist - R) * 0.15;
      refl.position.copy(TOP).addScaledVector(gusSide, rd).add(V3(0, -1.2, 0));
      refl.rotation.set(0, Math.atan2(-gusSide.z, gusSide.x), 0); refl.userData.flap(t, true);
      refl.scale.set(1.5, 1.5, 1.5);
      feathers.forEach((f, n) => {
        const t0 = T0(15) + 1.2 + (n % 4) * 0.7, u = t - t0;
        f.visible = u > 0 && u < 1.6;
        const dir = V3(Math.sin(n * 2.3), 0.4 + (n % 3) * 0.3, Math.cos(n * 1.7)).normalize();
        f.position.copy(TOP).addScaledVector(gusSide, R + 1).add(V3(0, -0.5, 0)).addScaledVector(dir, u * 5).add(V3(0, -u * u * 2, 0));
        f.rotation.set(u * 6 + n, u * 4, n);
      });
    } else if (t >= T0(18) + 0.6) {
      gus.visible = true; const k = prog(t, T0(18) + 0.6, 1.6, ease.out);
      gus.position.set(TOP.x + lerp(-40, 0, k), TOP.y + R * 0.95 + lerp(28, 0, k), TOP.z + lerp(30, 0, k));
      gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    whoBub.position.copy(TOP).addScaledVector(gusSide, R + 3).add(V3(-1, 2.6, 0)); show(whoBub, t, T0(15) + 1.6, T0(16));
    // S16 crane + weight
    cr.group.visible = wball.visible = t >= T0(16) && t < T0(17);
    if (cr.group.visible) {
      const sw = Math.sin((t - T0(16)) * 2.2) * 10;
      const hp = V3(40 + sw, 40, 30); cr.aim(hp.x, hp.y, hp.z); wball.position.set(hp.x, hp.y - 3.2, hp.z);
    }
    show(lbl2400, t, T0(16) + 0.3, T0(17));
    show(expoOnly, t, T0(16) + 3.0, T0(17));
    // S18-19
    if (t >= T0(18) && t < T0(19)) {        // pin title + subtitle to the screen (top third) so they never stack
      dir.apply(t); camera.updateMatrixWorld();
      const f = new THREE.Vector3(); camera.getWorldDirection(f); const u = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 120).addScaledVector(u, 40);
      sub.position.copy(camera.position).addScaledVector(f, 120).addScaledVector(u, 21);
    }
    show(title, t, T0(18) + 0.5, T0(19));
    show(sub, t, T0(18) + 1.0, T0(19));
    nextB.position.set(TOP.x + 1.5, TOP.y + R + 3.2, TOP.z + 1); show(nextB, t, T0(19) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  const FC = PIV + FLAT_Y, tc0 = V3(h, FC + h, h).applyAxisAngle(V3(0, 1, 0), 0);
  const gS = V3(0.55, 0, 1).normalize();
  const gp = TOP.clone().addScaledVector(gS, R + 1.4);
  const lw = L1, cw = CTR, mid9 = lw.clone().lerp(cw, 0.5);
  const side9 = V3(lw.z - cw.z, 0, cw.x - lw.x).normalize();
  const em = EA.clone().lerp(EB, 0.5), escSide = V3(escDir.z, 0, -escDir.x).normalize();
  dir.add({ t0: 0, from: { pos: [-66, 2.2, 66], look: [-20, 6, 20] }, to: { pos: [-22, 7, 44], look: [0, 28, 0] }, ease: ease.linear, push: 0, drift: 0.7 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 105, radius2: 80, height: 34, height2: 48, a0: 0.9, a1: -0.3, lookY: 28 }, push: 0 })
    .add({ t0: T0(2) - 0.4, from: { pos: [tc0.x + 22, tc0.y + 12, tc0.z + 30], look: [tc0.x, tc0.y + 4, tc0.z] }, to: { pos: [tc0.x + 9, tc0.y + 6, tc0.z + 14], look: [tc0.x, tc0.y + 4, tc0.z] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [-34, 3, 82], look: [0, 30, 0] }, to: { pos: [-8, 4, 74], look: [4, 32, 0] }, drift: 0.3 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 140, radius2: 125, height: 24, height2: 40, a0: -0.4, a1: 0.5, lookY: 46 }, push: 0 })
    .add({ t0: T0(5), from: { pos: [lw.x * 1.9 + 20, 22, lw.z * 1.9 + 30], look: [lw.x, lw.y, lw.z] }, to: { pos: [110, 60, 150], look: [10, 52, 0] }, push: 0 })
    .add({ t0: T0(6), from: { pos: [-40, 8, 95], look: [0, 40, 0] }, to: { pos: [-70, 30, 120], look: [0, 50, 0] }, drift: 0.35 })
    .add({ t0: T0(7), from: { pos: [lw.x * 2.0, 12, lw.z * 2.0 + 25], look: [lw.x, 18, lw.z] }, to: { pos: [lw.x * 1.6 + 15, 20, lw.z * 1.6 + 30], look: [lw.x, 22, lw.z] }, drift: 0.4 })
    .add({ t0: T0(9), from: { pos: mid9.clone().addScaledVector(side9, 30).add(V3(0, -6, 0)).toArray(), look: mid9.clone().add(V3(0, 3, 0)).toArray() }, to: { pos: mid9.clone().addScaledVector(side9, 20).add(V3(0, -2, 0)).toArray(), look: mid9.clone().add(V3(0, 4, 0)).toArray() }, drift: 0.9 })
    .add({ t0: T0(10), from: { pos: [34, 2.5, 52], look: [0, 22, 0] }, to: { pos: [26, 3.5, 44], look: [0, 30, 0] }, drift: 0.3 })
    .add({ t0: T0(11), from: { pos: [26, 20, 26], look: [CTR.x, 40, CTR.z] }, to: { pos: [18, 28, 18], look: [CTR.x, 50, CTR.z] }, push: 0.1, drift: 0.2 })
    .add({ t0: T0(12), from: { pos: [CTR.x + 20, BOT.y + 6, CTR.z + 24], look: [CTR.x, BOT.y + 12, CTR.z] }, to: { pos: [CTR.x + 20, TOP.y - 8, CTR.z + 24], look: [CTR.x, TOP.y - 9, CTR.z] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(13), from: { pos: em.clone().addScaledVector(escSide, 42).add(V3(0, -8, 0)).toArray(), look: em.clone().add(V3(0, 3, 0)).toArray() }, to: { pos: em.clone().addScaledVector(escSide, 30).add(V3(0, -5, 0)).toArray(), look: em.clone().add(V3(0, 4, 0)).toArray() }, drift: 0.8 })
    .add({ t0: T0(14), orbit: { center: TOP.toArray(), radius: 34, radius2: 26, height: 4, height2: 2, a0: 1.6, a1: 0.6, lookY: 0 }, push: 0 })
    .add({ t0: T0(15), from: { pos: gp.clone().addScaledVector(V3(gS.z, 0, -gS.x), 14).addScaledVector(gS, 8).add(V3(0, 2, 0)).toArray(), look: gp.toArray() }, to: { pos: gp.clone().addScaledVector(V3(gS.z, 0, -gS.x), 7).addScaledVector(gS, 6).add(V3(0, 0.5, 0)).toArray(), look: gp.clone().addScaledVector(gS, -1).toArray() }, push: 0, drift: 0.7 })
    .add({ t0: T0(16), orbit: { center: [30, 0, 20], radius: 105, radius2: 80, height: 18, height2: 40, a0: 0.4, a1: 1.3, lookY: 45 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 58, radius2: 78, height: 90, height2: 50, a0: 2.6, a1: 0.9, lookY: 55 }, push: 0 })
    .add({ t0: T0(18), from: { pos: [-140, 12, 120], look: [0, 50, 0] }, to: { pos: [-80, 34, 80], look: [0, 60, 0] }, ease: ease.linear, push: 0, drift: 0.8 })
    .add({ t0: T0(19), orbit: { center: TOP.toArray(), radius: 24, radius2: 17, height: 24, height2: 15, a0: -0.6, a1: 1.3, lookY: R }, push: 0 });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^165/), T0(2), at(/^18/), at(/^102/), T0(7), at(/^20$/), T0(11), at(/^five/i), at(/^35/), at(/^2,?400/), T0(18) + 0.5].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.4, T0(3) + 0.5, T0(5) + 0.8, T0(5) + 2.1, T0(9) + 0.4, T0(9) + 2.6, T0(12) + 0.8, T0(13) + 1.4, T0(15) + 1.6, T0(16) + 0.3, T0(16) + 3.0, T0(18) + 0.5, T0(19) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let i = 0; i < 9; i++) sfx.push({ t: T0(1) + 0.3 + i * 0.32, type: 'pop' });
  sfx.push({ t: T0(7) + 0.45, type: 'thud' }, { t: T0(5) + 0.2, type: 'thud' }, { t: T0(11), type: 'ding' }, { t: T0(17) + 2.5, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
