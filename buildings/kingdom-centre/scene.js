// Kingdom Centre — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { withFollow, palm } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const setT = (m, v) => { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } };
  const show = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };

  // ---------------- tower profile (metres) ----------------
  const TOP = 302, NF = 99, FH = TOP / NF, A = 44, B0 = 22, YA = 175, YLIM = 150, YB = 286;
  const xo = y => (y < 150 ? A : A - (A - 33) * Math.pow((y - 150) / 152, 2));      // outer half-width (long axis)
  const bz = y => B0 * xo(y) / A;                                                   // half-depth
  const xi = y => (y < YA ? 0 : 33 * Math.sqrt(Math.min(1, (y - YA) / (TOP - YA))));  // arch half-width
  const XB = xi(YB + 2);                                                            // bridge half-span
  const SHAFT = 33;

  // ---------------- world: Olaya, Riyadh ----------------
  const SAND = 0xe6d3b0;
  kit.plane(scene, [4000, 4000], SAND, [0, 0, 0]);
  kit.city(scene, [-700, -700, -110, 700], { seed: 21, minH: 8, maxH: 45, cell: 34, fill: 0.75 });
  kit.city(scene, [150, -700, 700, 700], { seed: 22, minH: 8, maxH: 50, cell: 34, fill: 0.75 });
  kit.city(scene, [-110, -700, 150, -130], { seed: 23, minH: 8, maxH: 35, cell: 34, fill: 0.7 });
  kit.city(scene, [-110, 150, 150, 700], { seed: 24, minH: 8, maxH: 35, cell: 34, fill: 0.7 });
  // mall podium on both ends
  for (const s of [-1, 1]) { kit.box(scene, [70, 16, 48], 0xd9c9a8, [s * 82, 0, 0]); kit.box(scene, [72, 1.2, 50], 0xf1ebe0, [s * 82, 16, 0]); kit.box(scene, [60, 5, 0.4], 0x6e8fa8, [s * 82, 3, 24.2]); }
  kit.box(scene, [240, 0.15, 60], 0xcfc6b5, [0, 0, 48]);            // forecourt
  // King Fahd Road
  kit.box(scene, [2000, 0.12, 26], 0x5d6168, [0, 0, 100]);
  for (let x = -1000; x < 1000; x += 12) kit.box(scene, [5, 0.14, 0.5], 0xffffff, [x, 0, 100]);
  const cars = [];
  for (let n = 0; n < 40; n++) { const d = n % 2 ? 1 : -1; cars.push({ g: kit.car(scene, [0, 0, 0], P.cars[n % 7], d > 0 ? 0 : Math.PI), x0: n * 37, v: d * (16 + (n % 4) * 3), z: 100 + d * (3 + (n % 3) * 3) }); }
  const palms = [];
  for (let n = 0; n < 60; n++) { const x = -360 + n * 12; if (Math.abs(x) > 20) palms.push(palm(kit, scene, [x, 0, 85], 1.4, n)); }
  for (let n = 0; n < 40; n++) palms.push(palm(kit, scene, [-360 + n * 18, 0, 116], 1.3, n + 70));
  const walkers = [];
  for (let n = 0; n < 50; n++) walkers.push({ p: kit.person(scene, [0, 0, 0]), x0: n * 9.7, z: 34 + (n % 7) * 3, v: (n % 2 ? 1 : -1) * (1.2 + (n % 3) * 0.3) });
  const client = kit.person(scene, [0, 0, 74], 1.1);
  const cBub = kit.bubble(scene, 'Make it a landmark!', [0, 2.5, 74], 1.3); cBub.visible = false;
  const clientCrowd = kit.crowd(scene, 12, [-8, 66, 8, 72], 0, 5);
  // clouds
  const clouds = [], rC = rng(9);
  for (let n = 0; n < 9; n++) {
    const g = new THREE.Group(); scene.add(g);
    for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(10 + rC() * 8, 12, 8), kit.mat(0xffffff, { roughness: 1 })); m.position.set((k - 2) * 13, rC() * 5, rC() * 8); m.scale.y = 0.6; g.add(m); }
    clouds.push({ g, x0: n * 140, y: 230 + rC() * 80, z: -240 - rC() * 160 });
  }

  // ---------------- the tower ----------------
  const shapeGeo = (pts, h) => {
    const sh = new THREE.Shape(); pts.forEach(([x, z], n) => (n ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return g;
  };
  const arc = (a, b, th0, th1, n) => { const p = []; for (let k = 0; k <= n; k++) { const th = lerp(th0, th1, k / n); p.push([a * Math.cos(th), b * Math.sin(th)]); } return p; };
  const slabMat = kit.mat(0xeef0f2, { unique: true, roughness: 0.5, metalness: 0.3 });
  const glassLo = kit.mat(0x6f93b4, { unique: true, roughness: 0.15, metalness: 0.5, emissive: 0xffc46b, emissiveIntensity: 0 });
  const glassHi = kit.mat(0x6f93b4, { unique: true, roughness: 0.15, metalness: 0.5, emissive: 0xff3322, emissiveIntensity: 0 });
  const tower = new THREE.Group(); scene.add(tower);
  const floors = [];
  const addPiece = (g, pts, gm) => {
    const s = new THREE.Mesh(shapeGeo(pts, FH * 0.22), slabMat), gl = new THREE.Mesh(shapeGeo(pts.map(([x, z]) => [x * 0.985, z * 0.97]), FH * 0.78), gm);
    gl.position.y = FH * 0.22; s.castShadow = gl.castShadow = s.receiveShadow = gl.receiveShadow = true; g.add(s, gl);
  };
  for (let f = 0; f < NF; f++) {
    const y = f * FH, ym = y + FH / 2, a = xo(ym), b = bz(ym), c = xi(ym);
    const g = new THREE.Group(); g.position.y = y; tower.add(g);
    const gm = y < YLIM ? glassLo : glassHi;
    const fl = { g, y, f, upper: c > 0.4 };
    if (!fl.upper) addPiece(g, arc(a, b, 0, Math.PI * 2, 40), gm);
    else {
      const tc = Math.acos(Math.min(0.995, c / a));
      const R = new THREE.Group(), L = new THREE.Group(), M = new THREE.Group(); g.add(R, L, M);
      addPiece(R, arc(a, b, -tc, tc, 12), gm);
      addPiece(L, arc(a, b, Math.PI - tc, Math.PI + tc, 12), gm);
      addPiece(M, [...arc(a, b, tc, Math.PI - tc, 16), ...arc(a, b, Math.PI + tc, Math.PI * 2 - tc, 16)], gm);
      Object.assign(fl, { M });
    }
    floors.push(fl);
  }
  // silver rims along the arch and the outer edges (they light up at night)
  const rimMat = kit.mat(0xdfe6ec, { unique: true, metalness: 0.7, roughness: 0.3, emissive: 0xffffff, emissiveIntensity: 0 });
  const rims = new THREE.Group(); scene.add(rims);
  const zAt = (x, y) => bz(y) * Math.sqrt(Math.max(0, 1 - (x / xo(y)) ** 2)) + 0.6;
  for (const sz of [-1, 1]) {
    const pts = [];
    for (let k = -30; k <= 30; k++) { const s = k / 30, y = YA + (TOP - YA) * s * s, x = Math.sign(s) * xi(y) * 0.999; pts.push(new THREE.Vector3(x, y, sz * zAt(x, y))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.9, 8), rimMat); rims.add(m);
  }
  for (const sx of [-1, 1]) {
    const pts = []; for (let k = 0; k <= 30; k++) { const y = TOP * k / 30; pts.push(new THREE.Vector3(sx * (xo(y) + 0.5), y, 0)); }
    rims.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.9, 8), rimMat));
  }

  // height limit plane (S3)
  const limit = kit.box(scene, [150, 0.6, 90], 0xff3b2e, [0, 0, 0], { unique: true, transparent: true, opacity: 0.45, center: true }); limit.visible = false;
  const lblLimit = kit.label(scene, 'HEIGHT LIMIT', [70, YLIM + 12, 40], 12, { color: '#ff5a48', stroke: '#ffffff' }); lblLimit.visible = false;
  const lblNo = kit.label(scene, 'NO OFFICES UP HERE', [0, TOP + 30, 0], 14); lblNo.visible = false;
  const lbl302 = kit.label(scene, '302 m', [A + 34, TOP * 0.55, 10], 22); lbl302.visible = false;
  const dim302 = kit.rod(scene, [A + 14, 0, 10], [A + 14, TOP, 10], 0.9, 0xffffff); dim302.visible = false;
  // empty floors + coins (S4)
  const lblEmpty = kit.label(scene, 'EMPTY', [12, 226, 30], 10, { color: '#ffd84a' }); lblEmpty.visible = false;
  const coins = [], rK = rng(5);
  for (let n = 0; n < 40; n++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.35, 14), kit.mat(0xffcc33, { metalness: 0.7, roughness: 0.3 })); m.rotation.x = Math.PI / 2; scene.add(m); coins.push({ m, x: -30 + rK() * 60, z: 22 + rK() * 10, y0: 160 + rK() * 100, ph: rK() * 6, d: rK() }); m.visible = false; }
  // wind streaks (S8)
  const streaks = [], rS = rng(6);
  for (let n = 0; n < 16; n++) { const m = kit.rod(scene, [0, 0, 0], [0, 0, 14], 0.25, 0xffffff, { unique: true }); streaks.push({ m, x: -22 + rS() * 44, y: 245 + rS() * 50, ph: rS() * 100 }); m.visible = false; }
  const lblQ = kit.label(scene, '?', [0, 262, 0], 26, { color: '#ffd84a' }); lblQ.visible = false;

  // sky bridge (anchored at the right horn, built towards -x)
  const bridge = new THREE.Group(); bridge.position.set(XB + 1, YB, 0); scene.add(bridge);
  const BL = 2 * XB + 2;
  const bInner = new THREE.Group(); bInner.position.x = -BL / 2; bridge.add(bInner);
  kit.box(bInner, [BL, 0.8, 8], 0xe9ecef, [0, 0, 0]);
  kit.box(bInner, [BL, 0.6, 8], 0xe9ecef, [0, 4.2, 0]);
  const bGlass = kit.mat(0x9fd0ef, { unique: true, transparent: true, opacity: 0.35, roughness: 0.1 });
  for (const sz of [-1, 1]) { const m = new THREE.Mesh(new THREE.BoxGeometry(BL, 3.4, 0.2), bGlass); m.position.set(0, 2.5, sz * 3.9); bInner.add(m); }
  const sag = 7, chord = [];
  for (let k = 0; k <= 16; k++) { const x = -BL / 2 + BL * k / 16, u = x / (BL / 2); chord.push([x, -sag * (1 - u * u)]); }
  for (const sz of [-1, 1]) for (let k = 0; k < 16; k++) {
    kit.rod(bInner, [chord[k][0], chord[k][1], sz * 3.6], [chord[k + 1][0], chord[k + 1][1], sz * 3.6], 0.35, 0xcfd6dc);
    kit.rod(bInner, [chord[k][0], chord[k][1], sz * 3.6], [chord[k + 1][0], 0, sz * 3.6], 0.22, 0xcfd6dc);
  }
  const visitors = [];
  for (let n = 0; n < 14; n++) visitors.push(kit.person(bInner, [-BL / 2 + 6 + n * (BL - 12) / 13, 0.4, (n % 2 ? 1.6 : -1.4)], 1.2));
  visitors.forEach(v => (v.visible = false));
  bridge.visible = false;
  const lbl65 = kit.label(scene, '65 m', [0, YB + 20, 6], 12); lbl65.visible = false;
  const weight = new THREE.Group(); scene.add(weight);
  kit.box(weight, [14, 9, 9], 0x4b5258, [0, 0, 0], { metalness: 0.6 });
  kit.box(weight, [4, 2.4, 4], 0x4b5258, [0, 9, 0]);
  weight.visible = false;
  const lbl300 = kit.label(scene, '300 TONS', [0, YB + 30, 8], 10, { color: '#ffd84a' }); lbl300.visible = false;
  const lbl99 = kit.label(scene, '99TH FLOOR', [0, YB - 18, 8], 8); lbl99.visible = false;

  // endless stairs (S12)
  const STX = -62, STZ = 64, stairs = new THREE.Group(); stairs.position.set(STX, 0, STZ); scene.add(stairs);
  const stepPos = k => { const flight = Math.floor(k / 10), i = k % 10, dirn = flight % 2 ? -1 : 1; return [dirn * (i - 4.5) * 1.6, k * 0.9, flight % 2 ? -1.6 : 1.6]; };
  for (let k = 0; k < 120; k++) { const [x, y, z] = stepPos(k); kit.box(stairs, [1.6, 0.4, 3], 0xd8d2c6, [x, y, z]); }
  for (let fl = 0; fl < 12; fl++) kit.box(stairs, [4, 0.4, 6.4], 0xc9c2b4, [(fl % 2 ? -1 : 1) * 9.6, fl * 9 + 8.6, 0]);
  const climber = kit.person(stairs, [0, 0, 0], 1.2);
  const phew = kit.bubble(scene, 'Floor 2 of 99…', [0, 0, 0], 1.6); phew.visible = false;
  const lbl99f = kit.label(scene, '99 FLOORS?!', [STX, 40, STZ], 6, { color: '#ffd84a' }); lbl99f.visible = false;
  const sweat = [];
  for (let n = 0; n < 6; n++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 4), kit.mat(0x8fd8f5)); stairs.add(d); sweat.push(d); }
  stairs.visible = false;

  // lift (S13)
  const shaft = kit.rod(scene, [SHAFT, 0, 0], [SHAFT, YB + 2, 0], 1.6, 0x9aa3ab, { unique: true, emissive: 0x66ccff, emissiveIntensity: 0.5 }); shaft.visible = false;
  const cab = kit.box(scene, [4, 5, 4], 0xffc933, [0, 0, 0], { center: true, emissive: 0xffaa00, emissiveIntensity: 0.4 }); cab.visible = false;
  const speed = [];
  for (let n = 0; n < 10; n++) { const r = kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.18, 0xffffff, { unique: true }); speed.push(r); r.visible = false; }
  const lbl180 = kit.label(scene, '180 KM/H', [SHAFT + 30, 0, 10], 9, { color: '#ffd84a' }); lbl180.visible = false;

  // Gus
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const bravo = kit.bubble(scene, 'Bravo, Gus!', [0, YB + 9, 6], 3.4); bravo.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.4); next.visible = false;
  const title = kit.label(scene, 'KINGDOM CENTRE', [0, TOP + 80, 0], 30); title.visible = false;
  const sub = kit.label(scene, 'Riyadh · 2002', [0, TOP + 30, 0], 15); sub.visible = false;
  const lblRule = kit.label(scene, 'RULE → LANDMARK', [0, TOP + 70, 0], 42, { color: '#ffd84a' }); lblRule.visible = false;

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // Gus path (S15): from the front, through the arch under the bridge, loop up behind
  const tG0 = T0(15) + 0.1, tG1 = T0(16) - 0.1;
  const gusPos = t => {
    const u = prog(t, tG0, tG1 - tG0, ease.linear);
    const z = lerp(110, -90, u), y = YB - 10 + 8 * Math.sin(u * Math.PI * 1.2) + (u > 0.7 ? (u - 0.7) * 60 : 0);
    return new THREE.Vector3(Math.sin(u * 5) * 6, y, z);
  };

  const cK0 = T0(6) + 0.9, cDur = D(6) * 0.6;
  const nightCol = new THREE.Color('#141b36'), dayFog = scene.fog.color.clone();
  let savedBg = null;
  const hsl = new THREE.Color();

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
      setGolden(prog(t, T0(18) - 0.3, 1.6));
    }
    sun.target.position.set(0, 0, 0);

    // ambient
    cars.forEach(c => { const x = -500 + (((c.x0 + c.v * t) % 1000) + 1000) % 1000; c.g.position.set(x, 0, c.z); });
    walkers.forEach(w => { const x = -110 + (((w.x0 + w.v * t) % 220) + 220) % 220; w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.x0)) * 0.1, w.z); });
    palms.forEach((p, n) => (p.userData.crown.rotation.z = Math.sin(t * 1.3 + n) * 0.05));
    clientCrowd.forEach((p, n) => (p.position.y = Math.abs(Math.sin(t * 6 + n)) * 0.08));
    clouds.forEach(c => c.g.position.set(-650 + (((c.x0 + t * 22) % 1300) + 1300) % 1300, c.y, c.z));

    // S0 client
    client.rotation.y = Math.sin(t * 3) * 0.3;
    show(cBub, t, 0.6, T0(1));

    // tower build S1, hover S5, carve S6
    const hov = prog(t, T0(5), 0.4) * (1 - prog(t, T0(6) + 0.3, 0.6));
    tower.visible = t >= T0(1);
    floors.forEach(fl => {
      const td = T0(1) + 0.15 + fl.f * (D(1) * 0.7 / NF), dk = prog(t, td, 0.25, ease.in);
      fl.g.visible = t >= td;
      const hy = fl.y >= YLIM ? (fl.f - 49) * 0.45 * hov : 0;
      fl.g.position.y = fl.y + hy + 25 * (1 - dk);
      if (fl.M) {
        const tc = cK0 + cDur * (TOP - fl.y) / (TOP - YA), k = prog(t, tc, 0.7, ease.in);
        fl.M.visible = k < 1; fl.M.position.set(0, 20 * k, 90 * k); fl.M.scale.setScalar(Math.max(0.01, 1 - k));
      }
    });
    rims.visible = t >= cK0 + cDur;
    kit.growRod(dim302, t >= T0(1) + 1 && t < T0(2) ? prog(t, T0(1) + 1, 2.2) : 0);
    show(lbl302, t, at(/^302|hundred/, T0(1)) ?? T0(1) + 2.5, T0(2));

    // S3 limit, S4 empty
    const limOn = t >= T0(3) && t < T0(5);
    limit.visible = limOn; limit.position.y = lerp(TOP + 20, YLIM, prog(t, T0(3) + 0.2, 1.4, ease.out));
    show(lblLimit, t, T0(3) + 1.5, T0(5));
    show(lblNo, t, at(/^height/, T0(3)) ?? T0(3) + 2.5, T0(4));
    const red = t >= T0(3) + 1.6 && t < T0(4) ? 0.5 + 0.3 * Math.sin(t * 10) : 0;
    glassHi.emissive.setHex(0xff3322); glassHi.emissiveIntensity = red;
    if (t >= T0(4) && t < T0(5)) { glassHi.color.setHex(0x4a5560); } else glassHi.color.setHex(0x6f93b4);
    show(lblEmpty, t, T0(4) + 0.6, T0(5));
    coins.forEach(c => { const tt = t - T0(4) - 1 - c.d * 1.5; c.m.visible = tt > 0 && t < T0(5); if (c.m.visible) { c.m.position.set(c.x, c.y0 - 40 * tt * tt, c.z); c.m.rotation.z = t * 6 + c.ph; } });
    // occupied floors glow warm from S6 (offices + hotel)
    const occ = t >= T0(6) + 0.5 ? 0.25 * prog(t, T0(6) + 0.5, 1) : t >= T0(4) && t < T0(5) ? 0.3 : 0;

    // S8 gap
    streaks.forEach(s => { s.m.visible = t >= T0(8) + 0.3 && t < T0(9); if (s.m.visible) s.m.position.set(s.x, s.y, 120 - ((t * 120 + s.ph) % 240)); });
    show(lblQ, t, T0(8) + 1.2, T0(9));
    // S9 rims glint
    rimMat.emissive.setHex(0xffffff);
    let rimE = t >= T0(9) && t < T0(10) ? 0.5 + 0.5 * Math.sin((t - T0(9)) * 12) : 0;

    // S10 bridge slides in
    bridge.visible = t >= T0(10) + 0.3;
    bridge.scale.x = Math.max(0.01, prog(t, T0(10) + 0.3, D(10) * 0.55, ease.out));
    show(lbl65, t, at(/^65|sixty/, T0(10)) ?? T0(10) + 2.4, T0(11));
    // S11 weight drop + squash
    const tW = T0(11) + 0.3, kW = prog(t, tW, 0.6, ease.in);
    weight.visible = t >= tW && t < T0(12); weight.position.set(-4, lerp(YB + 60, YB + 4.8, kW), 0);
    bridge.scale.y = t >= tW + 0.6 && t < T0(12) ? 1 - 0.12 * Math.exp(-(t - tW - 0.6) * 4) * Math.cos((t - tW - 0.6) * 18) : 1;
    show(lbl300, t, at(/^300|hundred/, T0(11)) ?? T0(11) + 1, T0(12));
    show(lbl99, t, at(/ninety|^99/, T0(11)) ?? T0(11) + 2.6, T0(12));

    // S12 stairs
    stairs.visible = t >= T0(12) && t < T0(13);
    if (stairs.visible) {
      const k = (t - T0(12)) * 2.2, [x, y, z] = stepPos(Math.min(118, Math.floor(k)));
      climber.position.set(x, y + 0.4 + Math.abs(Math.sin(t * 9)) * 0.15, z); climber.rotation.y = Math.floor(k / 10) % 2 ? -Math.PI / 2 : Math.PI / 2;
      sweat.forEach((d, n) => { const q = ((t * 1.5 + n / 6) % 1); d.position.set(x + Math.cos(n * 2) * q, y + 2.6 - q * 1.5, z + Math.sin(n * 2) * q); });
      phew.position.set(STX + x, y + 4.6, STZ + z);
    }
    show(phew, t, T0(12) + 0.8, T0(13));
    show(lbl99f, t, at(/ninety|^99/, T0(12)) ?? T0(12) + 1.5, T0(13));

    // S13 x-ray lift
    const xr = t >= T0(13) && t < T0(14) ? prog(t, T0(13), 0.4) : 0;
    [glassLo, glassHi, slabMat].forEach(m => { setT(m, xr > 0.01); m.opacity = 1 - 0.75 * xr; m.depthWrite = xr < 0.5; });
    shaft.visible = cab.visible = xr > 0.01;
    const cabY = lerp(4, YB + 2, prog(t, T0(13) + 0.5, 2.6, ease.inOut));
    cab.position.set(SHAFT, cabY, 0);
    speed.forEach((r, n) => { r.visible = cab.visible && t > T0(13) + 0.6 && t < T0(13) + 3.1; r.position.set(SHAFT - 2 + (n % 5), cabY - 4 - (n % 3) * 3, (n < 5 ? 2.5 : -2.5)); r.scale.y = 10 + (n % 4) * 4; r.rotation.x = Math.PI; });
    lbl180.position.y = Math.min(cabY, YB - 30) + 8; show(lbl180, t, at(/^180|hundred/, T0(13)) ?? T0(13) + 2, T0(14));

    // S14+ visitors
    visitors.forEach((v, n) => { v.visible = t >= T0(14); v.rotation.y = t >= T0(15) && t < T0(16) ? Math.sin(t * 8 + n) * 0.6 : Math.sin(t + n) * 0.3; v.position.y = 0.4 + (t >= T0(15) + 1.2 && t < T0(16) ? Math.abs(Math.sin(t * 7 + n)) * 0.5 : 0); });

    // S15 Gus
    let gOn = false;
    if (t >= tG0 && t < tG1) { gOn = true; const p = gusPos(t), p2 = gusPos(t + 0.05); gus.position.copy(p); gus.lookAt(p2.x * 2 - p.x, p.y, p2.z * 2 - p.z); gus.rotateY(-Math.PI / 2); gus.userData.flap(t, true); }
    else if (t >= T0(19) - 0.2) { gOn = true; gus.position.set(-6, YB + 4.8, 0); gus.rotation.set(0, Math.PI * 0.5 + Math.sin(t * 2) * 0.3, 0); gus.userData.flap(t, false); }
    gus.visible = gOn;
    show(bravo, t, T0(15) + 1.4, T0(16));
    next.position.set(-5, YB + 7.6, 0); show(next, t, T0(19) + 0.3, 1e9);

    // S16-17 night: colour-cycling rims, lit offices
    if (night > 0.01) {
      hsl.setHSL(((t - T0(16)) * 0.18) % 1, 1, 0.55); rimMat.emissive.copy(hsl); rimE = 1.6 * night;
    }
    rimMat.emissiveIntensity = rimE;
    glassLo.emissiveIntensity = Math.max(occ, 0.6 * night, t >= T0(18) ? 0.15 : 0);
    show(lblRule, t, T0(17) + 0.8, T0(18));
    show(title, t, T0(18) + 0.6, T0(19));
    show(sub, t, T0(18) + 1.1, T0(19));
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => { const k = ease.out(u), x = lerp(-300, -14, k); const xx = lerp(-300, -9, k); return { pos: [xx, lerp(26, 3.6, k), lerp(150, 81, k)], look: [xx + lerp(40, 10, k), lerp(8, 2.3, k), 74] }; })
    .follow(T0(1), (t, u) => { const h = Math.min(TOP, TOP * prog(t, T0(1) + 0.15, D(1) * 0.7)), a = -0.5 + 1.0 * u, r = lerp(170, 290, u); return { pos: [Math.sin(a) * r, h * 0.55 + 10, Math.cos(a) * r], look: [0, h * 0.75, 0] }; })
    .add({ t0: T0(2), from: { pos: [60, 280, 90], look: [0, 290, 0] }, to: { pos: [40, 296, 62], look: [0, 292, 0] }, push: 0.1, drift: 0.5 })
    .add({ t0: T0(3), orbit: { center: [0, 0, 0], radius: 330, radius2: 260, height: 110, height2: 190, a0: -0.7, a1: 0.5, lookY: 175 }, push: 0 })
    .add({ t0: T0(4), from: { pos: [80, 175, 105], look: [0, 205, 0] }, to: { pos: [40, 215, 80], look: [0, 220, 0] }, drift: 0.6 })
    .add({ t0: T0(5), orbit: { center: [0, 0, 0], radius: 240, radius2: 200, height: 170, height2: 210, a0: 0.6, a1: 0.1, lookY: 230 }, push: 0 })
    .add({ t0: T0(6), orbit: { center: [0, 0, 0], radius: 260, radius2: 210, height: 160, height2: 230, a0: -0.35, a1: 0.3, lookY: 235 }, push: 0 })
    .follow(T0(7), (t, u) => { const z = lerp(190, -150, ease.inOut(u)), y = 245 + 10 * u; return { pos: [18 * Math.sin(u * Math.PI), y, z], look: [0, y + 6 - 20 * u, z - 80] }; })
    .add({ t0: T0(8), from: { pos: [100, 255, 130], look: [0, 262, 0] }, to: { pos: [-90, 270, 100], look: [0, 262, 0] }, drift: 0.4 })
    .add({ t0: T0(9), from: { pos: [56, 292, 44], look: [SHAFT, 296, 0] }, to: { pos: [48, 299, 30], look: [SHAFT, 297, 0] }, push: 0 })
    .add({ t0: T0(10), from: { pos: [-35, 270, 115], look: [0, 284, 0] }, to: { pos: [25, 292, 95], look: [0, 287, 0] }, drift: 0.3 })
    .add({ t0: T0(11), orbit: { center: [0, YB, 0], radius: 95, radius2: 70, height: 8, height2: 18, a0: 0.5, a1: -0.4, lookY: 4 }, push: 0 })
    .add({ t0: T0(12), orbit: { center: [STX, 0, STZ], radius: 30, radius2: 24, height: 6, height2: 22, a0: 0.3, a1: 1.6, lookY: 10 }, push: 0 })
    .follow(T0(13), (t, u) => { const y = lerp(4, YB + 2, prog(t, T0(13) + 0.5, 2.6, ease.inOut)); return { pos: [SHAFT + 46 - 10 * u, y + 14, 60 - 12 * u], look: [SHAFT, y, 0] }; })
    .add({ t0: T0(14), from: { pos: [-26, YB + 4, 15], look: [0, YB + 1.5, 0] }, to: { pos: [14, YB + 3, 13], look: [-4, YB + 1.5, 0] }, push: 0 })
    .follow(T0(15), (t, u) => { const p = gusPos(Math.min(t, tG1 - 0.01)); return { pos: [p.x + 14, p.y + 4, p.z + 18], look: [p.x, p.y + 1, p.z - 6] }; })
    .add({ t0: T0(16), orbit: { center: [0, 0, 0], radius: 250, radius2: 190, height: 140, height2: 220, a0: -0.9, a1: 0.6, lookY: 235 }, push: 0 })
    .add({ t0: T0(17), from: { pos: [50, 130, 200], look: [0, 230, 0] }, to: { pos: [300, 360, 700], look: [0, 210, 0] }, push: 0 })
    .add({ t0: T0(18), orbit: { center: [0, 0, 0], radius: 250, radius2: 200, height: 70, height2: 120, a0: -1.3, a1: 0.8, lookY: 250 }, ease: ease.inOut, push: 0, drift: 0 })
    .add({ t0: T0(19), orbit: { center: [-6, YB + 4.8, 0], radius: 7.5, radius2: 5, height: 3.6, height2: 2.2, a0: 0.1, a1: 3.4, lookY: 1.2 }, ease: ease.linear, push: 0, drift: 0 });

  dir.punch([T0(2), T0(5), T0(9), T0(14), at(/^302|hundred/, T0(1)), at(/^65|sixty/, T0(10)), at(/^300|hundred/, T0(11)), at(/^180|hundred/, T0(13)), T0(11) + 0.9, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  for (let f = 0; f < NF; f += 12) sfx.push({ t: T0(1) + 0.4 + f * (D(1) * 0.7 / NF), type: 'thud' });
  [0.6, T0(3) + 1.5, T0(4) + 0.6, T0(8) + 1.2, at(/^65|sixty/, T0(10)) ?? T0(10) + 2.4, T0(12) + 0.8, T0(15) + 1.4, T0(17) + 0.8, T0(18) + 0.6, T0(19) + 0.3].forEach(t => sfx.push({ t, type: 'pop' }));
  for (let n = 0; n < 5; n++) sfx.push({ t: cK0 + n * cDur / 4, type: 'thud' });
  sfx.push({ t: T0(11) + 0.9, type: 'thud' }, { t: T0(9) + 0.2, type: 'ding' }, { t: T0(13) + 3.1, type: 'ding' });

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
