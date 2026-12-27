// Binoculars Building (Chiat/Day), Venice, Los Angeles — Gehry with Oldenburg & van Bruggen, 1991 — scene + shot list.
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
  const r0 = rng(45);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------------- Main Street, Venice ----------------
  kit.plane(scene, [1200, 1200], 0xd8d2c4, [0, 0.01, 0]);
  kit.box(scene, [1200, 0.15, 14], 0x55575c, [0, 0.02, 24]);
  for (let k = 0; k < 50; k++) kit.box(scene, [3, 0.05, 0.3], 0xf2d24a, [-600 + k * 24, 0.2, 24]);
  kit.box(scene, [1200, 0.3, 5], 0xe8e4dc, [0, 0.02, 14.5]);
  kit.box(scene, [1200, 0.3, 5], 0xe8e4dc, [0, 0.02, 33.5]);
  const palms = [];
  const leafM = kit.mat(0x3f8f3a);
  const palm = (x, z, h) => { const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); kit.rod(g, [0, 0, 0], [0.4, h, 0], 0.28, 0x8a6a4a); for (let k = 0; k < 8; k++) { const lf = new THREE.Mesh(new THREE.BoxGeometry(h * 0.4, 0.08, h * 0.08), leafM); lf.geometry.translate(h * 0.2, 0, 0); lf.position.set(0.4, h, 0); lf.rotation.set(0, k * Math.PI / 4, -0.45); g.add(lf); } palms.push(g); };
  for (let k = 0; k < 16; k++) { const x = -140 + k * 19; if (Math.abs(x) < 60) continue; palm(x, 13, 12 + r0() * 4); }
  for (let k = 0; k < 10; k++) { const x = -150 + k * 32; if (Math.abs(x) < 110) continue; palm(x, 36, 11 + r0() * 4); }
  // neighbours across the street and along it
  for (let k = 0; k < 12; k++) { const x = -190 + k * 34; if (Math.abs(x) < 150) continue; kit.box(scene, [26, 6 + r0() * 8, 18], [0xf2e6d0, 0xe8d8c0, 0xd8e4e8, 0xf0d0c0][k % 4], [x, 0, 50]); }
  for (const x of [-90, -70, 70, 92]) kit.box(scene, [18, 8 + r0() * 6, 24], [0xf2e6d0, 0xd8e4e8][Math.abs(x) % 2], [x, 0, -8]);
  kit.city(scene, [-500, -300, 500, -60], { seed: 8, minH: 6, maxH: 30, cell: 22, fill: 0.6 });

  // ---------------- S1 the neat office block ----------------
  const block = new THREE.Group(); scene.add(block); block.visible = false;
  const blkM = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.6, transparent: true, opacity: 1 });
  kit.box(block, [86, 14, 22], 0, [0, 0, -9], { material: blkM });
  for (let f = 0; f < 3; f++) kit.box(block, [84, 1.6, 0.2], 0x3a4a5a, [0, 2.5 + f * 4, 2.1]);
  const lblLogo = kit.label(block, 'BIG LOGO', [0, 18, 2], 6, { color: '#ffffff', stroke: '#3a6ab0' });
  const lblNeat = kit.label(scene, 'FORGETTABLE', [0, 28, 2], 7, { color: '#ff4a2e', stroke: '#ffffff' }); lblNeat.visible = false;

  // ---------------- the white "boat" building (left) ----------------
  const boatG = new THREE.Group(); scene.add(boatG); boatG.visible = false;
  { const sh = new THREE.Shape(); const pts = [[-46, 20], [-10, 20], [-10, -4], [-16, -10], [-28, -12], [-40, -9], [-46, -3]]; sh.moveTo(...pts[0]); pts.slice(1).forEach(p => sh.lineTo(...p)); sh.lineTo(...pts[0]);
    const stripes = cvTex(64, 64, g => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#3a4a5a'; g.fillRect(0, 22, 64, 12); });
    stripes.repeat.set(1 / 8, 1 / 4.4);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 14, bevelEnabled: false, curveSegments: 12 }); geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, [kit.mat(0xf6f4ee), new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.6 })]); m.castShadow = true; m.receiveShadow = true; boatG.add(m);
    const bow = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 15, 32, 1, true, -Math.PI * 0.15, Math.PI * 0.7), new THREE.MeshStandardMaterial({ color: 0xf6f4ee, side: THREE.DoubleSide, roughness: 0.6 })); bow.position.set(-28, 7.5, 0); bow.scale.set(1.25, 1, 0.75); boatG.add(bow); }
  // ---------------- the "forest" building (right) ----------------
  const forest = new THREE.Group(); scene.add(forest); forest.visible = false;
  const copper = kit.mat(0x9a6a3a, { roughness: 0.5, metalness: 0.5 });
  { const glass = cvTex(64, 64, g => { g.fillStyle = '#5a7a90'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, 64, 4); g.fillRect(0, 0, 4, 64); }); glass.repeat.set(10, 4);
    const bx = new THREE.Mesh(new THREE.BoxGeometry(36, 14, 20), [kit.mat(0xe0d8cc), kit.mat(0xe0d8cc), kit.mat(0xd8d0c4), kit.mat(0xe0d8cc), new THREE.MeshStandardMaterial({ map: glass, roughness: 0.25, metalness: 0.3 }), kit.mat(0xe0d8cc)]); bx.position.set(28, 7, -10); bx.castShadow = bx.receiveShadow = true; forest.add(bx); }
  const trunks = [];
  for (let k = 0; k < 9; k++) { const x = 13 + k * 3.9, tilt = (r0() - 0.5) * 0.5; const top = V(x + tilt * 8, 15.5, 1 + r0() * 2); const base = V(x, 0, 4.5); const g = new THREE.Group(); forest.add(g);
    kit.rod(g, base.toArray(), top.toArray(), 0.45, 0x9a6a3a); for (const s of [-1, 1]) { const mid = base.clone().lerp(top, 0.62); kit.rod(g, mid.toArray(), mid.clone().add(V(s * 2.4, 3.6, -1.2)).toArray(), 0.26, 0x9a6a3a); }
    trunks.push(g); }
  { const canopy = new THREE.Mesh(new THREE.BoxGeometry(38, 0.6, 10), copper); canopy.position.set(29, 16, 0); canopy.rotation.x = -0.12; canopy.castShadow = true; forest.add(canopy); }
  // ---------------- the binoculars ----------------
  const BX = 4.6, BR = 2.3, BH = 13.7;                                // 45 ft
  const bino = new THREE.Group(); scene.add(bino); bino.position.set(0, 0, 2); bino.visible = false;
  const blackM = new THREE.MeshStandardMaterial({ color: 0x1c1c20, roughness: 0.35, metalness: 0.2, transparent: true, opacity: 1 });
  const barrels = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.x = s * BX; bino.add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(BR * 0.86, BR, BH - 1.4, 36), blackM); body.position.y = (BH - 1.4) / 2; body.castShadow = true; g.add(body);
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(BR * 0.55, BR * 0.6, 1.4, 28), blackM); eye.position.y = BH - 0.7; g.add(eye);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(BR * 0.45, 28), new THREE.MeshStandardMaterial({ color: 0x6aa8d8, roughness: 0.05, metalness: 0.5, emissive: 0x2a5a90, emissiveIntensity: 0.3 })); lens.rotation.x = -Math.PI / 2; lens.position.y = BH + 0.01; g.add(lens);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(BR * 0.95, 0.12, 8, 36), kit.mat(0x444448, { metalness: 0.7 })); ring.rotation.x = Math.PI / 2; ring.position.y = 2.2; g.add(ring);
    g.userData = { body, lens }; barrels.push(g); }
  kit.box(bino, [2 * BX - 2.2, 2.6, 2.4], 0, [0, BH - 4.2, 0], { material: blackM });
  { const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.8, 20), blackM); hinge.position.set(0, BH - 2.5, 0); bino.add(hinge); const knob = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.7, 20), kit.mat(0x555559, { metalness: 0.6 })); knob.position.set(0, BH - 0.4, 0); bino.add(knob); }
  // garage mouth behind
  const garage = kit.box(scene, [6, 4.4, 1], 0x111114, [0, 0, -1.2]); garage.visible = false;
  // meeting rooms inside the barrels
  const rooms = new THREE.Group(); bino.add(rooms); rooms.visible = false;
  for (const s of [-1, 1]) { const x = s * BX; kit.box(rooms, [BR * 1.6, 0.3, BR * 1.6], 0xd8c8a8, [x, 6.4, 0]); kit.box(rooms, [1.8, 0.8, 1.0], 0x8a5a3a, [x, 6.7, 0]); for (const c of [-1, 1]) kit.box(rooms, [0.5, 0.8, 0.5], 0xc8302a, [x + c * 1.3, 6.7, 0]); kit.person(rooms, [x - 0.8, 6.7, 0.8], 0.8); kit.person(rooms, [x + 0.9, 6.7, -0.6], 0.8);
    const sky = new THREE.Mesh(new THREE.CircleGeometry(BR * 0.45, 24), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); sky.rotation.x = -Math.PI / 2; sky.position.set(x, BH + 0.05, 0); rooms.add(sky);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(BR * 0.45, BR * 0.9, BH - 7, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(x, 6.6 + (BH - 7) / 2, 0); rooms.add(beam); }
  const lblRooms = kit.label(scene, '2 MEETING ROOMS', [0, BH + 6, 4], 3.6, { color: '#ffd84a' }); lblRooms.visible = false;
  const lblSky = kit.label(scene, 'SKYLIGHTS', [0, BH + 3, 4], 2.4, { color: '#ffffff' }); lblSky.visible = false;
  // the little model + designer's desk
  const desk = new THREE.Group(); scene.add(desk); desk.position.set(-12, 0, 18); desk.visible = false;
  kit.box(desk, [5, 2.2, 3], 0x8a5a3a, [0, 0, 0]);
  const designer = kit.person(desk, [-3.4, 0, 0.6], 1.5);
  const mini = bino.clone(true); scene.add(mini); mini.visible = false;
  const lblGap = kit.label(scene, 'EMPTY GAP', [0, 18, 4], 5, { color: '#ff4a2e', stroke: '#ffffff' }); lblGap.visible = false;
  const gapBox = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(17, 15, 14)), new THREE.LineBasicMaterial({ color: 0xff3a2a })); gapBox.position.set(0, 7.5, -4); scene.add(gapBox); gapBox.visible = false;
  const lblStory = kit.label(scene, 'THE STORY GOES…', [-12, 7, 18], 2.8, { color: '#ffffff' }); lblStory.visible = false;
  const lbl45 = kit.label(scene, '45 FT', [11, 8, 6], 4.4, { color: '#ffd84a' }); lbl45.visible = false;
  const dim = new THREE.Group(); scene.add(dim); dim.visible = false; kit.rod(dim, [8, 0, 6], [8, BH, 6], 0.18, 0xffd84a);
  const lblEarn = kit.label(scene, "WHAT'S IT FOR?", [0, BH + 5, 4], 4.4, { color: '#ff4a2e', stroke: '#ffffff' }); lblEarn.visible = false;
  // cars + people through the gap
  const cars = [];
  [[0xc8302a, 0], [0x3a6ab0, 3.2], [0xf2b632, 6.4]].forEach(([c, d]) => { const g = new THREE.Group(); scene.add(g); kit.car(g, [0, 0, 0], c, Math.PI / 2); g.visible = false; g.userData.d = d; cars.push(g); });
  const walkers = [kit.person(scene, [1.2, 0, 10], 1), kit.person(scene, [-1.2, 0, 12], 1)]; walkers.forEach(w => (w.visible = false));
  const lblCars = kit.label(scene, 'CAR ENTRANCE', [0, 18, 6], 4.4, { color: '#ffd84a' }); lblCars.visible = false;
  // sun + rays
  const sun = new THREE.Mesh(new THREE.SphereGeometry(8, 24, 16), new THREE.MeshBasicMaterial({ color: 0xffd040 })); sun.position.set(40, 56, 70); scene.add(sun); sun.visible = false;
  const rays = new THREE.Group(); scene.add(rays); rays.visible = false;
  for (let k = 0; k < 6; k++) { const from = sun.position.clone(), to = V(14 + k * 5, 6 + (k % 3) * 3, 2); const len = from.distanceTo(to); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, len, 6), new THREE.MeshBasicMaterial({ color: 0xffe070, transparent: true, opacity: 0.7 })); r.position.copy(from).lerp(to, 0.5); r.lookAt(to); r.rotateX(Math.PI / 2); rays.add(r); }
  const lblHot = kit.label(scene, 'HOT!', [30, 24, 6], 6, { color: '#ff7a2e', stroke: '#ffffff' }); lblHot.visible = false;
  const lblShade = kit.label(scene, 'SHADE TREES', [30, 22, 6], 5, { color: '#ffd84a' }); lblShade.visible = false;
  const lblGoogle = kit.label(scene, 'GOOGLE MOVES IN', [0, BH + 8, 4], 5, { color: '#ffffff' }); lblGoogle.visible = false;
  const lblKeep = kit.label(scene, 'BINOCULARS STAY', [0, BH + 4, 4], 3.6, { color: '#ffd84a' }); lblKeep.visible = false;
  const crowdG = new THREE.Group(); scene.add(crowdG); crowdG.visible = false; kit.crowd(crowdG, 26, [-40, 9, 44, 16], 0, 11);
  const lblLook = kit.label(scene, 'THE STREET LOOKS BACK', [0, BH + 9, 4], 5, { color: '#ffd84a' }); lblLook.visible = false;
  const title = kit.label(scene, 'BINOCULARS BUILDING', [0, BH + 11, 4], 6); title.visible = false;
  const sub = kit.label(scene, 'GEHRY · OLDENBURG & VAN BRUGGEN', [0, BH + 7, 4], 3, { color: '#ffd84a' }); sub.visible = false;
  const gus = kit.pigeon(scene, 0.7); gus.visible = false;
  const PERCH = V(BX + BR * 0.3, BH + 0.02, 2 + BR * 0.3);
  const gBub = kit.bubble(scene, 'I see you!', [0, 0, 0], 1.4); gBub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 1.4); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- animation ----------------
  const iG = N - 4, iF = N - 3, iT = N - 2, iN = N - 1;
  on(t => {
    setGolden(prog(t, T0(iF) - 0.3, 1.8));
    palms.forEach((p, k) => (p.rotation.z = Math.sin(t * 1.2 + k) * 0.02));
    // S1 block
    const teaser = t < T0(1) - 0.15;
    block.visible = t >= T0(1) && t < T0(3) + 0.4; if (block.visible) { pop(block, t, T0(1), 0.6); blkM.opacity = 1 - prog(t, T0(3), 0.4); }
    show(lblNeat, t, T0(2) + 0.1, T0(3));
    // S3 wings appear + gap
    boatG.visible = teaser || t >= T0(3) + 0.2; if (teaser) boatG.scale.setScalar(1); else if (boatG.visible) pop(boatG, t, T0(3) + 0.2, 0.6);
    forest.visible = teaser || t >= T0(3) + 0.6; if (teaser) forest.scale.setScalar(1); else if (forest.visible) pop(forest, t, T0(3) + 0.6, 0.6);
    vis(gapBox, t, T0(3) + D(3) * 0.55, T0(5) + D(5) * 0.6); show(lblGap, t, T0(3) + D(3) * 0.6, T0(5));
    // S5 the little model hops from the desk into the gap; S6 it grows
    show(desk, t, T0(5) + 0.1, T0(6) + 0.5); show(lblStory, t, T0(5) + 0.4, T0(5) + D(5) * 0.6);
    const hop = prog(t, T0(5) + D(5) * 0.5, D(5) * 0.45, ease.inOut);
    mini.visible = t >= T0(5) + 0.4 && t < T0(6);
    if (mini.visible) { mini.scale.setScalar(0.08); const a = V(-12, 2.3, 18), b = V(0, 0, 2); mini.position.lerpVectors(a, b, hop); mini.position.y += Math.sin(hop * Math.PI) * 8; mini.rotation.y = hop * Math.PI * 2; }
    bino.visible = teaser || t >= T0(6); if (teaser) bino.scale.setScalar(1); else if (bino.visible) { const g = prog(t, T0(6), 1.4, ease.back); bino.scale.setScalar(Math.max(0.08, lerp(0.08, 1, g))); }
    garage.visible = teaser || t >= T0(6);
    show(lbl45, t, T0(6) + 1.4, T0(7)); vis(dim, t, T0(6) + 1.3, T0(7));
    show(lblEarn, t, T0(7) + 0.3, T0(8));
    // S8 cars through the gap
    cars.forEach(c => { const u = (t - T0(8) - c.userData.d * 0.4) / 2.6; c.visible = t >= T0(8) && t < T0(10) && u > 0 && u < 1; if (c.visible) c.position.set(0, 0, lerp(30, -6, u)); });
    walkers.forEach((w, k) => { w.visible = t >= T0(8) && t < T0(10); if (w.visible) w.position.z = lerp(14 + k * 2, 0, prog(t, T0(8) + 0.5 + k * 0.4, 3.5)); });
    show(lblCars, t, T0(8) + 0.5, T0(9));
    // S9 x-ray rooms
    const xr = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, 0.6) : 0;
    blackM.opacity = 1 - 0.75 * xr; blackM.depthWrite = xr < 0.05; rooms.visible = xr > 0.02;
    show(lblRooms, t, T0(9) + 0.6, T0(10)); show(lblSky, t, T0(9) + D(9) * 0.5, T0(10));
    // S10 sun, S11 shade
    show(sun, t, T0(10) + 0.2, T0(12)); vis(rays, t, T0(10) + 0.4, T0(11) + D(11) * 0.4); show(lblHot, t, T0(10) + 0.5, T0(11));
    show(lblShade, t, T0(11) + 0.6, T0(12));
    trunks.forEach((tr, k) => { const w = t >= T0(11) && t < T0(12) ? Math.sin((t - T0(11)) * 6 + k) * 0.015 : 0; tr.rotation.z = w; });
    // S12 Google
    show(lblGoogle, t, T0(12) + 0.4, T0(13)); show(lblKeep, t, T0(12) + D(12) * 0.55, T0(13)); vis(crowdG, t, T0(12), 1e9);
    // Gus
    let gOn = false;
    if (t >= T0(iG) && t < T0(iF)) { gOn = true; const k = prog(t, T0(iG), D(iG) * 0.5, ease.out); gus.position.copy(PERCH).add(V((1 - k) * 12, (1 - k) * 6, (1 - k) * 14)); gus.rotation.set(0, -Math.PI / 2, 0); gus.userData.flap(t, k < 1); }
    else if (t >= T0(iN) - 0.2) { gOn = true; gus.position.copy(PERCH); gus.rotation.set(0, -Math.PI / 2 + Math.sin(t * 2) * 0.4, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    gBub.position.set(gus.position.x, gus.position.y + 1.4, gus.position.z); show(gBub, t, T0(iG) + D(iG) * 0.5, T0(iF));
    next.position.set(gus.position.x, gus.position.y + 1.4, gus.position.z); show(next, t, T0(iN) + 0.3, 1e9);
    show(lblLook, t, T0(iF) + D(iF) * 0.45, T0(iT));
    show(title, t, T0(iT) + 0.3, T0(iN)); show(sub, t, T0(iT) + 0.8, T0(iN));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const orb = (t0, c, r, r2, h, h2, a0, a1, lookY, extra = {}) => dir.add({ t0, orbit: { center: c, radius: r, radius2: r2, height: h, height2: h2, a0, a1, lookY }, push: 0, ...extra });
  dir.follow(0, (t, u) => { const k = ease.out(Math.min(1, u * 1.1)); return { pos: [lerp(-90, 26, k), lerp(56, 8, k), lerp(80, 40, k)], look: [lerp(-10, 0, k), lerp(4, 8, k), 0] }; });
  orb(T0(1), [0, 0, 0], 80, 52, 8, 26, 1.3, -0.9, 8);
  dir.follow(T0(2), (t, u) => ({ pos: [lerp(30, 14, u), lerp(6, 8, u), lerp(60, 44, u)], look: [0, 10, 0] }));
  orb(T0(3), [0, 0, 0], 84, 62, 14, 34, -1.1, 1.1, 6);
  dir.follow(T0(4), (t, u) => { const a = 1.0 - 1.6 * u; return { pos: [Math.sin(a) * 80, lerp(40, 30, u), Math.cos(a) * 80], look: [0, 6, 0] }; });
  dir.follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-30, 16, k), lerp(8, 14, k), lerp(34, 40, k)], look: [lerp(-12, 0, k), lerp(3, 4, k), lerp(18, 2, k)] }; });
  orb(T0(6), [0, 0, 2], 44, 30, 1.5, 16, -1.2, 1.2, 8);
  dir.follow(T0(7), (t, u) => { const a = -0.9 + 1.5 * u; return { pos: [Math.sin(a) * 30, lerp(22, 12, u), 2 + Math.cos(a) * 30], look: [0, 9, 2] }; });
  dir.follow(T0(8), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(14, -6, k), lerp(4, 2.4, k), lerp(46, 18, k)], look: [0, 3, lerp(10, -4, k)] }; });
  dir.follow(T0(9), (t, u) => { const a = 1.1 - 2.4 * u; return { pos: [Math.sin(a) * 18, lerp(BH + 8, BH + 3, u), 2 + Math.cos(a) * 18], look: [0, 7, 2] }; });
  dir.follow(T0(10), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-40, -16, k), lerp(5, 9, k), lerp(64, 54, k)], look: [lerp(14, 22, k), lerp(22, 14, k), lerp(16, 0, k)] }; });
  orb(T0(11), [28, 0, 0], 46, 30, 3, 16, 1.2, -0.9, 8);
  orb(T0(12), [0, 0, 0], 74, 52, 12, 28, -1.2, 1.0, 6);
  dir.follow(T0(iG), (t, u) => { const a = 0.6 - 1.4 * u, r = lerp(16, 6, u); return { pos: [PERCH.x + Math.sin(a) * r, PERCH.y + lerp(5, 1.6, u), PERCH.z + Math.cos(a) * r], look: [PERCH.x, PERCH.y + 0.6, PERCH.z] }; });
  orb(T0(iF), [0, 0, 0], 90, 58, 6, 30, 1.4, -1.1, 8);
  orb(T0(iT), [0, 0, 0], 70, 58, 10, 18, -0.7, 0.7, 12, { ease: ease.inOut, drift: 0 });
  dir.follow(T0(iN), (t, u) => { const a = 0.6 - 2.2 * u; return { pos: [PERCH.x + Math.sin(a) * 6, PERCH.y + 1.8, PERCH.z + Math.cos(a) * 6], look: [PERCH.x, PERCH.y + 0.8, PERCH.z] }; });

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.4, T0(2) + 0.2, T0(3) + 0.2, T0(3) + 0.6, T0(3) + D(3) * 0.6, T0(5) + 0.4, T0(6) + 1.4, T0(7) + 0.3, T0(8) + 0.5, T0(9) + 0.6, T0(10) + 0.5, T0(11) + 0.6, T0(12) + 0.4, T0(iG) + D(iG) * 0.5, T0(iT) + 0.3, T0(iN) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(2) + 0.1, type: 'thud' }); sfx.push({ t: T0(5) + D(5) * 0.95, type: 'thud' });
  sfx.push({ t: T0(6) + 0.6, type: 'ding' }); sfx.push({ t: T0(iF) + 0.6, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
