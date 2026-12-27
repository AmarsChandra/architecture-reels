// Corporativo Calakmul ("La Lavadora"), Santa Fe, Mexico City — Agustín Hernández, 1997 — scene + shot list.
// Scale: 1 unit ≈ 1 m. The cube's round face looks toward +Z. A jungle diorama for the Maya city sits far east at x = 900.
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
  const r0 = rng(23);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const clamp01 = x => Math.max(0, Math.min(1, x));

  const iDump = 0, iBox = 1, iProb = 2, iClone = 3, iTrick = 4, iCube = 5, iGlobe = 6, iFun = 7, iMaya = 8, iJung = 9,
    iLoc = 10, iWash = 11, iLav = 12, iLaun = 13, iSpin = 14, iPyr = 15, iFin = 16, iClean = 17, iGus = 18, iOut = N - 1;

  // ---------------- ground, Santa Fe towers ----------------
  kit.plane(scene, [3000, 1600], 0xb8b4a8, [500, 0, 0]);
  kit.box(scene, [150, 0.3, 150], 0xd8d4cc, [10, 0, 0]);
  for (let k = 0; k <= 15; k++) { kit.box(scene, [0.4, 0.05, 150], 0xb0aca4, [-65 + k * 10, 0.31, 0]); kit.box(scene, [150, 0.05, 0.4], 0xb0aca4, [10, 0.31, -75 + k * 10]); }
  for (let k = 0; k < 14; k++) { const x = -60 + k * 10; kit.tree(scene, [x, 0.3, 96], 1.6); }
  kit.crowd(scene, 30, [-60, 30, 80, 72], 0.3, 5);
  kit.box(scene, [600, 0.2, 14], 0x4a4d52, [0, 0.05, 82]);
  for (let k = 0; k < 30; k++) kit.box(scene, [4, 0.05, 0.4], 0xf2f2f2, [-300 + k * 20, 0.2, 82]);
  kit.city(scene, [-500, 120, 500, 500], { seed: 7, minH: 20, maxH: 90, cell: 34, fill: 0.55 });
  kit.city(scene, [-500, -500, 500, -110], { seed: 2, minH: 20, maxH: 90, cell: 34, fill: 0.55 });
  kit.city(scene, [-500, -110, -150, 120], { seed: 11, minH: 20, maxH: 70, cell: 34, fill: 0.5 });
  kit.city(scene, [190, -110, 450, 120], { seed: 13, minH: 20, maxH: 70, cell: 34, fill: 0.5 });
  const towerGlass = new THREE.MeshStandardMaterial({ color: 0x5a8aa8, roughness: 0.15, metalness: 0.5 });
  for (const [x, z, w, h] of [[-120, 150, 30, 110], [140, 160, 34, 95], [-180, -150, 28, 120], [170, -160, 36, 85], [240, 40, 30, 100], [-230, 30, 30, 90]]) kit.box(scene, [w, h, w], 0x5a8aa8, [x, 0, z]).material = towerGlass;
  const hillM = kit.mat(0x8a9a6a, { roughness: 1, flatShading: true });
  for (let k = 0; k < 7; k++) { const h = 80 + r0() * 60; const m = new THREE.Mesh(new THREE.ConeGeometry(220, h, 7), hillM); m.position.set(-700 + k * 230, h / 2 - 2, -650); m.scale.z = 0.5; scene.add(m); }
  // junkyard (the site before)
  const junk = new THREE.Group(); scene.add(junk);
  const junkCols = [0x8a5a3a, 0x6a6e72, 0xa83a2a, 0x3a5a8a, 0x8a8a4a, 0x5a4a3a];
  for (let k = 0; k < 70; k++) { const a = r0() * 6.28, rr = r0() * 34; const b = kit.box(junk, [3 + r0() * 6, 1.5 + r0() * 3, 2 + r0() * 4], junkCols[k % 6], [Math.cos(a) * rr, r0() * 6, Math.sin(a) * rr]); b.rotation.set(r0() * 0.6, r0() * 3, r0() * 0.6); }
  for (let k = 0; k < 24; k++) { const tyre = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.6, 6, 12), kit.mat(0x222222)); const a = r0() * 6.28, rr = r0() * 30; tyre.position.set(Math.cos(a) * rr, 0.8 + r0() * 5, Math.sin(a) * rr); tyre.rotation.set(r0() * 3, r0() * 3, 0); junk.add(tyre); }

  // ---------------- the building ----------------
  const W = 40, HR = 14, HY = 21;
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f2ee, roughness: 0.75 });
  const shape = new THREE.Shape(); shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(W / 2, W); shape.lineTo(-W / 2, W); shape.lineTo(-W / 2, 0);
  const hole = new THREE.Path(); hole.absarc(0, HY, HR, 0, Math.PI * 2, true); shape.holes.push(hole);
  const cubeGeo = new THREE.ExtrudeGeometry(shape, { depth: W, bevelEnabled: false, curveSegments: 48 }); cubeGeo.translate(0, 0, -W / 2);
  const cubeG = new THREE.Group(); scene.add(cubeG);
  const cube = new THREE.Mesh(cubeGeo, whiteM); cube.castShadow = cube.receiveShadow = true; cubeG.add(cube);
  // thin vertical fins on the side faces (texture for motion)
  for (const sx of [-1, 1]) for (let k = 1; k < 8; k++) kit.box(cubeG, [0.5, W - 2, 0.8], 0xdcdad4, [sx * (W / 2 + 0.2), 1, -W / 2 + k * 5]);
  const solid = kit.box(scene, [W, W, W], 0xf4f2ee, [0, 0, 0]); solid.material = whiteM; solid.visible = false;
  const plug = new THREE.Mesh(new THREE.CylinderGeometry(HR, HR, 6, 40), whiteM); plug.rotation.x = Math.PI / 2; scene.add(plug); plug.visible = false;
  // the mirrored drum of offices
  const drumM = new THREE.MeshStandardMaterial({ color: 0x8ab4cc, roughness: 0.06, metalness: 0.75, transparent: true, opacity: 1 });
  const drum = new THREE.Group(); drum.position.set(0, HY, 0); scene.add(drum);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(HR - 0.4, HR - 0.4, W - 3, 48), drumM); c.rotation.x = Math.PI / 2; drum.add(c);
    for (const fz of [W / 2 - 1.3, -W / 2 + 1.3]) { for (let k = -4; k <= 4; k++) { const y = k * 3.0; const w = 2 * Math.sqrt(Math.max(0, (HR - 0.4) ** 2 - y * y)); kit.box(drum, [w, 0.35, 0.3], 0x3a4a58, [0, y, fz], { center: true }); } for (let k = -3; k <= 3; k++) { const x = k * 3.8; const h = 2 * Math.sqrt(Math.max(0, (HR - 0.4) ** 2 - x * x)); kit.box(drum, [0.25, h, 0.3], 0x3a4a58, [x, 0, fz], { center: true }); } } }
  // the load: workers, desks, socks (seen tumbling in the spin)
  const load = new THREE.Group(); drum.add(load); load.visible = false;
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, rr = 4 + (k % 3) * 3; const z = -10 + (k % 5) * 5; if (k % 3 === 0) kit.person(load, [Math.cos(a) * rr, Math.sin(a) * rr, z], 2.2); else if (k % 3 === 1) { const d = kit.box(load, [4, 1.5, 2.5], 0x8a6a4a, [Math.cos(a) * rr, Math.sin(a) * rr, z], { center: true }); d.rotation.z = a; } else { const s = kit.box(load, [1.2, 3.2, 0.8], [0xff5a5a, 0x5ab0ff, 0xffe05a, 0x6ae08a][k % 4], [Math.cos(a) * rr, Math.sin(a) * rr, z + 8], { center: true }); s.rotation.z = a * 2; } }
  // washing machine dressing
  const washer = new THREE.Group(); scene.add(washer); washer.visible = false;
  { const rim = new THREE.Mesh(new THREE.TorusGeometry(HR + 0.6, 1.4, 12, 48), new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: 0.6, roughness: 0.3 })); rim.position.set(0, HY, W / 2 + 0.8); washer.add(rim);
    kit.box(washer, [4, 2.2, 1.6], 0x8a8e94, [HR + 2.2, HY - 1.1, W / 2 + 1.4]);
    kit.box(washer, [W, 5, 1.2], 0xd8dadc, [0, W - 6.5, W / 2 + 0.6]);
    const disp = kit.box(washer, [9, 2.4, 0.4], 0x1a2a1a, [8, W - 5.3, W / 2 + 1.3]); disp.material = new THREE.MeshBasicMaterial({ color: 0x3aff6a });
    for (const x of [-14, -8]) { const kn = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.2, 20), kit.mat(0x5a5e66)); kn.rotation.x = Math.PI / 2; kn.position.set(x, W - 4, W / 2 + 1.6); washer.add(kn); washer.userData.knob = kn; }
    kit.box(washer, [7, 2.2, 1.0], 0xc8cacc, [-3, W - 5.2, W / 2 + 1.4]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) kit.box(washer, [3, 1.2, 3], 0x3a3e44, [sx * (W / 2 - 3), -0.6, sz * (W / 2 - 3)]); }
  const bubbles = []; const bubM = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.2 });
  for (let k = 0; k < 40; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.8 + r0() * 1.6, 12, 8), bubM); b.userData = { x: (r0() - 0.5) * 70, z: W / 2 + 4 + r0() * 20, s: 2 + r0() * 3, p: r0() * 30 }; scene.add(b); b.visible = false; bubbles.push(b); }
  // earth square and sky ring overlays
  const earth = new THREE.Group(); scene.add(earth); earth.visible = false;
  for (const [x, y, w, h] of [[0, 0.6, W + 1, 1.2], [0, W - 0.6, W + 1, 1.2], [-W / 2, W / 2, 1.2, W + 1], [W / 2, W / 2, 1.2, W + 1]]) kit.box(earth, [w, h, 0.6], 0xffb03a, [x, y - h / 2, W / 2 + 0.6]).material = new THREE.MeshBasicMaterial({ color: 0xffb03a });
  const sky = new THREE.Mesh(new THREE.TorusGeometry(HR + 0.4, 0.8, 8, 64), new THREE.MeshBasicMaterial({ color: 0x3ac8ff })); sky.position.set(0, HY, W / 2 + 0.9); scene.add(sky); sky.visible = false;
  // glass box (the normal move) and clones
  const gbox = kit.box(scene, [W + 2, 36, W + 2], 0x5a8aa8, [0, 0, 0]); gbox.material = towerGlass; gbox.visible = false;
  const clones = []; for (const [x, z] of [[-75, -20], [75, -25], [-70, 45], [72, 42], [-30, -75], [35, -78], [-110, 10], [115, 5]]) { const c = kit.box(scene, [32, 30 + r0() * 12, 32], 0x5a8aa8, [x, 0, z]); c.material = towerGlass; c.visible = false; clones.push(c); }
  // pyramid sister
  const pyr = new THREE.Group(); pyr.position.set(70, 0, -10); scene.add(pyr); pyr.visible = false;
  { const p = new THREE.Mesh(new THREE.ConeGeometry(26, 34, 4), new THREE.MeshStandardMaterial({ color: 0x6a8aa0, roughness: 0.15, metalness: 0.5, flatShading: true })); p.rotation.y = Math.PI / 4; p.position.y = 17; pyr.add(p); const w2 = new THREE.Mesh(new THREE.ConeGeometry(26.6, 12, 4, 1, true), whiteM); w2.rotation.y = Math.PI / 4; w2.position.y = 6; pyr.add(w2); }
  // jungle diorama (Calakmul, the Maya city)
  const JX = 900;
  const jungle = new THREE.Group(); jungle.position.set(JX, 0, 0); scene.add(jungle);
  kit.plane(jungle, [400, 400], 0x3a7a3a, [0, 0.4, 0]);
  { const stoneM = kit.mat(0xb8a88a, { roughness: 1 }); for (let k = 0; k < 7; k++) { const s = 44 - k * 6; kit.box(jungle, [s, 4.5, s], 0xb8a88a, [0, k * 4.5, 0]).material = stoneM; } kit.box(jungle, [7, 6, 7], 0xa8987a, [0, 31.5, 0]).material = stoneM; kit.box(jungle, [6, 30, 4], 0xa8987a, [0, 0, 22]).material = stoneM;
    for (let k = 0; k < 90; k++) { const a = r0() * 6.28, rr = 32 + r0() * 120; kit.tree(jungle, [Math.cos(a) * rr, 0.4, Math.sin(a) * rr], 2.2 + r0() * 1.8); } }
  const parrot = new THREE.Group(); jungle.add(parrot); { kit.box(parrot, [1.6, 1.6, 3], 0xe8302a, [0, 0, 0], { center: true }); kit.box(parrot, [4, 0.3, 1.6], 0x2a6ae8, [0, 0.3, 0], { center: true }); }
  // locals
  const locals = new THREE.Group(); scene.add(locals); locals.visible = false;
  for (let k = 0; k < 16; k++) kit.person(locals, [-24 + (k % 8) * 6.5 + r0() * 2, 0.2, 48 + Math.floor(k / 8) * 5 + r0() * 2], 1.5);

  // ---------------- labels ----------------
  const L = (txt, pos, h, o = {}) => { const l = kit.label(scene, txt, pos, h, o); l.visible = false; return l; };
  const lblCity = L('MEXICO CITY', [0, 62, 0], 11, { color: '#ffffff' });
  const lblJunk = L('JUNKYARD', [0, 50, 0], 6.5, { color: '#ffb03a' });
  const lblGlass = L('GLASS BOX', [0, 54, 0], 11, { color: '#9ce8ff' });
  const lblWhich = L('WHICH ONE?', [0, 64, 0], 12, { color: '#ffd84a' });
  const lblCube = L('WHITE CUBE', [0, 58, 0], 11, { color: '#ffffff' });
  const lblHole = L('+ ROUND HOLE', [0, 56, 0], 9, { color: '#ffd84a' });
  const lblDrum = L('MIRROR DRUM', [0, 55, 0], 10, { color: '#9ce8ff' });
  const lblEarth = L('EARTH', [0, 56, W / 2], 7.5, { color: '#ffb03a', stroke: '#ffffff' });
  const lblSky = L('SKY', [0, 45, W / 2], 7.5, { color: '#3ac8ff', stroke: '#ffffff' });
  const lblMaya = L('LOST MAYA CITY', [JX, 56, 0], 9, { color: '#ffd84a' });
  const lblHmm = L('HMM...', [0, 56, 0], 11, { color: '#ffffff' });
  const lblWash = L('WASHING MACHINE?', [0, 56, 0], 8.5, { color: '#2a8aff', stroke: '#ffffff' });
  const lblLav = L('LA LAVADORA', [0, 58, 0], 11, { color: '#ffd84a' });
  const lblLaun = L('LAUNDRY?', [0, 56, 0], 10, { color: '#ffffff' });
  const lblSpin = L('SPIN CYCLE', [0, 58, 0], 11, { color: '#9ce8ff' });
  const lbl9 = L('9 FLOORS', [0, 49, 0], 6.5, { color: '#ffffff' });
  const lbl1997 = L('1997', [30, 62, 0], 13, { color: '#ffd84a' });
  const lblPyr = L('PYRAMID SISTER', [70, 46, -10], 6.5, { color: '#ffffff' });
  const lblClean = L('EARTH + SKY', [0, 58, 0], 11, { color: '#ffd84a' });
  const title = L('CORPORATIVO CALAKMUL', [10, 66, 0], 10, { color: '#ffffff' });
  const sub = L('AGUSTÍN HERNÁNDEZ · MEXICO CITY · 1997', [10, 57, 0], 4.8, { color: '#ffd84a' });
  const gus = kit.pigeon(scene, 1.8); gus.visible = false;
  const gBub = kit.bubble(scene, 'My socks!', [0, 0, 0], 2.4); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); next.visible = false;
  const sock = kit.box(scene, [1.2, 3.2, 0.8], 0xff5a5a, [0, 0, 0], { center: true }); sock.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  on(t => {
    setGolden(t >= T0(iFin) ? prog(t, T0(iFin), 1.5) * 0.85 : 0);
    // hook: the building rises out of the junkyard
    const hookRise = prog(t, 0.3, 1.4, ease.out);
    const built = t < T0(iBox) - 0.15 || t >= T0(iCube) + D(iCube) * 0.45;
    vis(junk, t, 0, T0(iBox) - 0.15); if (junk.visible) junk.position.y = -prog(t, 1.2, 1.5) * 9;
    cubeG.visible = built; if (t < T0(iBox)) cubeG.scale.y = Math.max(0.001, hookRise); else cubeG.scale.y = 1;
    drum.visible = t < T0(iBox) - 0.15 ? hookRise > 0.95 : t >= T0(iGlobe) + 0.1;
    if (t >= T0(iGlobe) && t < T0(iFun)) drum.position.z = lerp(60, 0, prog(t, T0(iGlobe) + 0.1, D(iGlobe) * 0.6, ease.out)); else drum.position.z = 0;
    // solid cube, then punch
    vis(solid, t, T0(iCube) + 0.1, T0(iCube) + D(iCube) * 0.45); if (solid.visible) { const k = prog(t, T0(iCube) + 0.1, D(iCube) * 0.3, ease.out); solid.scale.y = Math.max(0.001, k); }
    vis(plug, t, T0(iCube) + D(iCube) * 0.45, T0(iGlobe) + 0.4); if (plug.visible) { const k = prog(t, T0(iCube) + D(iCube) * 0.45, 1.0, ease.in); plug.position.set(0, HY + k * 18 - k * k * 30, -W / 2 - k * 50); plug.rotation.y = k * 4; }
    vis(gbox, t, T0(iBox) - 0.15, T0(iTrick) + 0.4); if (gbox.visible) pop(gbox, t, T0(iBox) - 0.15, 0.6);
    clones.forEach((c, k) => { vis(c, t, T0(iClone) + 0.2 + k * 0.15, T0(iTrick) + 0.4); if (c.visible) pop(c, t, T0(iClone) + 0.2 + k * 0.15); });
    if (t >= T0(iTrick)) { const s = Math.max(0.001, 1 - prog(t, T0(iTrick) + 0.05, 0.35)); gbox.scale.y = s; clones.forEach(c => (c.scale.y = s)); }
    // overlays
    show(earth, t, T0(iMaya) + 0.3, T0(iJung)); show(sky, t, T0(iMaya) + D(iMaya) * 0.5, T0(iJung));
    vis(locals, t, T0(iLoc), T0(iLav)); if (locals.visible) locals.children.forEach((p, k) => { p.position.y = 0.2 + Math.abs(Math.sin(t * 5 + k)) * (t > T0(iWash) ? 1.2 : 0.3); });
    show(washer, t, T0(iWash) + 0.3, T0(iPyr)); if (washer.visible && washer.userData.knob) washer.userData.knob.rotation.z = t * 2;
    const bub = (t >= T0(iLav) && t < T0(iSpin) + D(iSpin)) || (t >= T0(iClean) && t < T0(iGus));
    bubbles.forEach(b => { b.visible = bub; if (b.visible) { const u = ((t * b.userData.s + b.userData.p) % 50); b.position.set(b.userData.x + Math.sin(t + b.userData.p) * 3, u, b.userData.z); } });
    // laundry + spin
    load.visible = t >= T0(iLaun) && t < T0(iPyr);
    const glassK = t >= T0(iLaun) && t < T0(iPyr) ? prog(t, T0(iLaun) + 0.1, 0.6) : 0;
    drumM.opacity = 1 - glassK * 0.7; drumM.depthWrite = glassK < 0.3;
    const spin = t >= T0(iSpin) && t < T0(iPyr) ? (t - T0(iSpin)) ** 2 * 0.6 : (t >= T0(iLaun) && t < T0(iSpin) ? (t - T0(iLaun)) * 0.8 : 0);
    drum.rotation.z = t >= T0(iLaun) && t < T0(iPyr) ? -spin : 0;
    cubeG.position.x = t >= T0(iSpin) + D(iSpin) * 0.5 && t < T0(iPyr) ? Math.sin(t * 60) * 0.35 : 0;
    show(pyr, t, T0(iPyr) + 0.4, 1e9);
    if (pyr.visible) pyr.scale.y = Math.max(0.001, prog(t, T0(iPyr) + 0.4, 1.0, ease.out));
    parrot.position.set(Math.cos(t * 0.9) * 40, 26 + Math.sin(t * 2) * 3, Math.sin(t * 0.9) * 40); parrot.rotation.y = -t * 0.9;
    // labels
    show(lblCity, t, 0.4, T0(iBox)); show(lblJunk, t, T0(iDump) + D(iDump) * 0.5, T0(iBox));
    show(lblGlass, t, T0(iBox) + 0.4, T0(iClone)); show(lblWhich, t, T0(iClone) + D(iClone) * 0.5, T0(iTrick));
    show(lblCube, t, T0(iCube) + 0.3, T0(iCube) + D(iCube) * 0.5); show(lblHole, t, T0(iCube) + D(iCube) * 0.5, T0(iGlobe));
    show(lblDrum, t, T0(iGlobe) + D(iGlobe) * 0.45, T0(iFun) + 0.4);
    show(lblEarth, t, T0(iMaya) + 0.3, T0(iJung)); show(lblSky, t, T0(iMaya) + D(iMaya) * 0.5, T0(iJung));
    show(lblMaya, t, T0(iJung) + 0.5, T0(iLoc));
    show(lblHmm, t, T0(iLoc) + 0.5, T0(iWash)); show(lblWash, t, T0(iWash) + 0.5, T0(iLav));
    show(lblLav, t, T0(iLav) + 0.3, T0(iLaun)); show(lblLaun, t, T0(iLaun) + 0.3, T0(iSpin));
    show(lblSpin, t, T0(iSpin) + 0.3, T0(iPyr)); show(lbl9, t, T0(iSpin) + D(iSpin) * 0.45, T0(iPyr));
    show(lbl1997, t, T0(iPyr) + 0.3, T0(iFin)); show(lblPyr, t, T0(iPyr) + D(iPyr) * 0.5, T0(iFin));
    show(lblClean, t, T0(iClean) + 0.3, T0(iGus));
    show(title, t, T0(iOut) + 0.3, 1e9); show(sub, t, T0(iOut) + 0.8, 1e9);
    // Gus waits at the door for his sock
    const gOn = (t >= T0(iGus) && t < T0(iOut)) || t >= T0(iOut) + D(iOut) * 0.45;
    gus.visible = gOn;
    if (t >= T0(iGus) && t < T0(iOut)) { const k = prog(t, T0(iGus), 0.8, ease.out); gus.position.set(lerp(25, 4, k), lerp(HY + 10, HY - HR - 0.2, k), lerp(W / 2 + 20, W / 2 + 2.2, k)); gus.rotation.y = Math.sin(t * 2.4) * 0.5; gus.userData.flap(t, k < 1); }
    else if (gOn) { gus.position.set(-12, W + 0.1, W / 2 - 2); gus.rotation.y = Math.sin(t * 2) * 0.5; gus.userData.flap(t, false); }
    vis(sock, t, T0(iGus) + D(iGus) * 0.35, T0(iOut)); if (sock.visible) { const a = (t - T0(iGus)) * 2.5; sock.position.set(Math.cos(a) * 8, HY + Math.sin(a) * 8, W / 2 - 4); sock.rotation.z = a * 2; }
    gBub.position.copy(gus.position).add(V(0, 3.8, 0)); show(gBub, t, T0(iGus) + D(iGus) * 0.4, T0(iOut));
    next.position.copy(gus.position).add(V(0, 3.8, 0)); show(next, t, T0(iOut) + D(iOut) * 0.5, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.05)); const a = lerp(2.0, 0.35, k), r = lerp(110, 75, k); return { pos: [Math.sin(a) * r, lerp(55, 20, k), Math.cos(a) * r], look: [0, lerp(8, 20, k), 0] }; });
  orb(T0(iBox), [0, 0, 0], 110, 88, 25, 48, -1.5, 0.8, 18);
  dir.follow(T0(iProb), (t, u) => ({ pos: [lerp(60, 20, u), lerp(40, 28, u), lerp(115, 90, u)], look: [0, 18, 0] }));
  orb(T0(iClone), [0, 0, 0], 150, 125, 90, 70, 0.6, -0.9, 10);
  orb(T0(iTrick), [0, 0, 0], 120, 100, 40, 25, -0.8, 0.6, 18);
  dir.follow(T0(iCube), (t, u) => { const k = ease.inOut(u); const a = lerp(-1.5, 0.35, k), r = lerp(90, 72, k); return { pos: [Math.sin(a) * r, lerp(10, 26, k), Math.cos(a) * r], look: [0, 20, 0] }; });
  dir.follow(T0(iGlobe), (t, u) => { const k = ease.inOut(u); const a = lerp(1.4, -0.3, k), r = lerp(80, 62, k); return { pos: [Math.sin(a) * r, lerp(34, 20, k), Math.cos(a) * r], look: [0, 21, 0] }; });
  orb(T0(iFun), [0, 0, 0], 100, 80, 60, 30, -1.4, -0.4, 20);
  orb(T0(iMaya), [0, 0, 0], 78, 68, 18, 32, 1.1, -0.8, 24);
  dir.follow(T0(iJung), (t, u) => { const k = ease.inOut(u); const a = lerp(-1.6, 0.9, k), r = lerp(110, 70, k); return { pos: [JX + Math.sin(a) * r, lerp(50, 18, k), Math.cos(a) * r], look: [JX, 18, 0] }; });
  dir.follow(T0(iLoc), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-40, 30, k), lerp(4, 10, k), lerp(75, 66, k)], look: [lerp(-8, 8, k), lerp(14, 22, k), 0] }; });
  orb(T0(iWash), [0, 0, 0], 75, 60, 16, 30, 1.2, -0.6, 22);
  orb(T0(iLav), [0, 0, 0], 100, 80, 50, 22, -0.9, 0.5, 26);
  dir.follow(T0(iLaun), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(22, -10, k), lerp(26, 22, k), lerp(62, 48, k)], look: [0, 21, 0] }; });
  dir.follow(T0(iSpin), (t, u) => { const k = ease.inOut(u); const a = lerp(-0.5, 0.5, k); const r = lerp(46, 58, k); return { pos: [Math.sin(a) * r, 21 + Math.sin(u * 9) * 1.2, Math.cos(a) * r], look: [0, 21, 0] }; });
  orb(T0(iPyr), [35, 0, -5], 115, 90, 25, 45, 1.4, -0.4, 22);
  dir.follow(T0(iFin), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-120, -20, k), lerp(6, 45, k), lerp(80, 90, k)], look: [10, 20, 0] }; });
  orb(T0(iClean), [10, 0, 0], 100, 82, 16, 35, -1.1, 1.0, 24);
  dir.follow(T0(iGus), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(30, -22, k), lerp(12, 6, k), lerp(50, 40, k)], look: [4, HY - HR + 3, W / 2] }; });
  orb(T0(iOut), [10, 0, 0], 115, 95, 20, 40, -1.3, 0.3, 32, { ease: ease.inOut, drift: 0 });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [0.4, T0(iBox) + 0.4, T0(iClone) + D(iClone) * 0.5, T0(iCube) + 0.3, T0(iGlobe) + D(iGlobe) * 0.45, T0(iMaya) + 0.3, T0(iJung) + 0.5, T0(iLoc) + 0.5, T0(iWash) + 0.3, T0(iLav) + 0.3, T0(iLaun) + 0.3, T0(iSpin) + 0.3, T0(iPyr) + 0.3, T0(iClean) + 0.3, T0(iGus) + D(iGus) * 0.4, T0(iOut) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(iProb) + 0.1, type: 'thud' }); sfx.push({ t: T0(iCube) + D(iCube) * 0.45, type: 'thud' }); sfx.push({ t: T0(iTrick) + 0.2, type: 'ding' }); sfx.push({ t: T0(iLav) + 0.3, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
