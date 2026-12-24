// CN Tower, Toronto — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  scene.fog.near = 700; scene.fog.far = 3200;
  camera.far = 6000; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 10, far: 2200 }); sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 1.2;

  // ---------------- world: Toronto waterfront ----------------
  kit.plane(scene, [8000, 8000], 0xd6d0c2, [0, -0.05, 0]);
  kit.water(scene, [8000, 3000], [0, -0.6, 1900]);                               // Lake Ontario
  kit.plane(scene, [3000, 30], 0x4a4f55, [0, 0.03, 120]);                          // Gardiner
  kit.city(scene, [-1300, -1400, 1300, -200], { seed: 76, minH: 30, maxH: 170, cell: 60, fill: 0.7 });
  kit.city(scene, [200, -200, 1100, 300], { seed: 77, minH: 20, maxH: 120, cell: 60, fill: 0.6 });
  kit.city(scene, [-1300, -200, -420, 300], { seed: 78, minH: 15, maxH: 70, cell: 60, fill: 0.5 });
  // stadium dome next door
  const dome = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0xeef0f2)); dome.scale.y = 0.42; dome.position.set(-200, 0, 40); dome.castShadow = true; scene.add(dome);
  kit.box(scene, [240, 18, 240], 0xc9cdd2, [-200, 0, 40]);
  // downtown core: the "signal" towers (S0-S3)
  const DT = V3(340, 0, -420);
  const core = [];
  const rD = rng(3);
  for (let n = 0; n < 9; n++) { const h = 150 + rD() * 90, x = DT.x + (n % 3 - 1) * 90 + rD() * 20, z = DT.z + (Math.floor(n / 3) - 1) * 90;
    const m = kit.box(scene, [44, h, 44], n % 2 ? 0x9fb3c4 : 0x8aa1b4, [x, 0, z], { roughness: 0.3 }); core.push(m); }
  const tallest = core.reduce((a, b) => (b.geometry.parameters.height > a.geometry.parameters.height ? b : a));
  const TH = tallest.geometry.parameters.height, TX = tallest.position.x, TZ = tallest.position.z;
  const mast = kit.rod(scene, [TX, TH, TZ], [TX, TH + 60, TZ], 1.2, 0xe8402f, { shadow: true });
  const newTowers = [[TX + 55, TZ + 40, 330], [TX - 50, TZ + 50, 360], [TX + 20, TZ + 75, 300]].map(([x, z, h]) => ({ m: kit.box(scene, [42, h, 42], 0x7f97ab, [x, 0, z], { roughness: 0.3 }), h }));
  // bouncing signal zig-zag
  const sigMat = new THREE.MeshStandardMaterial({ color: 0xff5a3d, emissive: 0xff5a3d, emissiveIntensity: 1.2 });
  const zig = []; let zp = V3(TX, TH + 50, TZ);
  for (let n = 0; n < 7; n++) { const c = core[(n * 4 + 1) % core.length], np = V3(c.position.x + (n % 2 ? 22 : -22), 60 + (n * 37) % 120, c.position.z + 22);
    zig.push(kit.rod(scene, zp.toArray(), np.toArray(), 1.0, 0, { material: sigMat })); zp = np; }
  const tvC = document.createElement('canvas'); tvC.width = tvC.height = 64; const tg = tvC.getContext('2d');
  const img = tg.createImageData(64, 64); const rN = rng(9); for (let i = 0; i < img.data.length; i += 4) { const v = rN() * 255; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255; } tg.putImageData(img, 0, 0);
  const tvT = new THREE.CanvasTexture(tvC); tvT.wrapS = tvT.wrapT = THREE.RepeatWrapping; tvT.repeat.set(2, 2);
  const tv = new THREE.Mesh(new THREE.PlaneGeometry(40, 28), new THREE.MeshBasicMaterial({ map: tvT })); const tvB = core.slice(6).sort((a, b) => b.geometry.parameters.height - a.geometry.parameters.height)[0], TVY = tvB.geometry.parameters.height * 0.62; tv.position.set(tvB.position.x, TVY, tvB.position.z + 22.3); scene.add(tv);
  const noSig = L('NO SIGNAL', [tvB.position.x, TVY + 24, tvB.position.z + 23], 14);
  const xMast = L('✕', [TX, TH + 90, TZ], 40, { color: '#ff4a2e', stroke: '#ffffff' });
  // traffic + people at the base
  const cars = [];
  for (let n = 0; n < 30; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length]), x0: n * 100, v: n % 2 ? 18 : -16, z: n % 2 ? 114 : 126 });
  on(t => cars.forEach(c => { const x = -1500 + (((c.x0 + c.v * t) % 3000) + 3000) % 3000; c.c.position.set(x, 0, c.z); c.c.rotation.y = c.v > 0 ? 0 : Math.PI; }));
  const sails = [0, 1, 2, 3, 4, 5].map(n => { const g = new THREE.Group(); scene.add(g); kit.box(g, [12, 2, 4], 0xffffff, [0, -0.6, 0]);
    const s = new THREE.Mesh(new THREE.ConeGeometry(4, 16, 3), kit.mat(0xffffff)); s.position.y = 9; g.add(s); return g; });
  on(t => sails.forEach((g, n) => g.position.set(-900 + ((n * 330 + t * (6 + n)) % 1800), 0, 420 + n * 90)));

  // ---------------- the tower ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const conc = kit.mat(0xe9e5dc), concD = kit.mat(0xd7d2c7);
  const POD = 342, SKY = 447, TOPC = 451, TOP = 553.3;
  const shaftGeo = new THREE.CylinderGeometry(7, 13, SKY, 6, 1); shaftGeo.translate(0, SKY / 2, 0);
  const shaft = new THREE.Mesh(shaftGeo, conc); shaft.castShadow = shaft.receiveShadow = true; tower.add(shaft);
  const fins = [0, 1, 2].map(n => {
    const sh = new THREE.Shape(); sh.moveTo(8, 0); sh.lineTo(36, 0); sh.bezierCurveTo(30, 90, 16, 220, 9, 335); sh.lineTo(7, 335); sh.lineTo(8, 0);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false }); g.translate(0, 0, -4);
    const m = new THREE.Mesh(g, concD); m.castShadow = m.receiveShadow = true; m.rotation.y = n * Math.PI * 2 / 3 + Math.PI / 2; tower.add(m); return m;
  });
  // glass elevator strips on the fins
  fins.forEach(f => { const e = kit.box(f, [1.5, 330, 8.4], 0x6d8ea8, [9.5, 0, 0], { roughness: 0.25 }); });
  // main pod
  const pod = new THREE.Group(); pod.position.y = POD; tower.add(pod);
  const cyl = (r1, r2, h, y, mat) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, 40), mat); m.position.y = y + h / 2; m.castShadow = m.receiveShadow = true; pod.add(m); return m; };
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.88, transparent: true }); cyl(24, 14, 14, -14, coneMat);
  const gRing = new THREE.Mesh(new THREE.TorusGeometry(9, 0.35, 6, 6), kit.mat(0x2d3238)); gRing.rotation.x = Math.PI / 2; gRing.position.set(14, 0, 0); pod.add(gRing);
  const glassFloorMat = new THREE.MeshStandardMaterial({ color: 0xbfe3f5, emissive: 0x7fd8ff, emissiveIntensity: 0.6, roughness: 0.1, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const gFloor = new THREE.Mesh(new THREE.CircleGeometry(9, 6), glassFloorMat); gFloor.rotation.x = Math.PI / 2; gFloor.position.set(14, -0.1, 0); pod.add(gFloor);
  const floorPatch = new THREE.Mesh(new THREE.CircleGeometry(9, 6), conc); floorPatch.rotation.x = Math.PI / 2; floorPatch.position.set(14, -0.12, 0); pod.add(floorPatch);
  cyl(25, 25, 9, 0, kit.mat(0x3c5163, { roughness: 0.2 }));   // observation glass
  const ring = new THREE.Group(); ring.position.y = 9; pod.add(ring);           // revolving restaurant
  const ringM = new THREE.Mesh(new THREE.CylinderGeometry(25.5, 25.5, 6, 40), kit.mat(0x2f4252, { roughness: 0.2 })); ringM.position.y = 3; ring.add(ringM);
  for (let n = 0; n < 24; n++) { const a = n / 24 * Math.PI * 2; kit.box(ring, [1.2, 6.2, 1.2], 0xf4f1ea, [Math.cos(a) * 25.6, 0, Math.sin(a) * 25.6]); }
  const tables = []; for (let n = 0; n < 12; n++) { const a = n / 12 * Math.PI * 2; tables.push(kit.box(ring, [2, 1, 2], n % 2 ? 0xe86a5c : 0xf2c14e, [Math.cos(a) * 27.5, 0.2, Math.sin(a) * 27.5])); }
  tables.forEach(m => (m.visible = false));
  cyl(25, 20, 3, 15, conc);
  cyl(20, 14, 6, 18, conc);
  // EdgeWalk ledge at 356 (pod top 342+14)
  const EW = 15;
  const ledge = new THREE.Mesh(new THREE.CylinderGeometry(26.5, 26.5, 0.6, 48, 1), kit.mat(0xb9bec4)); ledge.position.y = EW - 0.3; pod.add(ledge);
  const railR = 24.6, rail = new THREE.Mesh(new THREE.TorusGeometry(railR + 0.4, 0.25, 6, 64), kit.mat(0xffc94a)); rail.rotation.x = Math.PI / 2; rail.position.y = EW + 5.5; pod.add(rail);
  // sky pod + antenna
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(9, 9, 10, 24), conc); sky.position.y = SKY - 4; sky.castShadow = true; tower.add(sky);
  const NANT = 36, segH = (TOP - TOPC) / NANT;
  const ant = [];
  for (let n = 0; n < NANT; n++) { const r = lerp(3.2, 0.5, n / NANT);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r, segH, 8), kit.mat(n % 6 < 3 ? 0xe8402f : 0xf4f1ea)); m.position.y = TOPC + (n + 0.5) * segH; m.castShadow = true; tower.add(m); ant.push(m); }
  const antBase = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, TOPC - SKY + 1, 8), conc); antBase.position.y = (SKY + TOPC) / 2; tower.add(antBase);
  // copper lightning strips
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb87333, emissive: 0xff8a2e, emissiveIntensity: 0 });
  const strips = [0, 1, 2].map(n => { const a = n * Math.PI * 2 / 3 + Math.PI / 6; return kit.rod(scene, [Math.cos(a) * 12.2, 0, Math.sin(a) * 12.2], [Math.cos(a) * 7.3, SKY, Math.sin(a) * 7.3], 0.6, 0, { material: copperMat }); });

  // ---------------- props ----------------
  const slip = new THREE.Group(); scene.add(slip);
  const slipRing = new THREE.Mesh(new THREE.CylinderGeometry(40, 40, 6, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2b632, side: THREE.DoubleSide })); slip.add(slipRing);
  kit.box(slip, [80, 0.6, 80], 0x8a8f96, [0, 3, 0]);
  const slipCrew = kit.crowd(slip, 26, [-30, -30, 30, 30], 3.6, 5); slipCrew.forEach(p => p.scale.setScalar(2.2));
  const lbl6 = L('6 M / DAY', [0, 0, 0], 22);
  const baseCrew = kit.crowd(scene, 180, [-140, -120, 140, 60], 0, 6).filter(p => Math.hypot(p.position.x, p.position.z) > 45);
  baseCrew.forEach(p => { p.scale.setScalar(2.4); p.visible = false; });
  const lbl1500 = L('1,500+ WORKERS', [0, 70, 70], 26);
  // crane on top that can't reach
  const cr = kit.crane(scene, [0, 0], 60, 55); cr.group.visible = false;
  const piece = kit.box(scene, [4, 18, 4], 0xe8402f, [60, 0, 0]); piece.visible = false;
  const xCrane = L('✕', [40, SKY + 90, 0], 40, { color: '#ff4a2e', stroke: '#ffffff' });
  // helicopter Olga
  const heli = new THREE.Group(); scene.add(heli); heli.visible = false;
  kit.box(heli, [16, 4.5, 4], 0xf2b632, [0, 0, 0], { center: true });
  kit.box(heli, [5, 3.5, 3.6], 0x2d3a46, [8.5, 0.6, 0], { center: true });
  kit.box(heli, [14, 1.5, 1.5], 0xf2b632, [-14, 1.2, 0], { center: true });
  kit.box(heli, [1, 5, 0.6], 0xf2b632, [-21, 3, 0], { center: true });
  for (const z of [-2.6, 2.6]) kit.box(heli, [2, 5, 0.5], 0x555b61, [-1, -4, z], { center: true });
  const rotor = new THREE.Group(); rotor.position.y = 3.3; heli.add(rotor);
  kit.box(rotor, [30, 0.3, 1.2], 0x333333, [0, 0, 0], { center: true }); kit.box(rotor, [1.2, 0.3, 30], 0x333333, [0, 0, 0], { center: true });
  const hook = kit.rod(heli, [0, -2, 0], [0, -14, 0], 0.15, 0x333333);
  const carried = kit.box(heli, [4, segH * 1.2, 4], 0xe8402f, [0, -14 - segH * 1.2, 0]);
  const lbl36 = L('36 PIECES', [0, 0, 0], 20);
  const olgaB = B('Olga', [0, 0, 0], 9);
  // height bar
  const bar = kit.rod(scene, [-80, 0, 30], [-80, TOP, 30], 1.6, 0xffffff);
  const barTicks = [0, TOP].map(y => kit.box(scene, [30, 1.5, 1.5], 0xffffff, [-80, y, 30], { center: true }));
  const lbl553 = L('553 M', [-80, TOP * 0.8, 30], 70);
  const lbl32 = L('TALLEST · 32 YEARS', [-80, TOP * 0.8 + 60, 30], 26);
  // pod beats
  const lbl72 = L('72 MIN / TURN', [0, POD + 24, 0], 7);
  const lbl342 = L('342 M', [0, 0, 0], 3.2);
  const floorPeople = [0, 1, 2, 3].map(n => { const p = kit.person(pod, [14 + (n % 2 ? 3 : -3), 0, (n < 2 ? 3 : -3)], 1.6); p.visible = false; return p; });
  const walkers = [0, 1, 2, 3, 4, 5].map(n => { const p = kit.person(pod, [0, 0, 0], 1.0); const leash = kit.rod(p, [0, 1.4, 0], [0, 5.3, 0], 0.05, 0xff8a2e); p.visible = false; return p; });
  const lbl356 = L('356 M', [0, 0, 0], 5), lbl15 = L('1.5 M LEDGE', [0, 0, 0], 3);
  const gus = kit.pigeon(scene, 1.4); gus.visible = false;
  const boredB = B('Just an antenna?', [0, 0, 0], 4.5), smugB = B('Amateurs.', [0, 0, 0], 2.4);
  // storm
  const boltMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const bolts = [0, 1, 2].map(n => { const g = new THREE.Group(); scene.add(g); let p = V3(0, TOP, 0);
    for (let k = 0; k < 6; k++) { const q = V3((Math.sin(n * 7 + k * 3) * 40), TOP + 30 + k * 45, Math.cos(n * 5 + k * 2) * 40); kit.rod(g, p.toArray(), q.toArray(), 1.4, 0, { material: boltMat }); p = q; }
    g.visible = false; return g; });
  const lbl75 = L('≈ 75 × / YEAR', [0, TOP + 30, 0], 34);
  const title = L('CN TOWER', [0, TOP + 70, 0], 70), sub = L('Toronto · 1976', [0, TOP + 10, 0], 30);
  const nextB = B('Next?', [0, 0, 0], 3.2);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const sunDir = V3(300, 520, 360);
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.copy(sunDir);
    // build progress: shaft + fins S4-S5, pods end of S5, antenna S8
    const build = prog(t, T0(4) + 0.3, (T1(5) - T0(4)) - 0.4, ease.inOut);
    const built = t >= T1(5);
    const hY = build * SKY;
    tower.visible = t >= T0(4);
    shaft.scale.y = Math.max(0.001, build); fins.forEach(f => (f.scale.set(1, Math.max(0.001, Math.min(1, hY / 335)), 1)));
    pod.visible = hY >= POD + 6; sky.visible = hY >= SKY - 1; antBase.visible = t >= T0(6);
    const nAnt = t < T0(8) ? 0 : t >= T1(8) ? NANT : Math.floor(prog(t, T0(8) + 0.3, D(8) - 0.5, ease.linear) * NANT);
    ant.forEach((m, n) => (m.visible = n < nAnt));
    slip.visible = t >= T0(4) && t < T1(5); slip.position.y = hY;
    show(lbl6, t, T0(4) + 2.2, T0(5)); lbl6.position.set(0, hY + 40, 0);
    // S5 day/night cycle + crews
    const dn = t >= T0(5) && t < T0(6) ? 0.5 - 0.5 * Math.cos((t - T0(5)) * 3.2) : 0;
    setGolden(Math.max(prog(t, T0(18) - 0.2, 1.6), dn * 0.9));
    const storm = t >= T0(17) && t < T0(18) ? prog(t, T0(17), 0.5) : 0;
    hemi.intensity = (1.5 - 0.5 * Math.max(prog(t, T0(18) - 0.2, 1.6), dn * 0.9)) * (1 - 0.55 * storm);
    sun.intensity = 2.6 * (1 - 0.7 * storm) * (1 - 0.5 * dn);
    baseCrew.forEach((p, n) => { p.visible = t >= T0(4) && t < T0(6); const a0 = Math.atan2(p.position.z, p.position.x); p.position.y = Math.abs(Math.sin(t * 8 + n)) * 0.3; });
    show(lbl1500, t, T0(5) + 0.4, T0(6));
    // S0-S3 signals
    tvT.offset.set((t * 7.3) % 1, (t * 5.1) % 1);
    tv.visible = t < T0(4);
    show(noSig, t, 2.4, T0(1));
    zig.forEach((m, n) => { m.visible = t < T0(4); kit.growRod(m, clamp((t * 1.6 - n * 0.35) % 3.5)); });
    mast.visible = t >= T0(1) && t < T0(4); if (mast.visible) kit.growRod(mast, prog(t, T0(1) + 0.2, 0.6, ease.back));
    newTowers.forEach((nt, n) => { const k = prog(t, T0(2) + n * 0.9, 1.0, ease.out); nt.m.visible = k > 0.001; nt.m.scale.y = Math.max(0.001, k); });
    show(xMast, t, T0(3) + 2.4, T0(4));
    // S6 crane on top
    cr.group.visible = piece.visible = t >= T0(6) && t < T0(7) + 0.2;
    if (cr.group.visible) { cr.group.position.set(0, SKY + 1, 0); const dy = Math.sin((t - T0(6)) * 2) * 6; cr.aim(50, SKY - 40 + dy, 0); piece.position.set(50, 0, 0); }
    show(xCrane, t, T0(6) + 2.2, T0(7));
    // S7-S8 helicopter
    heli.visible = t >= T0(7) - 0.2 && t < T0(9);
    rotor.rotation.y = t * 30;
    if (heli.visible) {
      const tipY = TOPC + nAnt * segH;
      const arrive = prog(t, T0(7) - 0.2, 1.0, ease.out);
      heli.position.set(lerp(260, 0, arrive) + Math.sin(t * 1.7) * 1.5, tipY + 14 + segH * 1.2 + lerp(80, 0, arrive) + Math.sin(t * 2.3) * 1.2, lerp(-120, 0, arrive));
      heli.rotation.set(0, lerp(-0.8, 0.3, arrive), Math.sin(t * 1.3) * 0.05);
    }
    lbl36.position.set(20, TOPC + nAnt * segH + 14, 0); show(lbl36, t, T0(8) + 1.2, T0(9));
    olgaB.position.set(heli.position.x + 6, heli.position.y + 6, heli.position.z); show(olgaB, t, T0(8) + 0.2, T0(8) + 1.6);
    // S9 height bar
    const bOn = t >= T0(9) && t < T0(10);
    bar.visible = bOn; barTicks.forEach(o => (o.visible = bOn)); if (bOn) kit.growRod(bar, prog(t, T0(9) + 0.3, 1.0, ease.out));
    show(lbl553, t, T0(9) + 1.0, T0(10)); show(lbl32, t, T0(9) + 3.6, T0(10));
    strips.forEach(m => (m.visible = t >= T1(5)));
    // S12 restaurant spin, S13 glass floor
    ring.rotation.y = t >= T0(11) ? (t - T0(11)) * 0.35 : t * 0.01;
    tables.forEach(m => (m.visible = false));
    show(lbl72, t, T0(12) + 1.6, T0(13));
    const gl = t >= T0(13) + 0.6 && t < T0(14) ? prog(t, T0(13) + 0.6, 0.6) : 0;
    glassFloorMat.opacity = 0.75 * gl; floorPatch.visible = gl < 0.5;
    floorPeople.forEach(p => (p.visible = gl > 0.3));
    lbl342.position.set(14, POD - 14, 0); coneMat.opacity = 1 - 0.85 * gl; coneMat.depthWrite = gl < 0.5; show(lbl342, t, T0(13) + 2.2, T0(14));
    // S14-S16 EdgeWalk
    const ewOn = t >= T0(14) && t < T0(17);
    walkers.forEach((p, n) => { p.visible = ewOn; const a = (t - T0(14)) * 0.06 + n * 0.11; p.position.set(Math.cos(a) * 25.6, EW, Math.sin(a) * 25.6); p.rotation.y = -a; });
    const wa = (t - T0(14)) * 0.06 + 0.27;
    lbl356.position.set(Math.cos(wa) * 26, POD + EW + 12, Math.sin(wa) * 26); show(lbl356, t, T0(15) + 0.8, T0(16));
    lbl15.position.set(Math.cos(wa) * 26, POD + EW + 6.5, Math.sin(wa) * 26); show(lbl15, t, T0(15) + 3.0, T0(16));
    // Gus
    gus.visible = false;
    if (t >= T0(10) && t < T0(11)) {
      gus.visible = true; const a = (t - T0(10)) * 1.2 + 0.3; gus.position.set(Math.cos(a) * 32, POD + 22 + Math.sin(t * 3), Math.sin(a) * 32); gus.rotation.y = -a - Math.PI / 2; gus.userData.flap(t, true);
      gus.scale.setScalar(2.4);
    } else if (t >= T0(16) && t < T0(17)) {
      gus.visible = true; gus.scale.setScalar(1.4); const k = prog(t, T0(16), 0.9, ease.out);
      const a = aG, p = V3(Math.cos(a) * (railR + 0.4), POD + EW + 5.8, Math.sin(a) * (railR + 0.4));
      gus.position.set(p.x + lerp(14, 0, k), p.y + lerp(9, 0, k), p.z); gus.rotation.y = -a + Math.PI; gus.userData.flap(t, k < 0.98);
      gus.scale.y = 1.4 * (1 + 0.12 * Math.max(0, Math.sin((t - T0(16) - 1) * 5)) * (k > 0.98));
    } else if (t >= T0(18) + 0.5) {
      gus.visible = true; gus.scale.setScalar(1.4); const k = prog(t, T0(18) + 0.5, 1.6, ease.out);
      gus.position.set(lerp(-40, 0, k), TOP + lerp(30, 0.2, k), lerp(30, 0, k)); gus.rotation.y = 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    boredB.position.copy(gus.position).add(V3(1, 5, 0)); show(boredB, t, T0(10) + 0.3, T0(11));
    smugB.position.copy(gus.position).add(V3(0.6, 2.6, 0)); show(smugB, t, T0(16) + 1.2, T0(17));
    // S17 storm
    bolts.forEach((g, n) => { g.visible = storm > 0 && Math.sin((t - T0(17)) * 9 + n * 2.1) > 0.75; });
    copperMat.emissiveIntensity = storm > 0 ? 0.4 + 1.6 * Math.max(0, Math.sin((t - T0(17)) * 4)) : 0;
    show(lbl75, t, T0(17) + 1.6, T0(18));
    show(title, t, T0(18) + 0.6, T0(19)); show(sub, t, T0(18) + 1.1, T0(19));
    nextB.position.set(1.2, TOP + 3.2, 0.5); show(nextB, t, T0(19) + 0.5, 1e9);
  });

  const aG = (T0(16) - T0(14)) * 0.06 + 0.33;
  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, from: { pos: [tvB.position.x - 170, TVY + 110, tvB.position.z + 190], look: [tvB.position.x, TVY, tvB.position.z + 22] }, to: { pos: [tvB.position.x - 30, TVY + 10, tvB.position.z + 75], look: [tvB.position.x, TVY + 4, tvB.position.z + 22] }, ease: ease.out, push: 0, drift: 0.8 })
    .add({ t0: 2.9, from: { pos: [tvB.position.x + 60, TVY + 25, tvB.position.z + 70], look: [tvB.position.x, TVY + 4, tvB.position.z + 22] }, to: { pos: [tvB.position.x + 10, TVY + 40, tvB.position.z + 120], look: [tvB.position.x - 20, TVY + 20, tvB.position.z] }, push: 0, drift: 0.6 })
    .add({ t0: T0(1), from: { pos: [TX + 120, TH - 20, TZ + 20], look: [TX, TH + 20, TZ] }, to: { pos: [TX + 20, TH + 60, TZ + 90], look: [TX, TH + 30, TZ] }, push: 0, drift: 0.6 })
    .add({ t0: T0(2), orbit: { center: [TX, 0, TZ], radius: 430, radius2: 300, height: 260, height2: 340, a0: -0.5, a1: 2.0, lookY: 230 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [180, 30, 200], look: [0, 40, 0] }, to: { pos: [30, 270, 230], look: [0, 240, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 420, radius2: 520, height: 120, height2: 260, a0: -0.4, a1: 0.5, lookY: 220 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [210, SKY + 10, 120], look: [30, SKY - 10, 0] }, to: { pos: [70, SKY + 80, 140], look: [30, SKY, 0] }, push: 0, drift: 0.6 })
    .add({ t0: T0(7), from: { pos: [220, TOPC + 10, 80], look: [60, TOPC + 30, 0] }, to: { pos: [70, TOPC + 60, 140], look: [10, TOPC + 30, 0] }, push: 0, drift: 0.6 })
    .add({ t0: T0(8), orbit: { center: [0, TOPC, 0], radius: 110, radius2: 85, height: 30, height2: 60, a0: 0.6, a1: 2.6, lookY: 15 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [90, 6, 130], look: [0, 90, 0] }, to: { pos: [380, 200, 560], look: [-40, 330, 0] }, push: 0, drift: 0.6 })
    .add({ t0: T0(10), orbit: { center: [0, POD, 0], radius: 85, radius2: 70, height: 26, height2: 16, a0: -0.5, a1: 0.6, lookY: 14 }, push: 0 })
    .add({ t0: T0(11), from: { pos: [70, POD + 40, 70], look: [0, POD + 10, 0] }, to: { pos: [55, POD + 20, 55], look: [0, POD + 10, 0] }, push: 0.1 })
    .add({ t0: T0(12), orbit: { center: [0, POD, 0], radius: 58, radius2: 48, height: 18, height2: 14, a0: 1.4, a1: 2.4, lookY: 14 }, push: 0 })
    .add({ t0: T0(13), from: { pos: [60, POD - 34, 44], look: [14, POD - 2, 0] }, to: { pos: [36, POD - 16, 20], look: [14, POD, 0] }, push: 0, drift: 0.5 })
    .add({ t0: T0(14), from: { pos: [60, POD + EW + 4, 30], look: [24, POD + EW + 2, 8] }, to: { pos: [44, POD + EW + 8, 36], look: [22, POD + EW + 2, 12] } })
    .add({ t0: T0(15), orbit: { center: [0, POD + EW, 0], radius: 44, radius2: 38, height: 10, height2: 6, a0: 1.2, a1: 1.9, lookY: 3 }, push: 0 })
    .add({ t0: T0(16), from: { pos: [Math.cos(aG) * 40 + 4, POD + EW + 10, Math.sin(aG) * 40 + 4], look: [Math.cos(aG) * 25, POD + EW + 5.8, Math.sin(aG) * 25] }, to: { pos: [Math.cos(aG) * 33, POD + EW + 8, Math.sin(aG) * 33 + 6], look: [Math.cos(aG) * 25, POD + EW + 6.2, Math.sin(aG) * 25] }, push: 0, drift: 0.4 })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 260, radius2: 190, height: 200, height2: 380, a0: -0.4, a1: 1.4, lookY: 330 }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 900, radius2: 760, height: 120, height2: 260, a0: 2.5, a1: 3.3, lookY: 300 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [0, TOP, 0], radius: 16, radius2: 12, height: 8, height2: 5, a0: -0.4, a1: 0.9, lookY: 0.8 }, push: 0 });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([T0(2), at(/^6$/), at(/^1500/), T0(7), at(/^36/), at(/^553/), at(/^32/), T0(11), at(/^72/), at(/^342/), at(/^356/), at(/^75/), T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [2.4, T0(1) + 0.2, T0(3) + 2.4, T0(4) + 2.2, T0(5) + 0.4, T0(6) + 2.2, T0(8) + 0.2, T0(8) + 1.2, T0(9) + 1.0, T0(9) + 3.6, T0(10) + 0.3, T0(12) + 1.6, T0(13) + 2.2, T0(15) + 0.8, T0(15) + 3.0, T0(16) + 1.2, T0(17) + 1.6, T0(18) + 0.6, T0(19) + 0.5].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(17) + 0.3, type: 'thud' }, { t: T0(17) + 1.0, type: 'thud' }, { t: T0(7), type: 'ding' }, { t: T0(11), type: 'ding' });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
