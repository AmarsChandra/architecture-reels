// Turning Torso — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, plateGeo, rotXZ } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);

  // ---------------- world: Western Harbour, Malmö ----------------
  const SHORE = -60;
  kit.water(scene, [3000, 1500], [0, -0.8, SHORE - 750]);
  kit.box(scene, [3000, 2.6, 3], 0xbdb6aa, [0, -2.4, SHORE + 1]);                 // quay edge
  kit.plane(scene, [3000, 1460], P.ground, [0, 0, 40 + 730]);
  kit.plane(scene, [1460, 100], P.ground, [-40 - 730, 0, -10]);
  kit.plane(scene, [1460, 100], P.ground, [40 + 730, 0, -10]);
  kit.plane(scene, [80, 20], P.concrete, [0, 0, -50]);
  kit.plane(scene, [3000, 10], 0xcfc6b5, [0, 0.02, -55]);                            // promenade
  kit.city(scene, [-470, 64, 470, 520], { seed: 21, minH: 10, maxH: 30, cell: 26, fill: 0.85 });
  kit.city(scene, [-470, -40, -64, 64], { seed: 22, minH: 10, maxH: 26, cell: 26, fill: 0.8 });
  kit.city(scene, [64, -40, 470, 64], { seed: 23, minH: 10, maxH: 26, cell: 26, fill: 0.8 });
  const rT = rng(5), trees = [];
  for (let i = 0; i < 40; i++) { const x = -200 + rT() * 400, z = -47 + rT() * 4, s = 1.3 + rT() * 0.6; if (Math.abs(x - 30) > 22) trees.push(kit.tree(scene, [x, 0, z], s)); }
  for (const [x, z] of [[-34, -34], [-34, 34], [34, -34], [-34, 0], [0, 34], [-20, 36]]) trees.push(kit.tree(scene, [x, 0, z], 1.8));

  // plaza around the tower = 4 soil quadrants over limestone (front-right one is cut away later)
  const quads = [], CUT = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const q = new THREE.Group(); scene.add(q);
    kit.box(q, [40, 15, 40], 0x9b7b5c, [sx * 20, -15, sz * 20]);
    kit.box(q, [40, 0.2, 40], P.concrete, [sx * 20, -0.1, sz * 20]);
    kit.box(scene, [40, 12, 40], 0xd8d2c2, [sx * 20, -27, sz * 20]);               // limestone bedrock
    quads.push(q); if (sx > 0 && sz > 0) CUT.push(q);
  }
  const fdnMat = kit.mat(0xbfbab1, { unique: true });
  const fdn = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 15, 32), fdnMat); fdn.position.y = -7.5; fdn.castShadow = fdn.receiveShadow = true; scene.add(fdn);
  const fdnSlab = new THREE.Mesh(new THREE.CylinderGeometry(15.2, 15.2, 1.2, 32), kit.mat(0x9da3a8)); fdnSlab.position.y = -14.4; scene.add(fdnSlab);

  // offshore wind turbines (animated)
  const rotors = [];
  for (let n = 0; n < 8; n++) {
    const x = -340 + n * 85, z = -330 - (n % 3) * 40;
    kit.rod(scene, [x, -1, z], [x, 62, z], 1.4, 0xf3f3f1);
    kit.box(scene, [3, 3, 7], 0xf3f3f1, [x, 61, z]);
    const r = new THREE.Group(); r.position.set(x, 63, z + 4); scene.add(r);
    for (let b = 0; b < 3; b++) { const bl = kit.box(r, [1.6, 28, 0.6], 0xfbfbfa, [0, 0, 0]); bl.geometry.translate(0, 0, 0); const piv = new THREE.Group(); piv.rotation.z = b * Math.PI * 2 / 3; r.add(piv); piv.add(bl); }
    rotors.push(r);
  }
  on(t => rotors.forEach((r, n) => (r.rotation.z = t * 1.1 + n)));

  // Öresund Bridge silhouette far out at sea
  const bridge = new THREE.Group(); scene.add(bridge); bridge.position.set(-150, 0, -720); bridge.rotation.y = 0.25;
  kit.box(bridge, [1400, 3, 24], 0xc9ccd0, [0, 55, 0]);
  for (const x of [-250, 250]) for (const z of [-11, 11]) kit.box(bridge, [6, 200, 6], 0xc9ccd0, [x, 0, z]);
  for (let x = -600; x <= 600; x += 140) kit.box(bridge, [8, 55, 10], 0xc9ccd0, [x, 0, 0]);
  for (const x of [-250, 250]) for (let k = 1; k <= 6; k++) for (const s of [-1, 1]) kit.rod(bridge, [x, 195 - k * 18, 0], [x + s * k * 38, 57, 0], 0.5, 0xc9ccd0);

  // whitecaps + boats
  const rW = rng(9), caps = [];
  for (let n = 0; n < 160; n++) caps.push({ m: kit.box(scene, [3.5, 0.2, 0.9], 0xf4fbff, [0, -0.7, 0]), x0: rW() * 700, z: SHORE - 10 - rW() * 300, ph: rW() * 6 });
  const boats = [];
  for (let n = 0; n < 7; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [9, 1.6, 3.2], [0xffffff, 0xe86a5c, 0x4f8fd6][n % 3], [0, -0.6, 0]);
    kit.rod(g, [0, 1, 0], [0, 12, 0], 0.15, 0xdddddd);
    const sail = kit.box(g, [4, 9, 0.2], 0xffffff, [1.6, 2, 0]);
    const wake = kit.box(g, [14, 0.05, 2.2], 0xe8f4fa, [-11, -0.7, 0]); wake.castShadow = false;
    boats.push({ g, z: [-90, -110, -140, -170, -200, -125, -95][n], v: [8, -6, 7, -9, 6, 5, -10][n], x0: n * 90 });
  }
  const walkers = [];
  for (let n = 0; n < 50; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), z: -57.5 + (n % 5) * 1.3, x0: n * 23, v: (n % 2 ? 1 : -1) * (1.2 + (n % 4) * 0.25) });
  const plazaPeople = [];
  for (let n = 0; n < 34; n++) { const a = n * 2.39, r = 25 + (n % 5) * 2.5; plazaPeople.push({ p: kit.person(scene, [0, 0, 0]), a, r, v: (n % 2 ? 1 : -1) * 0.05 }); }

  // ---------------- hook: the marble sculpture ----------------
  const SC = new THREE.Vector3(30, 0, -50);
  const sculpt = new THREE.Group(); sculpt.position.copy(SC); scene.add(sculpt);
  kit.box(sculpt, [2, 1.3, 2], 0x3a3f47, [0, 0, 0]);
  const marble = kit.mat(0xf7f5f0, { roughness: 0.4 }), scCubes = [];
  for (let n = 0; n < 7; n++) { const pv = new THREE.Group(); pv.position.set(0.95, 1.35 + n * 0.82, 0); sculpt.add(pv); kit.box(pv, [1.0, 0.75, 1.0], 0, [-0.55, 0, 0], { material: marble }); scCubes.push(pv); }
  kit.rod(sculpt, [0.95, 1.3, 0], [0.95, 7.2, 0], 0.06, P.steel);
  const client = kit.person(scene, [SC.x - 2.6, 0, SC.z + 1.2], 1.05);
  const scBubble = kit.bubble(scene, 'Make it a tower!', [SC.x - 2.6, 2.4, SC.z + 1.2], 1.2); scBubble.visible = false; scBubble.material.depthTest = false;
  const scCrowd = kit.crowd(scene, 8, [SC.x - 8, SC.z - 4, SC.x + 8, SC.z + 4], 0, 13).filter(p => p.position.distanceTo(SC) > 3);

  // ---------------- the tower ----------------
  const FH = 3.5, NL = 54, TOP = NL * FH;                         // 54 levels * 3.5 m = 189 m
  const PLAN = [[-11, -11], [9, -11], [18, 0], [9, 11], [-11, 11]];
  const rotY = f => -(f / (NL - 1)) * Math.PI / 2;                 // clockwise, 90° at the top
  const slabGeo = plateGeo(PLAN, 0.9), glassGeo = plateGeo(PLAN, 2.6, 0.965), gapGeo = plateGeo(PLAN, 3.5, 0.82);
  const slabMat = kit.mat(0xf4f2ec, { unique: true, roughness: 0.6 });
  const gapMat = kit.mat(0x6f767d, { unique: true });
  const tower = new THREE.Group(); scene.add(tower);
  const segs = [], levels = [], glassMats = [];
  for (let k = 0; k < 9; k++) { const g = new THREE.Group(); tower.add(g); segs.push(g); }
  for (let f = 0; f < NL; f++) {
    const k = Math.floor(f / 6), g = new THREE.Group(); g.position.y = (f - 6 * k) * FH; segs[k].add(g);
    if (f % 6 === 5 && f !== NL - 1) { const m = new THREE.Mesh(gapGeo, gapMat); m.castShadow = m.receiveShadow = true; g.add(m); }
    else {
      const gm = kit.mat(0x7fa6c4, { unique: true, roughness: 0.25, metalness: 0.2, emissive: 0xffc96b, emissiveIntensity: 0 }); glassMats.push(gm);
      const s = new THREE.Mesh(slabGeo, slabMat), gl = new THREE.Mesh(glassGeo, gm); gl.position.y = 0.9;
      s.castShadow = s.receiveShadow = gl.castShadow = gl.receiveShadow = true; g.add(s, gl); g.userData.glass = gm;
    }
    levels.push(g);
  }
  // roof cap
  const roof = new THREE.Mesh(plateGeo(PLAN, 1.2, 0.9), slabMat); roof.position.y = FH; levels[NL - 1].add(roof);

  // concrete core
  const coreGeo = new THREE.CylinderGeometry(6.6, 6.6, TOP + 15, 28); coreGeo.translate(0, (TOP + 15) / 2 - 15, 0);
  const core = new THREE.Mesh(coreGeo, kit.mat(0xb9b4aa, { unique: true, emissive: 0xff8844, emissiveIntensity: 0 })); core.castShadow = true; tower.add(core);
  const lblCore = kit.label(scene, 'CONCRETE CORE', [0, 0, 0], 9); lblCore.visible = false;

  // wrong straight columns (x-ray beat)
  const colMat = kit.mat(P.cable, { unique: true, emissive: P.cable, emissiveIntensity: 0.4 });
  const cols = [[-11, -11], [9, -11], [9, 11], [-11, 11], [18, 0]].map(([x, z]) => kit.rod(tower, [x, 0, z], [x, TOP, z], 0.7, 0, { material: colMat }));
  const warns = [[11, 95, -14], [-14, 120, 11], [16, 175, 7]].map(p => { const w = kit.label(scene, '!', p, 12, { color: '#ff4a2e', stroke: '#ffffff' }); w.visible = false; return w; });

  // steel exoskeleton ("the spine") along the tip, twisting with the tower
  const spineMat = kit.mat(0xd9dee3, { unique: true, metalness: 0.4, roughness: 0.4, emissive: 0x88ccff, emissiveIntensity: 0 });
  const spine = [];
  const sp = (f, r) => { const [x, z] = rotXZ(r, 0, rotY(f)); return [x, f * FH + 1.8, z]; };
  for (let f = 0; f < NL - 1; f++) {
    spine.push({ f, m: kit.rod(tower, sp(f, 18.6), sp(f + 1, 18.6), 0.55, 0, { material: spineMat }) });
    spine.push({ f, m: kit.rod(tower, sp(f, 25), sp(f + 1, 25), 0.75, 0, { material: spineMat }) });
    if (f % 2 === 0) { spine.push({ f, m: kit.rod(tower, sp(f, 18.6), sp(f, 25), 0.4, 0, { material: spineMat }) }); spine.push({ f, m: kit.rod(tower, sp(f, 18.6), sp(f + 2 > NL - 1 ? NL - 1 : f + 2, 25), 0.35, 0, { material: spineMat }) }); }
  }
  spine.forEach(s => (s.m.visible = false));
  const lblSpine = kit.label(scene, 'STEEL SPINE', [0, 0, 0], 8); lblSpine.visible = false;
  const pins = [];
  for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4 + 0.4; pins.push(kit.rod(scene, [Math.cos(a) * 30, 0, Math.sin(a) * 30], [Math.cos(a) * 30, 22, Math.sin(a) * 30], 0.9, 0x5c6268)); }
  pins.forEach(p => (p.visible = false));

  // boring identical towers (S3)
  const boring = [];
  for (let n = 0; n < 6; n++) {
    const a = -1.3 + n * 0.55, r = 95 + (n % 2) * 35, g = new THREE.Group(); g.position.set(Math.sin(a) * r, 0, Math.cos(a) * r * 0.9 + 10); scene.add(g);
    kit.box(g, [24, 150, 24], 0xc8ced4, [0, 0, 0]);
    for (let y = 6; y < 150; y += 7) kit.box(g, [24.3, 2.2, 24.3], 0x8aa3b8, [0, y, 0]);
    boring.push(g); g.visible = false;
  }
  const yawn = kit.bubble(scene, 'Yawn…', [-30, 120, -10], 12); yawn.visible = false;

  // wind streaks
  const rS = rng(31), streaks = [];
  for (let n = 0; n < 60; n++) { const m = kit.box(scene, [26, 0.35, 0.35], 0xffffff, [0, 0, 0], { unique: true, transparent: true, opacity: 0.85 }); m.castShadow = false; streaks.push({ m, y: 10 + rS() * 190, z: -60 + rS() * 110, x0: rS() * 500, v: 90 + rS() * 60 }); }
  const lblWind = kit.label(scene, 'WIND', [-60, 150, -40], 12); lblWind.visible = false;

  // labels
  const dim190 = kit.rod(scene, [34, 0, -20], [34, TOP, -20], 0.5, 0xffffff); dim190.visible = false;
  const lbl190 = kit.label(scene, '190 m', [44, TOP * 0.55, -20], 16); lbl190.visible = false;
  const lbl90 = kit.label(scene, '90°', [0, TOP + 22, 0], 22); lbl90.visible = false;
  const lbl3ft = kit.label(scene, '3 FT SWAY', [-20, TOP + 8, -20], 11, { color: '#ffd84a', depthTest: false }); lbl3ft.visible = false;
  const lbl1ft = kit.label(scene, 'UNDER 1 FT', [0, TOP + 14, 0], 9, { color: '#9dff8a', depthTest: false }); lbl1ft.visible = false;
  const dim15 = kit.rod(scene, [16.5, -15, 16.5], [16.5, 0, 16.5], 0.25, 0xffffff); dim15.visible = false;
  const lbl15 = kit.label(scene, '15 m DEEP', [24, -4, 24], 4.5, { depthTest: false }); lbl15.visible = false;
  const lblLime = kit.label(scene, 'LIMESTONE', [22, -18, 30], 4, { depthTest: false }); lblLime.visible = false;
  const lbl54 = kit.label(scene, '54 FLOORS', [0, 0, 0], 10, { depthTest: false }); lbl54.visible = false;
  const lbl147 = kit.label(scene, '147 HOMES', [0, 0, 0], 10, { depthTest: false }); lbl147.visible = false;
  const lblFirst = kit.label(scene, "WORLD'S FIRST", [0, TOP + 28, 0], 18, { depthTest: false }); lblFirst.visible = false;
  const lblTwist = kit.label(scene, 'TWISTING SKYSCRAPER', [0, TOP + 12, 0], 11, { depthTest: false }); lblTwist.visible = false;
  const title = kit.label(scene, 'TURNING TORSO', [0, TOP + 30, 0], 20, { depthTest: false }); title.visible = false;
  const sub = kit.label(scene, 'Malmö · 2005', [0, TOP + 15, 0], 10, { depthTest: false }); sub.visible = false;
  const arrows = [];
  for (let n = 0; n < 8; n++) { const c = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 10), kit.mat(0xff5a3c)); c.rotation.x = Math.PI; scene.add(c); arrows.push(c); c.visible = false; }

  // Gus
  const gus = kit.pigeon(scene, 1.8); gus.visible = false;
  const stars = []; for (let n = 0; n < 3; n++) { const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), kit.mat(0xffd84a, { emissive: 0xffb400, emissiveIntensity: 0.6 })); scene.add(s); stars.push(s); s.visible = false; }
  const whoa = kit.bubble(scene, 'Whoa…', [0, 0, 0], 2.4); whoa.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.2); next.visible = false;
  // Gus path up the twisting facade (local face point rotated with the floor it passes)
  const faceAt = (fy, off) => { const [x, z] = rotXZ(-1, 11 + off, rotY(fy)); return [x, fy * FH + 1.5, z]; };
  const roofP = () => { const [x, z] = rotXZ(-1, 4, rotY(NL - 1)); return new THREE.Vector3(x, TOP + 1.2, z); };
  const gusPath = u => { const fy = lerp(3, NL - 2, u); const p = faceAt(fy, 3.2); return new THREE.Vector3(...p); };
  const gusCam = u => { const fy = lerp(3, NL - 2, u); const [x, z] = rotXZ(9, 11 + 24, rotY(fy)); return [x, fy * FH + 6, z]; };

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const t54 = at(/^54/) ?? T0(17) + 1, t147 = at(/^147/) ?? T0(17) + 2.5;

  // Gus timing (S18)
  const gU = t => prog(t, T0(18) + 0.1, D(18) * 0.62, ease.inOut);
  const tLand = T0(18) + 0.1 + D(18) * 0.62;

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(20) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // ambient props
    boats.forEach(b => { const x = -300 + (((b.x0 + b.v * t) % 600) + 600) % 600; b.g.position.set(x, Math.sin(t * 2 + b.x0) * 0.2, b.z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; });
    const windy = t >= T0(9) && t < T0(12) ? 1 : 0;
    caps.forEach(c => { const x = -350 + (((c.x0 + t * (4 + windy * 14)) % 700) + 700) % 700; c.m.position.set(x, -0.75 + Math.sin(t * 3 + c.ph) * 0.12, c.z); c.m.scale.x = 0.6 + 0.6 * Math.abs(Math.sin(t * 1.5 + c.ph)); });
    walkers.forEach(w => { const x = -200 + (((w.x0 + w.v * t) % 400) + 400) % 400; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    const cutOn = t >= T0(14) + D(14) * 0.6 && t < T0(16);
    plazaPeople.forEach(pp => { const a = pp.a + pp.v * t; const x = Math.cos(a) * pp.r, z = Math.sin(a) * pp.r; pp.p.position.set(x, Math.abs(Math.sin(t * 8 + pp.a)) * 0.1, z); pp.p.visible = !(cutOn && x > 0 && z > 0); });
    trees.forEach((tr, n) => (tr.rotation.z = windy * Math.sin(t * 6 + n) * 0.12));

    // S0 sculpture twists, client asks
    const scTw = 0.35 + 0.65 * prog(t, 0.2, 3.5, ease.inOut);
    scCubes.forEach((c, n) => (c.rotation.y = -scTw * n * (Math.PI / 2) / 6 + Math.sin(t * 1.5) * 0.04 * n));
    vis(scBubble, t, 1.6, T0(1)); if (scBubble.visible) pop(scBubble, t, 1.6);
    scCrowd.forEach((p, n) => (p.rotation.y = t + n));

    // tower: drop (S1), hover (S4), twist (S5), sway (S10, S13)
    const towerOn = t >= T0(1);
    tower.visible = towerOn;
    const hov = prog(t, T0(4), 0.5) * (1 - prog(t, T0(5) + D(5) * 0.6, 0.8));
    segs.forEach((g, k) => {
      const td = T0(1) + 0.3 + k * 0.5, dk = prog(t, td, 0.45, ease.in);
      g.visible = t >= td;
      g.position.y = 6 * k * FH + hov * k * 6 + 60 * (1 - dk);
    });
    const tw = prog(t, T0(5) + 0.2, D(5) * 0.85, ease.inOut);
    const x7 = t >= T0(7) && t < T0(8) ? 1 - 0.85 * prog(t, T0(7), 0.5) : 1;
    levels.forEach((g, f) => {
      g.rotation.y = rotY(f) * tw;
      let s = x7;
      if (t >= T0(8) && t < T0(9)) s = 0.15 + 0.85 * prog(t, T0(8) + 0.1 + (f / NL) * D(8) * 0.7, 0.35, ease.back);
      g.scale.set(s, 1, s);
      const gm = g.userData.glass;
      if (gm) { const lt = T0(17) + 0.3 + (f / NL) * 2.6; gm.emissiveIntensity = t >= lt && t < T0(18) ? 0.4 * (1 - prog(t, lt, 0.9)) : 0; }
    });
    let amp = 0;
    if (t >= T0(10) && t < T0(12) + 1.5) amp = 0.028 * prog(t, T0(10), 0.6) * (1 - prog(t, T0(12) + 0.3, 1.2));
    if (t >= T0(13) && t < T0(14)) amp = 0.004;
    tower.rotation.z = amp * Math.sin((t - T0(10)) * 3.4);

    // S6-S8 x-ray: columns -> core -> floors
    const xr = prog(t, T0(6), 0.4) * (1 - prog(t, T0(9) - 0.4, 0.4));
    const xray = xr > 0.01;
    slabMat.transparent = xray; slabMat.opacity = 1 - 0.65 * xr; slabMat.depthWrite = xr < 0.5;
    glassMats.forEach(m => { m.transparent = xray; m.opacity = 1 - 0.8 * xr; m.depthWrite = xr < 0.5; });
    gapMat.transparent = xray; gapMat.opacity = 1 - 0.7 * xr;
    const colK = prog(t, T0(6) + 0.2, 1.2, ease.out);
    cols.forEach(c => kit.growRod(c, t >= T0(6) && t < T0(7) ? colK : 0));
    warns.forEach((w, n) => { vis(w, t, T0(6) + 1.4 + n * 0.5, T0(7)); if (w.visible) pop(w, t, T0(6) + 1.4 + n * 0.5); });
    const coreK = t < T0(7) ? 0 : prog(t, T0(7) + 0.2, D(7) * 0.8, ease.out);
    core.visible = t >= T0(7); core.scale.y = Math.max(0.01, coreK);
    core.material.emissiveIntensity = t >= T0(7) && t < T0(9) ? 0.08 : 0;
    lblCore.position.set(0, Math.max(20, coreK * (TOP + 15) - 15) + 10, 0);
    vis(lblCore, t, T0(7) + 0.6, T0(8) + 0.8); if (lblCore.visible) pop(lblCore, t, T0(7) + 0.6);

    // S9-S10 wind + sway
    streaks.forEach(s => { const x = -250 + (((s.x0 + s.v * t) % 500) + 500) % 500; s.m.position.set(x, s.y + Math.sin(t * 2 + s.x0) * 2, s.z); s.m.visible = !!windy && t < T0(11); });
    vis(lblWind, t, T0(9) + 0.4, T0(10)); if (lblWind.visible) pop(lblWind, t, T0(9) + 0.4);
    lbl3ft.position.x = -20 + Math.sin(tower.rotation.z) * -TOP;
    vis(lbl3ft, t, T0(10) + 1.4, T0(11)); if (lbl3ft.visible) pop(lbl3ft, t, T0(10) + 1.4);

    // S12 spine + pins
    spine.forEach(s => kit.growRod(s.m, t < T0(12) ? 0 : prog(t, T0(12) + 0.3 + (s.f / NL) * D(12) * 0.6, 0.35)));
    spineMat.emissiveIntensity = t >= T0(12) && t < T0(14) ? 0.35 * (1 - prog(t, T0(13) + 1, 1)) : 0;
    pins.forEach((p, n) => { const ta = T0(12) + 0.2 + n * 0.22, k = prog(t, ta, 0.3, ease.in); p.visible = t >= ta && t < T0(14); const a = n * Math.PI / 4 + 0.4; p.position.set(Math.cos(a) * 30, lerp(35, -18, k), Math.sin(a) * 30); });
    const sTop = sp(NL - 1, 25); lblSpine.position.set(sTop[0] * 1.3, TOP * 0.72, sTop[2] * 1.3 + 6);
    vis(lblSpine, t, T0(12) + 1.6, T0(13)); if (lblSpine.visible) pop(lblSpine, t, T0(12) + 1.6);
    vis(lbl1ft, t, T0(13) + 0.9, T0(14)); if (lbl1ft.visible) pop(lbl1ft, t, T0(13) + 0.9);

    // S3 boring towers
    boring.forEach((g, n) => { const ta = T0(3) + 0.1 + n * 0.15; g.visible = t >= ta && t < T0(4) + 0.5; g.scale.y = Math.max(0.01, prog(t, ta, 0.6, ease.out) * (1 - prog(t, T0(4), 0.5))); });
    vis(yawn, t, T0(3) + 1.0, T0(4)); if (yawn.visible) pop(yawn, t, T0(3) + 1.0);

    // S1 height
    kit.growRod(dim190, t >= T0(1) + 2 && t < T0(2) ? prog(t, T0(1) + 2, 2.5) : 0);
    vis(lbl190, t, T0(1) + 3.6, T0(2)); if (lbl190.visible) pop(lbl190, t, T0(1) + 3.6);
    vis(lbl90, t, T0(5) + D(5) * 0.7, T0(6)); if (lbl90.visible) pop(lbl90, t, T0(5) + D(5) * 0.7);

    // S14-S15 load arrows + cut-away foundation
    arrows.forEach((c, n) => { const a = n * Math.PI / 4; const y = TOP - (((t - T0(14)) * 70 + n * 23) % TOP); c.position.set(Math.cos(a) * 30, y, Math.sin(a) * 30); c.visible = t >= T0(14) && t < T0(15) + 0.8; });
    CUT.forEach(q => (q.visible = !cutOn));
    fdn.visible = fdnSlab.visible = cutOn;
    kit.growRod(dim15, cutOn ? prog(t, T0(15) + 0.4, 1.2) : 0);
    vis(lbl15, t, at(/^15/, T0(15)) ?? T0(15) + 2, T0(16)); if (lbl15.visible) pop(lbl15, t, at(/^15/, T0(15)) ?? T0(15) + 2);
    vis(lblLime, t, T0(15) + 3.3, T0(16)); if (lblLime.visible) pop(lblLime, t, T0(15) + 3.3);

    // S17 floors + homes
    lbl54.position.set(-14, 128, -14); lbl147.position.set(-14, 84, -14);
    vis(lbl54, t, t54, T0(18)); if (lbl54.visible) pop(lbl54, t, t54);
    vis(lbl147, t, t147, T0(18)); if (lbl147.visible) pop(lbl147, t, t147);

    // S18 Gus up the twist; S20+ Gus on the roof
    let gOn = false; const rp = roofP();
    if (t >= T0(18) && t < T0(19)) {
      gOn = true;
      if (t < tLand) { const u = gU(t), p = gusPath(u); gus.position.copy(p); gus.rotation.set(0, rotY(lerp(3, NL - 2, u)) + Math.PI, 0.5); gus.userData.flap(t, true); }
      else { const k = prog(t, tLand, 0.5, ease.out); const p0 = gusPath(1); gus.position.copy(p0.clone().lerp(rp, k)); gus.rotation.set(0, rotY(NL - 1) - Math.PI / 2 + Math.sin(t * 9) * 0.35 * k, 0); gus.userData.flap(t, k < 0.98); }
    } else if (t >= T0(20) + 0.4) {
      gOn = true; const k = prog(t, T0(20) + 0.4, 1.4, ease.out);
      gus.position.set(rp.x + lerp(-40, 0, k), rp.y + lerp(25, 0, k), rp.z + lerp(-30, 0, k)); gus.rotation.set(0, rotY(NL - 1) - Math.PI / 2 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    const dizzy = t >= tLand + 0.3 && t < T0(19);
    stars.forEach((s, n) => { s.visible = dizzy; const a = t * 6 + n * 2.09; s.position.set(rp.x + Math.cos(a) * 1.1, rp.y + 3.2, rp.z + Math.sin(a) * 1.1); s.rotation.y = t * 4; });
    whoa.position.set(rp.x + 1, rp.y + 3.8, rp.z); vis(whoa, t, tLand + 0.4, T0(19)); if (whoa.visible) pop(whoa, t, tLand + 0.4);
    next.position.set(rp.x + 1, rp.y + 3.4, rp.z); vis(next, t, T0(21) + 0.5, 1e9); if (next.visible) pop(next, t, T0(21) + 0.5);

    // S19 world first, S20 title
    vis(lblFirst, t, T0(19) + 0.5, T0(20)); if (lblFirst.visible) pop(lblFirst, t, T0(19) + 0.5);
    const t2005 = at(/^2005/) ?? T0(19) + 2;
    vis(lblTwist, t, t2005, T0(20)); if (lblTwist.visible) pop(lblTwist, t, t2005);
    vis(title, t, T0(20) + 0.6, T0(21)); if (title.visible) pop(title, t, T0(20) + 0.6);
    vis(sub, t, T0(20) + 1.1, T0(21)); if (sub.visible) pop(sub, t, T0(20) + 1.1);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const rp = roofP();
  const rpCam = rotXZ(-1 + 9, 4 + 13, rotY(NL - 1));
  // front height of the "growth" for S7-S8 follow
  const growH = t => (t < T0(8) ? (TOP + 15) * prog(t, T0(7) + 0.2, D(7) * 0.8, ease.out) - 15 : TOP * prog(t, T0(8) + 0.1, D(8) * 0.7 + 0.35, ease.linear));
  dir.add({ t0: 0, orbit: { center: [SC.x, 0, SC.z], radius: 5.8, radius2: 10, height: 2.0, height2: 5, a0: -1.0, a1: 1.6, lookY: 3.6 }, ease: ease.linear, push: 0, drift: 0 })
    .add({ t0: T0(1), from: { pos: [75, 22, -105], look: [0, 30, 0] }, to: { pos: [140, 95, -190], look: [0, 92, 0] }, drift: 0.2 })
    .add({ t0: T0(2), from: { pos: [62, 150, -70], look: [0, 150, 0] }, to: { pos: [42, 158, -48], look: [0, 156, 0] }, push: 0.05 })
    .add({ t0: T0(3), from: { pos: [-190, 70, -150], look: [0, 70, 20] }, to: { pos: [-150, 100, -195], look: [0, 85, 20] } })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 160, radius2: 125, height: 70, height2: 150, a0: 2.4, a1: 3.8, lookY: 110 }, push: 0 })
    .add({ t0: T0(6), from: { pos: [75, 60, -80], look: [0, 85, 0] }, to: { pos: [55, 115, -58], look: [0, 120, 0] } })
    .follow(T0(7), (t, u) => { const h = Math.max(15, growH(t)), a = 2.9 + u * 1.3; return { pos: [Math.sin(a) * 72, h + 18, Math.cos(a) * 72], look: [0, h - 8, 0] }; })
    .add({ t0: T0(9), from: { pos: [-125, 18, -135], look: [0, 80, 0] }, to: { pos: [-85, 150, -105], look: [0, 178, 0] }, drift: 0.25 })
    .add({ t0: T0(11), from: { pos: [52, 5, -38], look: [18, 10, 0] }, to: { pos: [100, 80, 40], look: [14, 95, 8] }, drift: 0.2 })
    .add({ t0: T0(13), orbit: { center: [0, 0, 6], radius: 52, radius2: 36, height: 200, height2: 186, a0: -0.5, a1: 0.9, lookY: 178 }, push: 0 })
    .follow(T0(14), (t, u) => {
      const dv = prog(t, T0(14), D(14) + 0.5, ease.inOut), sl = prog(t, T0(14) + D(14) + 0.5, D(15), ease.linear);
      const a = 0.78 + 0.25 * sl;
      const p0 = [80, 150, 70], p1 = [Math.sin(a) * 58, 24 - 4 * sl, Math.cos(a) * 58];
      const l0 = [0, 70, 0], l1 = [8, -6, 8];
      return { pos: p0.map((v, i) => lerp(v, p1[i], dv) * (1 - 0.15 * sl * (i !== 1))), look: l0.map((v, i) => lerp(v, l1[i], dv)) };
    })
    .follow(T0(16), (t, u) => { const fy = lerp(12, 30, u); const [x, z] = rotXZ(-6, 11 + 13, rotY(fy)); const [lx, lz] = rotXZ(-1, 11, rotY(fy + 8)); return { pos: [x, fy * FH, z], look: [lx, (fy + 8) * FH, lz] }; })
    .add({ t0: T0(17), orbit: { center: [0, 0, 0], radius: 120, radius2: 95, height: 70, height2: 135, a0: 3.4, a1: 4.4, lookY: 105 }, push: 0 })
    .follow(T0(18), (t, u) => {
      if (t < tLand) { const g = gusPath(gU(t)); return { pos: gusCam(gU(t)), look: [g.x, g.y, g.z] }; }
      const k = prog(t, tLand, 0.8, ease.out), c0 = gusCam(1);
      return { pos: [lerp(c0[0], rp.x + rpCam[0], k), lerp(c0[1], rp.y + 7, k), lerp(c0[2], rp.z + rpCam[1], k)], look: [rp.x, rp.y + 1.2, rp.z] };
    })
    .follow(T0(19), (t, u) => { const k = ease.inOut(u), a = 3.9 - 2.2 * u, r = lerp(55, 110, k), y = lerp(25, 175, k); return { pos: [Math.sin(a) * r, y, Math.cos(a) * r], look: [0, lerp(60, TOP + 5, k), 0] }; })
    .add({ t0: T0(20), from: { pos: [-115, 20, -150], look: [0, 100, 0] }, to: { pos: [-75, 175, -95], look: [0, 192, 0] }, ease: ease.inOut, push: 0, drift: 0.3 })
    .add({ t0: T0(21), orbit: { center: [rp.x, rp.y, rp.z], radius: 13, radius2: 7.5, height: 9, height2: 4.5, a0: Math.atan2(rpCam[0], rpCam[1]) - 0.9, a1: Math.atan2(rpCam[0], rpCam[1]) + 0.9, lookY: 1.6 }, ease: ease.linear, push: 0, drift: 0 });

  // visibility check for the Gus follow cam (tower at full twist)
  levels.forEach((g, f) => (g.rotation.y = rotY(f))); segs.forEach((g, k) => (g.position.y = 6 * k * FH)); scene.updateMatrixWorld(true);
  const occ = []; tower.traverse(x => x.isMesh && x !== core && occ.push(x));
  let blocked = 0; for (let u = 0; u <= 1; u += 0.1) { const g = gusPath(u); if (!kit.isClear(occ, gusCam(u), [g.x, g.y, g.z], 1)) blocked++; }
  if (!kit.isClear(occ, [rp.x + rpCam[0], rp.y + 7, rp.z + rpCam[1]], [rp.x, rp.y + 1, rp.z], 1)) blocked++;
  console.error(`torso: gus cam blocked samples = ${blocked}`);

  // punch-zooms on punchlines and numbers
  dir.punch([T0(2), T0(4), T0(11), T0(16), at(/^190/), at(/^90/), at(/^15/, T0(15)), t54, t147, at(/^2005/), T0(18) + D(18) * 0.75, T0(20) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let k = 0; k < 9; k++) sfx.push({ t: T0(1) + 0.3 + k * 0.5 + 0.45, type: 'thud' });
  [1.6, T0(1) + 3.6, T0(3) + 1.0, T0(5) + D(5) * 0.7, T0(7) + 0.6, T0(10) + 1.4, T0(12) + 1.6, t54, t147, tLand + 0.4, T0(19) + 0.5, T0(20) + 0.6].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 8; n++) sfx.push({ t: T0(12) + 0.5 + n * 0.22, type: 'thud' });
  sfx.push({ t: T0(6) + 1.4, type: 'ding' }, { t: T0(13) + 0.9, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
