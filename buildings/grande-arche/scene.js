// La Grande Arche de la Défense — Spreckelsen / Andreu, 1989 — scene + shot list. One block per script sentence.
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
  const cvTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx; };
  const r0 = rng(66);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const ANG = 6.33 * Math.PI / 180;

  // ---------------- La Défense: plaza, towers, the axis ----------------
  const groundM = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.9, transparent: true, opacity: 1 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800).rotateX(-Math.PI / 2), groundM); ground.receiveShadow = true; scene.add(ground);
  const axisM = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, opacity: 0 });
  const axisLine = new THREE.Mesh(new THREE.PlaneGeometry(3, 1400).rotateX(-Math.PI / 2), axisM); axisLine.position.set(0, 0.15, -600); scene.add(axisLine);
  // lawns, trees and roads along the axis
  for (const sx of [-1, 1]) { kit.box(scene, [22, 0.2, 900], 0x8fb062, [sx * 30, 0.05, -560]); for (let z = -120; z > -1000; z -= 24) kit.tree(scene, [sx * 30, 0, z], 2.4); kit.box(scene, [14, 0.2, 900], 0x55575c, [sx * 56, 0.06, -560]); }
  const glassT = cvTex(128, 128, g => { g.fillStyle = '#4f7896'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#8fb4cc'; for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 32 + 3, y * 16 + 3, 26, 11); });
  const towers = [];
  [[-95, -150, 190, 40], [-150, -250, 230, 46], [-85, -340, 150, 36], [-170, -110, 120, 40], [100, -140, 210, 42], [160, -230, 170, 38], [95, -330, 240, 44], [190, -90, 110, 36], [-120, 120, 140, 40], [130, 110, 160, 40], [-230, 40, 120, 50], [240, 20, 130, 44], [-60, -470, 180, 40], [70, -480, 160, 40]]
    .forEach(([x, z, h, w]) => { const tx = glassT.clone(); tx.needsUpdate = true; tx.repeat.set(w / 12, h / 12); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.8), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.25, metalness: 0.35 })); m.position.set(x, h / 2, z); m.castShadow = true; scene.add(m); towers.push(m); });
  // Arc de Triomphe far down the axis (scale model at distance)
  const arc = new THREE.Group(); scene.add(arc); arc.position.set(0, 0, -700);
  { const sm = kit.mat(0xe8dcc0); kit.box(arc, [16, 50, 22], 0, [-17.5, 0, 0], { material: sm }); kit.box(arc, [16, 50, 22], 0, [17.5, 0, 0], { material: sm }); kit.box(arc, [51, 14, 22], 0, [0, 36, 0], { material: sm }); }
  const lblLine = kit.label(scene, 'HISTORICAL AXIS', [0, 30, -160], 12, { color: '#ffd84a' }); lblLine.visible = false;
  const lblArc = kit.label(scene, 'ARC DE TRIOMPHE', [0, 72, -700], 22, { color: '#ffffff' }); lblArc.visible = false;
  const lblLouvre = kit.label(scene, 'LOUVRE →', [0, 40, -880], 24, { color: '#ffffff' }); lblLouvre.visible = false;

  // ---------------- S1-S3 the obvious options ----------------
  const ghostM = new THREE.MeshStandardMaterial({ color: 0x6a8aa8, roughness: 0.3, metalness: 0.3, transparent: true, opacity: 0.92 });
  const gTower = new THREE.Mesh(new THREE.BoxGeometry(50, 200, 40), ghostM); gTower.geometry.translate(0, 100, 0); scene.add(gTower); gTower.visible = false;
  const tinyArc = new THREE.Group(); scene.add(tinyArc); tinyArc.visible = false; tinyArc.position.set(0, 0, 0);
  { const sm = kit.mat(0xe8dcc0); kit.box(tinyArc, [8, 24, 10], 0, [-8.5, 0, 0], { material: sm }); kit.box(tinyArc, [8, 24, 10], 0, [8.5, 0, 0], { material: sm }); kit.box(tinyArc, [25, 7, 10], 0, [0, 17, 0], { material: sm }); }
  const lblBlock = kit.label(scene, 'BLOCKS THE VIEW', [0, 120, -20], 12, { color: '#ff4a2e', stroke: '#ffffff' }); lblBlock.visible = false;
  const lblTiny = kit.label(scene, 'TOO TINY', [0, 40, -10], 9, { color: '#ff4a2e', stroke: '#ffffff' }); lblTiny.visible = false;
  const blockX = new THREE.Mesh(new THREE.PlaneGeometry(4, 300).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a2a })); blockX.position.set(0, 0.2, -150); scene.add(blockX); blockX.visible = false;

  // ---------------- the cube ----------------
  const W = 108, H = 110, DZ = 112, T = 18, BASE = 20;
  const frameTex = cvTex(128, 128, g => { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#b8bcc0'; g.fillRect(0, 0, 128, 5); g.fillRect(0, 0, 5, 128); g.fillStyle = '#6f8aa0'; g.fillRect(30, 30, 68, 68); });
  frameTex.repeat.set(1 / 7, 1 / 7);
  const sideTex = cvTex(128, 128, g => { g.fillStyle = '#5a7f9a'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e8eaec'; g.fillRect(0, 0, 128, 8); g.fillRect(0, 0, 8, 128); g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(14, 14, 40, 40); });
  sideTex.repeat.set(1 / 7, 1 / 7);
  const capM = new THREE.MeshStandardMaterial({ map: frameTex, roughness: 0.5 }), sideM = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.2, metalness: 0.35 });
  const outer = new THREE.Shape(); outer.moveTo(-W / 2, 0); outer.lineTo(W / 2, 0); outer.lineTo(W / 2, H); outer.lineTo(-W / 2, H); outer.lineTo(-W / 2, 0);
  const hole = new THREE.Path(); hole.moveTo(-W / 2 + T, BASE); hole.lineTo(-W / 2 + T, H - T); hole.lineTo(W / 2 - T, H - T); hole.lineTo(W / 2 - T, BASE); hole.lineTo(-W / 2 + T, BASE); outer.holes.push(hole);
  const cubeGeo = new THREE.ExtrudeGeometry(outer, { depth: DZ, bevelEnabled: false }); cubeGeo.translate(0, 0, -DZ / 2);
  const arche = new THREE.Group(); scene.add(arche);
  const cube = new THREE.Mesh(cubeGeo, [capM, sideM]); cube.castShadow = true; cube.receiveShadow = true; arche.add(cube); cube.visible = false;
  // window lights (35 floors) on the front frame
  const lights = new THREE.Group(); arche.add(lights); lights.visible = false;
  { const lm = new THREE.MeshBasicMaterial({ color: 0xffe08a }); const fh = (H) / 35;
    for (let f = 0; f < 35; f++) for (let c = 0; c < 14; c++) { const x = -W / 2 + 4 + c * 7.7, y = 2 + f * fh; const inHole = Math.abs(x) < W / 2 - T - 1 && y > BASE - 1 && y < H - T + 1; if (inHole || r0() < 0.45) continue; const q = new THREE.Mesh(new THREE.PlaneGeometry(4.6, fh * 0.6), lm); q.position.set(x, y, -DZ / 2 - 0.2); q.rotation.y = Math.PI; q.userData.k = (f + r0() * 4) / 39; lights.add(q); } }
  // the Cloud (Nuage)
  const cloud = (() => { const g = new THREE.PlaneGeometry(64, 50, 32, 24); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 3 * Math.sin(x * 0.18) * Math.cos(z * 0.2) + 2 * Math.sin(z * 0.35 + x * 0.1)); const rr = Math.hypot(x / 32, z / 25) + 0.12 * Math.sin(Math.atan2(z, x) * 7); if (rr > 1) { p.setX(i, x / rr); p.setZ(i, z / rr); } }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, side: THREE.DoubleSide, transparent: true, opacity: 0.93 })); m.position.set(0, 46, -8); m.castShadow = true; return m; })();
  arche.add(cloud); cloud.visible = false;
  const cables = new THREE.Group(); arche.add(cables); cables.visible = false;
  for (const [x, z] of [[-30, -20], [30, -20], [-30, 14], [30, 14], [0, -24], [0, 18]]) { kit.rod(cables, [x, 46, z - 8], [Math.sign(x || 1) * (W / 2 - T), lerp(46, 80, Math.abs(z) / 24), z - 8], 0.12, 0x555555); }
  // panoramic lifts
  const lifts = [];
  for (const x of [-6, 6]) { const shaft = new THREE.Group(); arche.add(shaft); shaft.visible = false; shaft.position.set(x, 0, 6);
    for (const [dx, dz] of [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]]) kit.rod(shaft, [dx, BASE, dz], [dx, H - T, dz], 0.18, 0xc8ccd0);
    for (let y = BASE; y < H - T; y += 6) kit.box(shaft, [3.4, 0.2, 3.4], 0xc8ccd0, [0, y, 0]);
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 2.6), new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.75, emissive: 0x3a8ab0, emissiveIntensity: 0.4 })); cab.position.y = BASE + 2; shaft.add(cab);
    shaft.userData.cab = cab; lifts.push(shaft); }
  // grand steps in front
  for (let k = 0; k < 8; k++) kit.box(scene, [140, 0.8, 4], 0xe8e4dc, [0, k * 0.8, -DZ / 2 - 40 + k * 4]);
  // crowd on the parvis
  const crowdG = new THREE.Group(); scene.add(crowdG);
  kit.crowd(crowdG, 40, [-60, -110, 60, -70], 0, 9);
  const lbl110 = kit.label(scene, '110 M', [W / 2 + 18, 55, -DZ / 2], 10, { color: '#ffd84a' }); lbl110.visible = false;
  const dimRod = new THREE.Group(); scene.add(dimRod); dimRod.visible = false; kit.rod(dimRod, [W / 2 + 8, 0, -DZ / 2], [W / 2 + 8, H, -DZ / 2], 0.6, 0xffd84a);
  const lblFrame = kit.label(scene, 'A WINDOW FOR THE CITY', [0, H + 14, -20], 8, { color: '#ffffff' }); lblFrame.visible = false;
  const lbl35 = kit.label(scene, '35 FLOORS', [0, H + 12, -20], 10, { color: '#ffd84a' }); lbl35.visible = false;

  // ---------------- underground: metro, RER, motorway, piers ----------------
  const under = new THREE.Group(); scene.add(under); under.visible = false;
  const tunM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, emissive: c, emissiveIntensity: 0.25 });
  const metro = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 600, 20).rotateX(Math.PI / 2), tunM(0x3a7ad8)); metro.position.set(-24, -14, -100); under.add(metro);
  const rer = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 600, 20).rotateX(Math.PI / 2), tunM(0xd8402a)); rer.position.set(6, -20, -100); under.add(rer);
  const road = new THREE.Mesh(new THREE.BoxGeometry(22, 8, 600), tunM(0x7a7a7a)); road.position.set(36, -10, -100); under.add(road);
  const lblMetro = kit.label(scene, 'METRO', [-24, -4, -60], 6, { color: '#7fb0ff' }); lblMetro.visible = false;
  const lblRer = kit.label(scene, 'TRAINS', [6, -8, -60], 6, { color: '#ff8a7a' }); lblRer.visible = false;
  const lblRoad = kit.label(scene, 'MOTORWAY', [40, 2, -60], 6, { color: '#ffffff' }); lblRoad.visible = false;
  const piers = new THREE.Group(); scene.add(piers); piers.visible = false;
  const pierM = new THREE.MeshStandardMaterial({ color: 0xffd84a, emissive: 0xffb020, emissiveIntensity: 0.5 });
  { // piers under the turned legs, between the tunnels
    const legX = [-W / 2 + T / 2, W / 2 - T / 2];
    for (const lx of legX) for (let k = 0; k < 6; k++) { const z = -DZ / 2 + 9 + k * 18.8; const p = V(lx, 0, z).applyAxisAngle(V(0, 1, 0), -ANG); const m = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 30, 12), pierM); m.position.set(p.x, -15, p.z); piers.add(m); } }
  const lblAng = kit.label(scene, '6.33°', [-W / 2 - 14, 10, -DZ / 2 - 10], 10, { color: '#ffd84a' }); lblAng.visible = false;
  const clash = new THREE.Group(); scene.add(clash); clash.visible = false;
  for (const [x, z] of [[-45, -30], [-45, 20], [45, -10], [45, 30]]) { const xm = new THREE.Group(); const a = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 2), new THREE.MeshBasicMaterial({ color: 0xff2a2a })); a.rotation.y = 0.8; const b = a.clone(); b.rotation.y = -0.8; xm.add(a, b); xm.position.set(x, 0.5, z); clash.add(xm); }
  const arcGuide = new THREE.Mesh(new THREE.RingGeometry(62, 64, 32, 1, Math.PI * 1.5 - ANG, ANG).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd84a, side: THREE.DoubleSide })); arcGuide.position.y = 0.4; scene.add(arcGuide); arcGuide.visible = false;

  // ---------------- wind, Notre-Dame, fireworks ----------------
  const wind = new THREE.Group(); scene.add(wind); wind.visible = false;
  for (let k = 0; k < 40; k++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 9 + r0() * 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); s.userData = { x: (r0() - 0.5) * 60, y: BASE + 4 + r0() * 60, o: r0() }; wind.add(s); }
  const shiver = kit.person(scene, [6, BASE, -30], 2.4); shiver.visible = false;
  const wBub = kit.bubble(scene, 'Brrr, windy!', [6, BASE + 5.4, -30], 4.4); wBub.visible = false;
  const nd = new THREE.Group(); scene.add(nd); nd.visible = false; nd.position.set(0, BASE, -6);
  { const ndM = new THREE.MeshStandardMaterial({ color: 0xc8b890, roughness: 0.9, transparent: true, opacity: 0.88 });
    kit.box(nd, [40, 33, 100], 0, [0, 0, 6], { material: ndM });
    const roofG = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 26, 12, 4, 1).rotateY(Math.PI / 4), ndM); roofG.scale.set(1, 1, 3.4); roofG.position.set(0, 39, 6); nd.add(roofG);
    for (const s of [-1, 1]) kit.box(nd, [14, 69, 14], 0, [s * 13, 0, -46], { material: ndM });
    kit.box(nd, [40, 20, 6], 0, [0, 30, -46], { material: ndM });
    kit.rod(nd, [0, 45, 16], [0, 72, 16], 1.2, 0x8a7a5a);
    const rose = new THREE.Mesh(new THREE.CircleGeometry(5, 24), new THREE.MeshStandardMaterial({ color: 0x5a3a8a, emissive: 0x4a2a8a, emissiveIntensity: 0.6 })); rose.position.set(0, 36, -53.2); rose.rotation.y = Math.PI; nd.add(rose); }
  const lblND = kit.label(scene, 'NOTRE-DAME FITS!', [0, H + 12, -20], 9, { color: '#ffd84a' }); lblND.visible = false;
  const fw = new THREE.Group(); scene.add(fw); fw.visible = false;
  const bursts = [];
  for (let b = 0; b < 5; b++) { const g = new THREE.Group(); g.position.set(-80 + b * 40, 140 + (b % 2) * 30, -60 - (b % 3) * 30); fw.add(g); const col = [0xff4a4a, 0xffffff, 0x4a7aff, 0xffd84a, 0xff7ad0][b];
    for (let k = 0; k < 40; k++) { const d = V(r0() - 0.5, r0() - 0.5, r0() - 0.5).normalize(); const s = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 4), new THREE.MeshBasicMaterial({ color: col })); s.userData.d = d; g.add(s); }
    g.userData.t = b * 0.45; bursts.push(g); }
  const lbl1989 = kit.label(scene, '1989', [0, H + 16, -20], 14, { color: '#ffd84a' }); lbl1989.visible = false;
  const lbl200 = kit.label(scene, '200 YEARS', [0, H + 4, -20], 7, { color: '#ffffff' }); lbl200.visible = false;
  const lblPic = kit.label(scene, 'FRAMES THE LINE', [0, H + 16, -20], 9, { color: '#ffd84a' }); lblPic.visible = false;
  const title = kit.label(scene, 'GRANDE ARCHE', [0, H + 22, -20], 14); title.visible = false;
  const sub = kit.label(scene, 'SPRECKELSEN · 1989', [0, H + 10, -20], 7, { color: '#ffd84a' }); sub.visible = false;
  const gus = kit.pigeon(scene, 2.2); gus.visible = false;
  const gBub = kit.bubble(scene, 'I can see the Louvre!', [0, 0, 0], 3.6); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 3.4); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // perch on the roof front edge, looking down the axis (-z)
  const PERCH = () => V(0, H + 0.2, -DZ / 2 + 3).applyAxisAngle(V(0, 1, 0), arche.rotation.y);

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;   // gus, finale, title, next
  on(t => {
    // fade any tower that stands between the camera and the arch (or swallows the camera)
    { const snap = Math.abs(t - (camera.userData.lastFadeT ?? -9)) > 0.2; camera.userData.lastFadeT = t; const cx = camera.position.x, cz = camera.position.z, tx = 0, tz = 0;
      const dx = tx - cx, dz = tz - cz, L2 = dx * dx + dz * dz || 1;
      towers.forEach(m => { const w = m.geometry.parameters.width * 0.75 + 6; const px = m.position.x - cx, pz = m.position.z - cz; const u = Math.max(0, Math.min(1, (px * dx + pz * dz) / L2)); const ex = px - u * dx, ez = pz - u * dz; const block = (u > 0 && u < 0.92 && Math.hypot(ex, ez) < w) || Math.hypot(px, pz) < w; const target = block ? 0.12 : 1; const mm = m.material; if (!mm.transparent) { mm.transparent = true; } mm.opacity += (target - mm.opacity) * (snap ? 1 : 0.35); mm.depthWrite = mm.opacity > 0.9; }); }
    setGolden(prog(t, T0(iF) - 0.3, 1.8));
    axisM.opacity = 0.85 * prog(t, 0.3, 1.0);
    show(lblLine, t, 0.6, T0(1)); show(lblArc, t, 1.4, T0(1) + 2); show(lblLouvre, t, T0(1) + 0.4, T0(2));
    // S1 ghost tower; S3 blocks + tiny arch
    vis(gTower, t, T0(1) + 0.6, T0(4) + 0.3); if (gTower.visible) { const k = prog(t, T0(1) + 0.6, 1.2, ease.out); gTower.scale.set(1, Math.max(0.001, k), 1); ghostM.opacity = 0.92 * (1 - prog(t, T0(4), 0.3)); }
    show(lblBlock, t, T0(3) + 0.4, T0(3) + D(3) * 0.5); vis(blockX, t, T0(3) + 0.4, T0(3) + D(3) * 0.5);
    gTower.visible = gTower.visible && t < T0(3) + D(3) * 0.5;
    show(tinyArc, t, T0(3) + D(3) * 0.5, T0(4) + 0.3); show(lblTiny, t, T0(3) + D(3) * 0.55, T0(4));
    // S5 cube rises
    cube.visible = t >= T0(5);
    if (cube.visible) { const k = prog(t, T0(5) + 0.1, 1.6, ease.out); arche.scale.set(1, Math.max(0.001, k), 1); }
    show(lbl110, t, T0(5) + 1.4, T0(6)); vis(dimRod, t, T0(5) + 1.2, T0(6)); show(lblFrame, t, T0(5) + D(5) * 0.55, T0(6));
    // S6 office lights
    lights.visible = t >= T0(6) && t < T0(7) + 0.2; lights.children.forEach(q => (q.visible = t >= T0(6) + 0.2 + q.userData.k * (D(6) - 0.6)));
    show(lbl35, t, T0(6) + 0.6, T0(7));
    // S7 underground x-ray, S8 the turn
    const xr = t >= T0(7) && t < T0(9) ? prog(t, T0(7) + 0.2, 0.8) * (1 - prog(t, T0(9) - 0.5, 0.5)) : 0;
    groundM.opacity = 1 - 0.75 * xr; groundM.depthWrite = xr < 0.05; under.visible = xr > 0.02;
    show(lblMetro, t, T0(7) + 0.8, T0(8)); show(lblRer, t, T0(7) + 1.4, T0(8)); show(lblRoad, t, T0(7) + 2.0, T0(8));
    vis(clash, t, T0(7) + D(7) * 0.6, T0(8) + 0.6);
    const turn = prog(t, T0(8) + 0.8, 1.6, ease.inOut); arche.rotation.y = -ANG * turn;
    show(piers, t, T0(8) + 2.0, T0(9)); show(lblAng, t, T0(8) + 2.2, T0(9)); vis(arcGuide, t, T0(8) + 1.0, T0(9));
    // S9 wind, S10 cloud
    vis(wind, t, T0(9), T0(10) + 0.6); wind.children.forEach(s => { const k = ((t * 0.9 + s.userData.o) % 1); s.position.set(s.userData.x, s.userData.y, lerp(-90, 90, k)); });
    vis(shiver, t, T0(9), T0(10)); show(wBub, t, T0(9) + 0.4, T0(10)); if (shiver.visible) shiver.rotation.z = Math.sin(t * 30) * 0.05;
    show(cloud, t, T0(10) + 0.4, 1e9); show(cables, t, T0(10) + 0.9, 1e9);
    // S11 lifts
    lifts.forEach((l, k) => { l.visible = t >= T0(11); if (l.visible) pop(l, t, T0(11), 0.5); const u = t < T0(11) + 0.6 ? 0 : ((t - T0(11) - 0.6) * 0.22 + k * 0.5) % 1; const tri = u < 0.5 ? u * 2 : 2 - u * 2; l.userData.cab.position.y = BASE + 2 + ease.inOut(tri) * (H - T - BASE - 4); });
    // S12 Notre-Dame
    show(nd, t, T0(12) + 0.6, T0(13)); show(lblND, t, T0(12) + 1.2, T0(13));
    // S13 1989 fireworks
    fw.visible = t >= T0(13) && t < T0(14);
    bursts.forEach(b => { const k = ((t - T0(13) - b.userData.t) / 1.6); b.visible = k > 0 && k < 1; b.children.forEach(s => { s.position.copy(s.userData.d).multiplyScalar(ease.out(Math.max(0, k)) * 26); s.scale.setScalar(Math.max(0.01, 1 - k)); }); });
    show(lbl1989, t, T0(13) + 0.3, T0(14)); show(lbl200, t, T0(13) + D(13) * 0.45, T0(14));
    // Gus on the roof
    let gOn = false; const P = PERCH();
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.5, ease.out); gus.position.copy(P).add(V((1 - k) * 40, (1 - k) * 20, -(1 - k) * 30)); gus.rotation.set(0, Math.PI / 2 + arche.rotation.y, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(P); gus.rotation.set(0, Math.PI / 2 + arche.rotation.y + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(gBub, t, T0(iG) + D(iG) * 0.5, T0(iF));
    next.position.set(gus.position.x, gus.position.y + 3.2, gus.position.z); show(next, t, T0(iN) + 0.3, 1e9);
    show(lblPic, t, T0(iF) + D(iF) * 0.45, T0(iT));
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  // S0: fly along the axis from the Arc toward La Défense
  dir.follow(0, (t, u) => { const k = ease.inOut(u); return { pos: [lerp(26, -14, k), lerp(34, 85, k), lerp(-610, -360, k)], look: [lerp(0, 0, k), lerp(30, 40, k), lerp(-700, 0, k)] }; });
  dir.follow(T0(1), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-60, 120, k), lerp(90, 110, k), lerp(-330, -300, k)], look: [lerp(0, 0, k), 60, lerp(-500, 0, k)] }; });
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(0, 0, u), lerp(20, 24, u), lerp(-300, -260, u)], look: [0, 60, 0] }));
  dir.follow(T0(3), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(10, 90, k), lerp(16, 40, k), lerp(-260, -140, k)], look: [0, lerp(70, 18, k), 0] }; });
  dir.follow(T0(4), (t, u) => { const a = 2.6 - 1.2 * u; return { pos: [Math.sin(a) * 260, lerp(120, 90, u), Math.cos(a) * 260], look: [0, 40, 0] }; });
  orb(T0(5), [0, 0, 0], 270, 215, 20, 70, 3.7, 2.6, 50);
  orb(T0(6), [0, 0, 0], 220, 180, 40, 70, 2.5, 3.6, 60);
  orb(T0(7), [0, 0, -30], 230, 190, 120, 90, 3.9, 2.9, -10);
  orb(T0(8), [0, 0, 0], 110, 95, 230, 210, 3.0, 3.6, 0, { drift: 0 });
  dir.follow(T0(9), (t, u) => ({ pos: [lerp(-20, 12, u), lerp(BASE + 30, BASE + 14, u), lerp(-110, -66, u)], look: [6, BASE + 8, -30] }));
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-40, 30, k), lerp(44, 62, k), lerp(-120, -96, k)], look: [0, 46, -8] }; });
  dir.follow(T0(11), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(20, -20, k), lerp(30, 70, k), lerp(-120, -100, k)], look: [0, lerp(40, 70, k), 6] }; });
  orb(T0(12), [0, 0, 0], 250, 200, 30, 60, 3.9, 2.7, 55);
  orb(T0(13), [0, 0, 0], 300, 240, 30, 50, 2.6, 3.8, 90);
  dir.follow(T0(iG), (t, u) => { const P = PERCH(); const a = 2.4 + 1.2 * u, r = lerp(50, 18, u); return { pos: [P.x + Math.sin(a) * r, P.y + lerp(20, 6, u), P.z + Math.cos(a) * r], look: [P.x, P.y + 1.5, P.z] }; });
  orb(T0(iF), [0, 0, 0], 320, 240, 20, 80, 2.2, 4.0, 50);
  orb(T0(iT), [0, 0, 0], 250, 230, 40, 50, 3.6, 2.8, 70, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const P = PERCH(); const a = 2.2 + 1.8 * u; return { pos: [P.x + Math.sin(a) * 16, P.y + 5, P.z + Math.cos(a) * 16], look: [P.x, P.y + 2, P.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.6, T0(1) + 0.6, T0(3) + 0.4, T0(3) + D(3) * 0.55, T0(5) + 1.4, T0(6) + 0.6, T0(7) + 0.8, T0(7) + 1.4, T0(7) + 2.0, T0(8) + 2.2, T0(9) + 0.4, T0(10) + 0.4, T0(11) + 0.2, T0(12) + 1.2, T0(13) + 0.3, T0(iG) + D(iG) * 0.5, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(5) + 0.2, type: 'thud' }); sfx.push({ t: T0(8) + 0.8, type: 'whoosh' });
  sfx.push({ t: T0(10) + 0.4, type: 'ding' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });
  for (let b = 0; b < 5; b++) sfx.push({ t: T0(13) + b * 0.45, type: 'pop' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
