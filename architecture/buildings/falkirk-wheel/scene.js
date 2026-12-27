// Falkirk Wheel — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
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
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 1, far: 700 }); sun.shadow.camera.updateProjectionMatrix();

  const HY = 12, RG = 12, AZ = 14, UP = 24;          // hub height, gondola radius, arm z offset, upper water level
  // ---------------- land, basin, aqueduct, hill ----------------
  kit.plane(scene, [3000, 3000], P.grass, [0, -0.05, 0]);
  const basinW = kit.water(scene, [30, 140], [0, 0.02, 56]);
  for (const x of [-15.5, 15.5]) kit.box(scene, [1.2, 1.4, 140], 0xc9c2b4, [x, -0.6, 56]);
  kit.box(scene, [30, 1.4, 1.2], 0xc9c2b4, [0, -0.6, -14.6]);
  kit.plane(scene, [40, 160], 0xd9d4cb, [-36, 0.0, 60]); kit.plane(scene, [40, 160], 0xd9d4cb, [36, 0.0, 60]);
  // aqueduct
  const aq = new THREE.Group(); scene.add(aq);
  const AQ0 = -AZ - 1, AQ1 = -112;
  const aqLen = AQ0 - AQ1, aqZ = (AQ0 + AQ1) / 2;
  kit.box(aq, [8, 1.4, aqLen], 0xd8d2c4, [0, UP - 2.2, aqZ]);
  for (const x of [-3.7, 3.7]) kit.box(aq, [0.6, 3.0, aqLen], 0xe4dfd2, [x, UP - 2.2, aqZ]);
  const aqWater = kit.water(aq, [6.8, aqLen], [0, UP - 0.1, aqZ]);
  for (let z = AQ0 - 10; z > AQ1 + 4; z -= 13) { kit.box(aq, [3, UP - 2.2, 3], 0xd8d2c4, [0, 0, z]);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.55, 8, 28, Math.PI), kit.mat(0xd8d2c4)); ring.rotation.set(Math.PI, Math.PI / 2, 0); ring.position.set(0, UP - 2.2, z - 6.5); ring.castShadow = true; aq.add(ring); }
  const hill = kit.box(scene, [220, UP + 6, 120], 0x7fae5e, [0, 0, AQ1 - 60]);
  const portal = kit.box(scene, [7.6, 7, 0.4], 0x15181c, [0, UP - 1.5, AQ1 + 0.05]);
  const pArch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.8, 8, 24, Math.PI), kit.mat(0xb7b0a0)); pArch.position.set(0, UP + 5.4, AQ1 + 0.4); scene.add(pArch);
  kit.box(scene, [8.4, 0.6, 2], 0xb7b0a0, [0, UP + 5.2, AQ1 + 0.6]);
  const rT = rng(8); for (let n = 0; n < 90; n++) { const x = -200 + rT() * 400, z = AQ1 - 10 - rT() * 100; kit.tree(scene, [x, UP + 6, z], 3 + rT() * 2); }
  for (let n = 0; n < 60; n++) { const x = (rT() > 0.5 ? 1 : -1) * (40 + rT() * 160), z = -90 + rT() * 260; kit.tree(scene, [x, 0, z], 2.5 + rT() * 2); }
  const crowd = kit.crowd(scene, 80, [-50, 10, -20, 120], 0, 15).concat(kit.crowd(scene, 80, [20, 10, 50, 120], 0, 16));
  on(t => crowd.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08; }));

  // ---------------- lock staircase (old way) ----------------
  const locks = new THREE.Group(); locks.position.set(80, 0, 0); scene.add(locks);
  const NL = 11, LS = 12.5, LR = UP / NL;
  const lockWater = [];
  for (let k = 0; k < NL; k++) { const z = 30 - k * LS, y = k * LR;
    kit.box(locks, [12, y + 0.01, LS], 0x9fb08c, [0, 0, z]);
    for (const x of [-5.4, 5.4]) kit.box(locks, [1.2, y + 2.4, LS], 0xbdb6a6, [x, 0, z]);
    const w = kit.water(locks, [9.6, LS - 0.6], [0, y + 1.4, z]); lockWater.push(w);
    kit.box(locks, [9.6, 2.4, 0.5], 0x4a3a2a, [0, y, z - LS / 2]); }
  const spills = []; for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd7f0ff })); m.visible = false; locks.add(m); spills.push(m); }
  const lblSlow = L('SLOW + THIRSTY', [80, 22, 0], 5, { color: '#ffb3a6' });

  // ---------------- the wheel ----------------
  const wheel = new THREE.Group(); wheel.position.set(0, HY, 0); scene.add(wheel);
  const spin = new THREE.Group(); wheel.add(spin);
  const armShape = new THREE.Shape(); const N = 40, Lh = 17.5;
  const ctr = x => 3.2 * Math.sin(x / Lh * Math.PI), thick = x => 1.1 + 2.6 * Math.pow(Math.abs(x) / Lh, 3);
  for (let k = 0; k <= N; k++) { const x = -Lh + 2 * Lh * k / N; const y = ctr(x) + thick(x); k ? armShape.lineTo(x, y) : armShape.moveTo(x, y); }
  for (let k = N; k >= 0; k--) { const x = -Lh + 2 * Lh * k / N; armShape.lineTo(x, ctr(x) - thick(x)); }
  for (const s of [-1, 1]) { const h = new THREE.Path(); h.absarc(s * RG, ctr(s * RG), 2.3, 0, Math.PI * 2, true); armShape.holes.push(h); }
  const armG = new THREE.ExtrudeGeometry(armShape, { depth: 2.6, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelSegments: 2 }); armG.translate(0, 0, -1.3);
  const armM = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.45, metalness: 0.4, transparent: true });
  // gondola mounts sit on the arm centreline at x=±RG, so rotate the arm so those points lie on a circle of radius RG around the hub
  const mountAng = Math.atan2(ctr(RG), RG), mountR = Math.hypot(RG, ctr(RG));
  for (const z of [-AZ, AZ]) { const a = new THREE.Mesh(armG, armM); a.position.z = z; a.rotation.z = -mountAng - Math.PI / 2; a.scale.setScalar(RG / mountR); a.castShadow = true; spin.add(a); }
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 2 * AZ + 4, 20), kit.mat(0x8f969c)); axle.rotation.x = Math.PI / 2; wheel.add(axle);
  // support: a spine wall behind (on the aqueduct side) carrying the axle
  kit.box(scene, [7, HY + 2.5, 2.6], 0xd8d2c4, [0, 0, -AZ - 2.6]);
  // gondolas (stay level)
  const gondolas = [0, 1].map(k => { const g = new THREE.Group(); scene.add(g);
    kit.box(g, [7, 0.6, 2 * AZ - 2], 0x7f878e, [0, -2.8, 0]); for (const x of [-3.5, 3.5]) kit.box(g, [0.5, 3.6, 2 * AZ - 2], 0x9aa2a8, [x, -2.8, 0]);
    for (const z of [-AZ + 1.4, AZ - 1.4]) kit.box(g, [7, 3.6, 0.4], 0x9aa2a8, [0, -2.8, z]);
    const w = kit.water(g, [6.4, 2 * AZ - 2.8], [0, 0, 0]); g.userData.w = w;
    for (const z of [-AZ + 0.4, AZ - 0.4]) { const ax = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 14), kit.mat(0x6d757c)); ax.rotation.x = Math.PI / 2; ax.position.set(0, 0, z); g.add(ax); }
    return g; });
  // gears
  const gears = [];
  const mkGear = (r, n) => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.8, 24), kit.mat(0xf2b632)); c.rotation.x = Math.PI / 2; g.add(c);
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, tth = kit.box(g, [0.8, 0.7, 0.8], 0xf2b632, [Math.cos(a) * (r + 0.3), Math.sin(a) * (r + 0.3), 0], { center: true }); tth.rotation.z = a; } return g; };
  const hubGear = mkGear(3.2, 16); hubGear.position.set(0, HY, AZ + 1.4); scene.add(hubGear);
  const idlers = [0, 1].map(() => { const g = mkGear(2.2, 11); scene.add(g); return g; });
  const gG = [0, 1].map(() => { const g = mkGear(3.2, 16); scene.add(g); return g; });
  gears.push(hubGear, ...idlers, ...gG);
  // boats
  const mkBoat = (col, len = 12) => { const b = new THREE.Group(); scene.add(b);
    const hull = kit.box(b, [2.8, 1.2, len], col, [0, -0.6, 0]); kit.box(b, [2.4, 1.2, len * 0.45], 0xf3efe4, [0, 0.6, -len * 0.1]); kit.box(b, [2.5, 0.2, len * 0.47], 0x2d3a46, [0, 1.8, -len * 0.1]); return b; };
  const boatA = mkBoat(0xb23a3a), boatB = mkBoat(0x2f5d8c), boatC = mkBoat(0x3d7a4a);
  const gusBoat = mkBoat(0xf2b632, 4); gusBoat.scale.set(0.8, 0.8, 1);
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  // props
  const dim = kit.rod(scene, [-17, 0, -15], [-17, UP, -15], 0.3, 0xffffff); dim.visible = false;
  const lbl24 = L('24 M', [-24, UP / 2, -15], 5);
  const lbl250 = L('≈250 T', [0, 0, 0], 4.6);
  const plant = new THREE.Group(); plant.position.set(-70, 0, 20); scene.add(plant); plant.visible = false;
  kit.box(plant, [24, 14, 16], 0x8f8b82, [0, 0, 0]); for (const x of [-6, 6]) kit.rod(plant, [x, 14, -3], [x, 34, -3], 2, 0xb5523a, { shadow: true });
  const smoke = []; for (let n = 0; n < 16; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2, 8, 6), new THREE.MeshBasicMaterial({ color: 0x777777, transparent: true, opacity: 0.6 })); plant.add(m); smoke.push(m); }
  const xPlant = L('✕', [-70, 22, 28], 18, { color: '#ff4a2e', stroke: '#ffffff' });
  const drops = []; for (let n = 0; n < 30; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 6, 4), new THREE.MeshBasicMaterial({ color: 0xd7f0ff })); m.visible = false; scene.add(m); drops.push(m); }
  const lblSame = L('SAME WEIGHT', [0, 0, 0], 4.2, { color: '#ffd23a' });
  const kettles = new THREE.Group(); kettles.position.set(-30, 0, 34); scene.add(kettles); kettles.visible = false;
  kit.box(kettles, [26, 0.6, 4], 0x7a5132, [0, 2.4, 0]); for (const x of [-12, 12]) kit.box(kettles, [0.5, 2.4, 3.4], 0x5e3d25, [x, 0, 0]);
  const steam = [];
  for (let k = 0; k < 8; k++) { const x = -10.5 + k * 3; const body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.8, 16), kit.mat([0xe8402f, 0xf2b632, 0x2f5d8c, 0x3d7a4a][k % 4])); body.position.set(x, 3.6, 0); body.castShadow = true; kettles.add(body);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.25, 1.2, 8), kit.mat(0x555b61)); sp.rotation.z = -1.0; sp.position.set(x + 1.2, 4.0, 0); kettles.add(sp);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x555b61)); lid.position.set(x, 4.5, 0); kettles.add(lid);
    for (let s = 0; s < 3; s++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); m.userData = { x: x + 1.7, k, s }; kettles.add(m); steam.push(m); } }
  const lblKwh = L('1.5 kWh', [-30, 17, 34], 4.4), lbl8 = L('= 8 KETTLES', [-30, 9, 34], 3.2, { color: '#ffd23a' });
  const xTip = L('✕', [0, 0, 0], 7, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl2002 = L('2002', [0, 46, 0], 9);
  const gusB = B('Again!', [0, 0, 0], 2.2), nextB = B('Next?', [0, 0, 0], 1.6);
  const title = L('FALKIRK WHEEL', [0, 0, 0], 3.4), sub = L('Scotland · 2002', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const turn = (t, a, d) => prog(t, a, d, ease.inOut) * Math.PI;
  const theta = t => (t < T0(6) ? 0 : turn(t, T0(6) + 1.6, D(6) - 1.8)) + turn(t, T0(11) + 0.3, D(11) - 0.6) + turn(t, T0(14) + 0.3, D(14) - 0.6) + turn(t, T0(16) + 0.8, D(16) - 1.0);
  const gPos = (k, th) => { const a = th + k * Math.PI - Math.PI / 2; return V3(Math.cos(a) * RG, HY + Math.sin(a) * RG, 0); };
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(100, 170, 120);
    setGolden(prog(t, T0(18) - 0.2, 1.6));
    // locks S1..S4
    locks.visible = t >= T0(1) && t < T0(4) + 1.2;
    if (locks.visible) locks.scale.set(1, Math.max(0.001, prog(t, T0(1), 1.4, ease.out) * (1 - prog(t, T0(4) + 0.2, 0.9, ease.in))), 1);
    spills.forEach((m, n) => { const u = ((t - T0(3)) * 1.2 + n / 40) % 1; m.visible = t >= T0(3) && t < T0(4); m.position.set(-3 + (n % 7), 3 * LR + 1.4 - u * 3, 30 - 3 * LS - LS / 2 + 0.5 + u * 5); });
    show(lblSlow, t, T0(3) + 0.8, T0(4));
    // wheel rises S4
    const rise = t < T0(4) ? 0 : prog(t, T0(4) + 0.8, 1.8, ease.out);
    const wheelOn = rise > 0.001;
    wheel.visible = wheelOn; wheel.scale.setScalar(Math.max(0.001, rise)); hubGear.visible = t >= T0(14);
    const th = theta(t) + (t >= T0(4) && t < T0(5) ? (1 - rise) * Math.PI : 0);
    const shake = t >= T0(7) && t < T0(9) ? Math.sin(t * 34) * 0.012 : 0;
    spin.rotation.z = th + shake;
    // gondolas
    const tilt = t >= T0(13) && t < T0(14) ? prog(t, T0(13) + 0.4, 1.4, ease.inOut) * 0.55 * (1 - prog(t, T1(13) - 0.6, 0.6)) : 0;
    gondolas.forEach((g, k) => { g.visible = wheelOn; const p = gPos(k, th + shake); g.position.copy(p).sub(V3(0, HY, 0)).multiplyScalar(rise).add(V3(0, HY, 0)); g.scale.setScalar(Math.max(0.001, rise));
      g.rotation.z = k === 1 ? tilt : 0; const fill = t < T0(5) ? 0.001 : prog(t, T0(5) + 0.6 + k * 0.5, 1.4, ease.out); g.userData.w.scale.set(1, 1, 1); g.userData.w.position.y = -2.6 + 2.6 * fill; g.userData.w.visible = fill > 0.01; });
    // gears (S14 on)
    gG.forEach((g, k) => { g.visible = t >= T0(14); const p = gPos(k, th); g.position.set(p.x, p.y, AZ + 1.4); g.rotation.z = -th; });
    idlers.forEach((g, k) => { g.visible = t >= T0(14); const p = gPos(k, th); g.position.set(p.x * 0.55, HY + (p.y - HY) * 0.55, AZ + 1.4); g.rotation.z = th * 1.8; });
    armM.opacity = t >= T0(14) && t < T0(15) ? 1 - 0.55 * prog(t, T0(14), 0.5) : 1; armM.depthWrite = armM.opacity > 0.9;
    // boats
    const g0 = gondolas[0].position, g1 = gondolas[1].position;
    // A: lower canal → into gondola 0 (S6) → rides up → sails onto the aqueduct (S17)
    if (t < T0(6) + 1.4) { const k = t < T0(6) ? prog(t, 0, T0(1), ease.out) : 1; const kin = prog(t, T0(6), 1.4, ease.inOut);
      boatA.position.set(0, 0.6, lerp(60, 26, k)); if (t >= T0(6)) boatA.position.set(g0.x, g0.y + 0.6, lerp(26, 0, kin)); }
    else if (t < T0(17)) boatA.position.set(g0.x, g0.y + 0.6 - (gondolas[0].userData.w.position.y < -0.1 ? 0 : 0), 0);
    else { const k = prog(t, T0(17) + 0.2, D(17) - 0.3, ease.inOut); boatA.position.set(0, UP + 0.6, lerp(0, AQ1 + 4, k)); boatA.visible = k < 0.98; }
    if (t < T0(17)) boatA.visible = true;
    // B: stuck at the aqueduct edge in S0 (teeters), then parked up top
    boatB.visible = t < T0(4);
    boatB.position.set(0, UP + 0.6, -AZ - 4 + Math.sin(t * 3) * 0.6); boatB.rotation.x = t < T0(1) ? Math.max(0, Math.sin(t * 2.5)) * 0.18 : 0;
    // C: S10 sails into the lower gondola, water spills
    const cIn = prog(t, T0(10) + 0.3, 2.4, ease.inOut);
    boatC.visible = t >= T0(10) - 0.2 && t < T0(13); const lowK = gPos(1, th).y < HY ? 1 : 0;
    { const gl = lowK ? gondolas[1].position : gondolas[0].position; boatC.position.set(gl.x, gl.y + 0.6, t < T0(11) ? lerp(34, 0, cIn) : 0); if (t >= T0(11)) { const gp = gondolas[1].position; boatC.position.set(gp.x, gp.y + 0.6, 0); } }
    drops.forEach((m, n) => { const u = ((t - T0(10) - 1.4) * 1.2 + n / 30) % 1; m.visible = t >= T0(10) + 1.4 && t < T0(11) && u > 0; const gp = gondolas[1].position;
      m.position.set(gp.x + (n % 2 ? 3.8 : -3.8) + (n % 2 ? 1 : -1) * u * 2, gp.y + 0.8 - u * u * 8, -AZ + 2 + (n * 2.3) % (2 * AZ - 4)); });
    lblSame.position.set(0, HY + RG + 8, 0); show(lblSame, t, T0(11) + 1.2, T0(12));
    lbl250.position.copy(gondolas[0].position).add(V3(0, 6, 0)); show(lbl250, t, T0(7) + 0.6, T0(8));
    // tilt demo: boat C slides in gondola 1
    if (t >= T0(13) && t < T0(14)) { const gp = gondolas[1].position; boatC.position.set(gp.x + tilt * 5, gp.y + 0.6 - tilt * 2, 0); boatC.rotation.z = tilt; } else boatC.rotation.z = 0;
    xTip.position.copy(gondolas[1].position).add(V3(0, 7, 0)); show(xTip, t, T0(13) + 1.8, T0(14));
    // S8 power station
    plant.visible = t >= T0(8) && t < T0(9) + 0.4; if (plant.visible) kit.popScale(plant, prog(t, T0(8), 0.5, ease.back));
    smoke.forEach((m, n) => { const u = ((t * 0.5 + n / 16) % 1); m.position.set((n % 2 ? 6 : -6) + u * 6, 34 + u * 18, -3); m.scale.setScalar(0.6 + u * 2); m.material.opacity = 0.6 * (1 - u); });
    show(xPlant, t, T0(8) + 1.2, T0(9) + 0.4);
    // S12 kettles
    kettles.visible = t >= T0(12) && t < T0(13); if (kettles.visible) kit.popScale(kettles, prog(t, T0(12), 0.5, ease.back));
    steam.forEach(m => { const U = m.userData, u = ((t - T0(12)) * 0.8 + U.s / 3 + U.k * 0.13) % 1; m.visible = t >= T0(12) + 1.0 + U.k * 0.25; m.position.set(U.x + u * 1.2, 4.4 + u * 3.5, 0); m.scale.setScalar(0.5 + u * 1.4); m.material.opacity = 0.7 * (1 - u); });
    show(lblKwh, t, T0(12) + 0.6, T0(13)); show(lbl8, t, T0(12) + 2.6, T0(13));
    // S0 dimension
    dim.visible = t < T0(1); if (dim.visible) kit.growRod(dim, prog(t, 1.0, 0.8, ease.out)); show(lbl24, t, 1.6, T0(1));
    // Gus: S16 in his own boat in gondola 1, rides up; S20 on the arm tip
    gus.visible = false; gusBoat.visible = false;
    if (t >= T0(15) && t < T0(17)) { const gp = gondolas[1].position; const k = prog(t, T0(15), 1.6, ease.out);
      gusBoat.visible = true; gusBoat.position.set(gp.x, gp.y + 0.4, lerp(30, 4, k)); if (t < T0(16) + 0.5 && gp.y > HY) gusBoat.position.set(gp.x, gp.y + 0.4, 4);
      gus.visible = true; gus.position.copy(gusBoat.position).add(V3(0, 0.9, 0)); gus.rotation.set(0, Math.PI, 0); gus.userData.flap(t, t > T1(16) - 1.6 && Math.sin(t * 6) > 0); }
    gusB.position.copy(gusBoat.position).add(V3(0.5, 3.4, 0)); show(gusB, t, T1(16) - 1.6, T0(17));
    const tipW = () => { const a = th + Math.PI / 2 - mountAng, r = Lh * RG / mountR * 0.93; return V3(Math.cos(a) * r, HY + Math.sin(a) * r + 3.2, AZ); };
    if (t >= T0(20) - 0.3) { const tp = tipW(), k = prog(t, T0(20) - 0.3, 1.0, ease.out); gus.visible = true; gus.position.copy(tp).add(V3(lerp(-8, 0, k), lerp(6, 0.6, k), 0)); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98); }
    nextB.position.copy(tipW()).add(V3(0.4, 3.4, 0.2)); show(nextB, t, T0(20) + 0.6, 1e9);
    show(lbl2002, t, T0(18) + 0.6, T0(19));
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [26, 2.5, 62], look: [0, 2, 30] }, to: { pos: [-44, 26, 26], look: [0, UP - 2, -18] }, ease: ease.out, push: 0, drift: 0.3 })
    .add({ t0: T0(1), orbit: { center: [80, 0, -30], radius: 110, radius2: 64.0, height: 40, height2: 26, a0: 2.05, a1: 0.25, lookY: 8 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [102.4, 15.2, 9.6], look: [80, 6, -8] }, to: { pos: [92, 10, -6], look: [80, 7, -8] }, push: 0 })
    .add({ t0: T0(3), from: { pos: [128, 34, 36], look: [80, 6, -10] }, to: { pos: [104, 22, 20], look: [80, 8, -12] }, push: 0, drift: 0.4 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 80, radius2: 49.6, height: 18, height2: 26, a0: 1.45, a1: -0.35, lookY: 13 }, push: 0 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 52, radius2: 35.2, height: 30, height2: 22, a0: -1.2, a1: 0.6, lookY: 10 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 70, radius2: 44.8, height: 14, height2: 24, a0: -0.75, a1: 1.05, lookY: 14 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [59.2, 47.6, 72.4], look: [0, 22, 0] }, to: { pos: [28, 32, 36], look: [0, 22, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(8), from: { pos: [-7.2, 21.2, 122.0], look: [-60, 16, 20] }, to: { pos: [-28, 16, 70], look: [-66, 18, 18] }, push: 0, drift: 0.3 })
    .add({ t0: T0(9), from: { pos: [32.8, 11.2, 56.0], look: [0, 2, 10] }, to: { pos: [12, 6, 30], look: [0, 2, 4] }, push: 0 })
    .add({ t0: T0(10), from: { pos: [36.8, 1.5, 75.2], look: [0, 1, 4] }, to: { pos: [16, 9, 18], look: [0, 0, 0] }, push: 0, drift: 0.4 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 0], radius: 75, radius2: 48.0, height: 22, height2: 30, a0: -1.15, a1: 0.65, lookY: 14 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [-30, 0, 34], radius: 30, radius2: 17, height: 12, height2: 7, a0: -1.0, a1: 0.9, lookY: 4 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 62, radius2: 36, height: 34, height2: 26, a0: -0.9, a1: 0.9, lookY: 24 }, push: 0 })
    .add({ t0: T0(14), orbit: { center: [0, 0, AZ], radius: 48, radius2: 32.0, height: 16, height2: 20, a0: -0.85, a1: 0.95, lookY: 12 }, push: 0 })
    .add({ t0: T0(15), from: { pos: [18.4, 9.2, 82.0], look: [0, 1.5, 28] }, to: { pos: [8, 4, 30], look: [0, 1, 10] }, push: 0, drift: 0.4 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 50, radius2: 33.6, height: 10, height2: 30, a0: -0.35, a1: 1.45, lookY: 12 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [22, UP + 3, 14], look: [0, UP, -30] }, to: { pos: [6, UP + 6, -84], look: [0, UP + 2, AQ1] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 110, radius2: 68.0, height: 24, height2: 36, a0: 1.1, a1: -0.7, lookY: 14 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [0, 0, -20], radius: 120, radius2: 76.0, height: 30, height2: 40, a0: 1.0, a1: -0.8, lookY: 12 }, push: 0 })
    .add({ t0: T0(20), orbit: { center: [3.4, 30.7, AZ], radius: 10, radius2: 7.5, height: 3, height2: 2, a0: 0.4, a1: 1.3, lookY: 1.2 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(19) && t < T0(20)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([at(/^24/), T0(2), T0(4) + 2.4, at(/^250/), T0(8) + 1.2, T0(9), T0(11) + 1.2, at(/^1\.5/), T0(13) + 1.8, at(/^2002/), T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.6, T0(3) + 0.8, T0(7) + 0.6, T0(8) + 1.2, T0(11) + 1.2, T0(12) + 0.6, T0(12) + 2.6, T0(13) + 1.8, T1(16) - 1.6, T0(18) + 0.6, T0(19) + 0.6, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(4) + 2.4, type: 'thud' }, { t: T0(6) + 1.6, type: 'ding' }, { t: T0(12) + 1.0, type: 'ding' }, { t: T0(18) + 0.6, type: 'ding' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
