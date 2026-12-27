// Robot Building, Bangkok — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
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
  camera.near = 0.03; camera.updateProjectionMatrix();
  Object.assign(sun.shadow.camera, { left: -140, right: 140, top: 140, bottom: -140, near: 1, far: 700 }); sun.shadow.camera.updateProjectionMatrix();

  // ---------------- city ----------------
  const W = 32, Dp = 40, H = 80;
  kit.plane(scene, [3000, 3000], 0xcfc9bd, [0, -0.02, 0]);
  kit.plane(scene, [3000, 16], 0x3b4046, [0, 0.0, 36]);
  for (let x = -1500; x < 1500; x += 10) kit.box(scene, [4.5, 0.02, 0.3], 0xffffff, [x, 0.01, 36]);
  kit.city(scene, [-300, -300, -45, 28], { seed: 41, minH: 20, maxH: 110, cell: 30, fill: 0.85 });
  kit.city(scene, [45, -300, 300, 28], { seed: 42, minH: 20, maxH: 120, cell: 30, fill: 0.85 });
  kit.city(scene, [-45, -300, 45, -40], { seed: 43, minH: 20, maxH: 90, cell: 30, fill: 0.85 });
  kit.city(scene, [-300, 95, 300, 300], { seed: 44, minH: 12, maxH: 70, cell: 30, fill: 0.85 });
  const cars = []; for (let n = 0; n < 12; n++) { const c = kit.car(scene, [0, 0, 0], P.cars[n % P.cars.length], n % 2 ? Math.PI : 0); c.userData.n = n; cars.push(c); }
  on(t => cars.forEach(c => { const n = c.userData.n, d = n % 2 ? -1 : 1; c.position.set(d * (-150 + ((n * 27 + t * 12) % 300)), 0, 36 + (d > 0 ? 3.5 : -3.5)); }));

  // ---------------- the robot (built at full size; scaled down for the toy) ----------------
  const robot = new THREE.Group(); scene.add(robot);
  const bodyC = 0x8fa0b3, glassC = 0x1f3550, boltC = 0x6a7a8c;
  const body = kit.box(robot, [W, H, Dp], bodyC, [0, 0, 0], { unique: true });
  const brow = kit.box(robot, [W + 2, 3, 6], 0x7a8a9c, [0, H - 9, Dp / 2 - 1.5]);
  kit.box(robot, [W + 2, 2, Dp + 2], 0x7a8a9c, [0, H, 0]);
  const front = kit.box(robot, [W * 0.56, H * 0.62, 0.6], glassC, [0, 4, Dp / 2 + 0.1], { unique: true, roughness: 0.25 });
  for (let k = 1; k < 12; k++) kit.box(robot, [W * 0.56, 0.35, 0.8], 0x9fb4c8, [0, 4 + k * H * 0.62 / 12, Dp / 2 + 0.15]);
  kit.box(robot, [W - 4, 3.2, 0.8], 0x6a7a8c, [0, H * 0.62 + 6, Dp / 2 + 0.2]);   // "mouth" band
  const eyes = [-8, 8].map(x => { const g = new THREE.Group(); g.position.set(x, H - 15.5, Dp / 2 + 0.3); robot.add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 0.9, 10, 32), kit.mat(0xdfe6ee)); g.add(ring);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(5, 32), kit.mat(glassC, { roughness: 0.2 })); g.add(glass);
    const pupil = new THREE.Mesh(new THREE.CircleGeometry(1.6, 20), new THREE.MeshBasicMaterial({ color: 0xbfe8ff })); pupil.position.set(1.4, 1.2, 0.05); g.add(pupil);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(5.6, 32, 0, Math.PI), kit.mat(0x7a8a9c)); lid.position.z = 0.3; lid.userData.lid = true; g.add(lid); g.userData.lid = lid; return g; });
  const bolts = [];
  for (const sx of [-1, 1]) for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const g = new THREE.Group(); g.position.set(sx * (W / 2 + 0.6), 10 + r * 8.5, -Dp / 2 + 6 + c * 9.3); robot.add(g);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 1.2, 6), kit.mat(boltC)); nut.rotation.z = Math.PI / 2; nut.castShadow = true; g.add(nut);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 12), kit.mat(0xb7c4d2)); cap.rotation.z = Math.PI / 2; g.add(cap); g.userData.n = r * 4 + c + (sx > 0 ? 0 : 0.5); bolts.push(g); }
  const antennae = [-7, 7].map(x => { const g = new THREE.Group(); g.position.set(x, H + 1, -6); robot.add(g);
    kit.rod(g, [0, 0, 0], [0, 15, 0], 0.4, 0xdfe6ee, { shadow: true }); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), kit.mat(0xe8402f, { emissive: 0xe8402f, emissiveIntensity: 0.4 })); ball.position.y = 15.5; g.add(ball); return g; });
  // 2023 cladding
  const wC = document.createElement('canvas'); wC.width = 256; wC.height = 512; const wg = wC.getContext('2d');
  wg.fillStyle = '#eef0f0'; wg.fillRect(0, 0, 256, 512); wg.fillStyle = '#8fa4b6'; for (let y = 8; y < 512; y += 25) for (let x = 8; x < 256; x += 31) wg.fillRect(x, y, 24, 15);
  const wT = new THREE.CanvasTexture(wC); wT.colorSpace = THREE.SRGBColorSpace; wT.wrapS = wT.wrapT = THREE.RepeatWrapping; wT.repeat.set(1, 1);
  const newSkin = new THREE.Mesh(new THREE.BoxGeometry(W + 4, H + 4, Dp + 4), new THREE.MeshStandardMaterial({ map: wT, roughness: 0.7 })); newSkin.position.y = (H + 4) / 2; newSkin.castShadow = true; robot.add(newSkin); newSkin.visible = false;
  const wrap = new THREE.Mesh(new THREE.BoxGeometry(W + 6, H + 8, Dp + 6), new THREE.MeshStandardMaterial({ color: 0xf5f5f0, transparent: true, opacity: 0.92, roughness: 0.95 })); wrap.position.y = (H + 8) / 2; robot.add(wrap); wrap.visible = false;
  const scaff = new THREE.Group(); robot.add(scaff); scaff.visible = false;
  for (const sz of [-1, 1]) for (let x = -W / 2 - 3; x <= W / 2 + 3; x += 6) kit.box(scaff, [0.3, H + 8, 0.3], 0xd9a441, [x, 0, sz * (Dp / 2 + 3.2)]);
  for (const sz of [-1, 1]) for (let y = 0; y <= H + 8; y += 6) kit.box(scaff, [W + 6, 0.3, 0.3], 0xd9a441, [0, y, sz * (Dp / 2 + 3.2)]);

  // ---------------- old columned tower ----------------
  const old = new THREE.Group(); scene.add(old); old.visible = false;
  const oldM = new THREE.MeshStandardMaterial({ color: 0xd8d4cc, roughness: 0.9 });
  kit.box(old, [34, 80, 42], 0, [0, 0, 0], { material: oldM });
  for (let x = -15; x <= 15; x += 5) kit.box(old, [1.6, 80, 1.6], 0, [x, 0, 21.4], { material: oldM });
  kit.box(old, [36, 4, 44], 0xc9c3b8, [0, 80, 0]); kit.box(old, [36, 3, 44], 0xc9c3b8, [0, 16, 0]);
  for (let f = 0; f < 15; f++) for (let x = -12.5; x <= 12.5; x += 5) kit.box(old, [2.4, 2.6, 0.2], 0x3c4a58, [x, 19 + f * 4, 21.2]);
  const screens = []; for (let n = 0; n < 10; n++) { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = '#0b1f14'; g.fillRect(0, 0, 64, 48); g.fillStyle = '#5dff8a'; for (let k = 0; k < 5; k++) g.fillRect(6, 6 + k * 8, 20 + ((n * 7 + k * 13) % 34), 4);
    const tx = new THREE.CanvasTexture(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 6), new THREE.MeshBasicMaterial({ map: tx })); const fr = new THREE.Mesh(new THREE.BoxGeometry(8.8, 6.8, 0.6), kit.mat(0x2d3238)); fr.position.z = -0.35; m.add(fr);
    m.userData.p = V3(Math.cos(n * 0.63 + 0.3) * 34, 20 + (n % 5) * 13, Math.sin(n * 0.63 + 0.3) * 20 + 30); m.visible = false; scene.add(m); screens.push(m); }

  // ---------------- desk & toy box ----------------
  const desk = new THREE.Group(); scene.add(desk);
  kit.box(desk, [1.6, 0.06, 0.8], 0x7a5132, [0, 0.72, 0]);
  for (const [x, z] of [[-0.75, -0.35], [0.75, -0.35], [-0.75, 0.35], [0.75, 0.35]]) kit.box(desk, [0.06, 0.72, 0.06], 0x5e3d25, [x, 0, z]);
  const toyBox = new THREE.Group(); toyBox.position.set(-0.4, 0.75, -0.1); desk.add(toyBox);
  kit.box(toyBox, [0.42, 0.02, 0.3], 0xe8402f, [0, 0, 0]); for (const [w, d, x, z] of [[0.42, 0.02, 0, 0.15], [0.42, 0.02, 0, -0.15], [0.02, 0.3, 0.21, 0], [0.02, 0.3, -0.21, 0]]) kit.box(toyBox, [w, 0.2, d], 0xe8402f, [x, 0, z]);
  const blocks = [[0xf2b632, -0.1], [0x2f5d8c, 0.05], [0x3d7a4a, 0.25]].map(([c, x], n) => kit.box(desk, [0.07, 0.07, 0.07], c, [x, 0.75, 0.2 + n * 0.03]));
  const deskGus = kit.pigeon(desk, 0.17); deskGus.position.set(0.45, 0.75, 0.12); deskGus.rotation.y = -2.0;

  // ---------------- labels / extras ----------------
  const xOld = L('✕', [0, 0, 0], 20, { color: '#ff4a2e', stroke: '#ffffff' });
  const qFace = L('?', [0, H - 15, Dp / 2 + 6], 16, { color: '#ffd23a' });
  const lbl20 = L('20 FLOORS', [W / 2 + 14, 46, Dp / 2], 6);
  const lbl1986 = L('1986', [-W / 2 - 16, 54, Dp / 2], 10), lbl10 = L('$10 MILLION', [-W / 2 - 16, 40, Dp / 2], 8);
  const ribL = kit.box(scene, [6, 0.4, 0.2], 0xe8402f, [-3, 2.2, Dp / 2 + 6], { center: true, unique: true }), ribR = kit.box(scene, [6, 0.4, 0.2], 0xe8402f, [3, 2.2, Dp / 2 + 6], { center: true, unique: true });
  const crowd = []; for (let n = 0; n < 34; n++) { const p = kit.person(scene, [0, 0, 0], 1.1); p.visible = false; crowd.push(p); }
  const signs = []; for (let n = 0; n < 10; n++) { const g = new THREE.Group(); kit.box(g, [0.12, 2.2, 0.12], 0x7a5132, [0, 0, 0]); kit.box(g, [1.8, 1.1, 0.1], n % 2 ? 0xffd23a : 0xffffff, [0, 2.2, 0]); g.visible = false; scene.add(g); signs.push(g); }
  const lblDef = L('“DEFACEMENT”', [0, 0, 0], 7, { color: '#ffb3a6' });
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const gusB = B('Hey!', [0, 0, 0], 2.4), sadB = B('…', [0, 0, 0], 2.0), nextB = B('Next?', [0, 0, 0], 2.0);
  const title = L('ROBOT BUILDING', [0, 0, 0], 3.4), sub = L('Bangkok · 1986', [0, 0, 0], 2.0);
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- timeline ----------------
  const GROW0 = T0(5) + 0.2, GROWD = D(5) - 0.6;
  const scaleK = t => prog(t, GROW0, GROWD, ease.inOut);
  const robotScale = t => Math.pow(140, scaleK(t)) / 140;
  const gusHead = V3(8, H + 2.2, Dp / 2 - 2);
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(110, 200, 150);
    setGolden(prog(t, T0(16) - 0.2, 1.6));
    // desk scenes: S0 (toy box) and S4-S5 (toy on the desk, then grows)
    const deskOn = t < T0(1) || (t >= T0(4) && t < GROW0 + 0.6);
    desk.visible = deskOn; deskGus.userData.flap(t, false);
    old.visible = t >= T0(1) && t < T0(4);
    if (old.visible) { const k = prog(t, T0(1) + 0.1, 0.8, ease.out); old.scale.set(1, Math.max(0.01, k), 1); oldM.color.setRGB(...(t >= T0(3) ? [0.68, 0.68, 0.68] : [0.85, 0.83, 0.8])); }
    screens.forEach((m, n) => { m.visible = t >= T0(3) + 0.3 + n * 0.15 && t < T0(4); if (m.visible) { m.position.copy(m.userData.p); m.position.y += Math.sin(t * 2 + n) * 1.2; m.lookAt(m.position.x * 3, m.position.y, 300); kit.popScale(m, prog(t, T0(3) + 0.3 + n * 0.15, 0.4, ease.back)); } });
    xOld.position.set(0, 50, 30); show(xOld, t, T0(3) + 3.0, T0(4));
    // robot visibility / scale
    const robotOn = t < T0(1) ? t > 0.9 : t >= T0(4);
    robot.visible = robotOn;
    if (t < T0(1)) { const k = prog(t, 0.9, 1.0, ease.out); robot.scale.setScalar(1 / 140); robot.position.set(-0.4 + k * 0.25, 0.77 + Math.sin(k * Math.PI) * 0.12, -0.1 + k * 0.25); robot.rotation.z = (1 - k) * 1.4; }
    else { const s = robotScale(t), k = scaleK(t); robot.scale.setScalar(s); robot.position.set(lerp(-0.15, 0, k), 0.77 * (1 - k), lerp(0.15, 0, k)); robot.rotation.z = 0; robot.rotation.y = t < T0(4) + 0.1 ? 0 : 0; }
    // feature reveal: features are on for the toy, off as a blank face in S6, then popped back S7-S9
    const blank = t >= T0(6) && t < T0(7);
    const eyeK = t < T0(6) ? 1 : t < T0(7) ? 0 : prog(t, T0(7) + 0.2, 0.5, ease.back);
    const blink = t >= T0(7) && t < T0(8) ? (Math.abs(Math.sin((t - T0(7)) * 2.2)) > 0.97 ? 1 : 0) : 0;
    const stare = t >= T0(12) && t < T0(13) ? (t > T0(12) + 2.4 && t < T0(12) + 2.9 ? 1 : 0) : 0;
    eyes.forEach(g => { g.scale.setScalar(Math.max(0.001, eyeK)); g.userData.lid.scale.set(1, Math.max(0.05, Math.max(blink, stare) + 0.08), 1); g.userData.lid.position.y = 0; });
    bolts.forEach(g => { const k = t < T0(6) ? 1 : t < T0(8) ? 0 : prog(t, T0(8) + 0.3 + g.userData.n * 0.08, 0.35, ease.back); g.scale.setScalar(Math.max(0.001, k)); g.visible = k > 0.01; });
    antennae.forEach((g, n) => { const k = t < T0(6) ? 1 : t < T0(9) ? 0 : prog(t, T0(9) + 0.2 + n * 0.3, 0.6, ease.back); g.scale.set(1, Math.max(0.001, k), 1); g.visible = k > 0.01; });
    show(qFace, t, T0(6) + 0.8, T0(7));
    lbl20.visible = false; if (t >= T0(5) + 2.0 && t < T0(6)) { show(lbl20, t, T0(5) + 2.0, T0(6)); }
    // S10 opening
    const cut = prog(t, T0(10) + 0.8, 0.6, ease.in);
    ribL.visible = ribR.visible = t >= T0(9) && t < T0(11); ribL.position.y = ribR.position.y = 2.2 - cut * 2; ribL.rotation.z = -cut; ribR.rotation.z = cut;
    show(lbl1986, t, T0(10) + 0.8, T0(11)); show(lbl10, t, T0(10) + 3.0, T0(11));
    crowd.forEach((p, n) => { const opening = t >= T0(10) && t < T0(11), protest = t >= T0(15) && t < T0(16);
      p.visible = opening || protest; if (!p.visible) return;
      if (opening) { const u = ((t - T0(10)) * 0.1 + n / 34) % 1; p.position.set(-8 + (n % 6) * 3, 0, Dp / 2 + 26 - u * 20); p.rotation.y = Math.PI; }
      else { p.position.set(-20 + (n % 12) * 3.4, Math.abs(Math.sin(t * 6 + n)) * 0.25, Dp / 2 + 14 + Math.floor(n / 12) * 2.6); p.rotation.y = Math.PI; } });
    signs.forEach((g, n) => { g.visible = t >= T0(15) && t < T0(16); const p = crowd[n * 3]; g.position.set(p.position.x + 0.4, 1.6 + Math.abs(Math.sin(t * 5 + n)) * 0.5, p.position.z + 0.3); });
    lblDef.position.set(0, 34, Dp / 2 + 10); show(lblDef, t, T0(15) + 0.5, T0(16));
    // S13-S14 makeover; S16+ flashback to the original
    const mk = t >= T0(13) && t < T0(16);
    scaff.visible = mk && t < T0(14) + 1.0; if (scaff.visible) scaff.scale.set(1, Math.max(0.01, prog(t, T0(13) + 0.3, 1.4, ease.out)), 1);
    wrap.visible = mk && t >= T0(13) + 1.6 && t < T0(14) + 1.0; if (wrap.visible) { const k = prog(t, T0(13) + 1.6, 1.6, ease.out); const d = prog(t, T0(14) + 0.3, 0.7, ease.in); wrap.scale.set(1, Math.max(0.01, k * (1 - d)), 1); wrap.position.y = (H + 8) / 2 * k * (1 - d); }
    newSkin.visible = mk && t >= T0(14) + 0.3;
    // Gus
    gus.visible = false;
    if (t >= T0(11) && t < T0(13)) { gus.visible = true;
      if (t < T0(12)) { const k = prog(t, T0(11), 1.0, ease.out); gus.position.copy(gusHead).add(V3(lerp(-14, 0, k), lerp(10, 0, k), lerp(10, 0, k))); gus.rotation.set(0, 0, 0); gus.userData.flap(t, k < 0.98); }
      else { const e = eyes[1].position, k = prog(t, T0(12), 0.8, ease.out), fall = prog(t, T0(12) + 2.6, 0.9, ease.in);
        gus.position.set(lerp(gusHead.x, e.x + 0.5, k), lerp(gusHead.y, e.y + 0.5, k) - fall * 6, lerp(gusHead.z, e.z + 4.5, k) + fall * 5); gus.rotation.set(-fall * 1.2, Math.PI, fall * 2); gus.userData.flap(t, true); } }
    else if (t >= T0(14) + 0.8 && t < T0(16)) { gus.visible = true; gus.position.set(14, 0, Dp / 2 + 12); gus.rotation.set(0, Math.PI + 0.6, 0); gus.userData.flap(t, false); }
    else if (t >= T0(17) - 0.3) { gus.visible = true; const a = antennae[1], tip = V3(a.position.x, a.position.y + 16.6, a.position.z), k = prog(t, T0(17) - 0.3, 1.0, ease.out); gus.position.copy(tip).add(V3(lerp(-10, 0, k), lerp(6, 0, k), lerp(8, 0, k))); gus.rotation.set(0, 0.4, 0); gus.userData.flap(t, k < 0.98); }
    gusB.position.copy(gus.position).add(V3(0.6, 3.0, 0.5)); show(gusB, t, T0(12) + 3.0, T0(13));
    sadB.position.set(14.4, 3.4, Dp / 2 + 12.4); show(sadB, t, T0(14) + 1.6, T0(15));
    nextB.position.copy(gus.position).add(V3(0.8, 3.2, 0.4)); show(nextB, t, T0(17) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = new Director(camera);
  dir.add({ t0: 0, orbit: { center: [-0.2, 0.75, 0], radius: 1.5, radius2: 0.65, height: 0.7, height2: 0.22, a0: -1.8, a1: 0.4, lookY: 0.05 }, ease: ease.out, push: 0 })
    .add({ t0: T0(1), orbit: { center: [0, 0, 0], radius: 110, radius2: 80, height: 30, height2: 64, a0: 1.1, a1: -0.5, lookY: 35 }, push: 0 })
    .add({ t0: T0(2), from: { pos: [36, 3, 84], look: [0, 40, 0] }, to: { pos: [16, 5, 70], look: [0, 50, 0] }, push: 0 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 110, radius2: 82, height: 40, height2: 20, a0: -0.6, a1: 0.3, lookY: 40 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [1.2, 1.45, 1.6], look: [-0.15, 1.02, 0.15] }, to: { pos: [0.25, 1.15, 0.85], look: [-0.15, 1.06, 0.15] }, push: 0, drift: 0.5 })
    .add({ t0: T0(5), from: { pos: [0.25, 1.15, 0.85], look: [-0.15, 1.06, 0.15] }, to: { pos: [60, 40, 120], look: [0, 42, 0] } })
    .add({ t0: T0(6), from: { pos: [50, 44, 92], look: [0, 62, 20] }, to: { pos: [8, 64, 52], look: [0, 64, 20] }, push: 0, drift: 0.4 })
    .add({ t0: T0(7), from: { pos: [-36, 56, 80], look: [0, 65, 20] }, to: { pos: [8, 66, 44], look: [0, 65, 20] }, push: 0, drift: 0.3 })
    .add({ t0: T0(8), orbit: { center: [0, 0, 0], radius: 85, radius2: 52, height: 20, height2: 52, a0: 0.8, a1: 2.3, lookY: 40 }, push: 0 })
    .add({ t0: T0(9), from: { pos: [70, 120, 90], look: [0, 84, 0] }, to: { pos: [20, 95, 30], look: [0, 88, -4] }, push: 0, drift: 0.4 })
    .add({ t0: T0(10), from: { pos: [62, 2, 88], look: [0, 36, 10] }, to: { pos: [14, 8, 60], look: [0, 44, 10] }, push: 0, drift: 0.4 })
    .add({ t0: T0(11), from: { pos: [24, H + 12, 44], look: [6, H, 14] }, to: { pos: [16, H + 8, 34], look: [8, H, 16] }, push: 0, drift: 0.4 })
    .add({ t0: T0(12), from: { pos: [48, H - 2, 64], look: [8, H - 15, 22] }, to: { pos: [20, H - 15, 32], look: [8, H - 16, 22] }, push: 0, drift: 0.4 })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 120, radius2: 92, height: 20, height2: 50, a0: -0.6, a1: 0.3, lookY: 40 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [50, 40, 88], look: [0, 40, 0] }, to: { pos: [19, 3.5, 42], look: [14, 2.4, 32] }, ease: ease.inOut, push: 0 })
    .add({ t0: T0(15), from: { pos: [-34, 3, 86], look: [0, 18, 20] }, to: { pos: [-16, 5, 70], look: [0, 28, 20] }, push: 0, drift: 0.4 })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 105, radius2: 85, height: 40, height2: 55, a0: 0.6, a1: -0.6, lookY: 42 }, push: 0 })
    .add({ t0: T0(17), orbit: { center: [7, H + 17, -6], radius: 9, radius2: 7, height: 3, height2: 2, a0: 0.2, a1: 2.0, lookY: 0.8 }, push: 0 });
  const camWrap = { cutTimes: () => dir.cutTimes(), apply(t) { dir.apply(t);
    if (t >= T0(5) && t < T0(6)) {           // follow the growing toy so the street shrinks around it
      const s = robotScale(t), k = scaleK(t), a = lerp(-0.7, 0.45, k), base = 0.77 * (1 - k);
      camera.position.set(Math.sin(a) * 140 * s + lerp(-0.15, 0, k), base + 52 * s + 0.02, Math.cos(a) * 140 * s + lerp(0.15, 0, k)); camera.lookAt(lerp(-0.15, 0, k), base + 44 * s, lerp(0.15, 0, k)); camera.updateMatrixWorld(); }
    if (t >= T0(16) && t < T0(17)) { camera.updateMatrixWorld(); const f = V3(0, 0, 0); camera.getWorldDirection(f); const u = V3(0, 0, 0).setFromMatrixColumn(camera.matrixWorld, 1);
      title.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 12.5); sub.position.copy(camera.position).addScaledVector(f, 40).addScaledVector(u, 8.6); } } };
  on(t => { show(title, t, T0(16) + 0.6, T0(17)); show(sub, t, T0(16) + 1.1, T0(17)); });
  const Wd = words || [];
  const at = re => (Wd.find(w => re.test(w.w)) || {}).s;
  dir.punch([1.9, T0(2), T0(3) + 3.0, T0(7) + 0.2, T0(8) + 0.3, T0(9) + 0.2, at(/^1986/), at(/^10$/), T0(12) + 2.4, T0(14) + 0.3, T0(16) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [1.9, T0(3) + 3.0, T0(5) + 2.0, T0(6) + 0.8, T0(7) + 0.2, T0(9) + 0.2, T0(10) + 0.8, T0(10) + 3.0, T0(12) + 3.0, T0(14) + 1.6, T0(15) + 0.5, T0(16) + 0.6, T0(17) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 32; n += 4) sfx.push({ t: T0(8) + 0.3 + n * 0.08, type: 'pop' });
  sfx.push({ t: T0(5) + D(5) - 0.4, type: 'thud' }, { t: T0(10) + 0.8, type: 'ding' }, { t: T0(14) + 0.3, type: 'thud' });
  return { director: camWrap, update: t => updaters.forEach(f => f(t)), sfx };
}
