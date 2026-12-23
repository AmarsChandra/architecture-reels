// Museum of the Future — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, rodsGeo, torusPt, strokes, drawStrokes } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  renderer.localClippingEnabled = true;

  // ---------------- the ring dimensions ----------------
  const R = 28, r = 10.5, C = 41, SX = 1.45, NU = 48, ARC = Math.PI * 2 / NU;
  const TOPY = C + R + r;                                            // 79 m (77 m above the hill)

  // ---------------- world: Sheikh Zayed Road ----------------
  kit.plane(scene, [3000, 3000], P.ground, [0, 0, 0]);
  const ROADZ = 78;
  kit.box(scene, [3000, 0.1, 34], 0x5d6168, [0, 0, ROADZ]);
  for (const dz of [-8, 8]) for (let x = -1500; x < 1500; x += 12) kit.box(scene, [5, 0.12, 0.4], 0xffffff, [x, 0, ROADZ + dz]);
  kit.box(scene, [3000, 0.8, 2], 0xd0ccc4, [0, 0, ROADZ]);
  // elevated metro on the median
  kit.box(scene, [3000, 1.6, 6], 0xe4e1da, [0, 11, ROADZ]);
  for (let x = -600; x <= 600; x += 30) kit.box(scene, [2.2, 11, 2.2], 0xd6d2ca, [x, 0, ROADZ]);
  const train = new THREE.Group(); scene.add(train);
  for (let k = 0; k < 4; k++) { kit.box(train, [17, 3.4, 3.4], 0xf3f3f1, [k * 18, 12.6, 0]); kit.box(train, [16, 1, 3.5], 0x3b4a5c, [k * 18, 14, 0]); }
  // towers along the road
  const rT = rng(21);
  for (let x = -480; x < 480; x += 34) {
    const h = 60 + rT() * 160, w = 18 + rT() * 10; const g = new THREE.Group(); g.position.set(x, 0, ROADZ + 40 + rT() * 20); scene.add(g);
    kit.box(g, [w, h, w], rT() > 0.5 ? 0x9fb7cc : P.building, [0, 0, 0]);
    for (let y = 8; y < h; y += 9) kit.box(g, [w + 0.3, 1, w + 0.3], 0xeef0f2, [0, y, 0]);
  }
  for (const x of [-420, -360, -300, -240, -180, 180, 240, 300, 360, 420]) { const h = 50 + rT() * 120; kit.box(scene, [24, h, 24], rT() > 0.5 ? 0xa8bccf : P.buildingAlt, [x, 0, 20 + rT() * 30]); }
  // the twin towers next door (triangular tops)
  for (const [x, z, h] of [[-120, -30, 170], [-155, 5, 140]]) {
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(9, 12, h, 3), kit.mat(0x8fa9bf, { metalness: 0.3, roughness: 0.3 })); tw.position.set(x, h / 2, z); tw.castShadow = true; scene.add(tw);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(9, 16, 3), kit.mat(0xb8c4cf)); tip.position.set(x, h + 8, z); scene.add(tip);
  }
  kit.city(scene, [-500, -400, 500, -150], { seed: 31, minH: 20, maxH: 90, cell: 34, fill: 0.6 });
  const cars = [];
  for (let n = 0; n < 60; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 31, v: d * (18 + (n % 5) * 3), z: ROADZ + d * (3 + (n % 3) * 4) }); }
  const rP = rng(9), palms = [];
  for (let x = -300; x < 300; x += 11) { const p = new THREE.Group(); p.position.set(x + rP() * 3, 0, ROADZ - 20); scene.add(p); kit.rod(p, [0, 0, 0], [0, 7, 0], 0.25, 0x9a7a55); const cr = new THREE.Group(); cr.position.y = 7; p.add(cr); for (let k = 0; k < 6; k++) { const pv = new THREE.Group(); pv.rotation.y = k + x; cr.add(pv); const lf = kit.box(pv, [3.2, 0.12, 0.8], 0x6f9e48, [1.6, 0, 0], { center: true }); lf.rotation.z = -0.45; } palms.push(cr); }
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 9.7, z: ROADZ - 24 + (n % 4) * 1.3, v: (n % 2 ? 1 : -1) * (1.1 + (n % 3) * 0.3) });

  // ---------------- hill ----------------
  const hillGeo = new THREE.CylinderGeometry(44, 70, 6, 40); hillGeo.scale(SX, 1, 0.75);
  const hill = new THREE.Mesh(hillGeo, kit.mat(0x8cc56a)); hill.receiveShadow = true; scene.add(hill);
  for (let n = 0; n < 26; n++) { const a = n * 0.97, rr = 58 + (n % 3) * 6; kit.tree(hill, [Math.cos(a) * rr * SX, 3, Math.sin(a) * rr * 0.75], 1.6); }

  // ---------------- the glass box (S1-S4) ----------------
  const boxMat = kit.mat(0x8fb8d6, { unique: true, roughness: 0.25, metalness: 0.3 });
  const glassBox = new THREE.Group(); scene.add(glassBox);
  kit.box(glassBox, [100, 60, 40], 0, [0, 0, 0], { material: boxMat });
  for (let y = 6; y < 60; y += 6) kit.box(glassBox, [100.4, 0.8, 40.4], 0xeef0f2, [0, y, 0]);
  const dust = [];
  for (let n = 0; n < 30; n++) { const m = kit.box(scene, [1.2, 1.2, 1.2], 0xc8b48c, [0, 0, 0]); dust.push({ m, x: -50 + n * 3.4, z: 21, ph: n }); m.visible = false; }
  const yawner = kit.person(scene, [14, 0, 34], 1.1);
  const yawn = kit.bubble(scene, 'Yawn…', [14, 2.4, 34], 1.6); yawn.visible = false;

  // ---------------- the ring ----------------
  const ring = new THREE.Group(); ring.position.set(0, C, 0); ring.scale.set(SX, 1, 1); scene.add(ring);
  // calligraphy canvases (colour + glow), redrawn while the letters are cut
  const CW = 2048, CH = 512, cA = document.createElement('canvas'), cE = document.createElement('canvas');
  cA.width = cE.width = CW; cA.height = cE.height = CH;
  const gA = cA.getContext('2d'), gE = cE.getContext('2d');
  const STR = strokes(rng(77), CW, CH);
  const texA = new THREE.CanvasTexture(cA), texE = new THREE.CanvasTexture(cE); texA.colorSpace = THREE.SRGBColorSpace; texE.colorSpace = THREE.SRGBColorSpace;
  texA.wrapS = texE.wrapS = THREE.RepeatWrapping; texA.repeat.x = texE.repeat.x = 3;
  let drawn = -1;
  const draw = n => { if (n === drawn) return; drawn = n; drawStrokes(gA, STR, n, CW, CH, '#dfe4ea', '#26323e', 16); drawStrokes(gE, STR, n, CW, CH, '#000000', '#ffd27a', 16); texA.needsUpdate = texE.needsUpdate = true; };
  draw(0);
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const shellMat = new THREE.MeshStandardMaterial({ map: texA, emissiveMap: texE, emissive: 0xffffff, emissiveIntensity: 0, metalness: 0.55, roughness: 0.32, side: THREE.DoubleSide });
  const secs = [];
  for (let i = 0; i < NU; i++) {
    const g = new THREE.TorusGeometry(R, r, 18, 3, ARC + 0.002);
    const uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / NU);
    const m = new THREE.Mesh(g, shellMat); m.rotation.z = i * ARC; m.castShadow = m.receiveShadow = true; ring.add(m);
    let du = Math.abs(((i + 0.5) * ARC - Math.PI * 1.5 + Math.PI * 3) % (Math.PI * 2) - Math.PI);   // 0 at the bottom, PI at the top
    secs.push({ m, key: du / Math.PI });
  }
  // diagrid, one merged mesh per section
  const NV = 14, diag = [];
  for (let i = 0; i < NU; i++) {
    const list = [], u0 = i * ARC, u1 = u0 + ARC;
    for (let j = 0; j < NV; j++) {
      const v = (j + (i % 2) * 0.5) * Math.PI * 2 / NV, dv = Math.PI / NV;
      const A = torusPt(R, r, u0, v, 1.04);
      list.push([A, torusPt(R, r, u1, v + dv, 1.04)], [A, torusPt(R, r, u1, v - dv, 1.04)]);
    }
    const m = new THREE.Mesh(rodsGeo(list, 0.32), kit.mat(0xe8ecef, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0x7fe0ff, emissiveIntensity: 0 }));
    m.castShadow = true; ring.add(m); diag.push({ m, key: secs[i].key });
  }
  // wrong columns (S7)
  const colMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const cols = [-50, -34, -18, 18, 34, 50].map(x => kit.rod(scene, [x, 0, 0], [x, TOPY + 8, 0], 0.9, 0, { material: colMat }));
  const warns = [[-50, TOPY - 14], [34, TOPY + 4], [-18, TOPY + 10]].map(([x, y]) => { const w = kit.label(scene, '!', [x, y, 14], 10, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });
  // light in the void (S6)
  const voidGlow = new THREE.Mesh(new THREE.CircleGeometry(17, 32), new THREE.MeshBasicMaterial({ color: 0xfff2c4, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
  voidGlow.position.set(0, C, 0); voidGlow.scale.set(SX, 1, 1); scene.add(voidGlow);

  // floors inside the tube (S18): cross-section of the torus at height y
  const floors = new THREE.Group(); scene.add(floors); floors.visible = false;
  for (let k = 0; k < 7; k++) {
    const y = 8 + k * 10, dy = y - C;
    const half = x => { const d = Math.sqrt(x * x + dy * dy) - R; return d * d < r * r ? Math.sqrt(r * r - d * d) * 0.92 : 0; };
    const xs = []; for (let x = -R - r; x <= R + r; x += 0.5) xs.push(x);
    const runs = []; let cur = null;
    for (const x of xs) { if (half(x) > 0.6) { if (!cur) { cur = []; runs.push(cur); } cur.push(x); } else cur = null; }
    for (const run of runs) {
      const sh = new THREE.Shape(); run.forEach((x, n) => (n ? sh.lineTo(x * SX, half(x)) : sh.moveTo(x * SX, half(x))));
      for (let n = run.length - 1; n >= 0; n--) sh.lineTo(run[n] * SX, -half(run[n]));
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: false }); g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(g, kit.mat(0xf4f1ea)); m.position.y = y; m.castShadow = m.receiveShadow = true; floors.add(m);
      const mid = run[Math.floor(run.length / 2)] * SX;
      for (let p = 0; p < 4; p++) kit.person(floors, [mid + (p - 1.5) * 3, y, -2 - (p % 2) * 3]);
      kit.box(floors, [3, 2, 2], [0xe86a5c, 0x4f8fd6, 0xf2c14e][k % 3], [mid + 5, y, -6]);
    }
  }

  // panels + robots (S10-S12)
  const flat = kit.box(scene, [14, 0.6, 10], 0xdfe4ea, [0, 0, 0], { center: true }); flat.visible = false;
  const robots = [];
  for (const x of [-22, 22]) {
    const g = new THREE.Group(); g.position.set(x, 0, 42); scene.add(g);
    kit.box(g, [4, 1.5, 4], 0xf26b3a, [0, 0, 0]);
    const a1 = new THREE.Group(); a1.position.y = 1.5; g.add(a1); kit.box(a1, [1.4, 7, 1.4], 0xf26b3a, [0, 0, 0]);
    const a2 = new THREE.Group(); a2.position.y = 7; a1.add(a2); kit.box(a2, [1.1, 6, 1.1], 0xf6a53c, [0, 0, 0]);
    const tool = kit.box(a2, [2.6, 0.4, 2], 0xdfe4ea, [0, 6, 0]);
    robots.push({ g, a1, a2 }); g.visible = false;
  }
  const flyers = [];
  for (let n = 0; n < 24; n++) { const m = kit.box(scene, [5, 0.4, 4], 0xdfe4ea, [0, 0, 0], { center: true, metalness: 0.4, roughness: 0.3 }); m.visible = false; flyers.push(m); }

  // labels
  const dim77 = kit.rod(scene, [SX * (R + r) + 10, 6, 0], [SX * (R + r) + 10, TOPY, 0], 0.5, 0xffffff); dim77.visible = false;
  const lbl77 = kit.label(scene, '77 m', [SX * (R + r) + 24, 44, 0], 12); lbl77.visible = false;
  const lblVoid = kit.label(scene, 'THE FUTURE', [0, C, 6], 6, { color: '#ffd84a' }); lblVoid.visible = false;
  const lblHill = kit.label(scene, 'GREEN HILL', [0, 10, 58], 5); lblHill.visible = false;
  const lbl2400 = kit.label(scene, '2,400 BEAMS', [0, TOPY + 14, 0], 12); lbl2400.visible = false;
  const lblGrow = kit.label(scene, 'GROWN BY ALGORITHM', [0, TOPY + 14, 0], 9, { color: '#7fe0ff' }); lblGrow.visible = false;
  const lblX = kit.label(scene, '✕', [0, 0, 0], 12, { color: '#ff4a2e', stroke: '#ffffff' }); lblX.visible = false;
  const lbl1024 = kit.label(scene, '1,024 PANELS', [0, TOPY + 14, 0], 12); lbl1024.visible = false;
  const lblKB = kit.label(scene, '= 1 KILOBYTE', [0, TOPY + 14, 0], 14, { color: '#7fe0ff' }); lblKB.visible = false;
  const lbl14 = kit.label(scene, '14 km OF LIGHTS', [0, TOPY + 16, 0], 11, { color: '#ffd27a' }); lbl14.visible = false;
  const lblNoCol = kit.label(scene, 'NO COLUMNS', [0, TOPY + 14, 0], 12, { color: '#9dff8a' }); lblNoCol.visible = false;
  const lbl7 = kit.label(scene, '7 FLOORS', [0, C, 0], 8); lbl7.visible = false;
  const title = kit.label(scene, 'MUSEUM OF THE FUTURE', [0, TOPY + 28, 0], 11); title.visible = false;
  const sub = kit.label(scene, 'Dubai · 2022', [0, TOPY + 8, 0], 7); sub.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const huh = kit.bubble(scene, '???', [0, 0, 0], 2.6); huh.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); next.visible = false;
  const GP = new THREE.Vector3(-14 * SX, TOPY - 1.2, 9);   // Gus's perch on the shell (front upper left)
  { const u = Math.PI / 2 + 0.33, p = torusPt(R, r, u, Math.PI * 0.42, 1.0); GP.set(p.x * SX, p.y + C, p.z); }
  const TP = new THREE.Vector3(0, TOPY + 0.1, 0);

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // night handling (S16-S17): swap the sky texture for a dark colour, restore before golden hour
  const nightCol = new THREE.Color('#1b2340'), dayFog = scene.fog.color.clone();
  let savedBg = null;

  // ---------------- timeline ----------------
  on(t => {
    const night = prog(t, T0(16), 0.6) * (1 - prog(t, T0(18) - 0.2, 0.4));
    if (night > 0.001) {
      if (!savedBg) { savedBg = scene.background; dayFog.copy(scene.fog.color); }
      scene.background = new THREE.Color('#cfe4f6').lerp(nightCol, night);
      scene.fog.color.copy(dayFog).lerp(nightCol, night);
      sun.intensity = 2.6 * (1 - 0.85 * night); hemi.intensity = 1.5 * (1 - 0.75 * night);
    } else {
      if (savedBg) { scene.background = savedBg; savedBg = null; scene.fog.color.copy(dayFog); sun.intensity = 2.6; hemi.intensity = 1.5; }
      setGolden(prog(t, T0(19) - 0.3, 1.6));
    }
    sun.target.position.set(0, 0, 0);

    // ambient
    cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.g.position.set(x, 0, c.z); });
    train.position.set(-400 + ((t * 22) % 800), 0, ROADZ);
    walkers.forEach(w => { const x = -150 + (((w.x0 + w.v * t) % 300) + 300) % 300; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    palms.forEach((p, n) => (p.rotation.z = Math.sin(t * 1.3 + n) * 0.05));

    // S1-S5 glass box
    const boxDrop = prog(t, T0(1) + 0.3, 0.5, ease.in);
    const morph = prog(t, T0(5) + 0.2, 1.4, ease.inOut);
    glassBox.visible = t >= T0(1) + 0.3 && morph < 0.99;
    let wob = t >= T0(4) && t < T0(5) + 0.3 ? Math.sin(t * 30) * 0.03 : 0;
    glassBox.position.set(0, 60 * (1 - boxDrop), 0); glassBox.rotation.z = wob; glassBox.scale.set(1 - morph, 1 - morph * 0.6, 1 - morph);
    const sep = prog(t, T0(3) + 0.2, 1.2);
    boxMat.color.setHex(0x8fb8d6).lerp(new THREE.Color(0xb89a6a), sep * (1 - morph));
    dust.forEach(d => { d.m.visible = t >= T0(3) + 0.5 && t < T0(4); d.m.position.set(d.x + Math.sin(t * 2 + d.ph) * 2, ((t - T0(3)) * 6 + d.ph * 2) % 50, d.z + Math.cos(d.ph) * 3); d.m.rotation.set(t, t * 1.3, 0); });
    yawner.rotation.y = Math.sin(t * 2) * 0.3; show(yawn, t, T0(3) + 0.6, T0(4) + 0.4);

    // ring appears (S5), hill rises (S6)
    const ringOn = t >= T0(5) + 0.2;
    ring.visible = ringOn;
    const rk = prog(t, T0(5) + 0.2, 1.4, ease.back);
    ring.scale.set(SX * Math.max(0.01, rk), Math.max(0.01, rk), Math.max(0.01, rk)); ring.rotation.y = (1 - morph) * 1.5;
    hill.position.y = -6 + 9 * prog(t, T0(6) + D(6) * 0.45, 1.2, ease.out);
    ring.position.y = C;
    voidGlow.material.opacity = 0.75 * prog(t, T0(6) + 0.2, 0.6) * (1 - prog(t, T0(7) - 0.3, 0.4));
    voidGlow.visible = voidGlow.material.opacity > 0.01;
    kit.growRod(dim77, t >= T0(5) + 1.2 && t < T0(6) ? prog(t, T0(5) + 1.2, 1.2) : 0);
    show(lbl77, t, at(/^77|seventy/, T0(5)) ?? T0(5) + 2, T0(6));
    show(lblVoid, t, T0(6) + 0.5, T0(7));
    show(lblHill, t, T0(6) + D(6) * 0.55, T0(7));

    // shell visibility: x-ray S7, hidden S8-S9, panels S12
    const xr = prog(t, T0(7), 0.4);
    const panelK = t < T0(12) ? 0 : prog(t, T0(12) + 0.2, D(12) * 0.8, ease.linear);
    secs.forEach(s => (s.m.visible = ringOn && (t < T0(8) || (t >= T0(12) && s.key <= panelK * 1.0001) || t >= T0(13))));
    setT(shellMat, t >= T0(7) && t < T0(8));
    shellMat.opacity = t >= T0(7) && t < T0(8) ? 1 - 0.7 * xr : 1;
    shellMat.depthWrite = !(t >= T0(7) && t < T0(8));
    cols.forEach(c => kit.growRod(c, t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 0.3, 1.2, ease.out) : 0));
    warns.forEach((w, n) => show(w, t, T0(7) + 1.6 + n * 0.4, T0(8)));

    // diagrid S8 (grow), S9 (growth glow wave)
    diag.forEach(d => {
      const k = t < T0(8) ? 0 : prog(t, T0(8) + 0.2, D(8) * 0.7, ease.linear);
      d.m.visible = ringOn && t >= T0(8) && (d.key <= k * 1.0001);
      const front = t >= T0(9) && t < T0(10) ? prog(t, T0(9) + 0.2, D(9) * 0.8, ease.linear) : -1;
      const grow = t >= T0(8) && t < T0(9) ? Math.max(0, 1 - Math.abs(d.key - k) * 8) : 0;
      d.m.material.emissiveIntensity = Math.max(grow, front >= 0 ? Math.max(0, 1 - Math.abs(d.key - front) * 6) : 0) * 0.9;
    });
    show(lbl2400, t, at(/^2,?400|^two$/, T0(8)) ?? T0(8) + 2.5, T0(9));
    show(lblGrow, t, T0(9) + 0.8, T0(10));

    // S10 flat panel bounces
    if (t >= T0(10) && t < T0(11)) {
      const k = prog(t, T0(10) + 0.3, 1.0, ease.in), b = prog(t, T0(10) + 1.3, 1.2, ease.out);
      flat.visible = true;
      const hit = new THREE.Vector3(-20, 70, 14);
      flat.position.set(lerp(-60, hit.x, k) + b * -30, lerp(30, hit.y, k) + b * 20 - b * b * 40, lerp(60, hit.z, k) + b * 25);
      flat.rotation.set(b * 4, 0.3, b * 3);
    } else flat.visible = false;
    lblX.position.set(-20, 74, 16); show(lblX, t, T0(10) + 1.35, T0(11));

    // S11-S12 robots + flying panels
    robots.forEach((rb, n) => { rb.g.visible = t >= T0(11) && t < T0(13) + 1; kit.popScale(rb.g, prog(t, T0(11), 0.4, ease.back)); rb.a1.rotation.z = Math.sin(t * 5 + n) * 0.5; rb.a2.rotation.z = Math.cos(t * 6 + n) * 0.8; rb.g.rotation.y = t * 1.5 + n; });
    flyers.forEach((f, n) => {
      const dur = 0.8, t0 = T0(12) + 0.2 + n * (D(12) * 0.8 - dur) / flyers.length, k = (t - t0) / dur;
      f.visible = k > 0 && k < 1;
      if (f.visible) {
        const side = n % 2 ? 1 : -1, u = Math.PI * 1.5 + side * (n / flyers.length) * Math.PI, p = torusPt(R, r, u, Math.PI * 0.5, 1.02);
        const goal = new THREE.Vector3(p.x * SX, p.y + C, p.z), from = new THREE.Vector3(side * 22, 14, 42), e = ease.inOut(k);
        f.position.copy(from.clone().lerp(goal, e)); f.position.y += Math.sin(k * Math.PI) * 15; f.rotation.set(k * 6, k * 3, 0);
      }
    });
    show(lbl1024, t, at(/^1,?024|^one$/, T0(12)) ?? T0(12) + 1, T0(13));
    show(lblKB, t, T0(13) + 0.6, T0(14));

    // S15 calligraphy, S16 night glow
    const nStr = t < T0(15) ? 0 : Math.floor(STR.length * prog(t, T0(15) + 0.2, D(15) * 0.85, ease.linear));
    draw(t >= T0(15) ? nStr : 0);
    shellMat.emissiveIntensity = t >= T0(15) && t < T0(16) ? 0.35 : night > 0 ? 0.3 + 1.6 * night : t >= T0(18) ? 0.25 : 0;
    show(lbl14, t, at(/^14|fourteen/, T0(16)) ?? T0(16) + 1, T0(17));

    // S17 Gus on a letter
    let gOn = false;
    if (t >= T0(17) + 0.1 && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17) + 0.1, 1.2, ease.out);
      gus.position.set(GP.x - 30 * (1 - k), GP.y + 20 * (1 - k), GP.z + 20 * (1 - k)); gus.rotation.set(0, -0.4, k > 0.98 ? Math.sin(t * 3) * 0.25 : 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) - 0.2) { gOn = true; gus.position.copy(TP); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    huh.position.set(GP.x + 0.6, GP.y + 2.8, GP.z); show(huh, t, T0(17) + 1.5, T0(18));
    next.position.set(TP.x + 0.6, TP.y + 2.8, TP.z); show(next, t, T0(20) + 0.3, 1e9);

    // S18 section cut with floors
    const cut = t >= T0(18) && t < T0(19);
    if ((shellMat.clippingPlanes !== null) !== cut) { shellMat.clippingPlanes = cut ? [clipPlane] : null; shellMat.needsUpdate = true; diag.forEach(d => { d.m.material.clippingPlanes = cut ? [clipPlane] : null; d.m.material.needsUpdate = true; }); }
    floors.visible = cut;
    floors.children.forEach((m, n) => (m.visible = t >= T0(18) + 0.3 + (m.position.y / 70) * 1.5 || !m.isMesh));
    show(lbl7, t, T0(18) + 1.0, T0(19));
    show(lblNoCol, t, at(/^column/, T0(18)) ?? T0(18) + 3, T0(19));
    show(title, t, T0(19) + 0.6, T0(20));
    show(sub, t, T0(19) + 1.1, T0(20));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.add({ t0: 0, from: { pos: [-160, 4, ROADZ - 13], look: [-90, 6, ROADZ - 6] }, to: { pos: [-60, 9, ROADZ - 12], look: [0, 20, 10] }, ease: ease.linear, push: 0, drift: 0.15 })
    .add({ t0: T0(1), from: { pos: [70, 12, 110], look: [0, 25, 0] }, to: { pos: [110, 40, 125], look: [0, 30, 0] }, drift: 0.3 })
    .add({ t0: T0(2), from: { pos: [75, 28, 85], look: [0, 30, 0] }, to: { pos: [60, 34, 72], look: [0, 32, 0] }, push: 0.1, drift: 0.4 })
    .add({ t0: T0(3), from: { pos: [34, 2.5, 50], look: [8, 9, 24] }, to: { pos: [26, 3.5, 46], look: [4, 14, 22] }, drift: 0.5 })
    .add({ t0: T0(4), from: { pos: [-60, 30, 90], look: [0, 30, 0] }, to: { pos: [-50, 34, 80], look: [0, 32, 0] }, push: 0.1 })
    .follow(T0(5), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(70, 0, k), lerp(30, C, k), lerp(150, -10, k)], look: [0, C, lerp(0, -80, k)] }; })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 20, height2: 40, a0: -0.7, a1: 0.5, lookY: 32 }, push: 0 })
    .add({ t0: T0(7), from: { pos: [-60, 20, 110], look: [0, 45, 0] }, to: { pos: [55, 35, 105], look: [0, 50, 0] }, drift: 0.2 })
    .add({ t0: T0(8), orbit: { center: [0, C, 0], radius: 100, radius2: 80, height: -20, height2: 25, a0: 0.9, a1: -0.4, lookY: 5 }, push: 0 })
    .follow(T0(9), (t, u) => { const a = -0.6 + u * 1.3, h = lerp(5, TOPY, ease.inOut(u)); return { pos: [Math.sin(a) * 75, h + 6, Math.cos(a) * 75], look: [0, h * 0.8 + 6, 0] }; })
    .add({ t0: T0(10), from: { pos: [-70, 60, 95], look: [-20, 62, 10] }, to: { pos: [-55, 72, 80], look: [-22, 66, 10] }, drift: 0.3 })
    .add({ t0: T0(11), orbit: { center: [0, 0, 30], radius: 50, radius2: 40, height: 14, height2: 20, a0: 0.4, a1: 1.6, lookY: 12 }, push: 0 })
    .add({ t0: T0(13), orbit: { center: [0, 0, 0], radius: 130, radius2: 110, height: 40, height2: 70, a0: -0.6, a1: 0.5, lookY: 55 }, push: 0 })
    .add({ t0: T0(14), from: { pos: [-30, 80, 40], look: [-10, 70, 8] }, to: { pos: [10, 84, 36], look: [10, 72, 8] }, push: 0 })
    .follow(T0(15), (t, u) => { const a = Math.PI * 0.62 - u * 1.25, p = torusPt(R, r, a, 0.8, 1.0); return { pos: [p.x * SX * 1.5, p.y * 1.25 + C + 10, p.z + 34], look: [p.x * SX, p.y + C, p.z] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 135, radius2: 105, height: 25, height2: 55, a0: 0.6, a1: -0.5, lookY: 42 }, push: 0 })
    .follow(T0(17), (t, u) => { const k = prog(t, T0(17) + 0.1, 1.4, ease.out), a = -0.6 + 0.9 * u; return { pos: [GP.x + Math.sin(a) * lerp(30, 11, k), GP.y + lerp(14, 4, k), GP.z + Math.cos(a) * lerp(30, 11, k)], look: [GP.x, GP.y + 1, GP.z] }; })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 120, radius2: 90, height: 30, height2: 45, a0: 2.6, a1: 3.6, lookY: 38 }, push: 0 })
    .add({ t0: T0(19), orbit: { center: [0, 0, 0], radius: 118, radius2: 102, height: 25, height2: 50, a0: -0.6, a1: 0.6, lookY: 66 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(20), orbit: { center: [TP.x, TP.y, TP.z], radius: 12, radius2: 8, height: 5, height2: 3, a0: 0.2, a1: 2.6, lookY: 1.5 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(4), T0(11), T0(14), at(/^77|seventy/, T0(5)), at(/^2,?400|^two$/, T0(8)), at(/^1,?024|^one$/, T0(12)), T0(13) + 0.6, at(/^14|fourteen/, T0(16)), T0(17) + 1.5, T0(19) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 0.8, type: 'thud' }, { t: T0(10) + 1.3, type: 'thud' }, { t: T0(6) + D(6) * 0.5, type: 'thud' });
  [T0(3) + 0.6, T0(5) + 1.5, T0(6) + 0.5, T0(7) + 1.6, T0(8) + 2.5, T0(9) + 0.8, T0(12) + 1, T0(13) + 0.6, T0(16) + 1, T0(17) + 1.5, T0(18) + 1, T0(19) + 0.6, T0(20) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 12; n++) sfx.push({ t: T0(12) + 0.6 + n * 0.35, type: 'thud' });
  sfx.push({ t: T0(11) + 0.1, type: 'ding' }, { t: T0(16) + 0.4, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
