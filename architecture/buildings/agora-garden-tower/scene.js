// Agora Garden (Tao Zhu Yin Yuan), Taipei — Vincent Callebaut, 2018 — scene + shot list.
// Scale: 1 unit = 1 m. 21 floors of 4.2 m on a 6 m podium; each floor turns 4.5°, 90° in total.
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
  const r0 = rng(57);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp01 = x => Math.max(0, Math.min(1, x));

  const iCity = 0, iStr = 1, iProb = 2, iShade = 3, iFume = 4, iTrick = 5, iDna = 6, iTwist = 7, iBal = 8, iFun = 9,
    iPlant = 10, iHeavy = 11, iPlanter = 12, iSmog = 13, iCo2 = 14, iFin = 15, iForest = 16, iGus = 17, iOut = N - 1;

  // ---------------- city ----------------
  kit.plane(scene, [2400, 2400], 0xa8a8a4, [0, 0, 0]);
  kit.box(scene, [130, 0.3, 130], 0xc8c4bc, [0, 0, 0]);
  kit.box(scene, [2400, 0.2, 18], 0x4a4d52, [0, 0.05, 80]); kit.box(scene, [18, 0.22, 2400], 0x4a4d52, [-80, 0.05, 0]);
  for (let k = 0; k < 80; k++) { kit.box(scene, [5, 0.05, 0.4], 0xf2f2f2, [-1200 + k * 30, 0.25, 80]); kit.box(scene, [0.4, 0.05, 5], 0xf2f2f2, [-80, 0.26, -1200 + k * 30]); }
  kit.city(scene, [-600, 100, 600, 600], { seed: 3, minH: 20, maxH: 70, cell: 30, fill: 0.7 });
  kit.city(scene, [-600, -600, 600, -100], { seed: 8, minH: 20, maxH: 70, cell: 30, fill: 0.7 });
  kit.city(scene, [100, -100, 600, 100], { seed: 12, minH: 20, maxH: 60, cell: 30, fill: 0.65 });
  kit.city(scene, [-600, -100, -110, 100], { seed: 16, minH: 20, maxH: 60, cell: 30, fill: 0.65 });
  // Taipei 101 nearby
  { const g = new THREE.Group(); g.position.set(-230, 0, -330); scene.add(g); const m = new THREE.MeshStandardMaterial({ color: 0x6a9a8a, roughness: 0.2, metalness: 0.5 });
    kit.box(g, [60, 90, 60], 0x6a9a8a, [0, 0, 0]).material = m; for (let k = 0; k < 8; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(34, 26, 40, 4), m); s.rotation.y = Math.PI / 4; s.position.y = 110 + k * 40; g.add(s); } const top = new THREE.Mesh(new THREE.CylinderGeometry(10, 14, 30, 4), m); top.rotation.y = Math.PI / 4; top.position.y = 445; g.add(top); kit.rod(g, [0, 460, 0], [0, 508, 0], 1.2, 0xc8ccd0); }
  const cars = [0xc8302a, 0x3a6ab0, 0xf2f2f2, 0x222222, 0xf2b632, 0x6ac0a0].map((c, k) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.scale.setScalar(1.6); g.userData.k = k; return g; });

  // ---------------- the tower ----------------
  const FL = 21, FH = 4.2, Y0 = 6;
  kit.box(scene, [60, Y0, 50], 0xd8d4cc, [0, 0, 0]);
  const slabShape = new THREE.Shape(); { const w = 22, d = 15, r = 9; slabShape.moveTo(-w + r, -d); slabShape.lineTo(w - r, -d); slabShape.quadraticCurveTo(w, -d, w, -d + r); slabShape.lineTo(w, d - r); slabShape.quadraticCurveTo(w, d, w - r, d); slabShape.lineTo(-w + r, d); slabShape.quadraticCurveTo(-w, d, -w, d - r); slabShape.lineTo(-w, -d + r); slabShape.quadraticCurveTo(-w, -d, -w + r, -d); }
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, { depth: 0.9, bevelEnabled: false, curveSegments: 6 }); slabGeo.rotateX(-Math.PI / 2);
  const slabM = kit.mat(0xf2f0ea), glassM = new THREE.MeshStandardMaterial({ color: 0x3a5a70, roughness: 0.12, metalness: 0.55 });
  const soilM = new THREE.MeshStandardMaterial({ color: 0x6a4a2a, roughness: 1 });
  const shadeM = new THREE.MeshBasicMaterial({ color: 0x101820, transparent: true, opacity: 0, depthWrite: false });
  const floors = [], treesAll = [];
  const greenMs = [0x4a9a3a, 0x5aac44, 0x3a8a34].map(c => kit.mat(c));
  for (let f = 0; f < FL; f++) {
    const g = new THREE.Group(); g.position.y = Y0 + f * FH; scene.add(g);
    const s = new THREE.Mesh(slabGeo, slabM); s.castShadow = s.receiveShadow = true; g.add(s);
    kit.box(g, [28, FH - 0.9, 17], 0x3a5a70, [0, 0.9, 0]).material = glassM;
    const planters = [];
    for (const sz of [-1, 1]) { const p = kit.box(g, [34, 1.0, 3], 0x6a4a2a, [0, 0.9, sz * 12.5]); p.material = soilM; planters.push(p); }
    for (const sx of [-1, 1]) { const p = kit.box(g, [3, 1.0, 20], 0x6a4a2a, [sx * 19, 0.9, 0]); p.material = soilM; planters.push(p); }
    const sh = kit.box(g, [44, 0.2, 30], 0x101820, [0, 0.95, 0]); sh.material = shadeM;
    const greens = new THREE.Group(); g.add(greens); greens.userData.f = f; treesAll.push(greens);
    const gm = greenMs[f % 3];
    for (const sz of [-1, 1]) { kit.box(greens, [33, 1.0, 2.6], 0x4a9a3a, [0, 1.9, sz * 12.5]).material = gm; kit.box(greens, [38, 1.8, 0.5], 0x4a9a3a, [0, -0.9, sz * 15.25]).material = gm; }
    for (const sx of [-1, 1]) { kit.box(greens, [2.6, 1.0, 18], 0x4a9a3a, [sx * 19, 1.9, 0]).material = gm; kit.box(greens, [0.5, 1.8, 14], 0x4a9a3a, [sx * 22.25, -0.9, 0]).material = gm; }
    const trees = [];
    for (let k = 0; k < 6; k++) { const sz = k % 2 ? 1 : -1; const x = -14 + Math.floor(k / 2) * 14 + (r0() - 0.5) * 3; const tr = new THREE.Group(); tr.position.set(x, 1.9, sz * 13.2); g.add(tr); kit.tree(tr, [0, 0, 0], 1.1 + r0() * 0.3); tr.userData.f = f; trees.push(tr); treesAll.push(tr); }
    for (const sx of [-1, 1]) { const tr = new THREE.Group(); tr.position.set(sx * 19, 2.3, (r0() - 0.5) * 10); g.add(tr); kit.tree(tr, [0, 0, 0], 0.8 + r0() * 0.4); tr.userData.f = f; trees.push(tr); treesAll.push(tr); }
    floors.push({ g, trees, planters });
  }
  const crown = new THREE.Group(); scene.add(crown);
  { const s = new THREE.Mesh(slabGeo, slabM); crown.add(s); for (let k = 0; k < 4; k++) { const tr = new THREE.Group(); tr.position.set(-12 + k * 8, 0.9, 0); crown.add(tr); kit.tree(tr, [0, 0, 0], 1.4); treesAll.push(tr); tr.userData.f = FL; } }
  const TOP = Y0 + FL * FH;
  // ---------------- props ----------------
  const sun = new THREE.Mesh(new THREE.SphereGeometry(9, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffd040 })); sun.position.set(60, 190, 80); scene.add(sun); sun.visible = false;
  const helix = new THREE.Group(); scene.add(helix); helix.visible = false;
  { const am = new THREE.MeshBasicMaterial({ color: 0x3ae0ff }), bm = new THREE.MeshBasicMaterial({ color: 0xff5ac8 }), rm = new THREE.MeshBasicMaterial({ color: 0xffffff }); for (let k = 0; k < 40; k++) { const y = 6 + k * 2.4, a = k * 0.32; for (const [off, m] of [[0, am], [Math.PI, bm]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), m); s.position.set(Math.cos(a + off) * 32, y, Math.sin(a + off) * 32); helix.add(s); } if (k % 3 === 0) { const r = new THREE.Mesh(new THREE.BoxGeometry(64, 0.5, 0.5), rm); r.position.y = y; r.rotation.y = -a; helix.add(r); } } }
  const arc = new THREE.Group(); arc.position.y = TOP + 4; scene.add(arc); arc.visible = false;
  { const am = new THREE.MeshBasicMaterial({ color: 0xffd84a }); const tor = new THREE.Mesh(new THREE.TorusGeometry(30, 0.9, 8, 40, Math.PI / 2), am); tor.rotation.x = Math.PI / 2; arc.add(tor); const hd = new THREE.Mesh(new THREE.ConeGeometry(2.6, 6, 10), am); hd.position.set(0, 0, 30); hd.rotation.z = Math.PI / 2; arc.add(hd); }
  const fumes = []; const fumeM = new THREE.MeshStandardMaterial({ color: 0x5a5a5e, transparent: true, opacity: 0.5, roughness: 1, depthWrite: false });
  for (let k = 0; k < 40; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2 + r0() * 3, 8, 6), fumeM); m.userData = { x: (r0() - 0.5) * 240, z: 70 + r0() * 20, p: r0() * 10 }; m.visible = false; scene.add(m); fumes.push(m); }
  const smog = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(1800 * 3).map((_, k) => (k % 3 === 1 ? r0() * 60 : (r0() - 0.5) * 300)), 3)), new THREE.PointsMaterial({ color: 0x7a7a70, size: 3, transparent: true, opacity: 0.6, depthWrite: false })); scene.add(smog); smog.visible = false;
  const co2 = []; const co2M = new THREE.MeshStandardMaterial({ color: 0x8a8a90, transparent: true, opacity: 0.8 });
  for (let k = 0; k < 30; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), co2M); m.userData = { a: r0() * 6.28, y: 10 + r0() * 80, p: r0() }; m.visible = false; scene.add(m); co2.push(m); }
  const rain = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(900 * 3).map((_, k) => (k % 3 === 1 ? r0() * 110 : (r0() - 0.5) * 70)), 3)), new THREE.PointsMaterial({ color: 0x5ab0ff, size: 1.0 })); scene.add(rain); rain.visible = false;
  const weight = new THREE.Group(); scene.add(weight); weight.visible = false;
  { const w = new THREE.Mesh(new THREE.CylinderGeometry(5, 7, 7, 4), kit.mat(0x3a3e44)); w.rotation.y = Math.PI / 4; weight.add(w); kit.box(weight, [6, 2, 1], 0x3a3e44, [0, 3.5, 0]); }

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblTpe = L('TAIPEI', [0, TOP + 9.6, 0], 14.0, { color: '#ffffff' });
  const lblStr = L('STRAIGHT TOWER', [0, TOP + 7.2, 0], 11.0, { color: '#ffffff' });
  const lblShade = L('ALL IN SHADE', [0, TOP + 7.2, 0], 11.0, { color: '#9aa4ac' });
  const lblFume = L('TRAFFIC FUMES', [0, 40, 70], 8, { color: '#ff7a4a', stroke: '#ffffff' });
  const lblDna = L('DNA TWIST', [0, TOP + 7.8, 0], 12.0, { color: '#3ae0ff', stroke: '#ffffff' });
  const lbl45 = L('4.5° PER FLOOR', [0, TOP + 7.2, 0], 9.0, { color: '#ffffff' });
  const lbl90 = L('90°', [0, TOP + 22, 0], 13.0, { color: '#ffd84a' });
  const lblSun = L('INTO THE SUN', [0, TOP + 7.2, 0], 11.0, { color: '#ffd84a' });
  const lblPl = L('23,000 PLANTS', [0, TOP + 7.8, 0], 12.0, { color: '#6ae07a', stroke: '#1a3a1a' });
  const lblHeavy = L('HEAVY + THIRSTY', [0, TOP + 7.2, 0], 10.0, { color: '#ffffff' });
  const lblPlanter = L('DEEP PLANTERS', [0, TOP + 7.2, 0], 10.0, { color: '#e0a060', stroke: '#ffffff' });
  const lblSmog = L('SMOG?', [0, TOP + 7.2, 0], 12.0, { color: '#9a9a90' });
  const lbl130 = L('130 TONS CO2 / YEAR', [0, TOP + 7.8, 0], 9.0, { color: '#6ae07a', stroke: '#1a3a1a' });
  const lbl21 = L('21 FLOORS', [0, TOP + 20, 0], 11.0, { color: '#ffd84a' });
  const lblVF = L('VERTICAL FOREST', [0, TOP + 7, 0], 8.0, { color: '#6ae07a', stroke: '#1a3a1a' });
  const title = L('AGORA GARDEN TOWER', [0, TOP + 36, 0], 10.5, { color: '#ffffff' });
  const sub = L('VINCENT CALLEBAUT · TAIPEI', [0, TOP + 26, 0], 5.5, { color: '#ffd84a' });
  const gus = kit.pigeon(scene, 1.2); gus.visible = false;
  const gBub = kit.bubble(scene, 'Zzz...', [0, 0, 0], 2.0); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.0); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  const GF = 14; // Gus's floor
  const gusPos = () => { const fl = floors[GF].g; fl.updateWorldMatrix(true, false); return V(-8, 0.95, 14.8).applyMatrix4(fl.matrixWorld); };

  // ---------------- animation ----------------
  let lastT = 0;
  on(t => {
    const jump = Math.abs(t - lastT) > 0.2; const dt = jump ? 0 : Math.max(0, t - lastT); lastT = t;
    const teaser = t < T0(iStr) - 0.15;
    setGolden(t >= T0(iFin) ? prog(t, T0(iFin), 1.5) * 0.85 : 0);
    const tw = teaser ? 1 : (t < T0(iDna) ? 0 : prog(t, T0(iDna) + 0.3, D(iDna) + D(iTwist) * 0.5, ease.inOut));
    floors.forEach((F, f) => { F.g.rotation.y = tw * f * 4.5 * Math.PI / 180; });
    crown.position.y = TOP; crown.rotation.y = tw * FL * 4.5 * Math.PI / 180;
    // trees
    const grow = teaser ? 1 : (t >= T0(iPlant) ? prog(t, T0(iPlant) + 0.2, D(iPlant) * 0.8) : 0);
    treesAll.forEach(tr => { const k = clamp01(grow * 1.4 - tr.userData.f / FL * 0.4); tr.visible = k > 0.01; tr.scale.setScalar(Math.max(0.01, ease.back(k))); });
    // glass tint: blue when "normal", greener later
    shadeM.opacity = t >= T0(iShade) && t < T0(iFume) ? 0.55 * prog(t, T0(iShade) + 0.3, 0.6) : 0;
    show(sun, t, T0(iShade) + 0.1, T0(iFume)); if (t >= T0(iBal) && t < T0(iFun)) { sun.visible = true; pop(sun, t, T0(iBal)); }
    soilM.color.setHex(t >= T0(iPlanter) && t < T0(iSmog) && Math.floor(t * 4) % 2 ? 0xc07a3a : 0x6a4a2a);
    // cars + fumes
    cars.forEach(c => { const k = c.userData.k; const x = ((t * 18 + k * 70) % 400) - 200; c.position.set(k % 2 ? x : -x, 0.2, k % 2 ? 76 : 84); c.rotation.y = k % 2 ? 0 : Math.PI; });
    const fumeOn = t >= T0(iFume) && t < T0(iTrick) + 0.3;
    fumes.forEach(m => { m.visible = fumeOn; if (fumeOn) { const u = ((t * 0.35 + m.userData.p) % 1); m.position.set(m.userData.x + Math.sin(t + m.userData.p) * 4, u * 50, m.userData.z); m.scale.setScalar(0.5 + u * 1.5); } });
    const smogK = (t >= T0(iCity) && t < T0(iStr) ? 0.6 : 0) + (t >= T0(iFume) && t < T0(iTrick) ? prog(t, T0(iFume) + 0.3, 1) : 0) + (t >= T0(iSmog) && t < T0(iFin) ? prog(t, T0(iSmog), 0.6) * (1 - prog(t, T0(iCo2) + D(iCo2) * 0.3, D(iCo2) * 0.6)) : 0);
    smog.visible = smogK > 0.02; smog.material.opacity = 0.6 * Math.min(1, smogK); if (smog.visible) { const p = smog.geometry.attributes.position; for (let k = 0; k < p.count; k++) { let x = p.getX(k) + dt * 6; if (x > 150) x -= 300; p.setX(k, x); } p.needsUpdate = true; }
    co2.forEach(m => { const on2 = t >= T0(iCo2) && t < T0(iFin); m.visible = on2; if (!on2) return; const u = clamp01((t - T0(iCo2)) / (D(iCo2) * 0.9) * 1.3 - m.userData.p * 0.3); const r = lerp(90, 18, u); const a = m.userData.a + u * 1.5; m.position.set(Math.cos(a) * r, m.userData.y, Math.sin(a) * r); m.scale.setScalar(Math.max(0.01, 1 - u)); });
    show(helix, t, T0(iDna) + 0.2, T0(iTwist)); if (helix.visible) helix.rotation.y = t * 1.2;
    show(arc, t, T0(iTwist) + 0.3, T0(iBal));
    vis(rain, t, T0(iHeavy) + D(iHeavy) * 0.4, T0(iPlanter) + 0.6); if (rain.visible) { const p = rain.geometry.attributes.position; for (let k = 0; k < p.count; k++) { let y = p.getY(k) - dt * 60; if (y < 6) y += 105; p.setY(k, y); } p.needsUpdate = true; }
    show(weight, t, T0(iHeavy) + 0.3, T0(iHeavy) + D(iHeavy) * 0.6); if (weight.visible) weight.position.set(0, TOP + 12 - prog(t, T0(iHeavy) + 0.3, 0.6, ease.in) * 8, 0);
    // labels
    show(lblTpe, t, 0.3, T0(iStr));
    show(lblStr, t, T0(iStr) + 0.4, T0(iShade)); show(lblShade, t, T0(iShade) + 0.5, T0(iFume));
    show(lblFume, t, T0(iFume) + 0.3, T0(iTrick) + 0.3);
    show(lblDna, t, T0(iDna) + 0.4, T0(iTwist)); show(lbl45, t, T0(iTwist) + 0.3, T0(iBal)); show(lbl90, t, T0(iTwist) + D(iTwist) * 0.6, T0(iBal));
    show(lblSun, t, T0(iBal) + 0.4, T0(iFun));
    show(lblPl, t, T0(iPlant) + D(iPlant) * 0.45, T0(iHeavy)); show(lblHeavy, t, T0(iHeavy) + 0.3, T0(iPlanter)); show(lblPlanter, t, T0(iPlanter) + 0.3, T0(iSmog));
    show(lblSmog, t, T0(iSmog) + 0.3, T0(iCo2)); show(lbl130, t, T0(iCo2) + D(iCo2) * 0.4, T0(iFin));
    show(lbl21, t, T0(iForest) + 0.2, T0(iGus)); show(lblVF, t, T0(iForest) + D(iForest) * 0.4, T0(iGus));
    show(title, t, T0(iOut) + 0.3, 1e9); show(sub, t, T0(iOut) + 0.8, 1e9);
    // Gus naps in a balcony tree
    const gOn = t >= T0(iGus); gus.visible = gOn;
    if (gOn) { const p = gusPos(); const k = prog(t, T0(iGus), 0.8, ease.out); gus.position.set(p.x + (1 - k) * 15, p.y + (1 - k) * 8, p.z + (1 - k) * 15); gus.rotation.y = floors[GF].g.rotation.y + Math.sin(t * 1.5) * 0.2; gus.userData.flap(t, k < 1); }
    gBub.position.copy(gus.position).add(V(0, 3, 0)); show(gBub, t, T0(iGus) + D(iGus) * 0.35, T0(iOut));
    next.position.copy(gus.position).add(V(0, 3, 0)); show(next, t, T0(iOut) + D(iOut) * 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); const a = lerp(1.8, 0.4, k), r = lerp(170, 105, k); return { pos: [Math.sin(a) * r, lerp(140, 60, k), Math.cos(a) * r], look: [0, lerp(40, 55, k), 0] }; });
  orb(T0(iStr), [0, 0, 0], 115, 95, 40, 70, -1.3, 0.4, 64);
  dir.follow(T0(iProb), (t, u) => ({ pos: [lerp(50, 26, u), lerp(70, 60, u), lerp(80, 48, u)], look: [0, 55, 0] }));
  orb(T0(iShade), [0, 0, 0], 90, 72, 60, 50, 0.5, -0.8, 62);
  dir.follow(T0(iFume), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-70, 50, k), lerp(8, 18, k), lerp(130, 120, k)], look: [lerp(-30, 20, k), 18, 70] }; });
  orb(T0(iTrick), [0, 0, 0], 120, 100, 80, 50, 0.8, -0.6, 50);
  orb(T0(iDna), [0, 0, 0], 120, 100, 40, 75, -1.2, 0.8, 62);
  dir.follow(T0(iTwist), (t, u) => { const k = ease.inOut(u); const a = lerp(0.9, -0.7, k); return { pos: [Math.sin(a) * 60, lerp(150, 130, k), Math.cos(a) * 60], look: [0, TOP - 10, 0] }; });
  dir.follow(T0(iBal), (t, u) => { const k = ease.inOut(u); const a = lerp(-0.6, 0.6, k); return { pos: [Math.sin(a) * 52, lerp(30, 80, k), Math.cos(a) * 52], look: [0, lerp(40, 70, k), 0] }; });
  orb(T0(iFun), [0, 0, 0], 100, 85, 90, 60, 0.6, -0.3, 60);
  orb(T0(iPlant), [0, 0, 0], 110, 90, 35, 70, -1.0, 0.9, 62);
  orb(T0(iHeavy), [0, 0, 0], 70, 55, TOP + 20, TOP - 5, 0.8, -0.4, TOP - 12);
  dir.follow(T0(iPlanter), (t, u) => { const k = ease.inOut(u); const a = lerp(-0.9, 0.5, k); return { pos: [Math.sin(a) * 40, lerp(55, 45, k), Math.cos(a) * 40], look: [0, 48, 0] }; });
  orb(T0(iSmog), [0, 0, 0], 125, 105, 30, 50, 0.9, -0.2, 60);
  orb(T0(iCo2), [0, 0, 0], 115, 95, 45, 75, -0.6, 0.9, 62);
  dir.follow(T0(iFin), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(160, 90, k), lerp(10, 60, k), lerp(140, 110, k)], look: [lerp(-40, 0, k), 60, lerp(-80, 0, k)] }; });
  orb(T0(iForest), [-40, 0, -60], 210, 180, 40, 70, 0.4, 1.2, 70);
  dir.follow(T0(iGus), (t, u) => { const p = gusPos(); const n = V(Math.sin(floors[GF].g.rotation.y), 0, Math.cos(floors[GF].g.rotation.y)); const tx = V(n.z, 0, -n.x); const side = lerp(-0.9, 0.7, ease.inOut(u)); const s = lerp(18, 11, u); return { pos: [p.x + n.x * s + tx.x * s * side, p.y + lerp(5, 2.5, u), p.z + n.z * s + tx.z * s * side], look: [p.x, p.y + 1, p.z] }; });
  orb(T0(iOut), [0, 0, 0], 130, 108, 40, 70, 1.2, -0.3, 66, { ease: ease.inOut, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.3, T0(iStr) + 0.4, T0(iShade) + 0.5, T0(iFume) + 0.3, T0(iDna) + 0.4, T0(iTwist) + 0.3, T0(iBal) + 0.4, T0(iPlant) + D(iPlant) * 0.45, T0(iHeavy) + 0.3, T0(iPlanter) + 0.3, T0(iSmog) + 0.3, T0(iCo2) + D(iCo2) * 0.4, T0(iForest) + 0.2, T0(iGus) + D(iGus) * 0.35, T0(iOut) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(iProb) + 0.1, type: 'thud' }); sfx.push({ t: T0(iTrick) + 0.2, type: 'ding' }); sfx.push({ t: T0(iHeavy) + 0.9, type: 'thud' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
