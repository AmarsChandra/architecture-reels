// Al Bahr Towers, Abu Dhabi — Aedas, 2012 — scene + shot list.
// Scale: 1 unit ≈ 1.45 m, so each 145 m tower is 100 units. South is +Z (the sunny side), north is −Z.
import { withFollow } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const N = S.length;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const r0 = rng(77);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const H = 100;

  // ---------------- desert, road, sea ----------------
  kit.plane(scene, [1600, 1600], 0xe6d2a4, [0, 0, 0]);
  kit.water(scene, [1600, 600], [0, -0.4, -520]);
  kit.box(scene, [1600, 0.2, 16], 0x5a5d62, [0, 0.05, 70]);
  for (let k = 0; k < 60; k++) kit.box(scene, [4, 0.05, 0.4], 0xf2f2f2, [-800 + k * 27, 0.2, 70]);
  kit.box(scene, [150, 0.6, 90], 0xd8d0c0, [0, 0, 0]);
  const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.rod(g, [0, 0, 0], [0.3, h, 0], 0.35, 0x8a6a4a); for (let k = 0; k < 8; k++) { const lf = new THREE.Mesh(new THREE.BoxGeometry(h * 0.42, 0.1, h * 0.09), kit.mat(0x4a8f3a)); lf.geometry.translate(h * 0.21, 0, 0); lf.position.set(0.3, h, 0); lf.rotation.set(0, k * Math.PI / 4, -0.45); g.add(lf); } return g; };
  for (let k = 0; k < 18; k++) palm(-140 + k * 16.5, 60, 9 + r0() * 3);
  for (let k = 0; k < 18; k++) palm(-140 + k * 16.5, 80, 9 + r0() * 3);
  kit.city(scene, [-700, 160, 700, 520], { seed: 9, minH: 8, maxH: 50, cell: 30, fill: 0.55 });
  kit.city(scene, [-700, -260, -180, 40], { seed: 4, minH: 10, maxH: 40, cell: 30, fill: 0.5 });
  kit.city(scene, [180, -260, 700, 40], { seed: 12, minH: 10, maxH: 40, cell: 30, fill: 0.5 });

  // ---------------- tower bodies ----------------
  const rad = y => 13.5 + 5 * Math.sin(Math.PI * clamp01(y / H * 0.9 + 0.05));
  const dRad = y => (rad(y + 0.5) - rad(y - 0.5));
  const glassM = new THREE.MeshStandardMaterial({ color: 0x2e4a5e, roughness: 0.15, metalness: 0.6, emissive: 0x000000 });
  const winTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#ffd890'; g.fillRect(4, 12, 56, 40); const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(30, 29); return tx; })();
  glassM.emissiveMap = winTex;
  const TW = [V(-27, 0, 0), V(27, 0, 6)];
  const towers = TW.map(c => {
    const g = new THREE.Group(); g.position.copy(c); scene.add(g);
    const pts = []; for (let k = 0; k <= 40; k++) { const y = k / 40 * H; pts.push(new THREE.Vector2(rad(y), y)); }
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), glassM); body.castShadow = body.receiveShadow = true; g.add(body);
    for (let f = 0; f < 29; f++) { const y = 3 + f * 3.3; const ring = new THREE.Mesh(new THREE.TorusGeometry(rad(y) + 0.05, 0.12, 4, 48), kit.mat(0x9aa8b4)); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(rad(H) - 0.4, rad(H), 1.2, 48), kit.mat(0xd8dde2)); cap.position.y = H + 0.6; g.add(cap);
    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(rad(H) + 1.5, 0.6, 6, 48), kit.mat(0xe8ecee)); crownRing.rotation.x = Math.PI / 2; crownRing.position.y = H + 1.5; g.add(crownRing);
    return g;
  });

  // ---------------- the moving mashrabiya skin (instanced folding triangles) ----------------
  const RH = 3.1, A = RH * Math.cos(Math.PI / 6), B = RH / 2;
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.Float32BufferAttribute([-A, 0, 0, 0, -B, 0, 0, B, 0], 3)); triGeo.computeVertexNormals();
  const skinM = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.95, emissive: 0x000000 });
  const C = 25, ROWS = 20;
  const units = [];
  TW.forEach((c, ti) => {
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < C; i++) {
      const y = 6 + j * 1.5 * RH * 0.96; if (y > H - 4) continue;
      const phi = 2 * Math.PI * (i + (j % 2) * 0.5) / C;
      const n = V(Math.cos(phi), -dRad(y), Math.sin(phi)).normalize();
      if (n.z < -0.55) continue; // the north faces stay bare
      const r = rad(y) + 2.0;
      const p = V(c.x + Math.cos(phi) * r, y, c.z + Math.sin(phi) * r);
      const xAx = V(-Math.sin(phi), 0, Math.cos(phi)); const zAx = n; const yAx = zAx.clone().cross(xAx).normalize();
      const M = new THREE.Matrix4().makeBasis(xAx, yAx, zAx).setPosition(p);
      units.push({ M, n, p, ti, j, i, th: 1.1 });
    }
  });
  const skin = new THREE.InstancedMesh(triGeo, skinM, units.length * 6); skin.castShadow = true; scene.add(skin);
  const skinFrame = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.12, 1, 4), kit.mat(0x8a949c), units.length); scene.add(skinFrame);
  const mA = new THREE.Matrix4(), mR = new THREE.Matrix4(), mT = new THREE.Matrix4(), mY = new THREE.Matrix4(), mS = new THREE.Matrix4();
  const triMatrix = (out, M, k, th, sc) => { mR.makeRotationZ(k * Math.PI / 3); mT.makeTranslation(A, 0, 0); mY.makeRotationY(th); mS.makeScale(sc, sc, sc); out.copy(M).multiply(mS).multiply(mR).multiply(mT).multiply(mY); return out; };
  { const ax = new THREE.Matrix4(); units.forEach((u, k) => { ax.makeRotationX(Math.PI / 2); ax.premultiply(new THREE.Matrix4().makeScale(1, 2.0, 1)); const m = u.M.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -1)).multiply(ax); skinFrame.setMatrixAt(k, m); }); }
  const sunDir = V(0, 0.6, 1).normalize();
  const tmpV = V(0, 0, 0);

  // ---------------- props ----------------
  const sun = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd040 })); scene.add(sun); sun.visible = false;
  const acG = new THREE.Group(); scene.add(acG); acG.visible = false; const fans = [];
  for (const c of TW) for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; const x = c.x + Math.cos(a) * 7, z = c.z + Math.sin(a) * 7; kit.box(acG, [5, 3, 5], 0xc8ccd0, [x, H + 1.2, z]); const f = new THREE.Group(); f.position.set(x, H + 4.3, z); acG.add(f); for (let b = 0; b < 3; b++) { const bl = kit.box(f, [4, 0.15, 0.8], 0x4a4e56, [0, 0, 0], { center: true }); bl.rotation.y = b * Math.PI / 1.5; } fans.push(f); }
  const thermo = new THREE.Group(); scene.add(thermo); thermo.position.set(0, 0, 52); thermo.scale.setScalar(1.3); thermo.visible = false;
  kit.box(thermo, [3, 40, 3], 0xffffff, [0, 2, 0]); const merc = kit.box(thermo, [1.6, 1, 1.6], 0xe03a2a, [0, 4, 1.0]); const bulb = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12), kit.mat(0xe03a2a)); bulb.position.y = 3; thermo.add(bulb);
  // demo unit (origami) at ground
  const demo = new THREE.Group(); scene.add(demo); demo.position.set(0, 14, 48); demo.visible = false;
  const demoTris = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(triGeo, new THREE.MeshStandardMaterial({ color: 0xf4f1e8, side: THREE.DoubleSide, roughness: 0.5 })); m.matrixAutoUpdate = false; demo.add(m); demoTris.push(m); }
  { const hub = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), kit.mat(0x6a747c)); demo.add(hub); kit.rod(demo, [0, -14, 0], [0, 0, 0], 0.3, 0x8a949c); }
  demo.scale.setScalar(2.2);
  // test rig: a panel blasted with sand + salt water, then baked
  const rig = new THREE.Group(); scene.add(rig); rig.position.set(70, 0, 46); rig.visible = false;
  kit.box(rig, [16, 2, 12], 0x6a6e74, [0, 0, 0]); kit.box(rig, [1, 12, 1], 0x8a949c, [0, 2, 0]);
  const rigUnit = new THREE.Group(); rigUnit.position.set(0, 14, 0); rigUnit.rotation.y = -0.6; rig.add(rigUnit); const rigTris = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(triGeo, skinM); m.matrixAutoUpdate = false; rigUnit.add(m); rigTris.push(m); }
  rigUnit.scale.setScalar(1.6);
  const cannon = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2, 7, 12), kit.mat(0x3a3e46)); cannon.rotation.z = Math.PI / 2; cannon.position.set(-22, 13, 8); rig.add(cannon);
  const grains = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(600 * 3), 3)), new THREE.PointsMaterial({ color: 0xd8b070, size: 0.9 })); rig.add(grains);
  const ovenM = new THREE.MeshBasicMaterial({ color: 0xff6a2a, transparent: true, opacity: 0, depthWrite: false });
  const oven = new THREE.Mesh(new THREE.BoxGeometry(18, 22, 16), ovenM); oven.position.set(0, 11, 0); rig.add(oven);
  // sandstorm
  const storm = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3000 * 3).map((_, k) => (k % 3 === 1 ? r0() * 80 : (r0() - 0.5) * 300)), 3)), new THREE.PointsMaterial({ color: 0xd8b070, size: 1.4, transparent: true, opacity: 0.8 })); scene.add(storm); storm.visible = false;
  // north compass
  const compass = new THREE.Group(); scene.add(compass); compass.position.set(0, 1, -50); compass.visible = false;
  { const ar = new THREE.Mesh(new THREE.ConeGeometry(5, 14, 3), kit.mat(0xff4a2e)); ar.rotation.x = -Math.PI / 2; ar.position.z = -6; compass.add(ar); }

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblHot = L('HOTTEST CITIES ON EARTH', [0, H + 30, 0], 20, { color: '#ff7a2e', stroke: '#ffffff' });
  const lblTint = L('TINTED GLASS', [0, H + 22, 3], 17, { color: '#ffffff' });
  const lblAC = L('A/C MAX', [0, H - 14, 3], 13, { color: '#7ad0ff' });
  const lblGreen = L('GREENHOUSE!', [0, H + 22, 3], 20.4, { color: '#ff4a2e', stroke: '#ffffff' });
  const lblGloom = L('GLOOMY', [0, 50, 30], 15.3, { color: '#9aa4ac' });
  const lblSkin = L('SECOND SKIN', [0, H + 22, 3], 20.4, { color: '#ffd84a' });
  const lblMash = L('MASHRABIYA', [0, H + 5, 3], 13.6, { color: '#ffffff' });
  const lblOri = L('ORIGAMI', [0, 30, 48], 6, { color: '#ffd84a' });
  const lblFollow = L('FOLLOWS THE SUN', [0, H + 22, 3], 17, { color: '#ffd84a' });
  const lblSand = L('SAND · DUST · SALT', [0, H + 20, 3], 15.3, { color: '#e0b060', stroke: '#ffffff' });
  const lblBaked = L('BAKED!', [70, 32, 46], 8, { color: '#ff6a2a', stroke: '#ffffff' });
  const lblNorth = L('NORTH: NO SUN', [0, 30, -54], 17, { color: '#ff4a2e', stroke: '#ffffff' });
  const lbl1049 = L('1,049 PANELS', [0, H + 22, 3], 20.4, { color: '#ffd84a' });
  const lblEach = L('PER TOWER', [0, H - 14, 3], 11.9, { color: '#ffffff' });
  const lblNight = L('GOODNIGHT', [0, H + 22, 3], 20.4, { color: '#ffd84a' });
  const lbl29 = L('29 FLOORS', [0, H + 22, 3], 20.4, { color: '#ffd84a' });
  const title = L('AL BAHR TOWERS', [0, H + 36, 3], 22.1);
  const sub = L('AEDAS · ABU DHABI · 2012', [0, H + 22, 3], 10.2, { color: '#ffd84a' });
  const gus = kit.pigeon(scene, 1.0); gus.visible = false;
  const gBub = kit.bubble(scene, 'Going up!', [0, 0, 0], 1.6); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.6); next.visible = false;
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222, 0xf2b632].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.userData.k = k; return g; });
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // Gus's panel: a south-facing unit low on the east tower
  const GU = units.reduce((best, u) => (u.ti === 1 && u.j === 6 && (best === null || u.n.z > best.n.z) ? u : best), null);
  const gusPos = (th) => { const m = triMatrix(new THREE.Matrix4(), GU.M, 1, th, 1); return V(-A * 0.35, 0, 0.3).applyMatrix4(m); };

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;
  const mTmp = new THREE.Matrix4();
  let lastT = 0;
  on(t => {
    const jump = Math.abs(t - lastT) > 0.2; const dt = jump ? 0 : Math.max(0, t - lastT); lastT = t;
    setGolden(Math.max(prog(t, T0(12) + 0.2, 1.6) * (t < T0(iG) ? 1 : 0), prog(t, T0(iF) - 0.3, 1.8)));
    const night = t >= T0(12) && t < T0(iG) ? prog(t, T0(12) + 0.3, 1.5) : (t >= T0(iF) ? prog(t, T0(iF) + 0.4, 1.5) * 0.8 : 0);
    glassM.emissive.setRGB(night * 0.9, night * 0.85, night * 0.6);
    // glass: greenhouse glow in S3
    const hot = t >= T0(3) && t < T0(5) ? prog(t, T0(3) + 0.4, 1.0) : 0;
    glassM.color.setRGB(lerp(0.18, 0.75, hot), lerp(0.29, 0.25, hot), lerp(0.37, 0.12, hot));
    vis(acG, t, T0(1) + 0.6, T0(5)); fans.forEach(f => (f.rotation.y = t * 9));
    show(thermo, t, T0(3) + 0.3, T0(4) + 0.4); if (thermo.visible) { const lv = prog(t, T0(3) + 0.5, 2.0); merc.scale.y = 2 + lv * 34; merc.position.y = 4; }
    cars.forEach(c => { const k = c.userData.k; const x = ((t * 16 + k * 70) % 400) - 200; c.position.set(k % 2 ? x : -x, 0.2, k % 2 ? 66.5 : 73.5); c.rotation.y = k % 2 ? 0 : Math.PI; });
    // sun path: sweeps across the southern sky in S7, otherwise high in the south
    const sweep = t >= T0(7) && t < T0(8) ? prog(t, T0(7), D(7), ease.inOut) : (t >= T0(8) && t < T0(12) ? 1 : 0);
    const az = lerp(-1.25, 1.25, sweep);
    sunDir.set(Math.sin(az) * 0.85, 0.5, Math.cos(az) * 0.85).normalize();
    sun.position.set(sunDir.x * 220, 40 + sunDir.y * 160, sunDir.z * 220);
    show(sun, t, T0(0) + 0.3, T0(12));
    // skin reveal (S5) and folding
    const grow = t < T0(1) - 0.15 ? 1 : prog(t, T0(5) + 0.3, D(5) * 0.8);
    const allShut = t >= T0(12) && t < T0(iG) ? prog(t, T0(12) + D(12) * 0.25, D(12) * 0.6) : (t >= T0(iF) + D(iF) * 0.6 ? prog(t, T0(iF) + D(iF) * 0.6, 1.2) : 0);
    let k6 = 0;
    units.forEach((u, ui) => {
      const appear = clamp01(grow * (ROWS + 4) - u.j);
      const exp = u.n.dot(sunDir);
      let target = exp > 0.35 ? 0.05 : 1.15;
      if (t < T0(1) - 0.15) target = exp > 0.35 ? 0.05 : 1.15;
      if (allShut > 0) { const wave = clamp01(allShut * (ROWS + 6) - u.j); target = lerp(target, 0.0, wave); }
      if (u === GU && t >= T0(iG) && t < T0(iF)) target = lerp(0.05, 1.25, prog(t, T0(iG) + D(iG) * 0.25, D(iG) * 0.5, ease.inOut));
      if (u === GU && t >= T0(iN) - 0.2) target = 1.25;
      u.th += (target - u.th) * (jump ? 1 : Math.min(1, dt * 4));
      const sc = Math.max(0.001, appear);
      for (let k = 0; k < 6; k++) skin.setMatrixAt(k6++, triMatrix(mTmp, u.M, k, u.th, sc));
    });
    skin.instanceMatrix.needsUpdate = true; skin.visible = grow > 0.001; skinFrame.visible = grow > 0.5;
    skinM.emissive.setRGB(night * 0.25, night * 0.2, night * 0.12);
    show(lblHot, t, T0(0) + 0.4, T0(1)); show(lblTint, t, T0(1) + 0.3, T0(2) + 0.6); show(lblAC, t, T0(1) + D(1) * 0.5, T0(2) + 0.6);
    show(lblGreen, t, T0(3) + 0.4, T0(4) + 0.4); show(lblGloom, t, T0(3) + D(3) * 0.6, T0(4) + 0.4);
    show(lblSkin, t, T0(5) + 0.4, T0(6)); show(lblMash, t, T0(5) + D(5) * 0.6, T0(6));
    // S6 origami demo
    show(demo, t, T0(6) + 0.1, T0(7)); show(lblOri, t, T0(6) + 0.4, T0(7));
    if (demo.visible) { const th = 0.6 + 0.6 * Math.sin((t - T0(6)) * 3.2); demoTris.forEach((m, k) => triMatrix(m.matrix, new THREE.Matrix4(), k, th, 1)); }
    show(lblFollow, t, T0(7) + 0.3, T0(8));
    // S8 sandstorm, S9 test rig
    vis(storm, t, T0(8), T0(9)); if (storm.visible) { const p = storm.geometry.attributes.position; for (let k = 0; k < p.count; k++) { let x = p.getX(k) + dt * 90; if (x > 150) x -= 300; p.setX(k, x); } p.needsUpdate = true; storm.material.opacity = 0.8 * prog(t, T0(8), 0.5); }
    show(lblSand, t, T0(8) + 0.3, T0(9));
    show(rig, t, T0(9), T0(10));
    if (rig.visible) {
      const th = 0.2 + 0.5 * Math.abs(Math.sin((t - T0(9)) * 2)); rigTris.forEach((m, k) => triMatrix(m.matrix, new THREE.Matrix4(), k, th, 1));
      const salt = t > T0(9) + D(9) * 0.35; grains.material.color.set(salt ? 0x6ac0ff : 0xd8b070);
      const p = grains.geometry.attributes.position; for (let k = 0; k < p.count; k++) { const u = ((t - T0(9)) * 1.6 + k / p.count) % 1; p.setXYZ(k, lerp(-19, 2, u), 13 + Math.sin(k * 7.1) * 4 * u, 8 + Math.cos(k * 3.3) * 4 * u - u * 8); } p.needsUpdate = true;
      grains.visible = t < T0(9) + D(9) * 0.65; ovenM.opacity = 0.45 * prog(t, T0(9) + D(9) * 0.65, 0.5);
    }
    show(lblBaked, t, T0(9) + D(9) * 0.7, T0(10));
    // S10-11 north side, count
    show(compass, t, T0(10) + 0.2, T0(11) + 0.4); show(lblNorth, t, T0(10) + 0.4, T0(11) + 0.4);
    show(lbl1049, t, T0(11) + D(11) * 0.4, T0(12)); show(lblEach, t, T0(11) + D(11) * 0.55, T0(12));
    show(lblNight, t, T0(12) + D(12) * 0.5, T0(iG));
    // Gus
    let gOn = false;
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.25, ease.out); gus.position.copy(gusPos(GU.th)).add(GU.n.clone().multiplyScalar((1 - k) * 10)).add(V(0, (1 - k) * 6, 0)); gus.rotation.set(0, Math.atan2(GU.n.x, GU.n.z), 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(gusPos(GU.th)); gus.rotation.set(0, Math.atan2(GU.n.x, GU.n.z) + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    tmpV.copy(gus.position).add(V(0, 2.6, 0)).add(GU.n.clone().multiplyScalar(1));
    gBub.position.copy(tmpV); show(gBub, t, T0(iG) + D(iG) * 0.45, T0(iF));
    next.position.copy(tmpV); show(next, t, T0(iN) + 0.3, 1e9);
    show(lbl29, t, T0(iF) + D(iF) * 0.3, T0(iT));
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  const GP = () => GU.p;
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); return { pos: [lerp(-200, -20, k), lerp(150, 30, k), lerp(260, 150, k)], look: [0, lerp(30, 52, k), 0] }; });
  orb(T0(1), [0, 0, 3], 165, 130, 25, 65, -1.2, 0.5, 56);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(30, 14, u), lerp(108, 112, u), lerp(80, 58, u)], look: [0, H, 3] }));
  orb(T0(3), [0, 0, 3], 160, 140, 20, 40, 0.6, -0.4, 52);
  orb(T0(4), [0, 0, 3], 150, 140, 70, 60, -0.3, 0.6, 52);
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-120, 60, k), lerp(20, 90, k), lerp(130, 140, k)], look: [0, lerp(30, 64, k), 3] }; });
  dir.follow(T0(6), (t, u) => { const a = -0.7 + 1.4 * u; return { pos: [Math.sin(a) * 26, lerp(20, 24, u), 48 + Math.cos(a) * 26], look: [0, 15, 48] }; });
  orb(T0(7), [0, 0, 3], 175, 150, 30, 50, 1.0, -1.0, 54);
  dir.follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-140, -80, k), lerp(14, 30, k), lerp(110, 90, k)], look: [0, 40, 0] }; });
  dir.follow(T0(9), (t, u) => { const a = -0.2 + 1.0 * u; return { pos: [70 + Math.sin(a) * 46, lerp(18, 24, u), 46 + Math.cos(a) * 46], look: [62, 13, 46] }; });
  orb(T0(10), [0, 0, -10], 150, 140, 40, 30, Math.PI + 0.9, Math.PI - 0.5, 40);
  orb(T0(11), [0, 0, 3], 150, 125, 50, 30, -0.4, 0.8, 50);
  orb(T0(12), [0, 0, 3], 165, 150, 20, 40, 0.8, -0.6, 54);
  dir.follow(T0(iG), (t, u) => { const p = GP(), n = GU.n; const s = lerp(26, 12, u), side = lerp(-0.6, 0.5, u); const tx = V(-n.z, 0, n.x); return { pos: [p.x + n.x * s + tx.x * s * side, p.y + lerp(8, 3, u), p.z + n.z * s + tx.z * s * side], look: [p.x, p.y + 1, p.z] }; });
  orb(T0(iF), [0, 0, 3], 190, 160, 10, 40, -1.0, 0.3, 54);
  orb(T0(iT), [0, 0, 3], 170, 150, 20, 40, 0.7, -0.4, 66, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const p = GP(), n = GU.n; const tx = V(-n.z, 0, n.x); const side = lerp(1.1, -1.1, u); return { pos: [p.x + n.x * 13 + tx.x * 13 * side, p.y + lerp(7, 2, u), p.z + n.z * 13 + tx.z * 13 * side], look: [p.x, p.y + 1.5, p.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(0) + 0.4, T0(1) + 0.3, T0(3) + 0.4, T0(5) + 0.4, T0(6) + 0.4, T0(7) + 0.3, T0(8) + 0.3, T0(9) + D(9) * 0.7, T0(10) + 0.4, T0(11) + D(11) * 0.4, T0(12) + D(12) * 0.5, T0(iG) + D(iG) * 0.45, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(5) + 0.2, type: 'ding' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
