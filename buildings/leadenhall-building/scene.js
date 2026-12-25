// The Leadenhall Building, "the Cheesegrater" — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// Layout: tower on the origin, its sloping face toward -x (St Paul's and Fleet Street), north = -z.
import { NF, FH, H, XE, ZS, xw, EYE, DOME_X, DOME_TOP, rayY, withFollow, path, officeBlocks, mullionTex, bus, lorry, grater, cheese } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const Wd = words || [];
  const at = (re, after = 0) => (Wd.find(w => w.s >= after && re.test(w.w)) || {}).s;

  // ---------------- world: roads ----------------
  kit.plane(scene, [3200, 3200], P.ground, [0, -0.05, 0]);
  kit.water(scene, [3200, 400], [0, -0.3, 640]);                       // the Thames to the south
  const roadMat = kit.mat(0x5d6168, { unique: true });
  const RW = 14;
  // [axis, c, a0, a1]: axis 'x' = road runs along x at z=c; 'z' = runs along z at x=c
  const ROADS = [['x', 0, -1200, -262], ['x', 44, -80, 760], ['x', -110, -80, 760], ['x', -230, -1200, 760], ['x', 190, -1200, 760],
    ['z', -80, -700, 440], ['z', 82, -700, 440], ['z', 270, -700, 440], ['z', -300, -700, 440], ['z', -560, -700, 440]];
  for (const [ax, c, a0, a1] of ROADS) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(ax === 'x' ? a1 - a0 : RW, ax === 'x' ? RW : a1 - a0), roadMat);
    m.rotation.x = -Math.PI / 2; m.position.set(ax === 'x' ? (a0 + a1) / 2 : c, 0.03, ax === 'x' ? c : (a0 + a1) / 2); m.receiveShadow = true; scene.add(m);
    for (let k = a0 + 6; k < a1 - 6; k += 14) kit.box(scene, ax === 'x' ? [4, 0.05, 0.4] : [0.4, 0.05, 4], 0xf1ede4, ax === 'x' ? [k, 0.04, c] : [c, 0.04, k]);
  }
  const onRoad = (x, z, pad = 10) => ROADS.some(([ax, c, a0, a1]) => ax === 'x' ? Math.abs(z - c) < RW / 2 + pad && x > a0 - pad && x < a1 + pad : Math.abs(x - c) < RW / 2 + pad && z > a0 - pad && z < a1 + pad);
  const inR = (x, z, [x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1;
  const SITE = [-74, -103, 74, 37], YARD = [-285, -66, -88, 66], CLUSTER = [96, -330, 262, -124];
  // churchyard + plaza paving
  const pave = (w, d, x, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), kit.mat(c, { unique: true })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.05, z); m.receiveShadow = true; scene.add(m); return m; };
  pave(195, 130, -186, 0, 0xa9cf86);
  pave(146, 138, 0, -33, 0xeee6d6);

  // ---------------- City filler ----------------
  const cityG = new THREE.Group(); scene.add(cityG);
  officeBlocks(cityG, kit, rng, {
    x0: -1150, z0: -680, x1: 760, z1: 420, cell: 26, seed: 21,
    hFn: (x, z) => x < -285 ? [14, 32] : x < -60 ? [14, 30] : x > 90 ? [22, 70] : [18, 48],
    skip: (x, z) => onRoad(x, z) || inR(x, z, SITE) || inR(x, z, YARD) || inR(x, z, CLUSTER),
  });
  // the eastern cluster (unnamed context towers)
  const cluster = new THREE.Group(); scene.add(cluster);
  for (const [x, z, w, h, c] of [[160, -170, 34, 200, 0xaab4be], [220, -280, 30, 175, 0x9fb0c0], [130, -270, 28, 150, 0xc3c9d0], [235, -160, 24, 130, 0xb4bcc6]]) {
    kit.box(cluster, [w, h, w], c, [x, 0, z]);
    for (let y = 4; y < h - 2; y += 4) kit.box(cluster, [w + 0.3, 1.2, w + 0.3], 0x7f97ab, [x, y, z]);
  }
  const pick = new THREE.Mesh(new THREE.CapsuleGeometry(14, 130, 6, 16), kit.mat(0x6f8fa8, { roughness: 0.4 })); pick.castShadow = true;
  pick.position.set(118, 79, -160); cluster.add(pick);

  // ---------------- St Paul's Cathedral (simplified) ----------------
  const sp = new THREE.Group(); scene.add(sp);
  const stone = kit.mat(0xe9e1d0), stone2 = kit.mat(0xd8cfbe), lead = kit.mat(0x8f9aa3, { roughness: 0.6 });
  kit.box(sp, [150, 28, 34], 0, [-175, 0, 0], { material: stone });                 // nave + choir
  kit.box(sp, [40, 26, 72], 0, [-170, 0, 0], { material: stone });                  // transepts
  kit.box(sp, [152, 3, 36], 0, [-175, 28, 0], { material: stone2 });               // cornice
  for (const s of [-1, 1]) {                                                         // west towers
    kit.box(sp, [12, 50, 12], 0, [-246, 0, s * 13], { material: stone });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(6, 14, 8), lead); cap.position.set(-246, 57, s * 13); cap.castShadow = true; sp.add(cap);
  }
  kit.box(sp, [10, 22, 20], 0, [-254, 0, 0], { material: stone2 });                 // portico
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(18, 19, 30, 24), stone); drum.position.set(DOME_X, 43, 0); drum.castShadow = true; sp.add(drum);
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; const c = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 18, 6), stone2); c.position.set(DOME_X + Math.cos(a) * 20.5, 38, Math.sin(a) * 20.5); c.castShadow = true; sp.add(c); }
  kit.box(sp, [44, 2, 44], 0, [DOME_X, 47, 0], { material: stone2 }).rotation.y = 0;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(18, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), lead); dome.scale.set(1, 1.55, 1); dome.position.set(DOME_X, 58, 0); dome.castShadow = true; sp.add(dome);
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const rib = new THREE.Mesh(new THREE.TorusGeometry(18.1, 0.35, 4, 20, Math.PI / 2), stone2); rib.scale.set(1, 1.55, 1); rib.position.set(DOME_X, 58, 0); rib.rotation.set(0, a, 0); rib.rotation.order = 'YXZ'; sp.add(rib); }
  const lan = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.6, 12, 12), stone); lan.position.set(DOME_X, 91, 0); sp.add(lan);
  const lanCap = new THREE.Mesh(new THREE.ConeGeometry(3.2, 5, 12), lead); lanCap.position.set(DOME_X, 99.5, 0); sp.add(lanCap);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 8), kit.mat(0xf2c14e, { metalness: 0.6, roughness: 0.3, emissive: 0x6a4a10 })); ball.position.set(DOME_X, 103.5, 0); sp.add(ball);
  kit.box(sp, [0.6, 4, 0.6], 0xf2c14e, [DOME_X, 104.5, 0]); kit.box(sp, [2.4, 0.5, 0.5], 0xf2c14e, [DOME_X, 107, 0]);
  const rT = rng(9);
  for (let i = 0; i < 26; i++) { const a = rT() * Math.PI * 2, r = 46 + rT() * 14; kit.tree(scene, [-175 + Math.cos(a) * r * 1.6, 0, Math.sin(a) * r], 1 + rT() * 0.5); }

  // ---------------- traffic + people ----------------
  const vehicles = [], rV = rng(4);
  for (const [ax, c, a0, a1] of ROADS) for (const sgn of [1, -1]) {
    const n = Math.round((a1 - a0) / 120) + (c === 0 ? 6 : 0);
    for (let k = 0; k < n; k++) {
      const isBus = rV() < 0.4;
      const v = isBus ? bus(kit, scene) : kit.car(scene, [0, 0, 0], rV() < 0.65 ? 0x1f1f22 : P.cars[k % P.cars.length]);
      vehicles.push({ v, ax, c: c + sgn * 3.2, sgn, a0, L: a1 - a0, speed: (isBus ? 10 : 14) + rV() * 5, off: rV() * (a1 - a0) });
    }
  }
  on(t => vehicles.forEach(o => {
    const s = o.a0 + ((((o.off + o.speed * o.sgn * t) % o.L) + o.L) % o.L);
    if (o.ax === 'x') { o.v.position.set(s, 0, o.c); o.v.rotation.y = o.sgn > 0 ? 0 : Math.PI; }
    else { o.v.position.set(o.c, 0, s); o.v.rotation.y = o.sgn > 0 ? -Math.PI / 2 : Math.PI / 2; }
  }));
  const walkers = [];
  for (let k = 0; k < 110; k++) {
    const lane = k % 4, z = [-10, 10, 34, 54][lane], x0 = lane < 2 ? -1150 : -70, x1 = lane < 2 ? -265 : 700;
    walkers.push({ p: kit.person(scene, [0, 0, z]), x0, L: x1 - x0, o: rV() * (x1 - x0), v: (rV() < 0.5 ? 1 : -1) * (1.2 + rV()) });
  }
  on(t => walkers.forEach((w, n) => { w.p.position.x = w.x0 + ((((w.o + w.v * t) % w.L) + w.L) % w.L); w.p.position.y = Math.abs(Math.sin(t * 7 + n)) * 0.08; }));
  const viewer = kit.person(scene, [EYE.x, 0, 0.5], 1.6);                           // the Fleet Street viewer

  // ---------------- site hoarding (before the tower) ----------------
  const hoard = new THREE.Group(); scene.add(hoard);
  for (const [w, d, x, z] of [[64, 0.4, 0, 30], [64, 0.4, 0, -44], [0.4, 74, 32, -7], [0.4, 74, -32, -7]]) kit.box(hoard, [Math.max(w, 0.4), 3, Math.max(d, 0.4)], 0x2f5d8a, [x, 0, z]);
  const siteCrane = kit.crane(hoard, [-10, -10], 80, 40); siteCrane.top.rotation.y = 0.8;

  // ---------------- the tower: 50 floors that morph from box to wedge ----------------
  const tower = new THREE.Group(); scene.add(tower);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const baseTex = mullionTex();
  const floors = [];
  for (let i = 0; i < NF; i++) {
    const tex = baseTex.clone(); tex.needsUpdate = true;
    const gm = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.25, metalness: 0.25, transparent: true, opacity: 1, emissive: 0x000000 });
    const sm = new THREE.MeshStandardMaterial({ color: 0xe9ecee, roughness: 0.7, transparent: true, opacity: 1, emissive: 0x000000 });
    const gl = new THREE.Mesh(unit, gm), spd = new THREE.Mesh(unit, sm);
    gl.castShadow = gl.receiveShadow = spd.castShadow = spd.receiveShadow = true;
    tower.add(gl, spd); floors.push({ i, y: i * FH, gl, spd, gm, sm, tex });
  }
  let lastK = -1;
  const setForm = k => {
    if (Math.abs(k - lastK) < 1e-4) return; lastK = k;
    floors.forEach(f => {
      const x0 = xw(f.y + FH * 0.5, k), w = XE - x0;
      f.gl.scale.set(w, FH * 0.78, ZS * 2); f.gl.position.set((x0 + XE) / 2, f.y + FH * 0.39, 0);
      f.spd.scale.set(w + 0.3, FH * 0.22, ZS * 2 + 0.3); f.spd.position.set((x0 + XE) / 2, f.y + FH * 0.89, 0);
      f.tex.repeat.set(Math.max(1, Math.round(w / 3)), 1);
    });
  };
  setForm(0);
  const roofPlant = kit.box(tower, [8, 3, 20], 0xb8bcc0, [25, H, 0]);

  // ---------------- megaframe (local to the tower group, built for the finished wedge) ----------------
  const megaMat = kit.mat(0xeeeae2, { unique: true, emissive: 0xff7a2a, emissiveIntensity: 0, metalness: 0.2, roughness: 0.5 });
  const nodeMat = kit.mat(0xeeeae2, { unique: true, emissive: 0xff7a2a, emissiveIntensity: 0, metalness: 0.2, roughness: 0.5 });
  const mega = [], nodes = [];
  const LV = [0, 31.5, 63, 94.5, 126, 157.5, 189, 220.5];
  const addM = (a, b, r = 0.75) => { const m = kit.rod(tower, a, b, r, 0, { material: megaMat, shadow: true }); m.userData.y0 = Math.min(a[1], b[1]); m.userData.y1 = Math.max(a[1], b[1]); mega.push(m); return m; };
  const addN = (p, j) => { const n = kit.box(tower, [3, 3, 3], 0, p, { material: nodeMat, center: true }); n.userData.y = p[1]; n.userData.j = j; nodes.push(n); return n; };
  const OFF = 0.7;
  for (const s of [-1, 1]) {                                     // side faces (the triangles)
    const z = s * (ZS + OFF), W = y => [xw(y) - OFF, y, z], E = y => [XE + OFF, y, z], M = y => [(xw(y) + XE) / 2, y, z];
    for (let j = 0; j < LV.length - 1; j++) {
      const a = LV[j], b = LV[j + 1];
      addM(W(a), W(b), 0.9); addM(E(a), E(b), 0.9);
      if (j % 2 === 0) { addM(W(a), M(b)); addM(E(a), M(b)); } else { addM(M(a), W(b)); addM(M(a), E(b)); }
      addM(W(b), E(b), 0.55);
    }
    addM(W(LV[7]), W(H), 0.9); addM(E(LV[7]), E(H), 0.9); addM(W(H), E(H), 0.55);
    LV.forEach((y, j) => { addN(W(y), j); addN(E(y), j); addN(M(y), j); });
  }
  {                                                              // east face (x = XE)
    const x = XE + OFF, A = y => [x, y, -ZS - OFF], B = y => [x, y, 0], C = y => [x, y, ZS + OFF];
    for (let j = 0; j < LV.length - 1; j++) {
      const a = LV[j], b = LV[j + 1];
      if (j % 2 === 0) { addM(A(a), B(b)); addM(C(a), B(b)); } else { addM(B(a), A(b)); addM(B(a), C(b)); }
      addM(A(b), C(b), 0.55);
    }
    LV.forEach((y, j) => addN(B(y), j));
  }
  {                                                              // west sloping face
    const Q = (y, z) => [xw(y) - OFF - 0.4, y, z];
    for (let j = 0; j < LV.length - 1; j++) {
      const a = LV[j], b = LV[j + 1];
      if (j % 2 === 0) { addM(Q(a, -ZS - OFF), Q(b, 0)); addM(Q(a, ZS + OFF), Q(b, 0)); } else { addM(Q(a, 0), Q(b, -ZS - OFF)); addM(Q(a, 0), Q(b, ZS + OFF)); }
      addM(Q(b, -ZS - OFF), Q(b, ZS + OFF), 0.55);
    }
    LV.forEach((y, j) => addN(Q(y, 0), j));
  }
  const heroNode = [XE + OFF, LV[3], ZS + OFF];                 // south-east corner, 4th node level
  // packing plates at the south-face nodes + a work platform with three fitters
  const plateMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.6 });
  const plates = [];
  for (let j = 1; j < LV.length; j++) for (const xx of [xw(LV[j]) - OFF, XE + OFF]) {
    const pl = kit.box(tower, [2.2, 1.0, 1.4], 0, [xx, LV[j] - 2.6, ZS + OFF + 1.6], { material: plateMat, center: true }); pl.userData.j = j; plates.push(pl);
  }
  const platform = new THREE.Group(); tower.add(platform);
  kit.box(platform, [9, 0.4, 5], 0x555b61, [XE + 4, LV[2] - 2.2, ZS + 4]);
  const fitters = [[XE + 2, ZS + 3], [XE + 5, ZS + 5], [XE + 7, ZS + 3.5]].map(([x, z]) => kit.person(platform, [x, LV[2] - 2.0, z], 1.15));

  // view-check helpers (red/green arrow for the lean)
  const accent = kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.6 });
  const leanArrow = new THREE.Group(); scene.add(leanArrow);
  kit.rod(leanArrow, [0, 0, 0], [0, 0, -22], 1.4, 0, { material: accent });
  const tip = new THREE.Mesh(new THREE.ConeGeometry(3.6, 7, 10), accent); tip.rotation.x = -Math.PI / 2; tip.position.set(0, 0, -24); leanArrow.add(tip);
  leanArrow.position.set(XE + 4, H + 8, 0); leanArrow.visible = false;
  const plumb = kit.rod(scene, [XE + 3, 0, 0], [XE + 3, H + 4, 0], 0.5, 0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.6 }); plumb.visible = false;

  // ---------------- protected view: fan from the Fleet Street eye, just over the dome ----------------
  const FX = 60, fanPts = [[FX, rayY(FX), -24], [FX, rayY(FX), 24], [FX, rayY(FX) + 70, 24], [FX, rayY(FX) + 70, -24]];
  const fanGeo = new THREE.BufferGeometry(); const fp = [];
  const E3 = [EYE.x, EYE.y, EYE.z];
  for (let k = 0; k < 4; k++) fp.push(...E3, ...fanPts[k], ...fanPts[(k + 1) % 4]);
  fanGeo.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fanGeo.computeVertexNormals();
  const fanMat = new THREE.MeshBasicMaterial({ color: 0x7fd3ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  const fan = new THREE.Mesh(fanGeo, fanMat); scene.add(fan); fan.visible = false;
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x7fd3ff });
  const sight = kit.rod(scene, E3, [FX, rayY(FX), 0], 0.7, 0, { material: lineMat }); sight.visible = false;
  const cRed = new THREE.Color(0xff3b30), cGreen = new THREE.Color(0x4cd964), cBlue = new THREE.Color(0x7fd3ff);

  // ---------------- cores: central concrete core -> north core tower with 20 glass lifts ----------------
  const coreMat = kit.mat(0x8a837a, { unique: true });
  const core = new THREE.Mesh(unit, coreMat); core.castShadow = core.receiveShadow = true; scene.add(core); core.visible = false;
  const CA = { x: 20, z: 0, w: 14, d: 18, h: 200 }, CB = { x: 12, z: -34.5, w: 36, d: 12, h: 232 };
  const coreG = new THREE.Group(); scene.add(coreG); coreG.visible = false;
  for (let y = 0; y < CB.h; y += 4.5) kit.box(coreG, [CB.w + 0.3, 0.6, CB.d + 0.3], 0xd9dde0, [CB.x, y, CB.z]);
  const LANE_C = [0xf2c14e, 0xff8a3d, 0xe8402f, 0x6cc3a0];
  const cars = [];
  for (let k = 0; k < 20; k++) {
    const x = CB.x - CB.w / 2 + 1.0 + k * 1.78, z = CB.z - CB.d / 2 - 1.0, top = [76, 150, 222][k % 3];
    kit.rod(coreG, [x - 0.75, 0, z], [x - 0.75, top + 3, z], 0.1, 0x2a2f36);
    const c = new THREE.Group(); coreG.add(c);
    kit.box(c, [1.7, 4.6, 2.0], LANE_C[k % 4], [0, 0, 0], { emissive: LANE_C[k % 4], emissiveIntensity: 0.5 });
    kit.box(c, [1.72, 2.0, 2.02], 0xcfe8f5, [0, 1.5, 0], { transparent: true, opacity: 0.8 });
    c.position.set(x, 0, z); cars.push({ c, top, ph: k * 1.37, w: 0.55 + (k % 5) * 0.08 });
  }
  const coreTop = kit.box(coreG, [CB.w, 4, CB.d], 0xf2c14e, [CB.x, CB.h, CB.z]);

  // ---------------- giant cheese grater (S5) ----------------
  const gr = grater(kit, scene, 115); gr.position.set(72, 0, 74); gr.visible = false;

  // ---------------- construction: crane, lorries, floor table (S14-S16) ----------------
  const bigCrane = kit.crane(scene, [40, 34], 178, 52); bigCrane.group.visible = false;
  const lorries = [...Array(6)].map((_, k) => { const l = lorry(kit, scene, k % 3); l.rotation.y = Math.PI; l.visible = false; return l; });
  const factory = new THREE.Group(); scene.add(factory);
  kit.box(factory, [60, 16, 34], 0xd6d0c4, [390, 0, 72]);
  for (let k = 0; k < 4; k++) { const r = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 34, 3, 1, false, 0, Math.PI), kit.mat(0xb8bcc0)); r.rotation.set(Math.PI / 2, 0, Math.PI / 2); r.position.set(367 + k * 15, 16, 72); factory.add(r); }
  kit.box(factory, [14, 10, 0.5], 0x3a3f47, [370, 0, 54.8]);
  kit.box(factory, [3, 26, 3], 0x8a8f96, [412, 0, 80]);
  const table = new THREE.Group(); scene.add(table); table.visible = false;
  const TW = XE - xw(146) - 0.4;
  kit.box(table, [TW, 0.7, 17], 0xd6d9dc, [0, 0, 0]);
  for (const x of [-TW / 2 + 0.8, TW / 2 - 0.8]) for (const z of [-7.8, 7.8]) kit.box(table, [0.9, 4.0, 0.9], 0, [x, -4.0, z], { material: kit.mat(0xe2643a) });
  for (const x of [-TW / 2 + 1, TW / 2 - 1]) for (const z of [-7.5, 7.5]) kit.rod(table, [x, 0.7, z], [0, 12, 0], 0.08, 0x333333);
  const bolts = [...Array(4)].map(() => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 8), kit.mat(0xffe28a, { unique: true, emissive: 0xffc040, emissiveIntensity: 1.5 })); table.add(m); m.visible = false; return m; });
  [[-TW / 2 + 0.8, -7.8], [TW / 2 - 0.8, -7.8], [-TW / 2 + 0.8, 7.8], [TW / 2 - 0.8, 7.8]].forEach(([x, z], k) => bolts[k].position.set(x, -4.0, z));
  const TBL_DEST = new THREE.Vector3((xw(146) + XE) / 2 + 0.2, LV[0] + 32 * FH + 4.0, 0);   // slab sits on level 32
  const TBL_START = new THREE.Vector3(58, 4.6, 40);

  // ---------------- galleria (S18+) ----------------
  const gal = new THREE.Group(); scene.add(gal); gal.visible = false;
  const galFloor = new THREE.Mesh(new THREE.PlaneGeometry(62, 54), kit.mat(0xf0e9dc, { unique: true })); galFloor.rotation.x = -Math.PI / 2; galFloor.position.set(0, 0.08, 0); galFloor.receiveShadow = true; gal.add(galFloor);
  kit.box(gal, [26, 0.9, 44], 0xd6d9dc, [15, 13.2, 0]);                                       // lobby deck
  kit.box(gal, [22, 4, 40], 0xbfe0ef, [16, 14.1, 0], { transparent: true, opacity: 0.45, unique: true });
  const escal = [];
  for (const z of [-9, 9]) {
    const len = Math.hypot(26, 13.5), ang = Math.atan2(13.5, 26);
    const tr = kit.box(gal, [len, 1.0, 2.4], 0x9aa4ad, [0, 0, 0], { center: true }); tr.position.set(-13, 6.75, z); tr.rotation.z = ang;
    for (const s of [-1, 1]) { const rail = kit.box(gal, [len, 1.0, 0.15], 0x2a2f36, [0, 0, 0], { center: true }); rail.position.set(-13, 7.9, z + s * 1.15); rail.rotation.z = ang; }
    for (let n = 0; n < 6; n++) escal.push({ p: kit.person(gal, [0, 0, z], 1), z, ph: n / 6 });
  }
  const galPeople = [];
  const rG = rng(31);
  for (let n = 0; n < 34; n++) galPeople.push({ p: kit.person(gal, [0, 0, 0], 1), x: -26 + rG() * 50, z: -22 + rG() * 44, a: rG() * 6, r: 2 + rG() * 4 });
  for (let n = 0; n < 8; n++) kit.tree(gal, [-26 + (n % 4) * 7, 0, n < 4 ? -18 : 18], 1.1);

  // ---------------- Gus + props ----------------
  const gus = kit.pigeon(scene, 3.2); gus.visible = false;
  const ched = cheese(kit, scene, 4.5); ched.visible = false;
  const crumbs = [...Array(18)].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.25, 0.25), kit.mat(0xf6c544)); scene.add(m); m.visible = false; return m; });

  // ---------------- labels ----------------
  const lblView = kit.label(scene, 'PROTECTED VIEW', [-45, 246, 0], 13); lblView.visible = false;
  const lbl160 = kit.label(scene, '160 mm', [0, 262, -30], 18, { color: '#ffd34d' }); lbl160.visible = false;
  const lblMega = kit.label(scene, 'MEGAFRAME', [40, 160, 60], 15); lblMega.visible = false;
  const lbl20t = kit.label(scene, '20 t', [0, 0, 0], 5, { color: '#ffd34d' }); lbl20t.visible = false;
  const lblLifts = kit.label(scene, '20 LIFTS', [12, 262, -40], 20); lblLifts.visible = false;
  const lbl85 = kit.label(scene, '85% OFF-SITE', [112, 22, 42], 7, { color: '#ffd34d' }); lbl85.visible = false;
  const grateBub = kit.bubble(scene, 'Grate!', [0, 0, 0], 2.6); grateBub.visible = false;
  scene.add(camera);                                                                // titles ride with the camera (top of frame)
  const title = kit.label(camera, 'THE LEADENHALL BUILDING', [0, 6.9, -20], 1.35); title.visible = false;
  const sub = kit.label(camera, '"The Cheesegrater" · London', [0, 5.0, -20], 0.85); sub.visible = false;
  const next = kit.bubble(scene, 'Next?', [0, 0, 0], 2.6); next.visible = false;
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const tRise = T0(1) + 0.1, tSlice = T0(4) + 0.4;
  const LEAN = 0.07;
  const tStep = j => T0(10) + 0.5 + j * 0.45;                  // packing step j = 1..7
  const tmp = new THREE.Vector3();
  const nodeW = (p) => { tower.updateMatrixWorld(true); return tower.localToWorld(tmp.set(...p)).clone(); };

  // ---------------- timeline ----------------
  on(t => {
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    sun.target.position.set(0, 0, 0);

    // tower rise + slice
    const rise = prog(t, tRise, 1.6, ease.out);
    tower.visible = t >= T0(1); tower.scale.y = Math.max(0.001, rise);
    hoard.visible = t < tRise + 0.8;
    setForm(prog(t, tSlice, 2.2, ease.inOut));
    // lean north (S6), corrected step by step (S10)
    let steps = 0; for (let j = 1; j <= 7; j++) if (t >= tStep(j)) steps = j;
    const lean = t < T0(10) ? LEAN * prog(t, T0(6) + 0.9, 2.6) : LEAN * (1 - steps / 7) * (t < T0(11) ? 1 : 0);
    tower.rotation.x = -lean + (t >= T0(6) && t < T0(10) ? Math.sin(t * 5) * 0.002 : 0);
    leanArrow.visible = t >= T0(6) + 1.2 && t < T0(7); leanArrow.position.z = -Math.sin(lean) * H; leanArrow.scale.setScalar(1 + 0.08 * Math.sin(t * 9));
    plumb.visible = t >= T0(6) + 0.6 && t < T0(7);
    showPop(lbl160, t, at(/^160/, T0(6)) ?? T0(6) + 4.5, T0(7));

    // construction cap (S14-S16): only the lower 32 levels exist
    const cap = t >= T0(14) && t < T0(17) ? (t >= T0(16) + 3.6 ? 33 * FH : 32 * FH) : 1e9;
    const xray = t >= T0(11) && t < T0(13) + 0.4 ? prog(t, T0(11) + 0.1, 0.5) * (1 - prog(t, T0(13), 0.4)) : 0;
    const openBase = t >= T0(18);
    const poke = t >= T0(3) && t < T0(4) + 2.6 ? prog(t, T0(3) + 1.6, 0.5) * (1 - prog(t, tSlice + 1.0, 1.2)) : 0;
    floors.forEach(f => {
      const show = f.y < cap - 0.1 && !(openBase && f.i < 7);
      f.gl.visible = f.spd.visible = show;
      f.gm.opacity = 1 - 0.9 * xray; f.sm.opacity = 1 - 0.7 * xray; f.gm.depthWrite = f.sm.depthWrite = xray < 0.05;
      const hot = f.y + FH > rayY(-30) ? poke * (0.6 + 0.4 * Math.sin(t * 12)) : 0;
      f.gm.emissive.setRGB(hot, 0.1 * hot, 0.05 * hot); f.sm.emissive.setRGB(hot, 0.1 * hot, 0.05 * hot);
    });
    roofPlant.visible = cap > H;

    // view fan
    fan.visible = sight.visible = t >= T0(3) && t < T0(5) + 0.8;
    const fanC = cBlue.clone().lerp(cRed, prog(t, T0(3) + 1.6, 0.4)).lerp(cGreen, prog(t, tSlice + 1.4, 0.5));
    fanMat.color.copy(fanC); lineMat.color.copy(fanC); fanMat.opacity = 0.13 + 0.05 * Math.sin(t * 6);
    viewer.visible = t < T0(5);
    showPop(lblView, t, (at(/^protected/i, T0(3)) ?? T0(3) + 3.8) - 0.3, T0(4));

    // grater (S5)
    gr.visible = t >= T0(5) && t < T0(6);
    if (gr.visible) { const k = prog(t, (at(/^cheese/i, T0(5)) ?? T0(5) + 2.8) - 0.35, 0.6, ease.back); gr.scale.setScalar(Math.max(0.01, k)); gr.rotation.y = 0.3 + 0.4 * Math.sin(t * 1.5); }

    // megaframe growth (S8) + node flash (S9)
    const mg = t >= T0(8) ? 1 : 0;
    mega.forEach(m => {
      const k = t < T0(8) ? 0 : prog(t, T0(8) + 0.2 + (m.userData.y0 / H) * 3.0, 0.7, ease.out);
      m.visible = k > 0.001 && m.userData.y1 <= cap + 0.1; if (m.visible) kit.growRod(m, k);
    });
    megaMat.emissiveIntensity = t >= T0(8) && t < T0(9) ? 0.35 * (1 - prog(t, T0(8) + 3.6, 1.2)) : 0;
    const nodeFlash = t >= T0(9) && t < T0(10) ? (0.5 + 0.5 * Math.sin(t * 10)) * 0.9 : 0;
    nodeMat.emissiveIntensity = nodeFlash;
    nodes.forEach(n => { n.visible = mg > 0 && t >= T0(8) + 0.2 + (n.userData.y / H) * 3.0 && n.userData.y <= cap + 0.1; n.scale.setScalar(t >= T0(9) && t < T0(10) ? 1.25 : 1); });
    showPop(lblMega, t, (at(/^mega/i, T0(8)) ?? T0(8) + 4) - 0.2, T0(9));
    if (t >= T0(9) && t < T0(10)) { lbl20t.position.copy(nodeW(heroNode)).add(new THREE.Vector3(1, 8, 3)); }
    showPop(lbl20t, t, at(/^20$/, T0(9)) ?? T0(9) + 3.8, T0(10));
    plates.forEach(pl => { const ta = tStep(pl.userData.j) - 0.3; pl.visible = t >= ta && t < T0(11); if (pl.visible) { const k = prog(t, ta, 0.3, ease.out); pl.position.z = ZS + OFF + 1.6 + (1 - k) * 8; plateMat.emissiveIntensity = 0.4 + 0.5 * Math.sin(t * 10); } });
    platform.visible = t >= T0(10) && t < T0(11);
    fitters.forEach((p, n) => { p.rotation.y = Math.sin(t * 3 + n) * 0.8; p.position.y = LV[2] - 2.0 + Math.abs(Math.sin(t * 7 + n)) * 0.15; });

    // cores (S11-S13 and after)
    core.visible = t >= T0(11) + 0.2;
    if (core.visible) {
      const g = prog(t, T0(11) + 0.2, 0.8, ease.out), sl = prog(t, T0(12) + 0.1, 0.8, ease.inOut), ex = prog(t, T0(13) - 0.1, 0.7, ease.inOut);
      const x = lerp(CA.x, CB.x, ex), z = lerp(CA.z, CB.z, sl), w = lerp(CA.w, CB.w, ex), d = lerp(CA.d, CB.d, ex), h = lerp(CA.h, CB.h, ex) * Math.max(0.01, g);
      core.scale.set(w, h, d); core.position.set(x, h / 2, z);
      coreMat.color.set(0x8a837a).lerp(new THREE.Color(0xb7c0c7), ex);
      if (cap < 1e8) { core.scale.y = Math.min(h, cap); core.position.y = core.scale.y / 2; }
    }
    coreG.visible = t >= T0(13) + 0.5;
    if (coreG.visible) {
      const sc = cap < 1e8 ? Math.min(1, cap / CB.h) : 1;
      coreG.scale.y = sc; coreTop.visible = sc === 1;
      cars.forEach(o => { const y = o.top * (0.5 - 0.5 * Math.cos(t * o.w + o.ph)); o.c.position.y = y / sc; o.c.scale.y = 1 / sc; o.c.visible = y < cap - 3; });
    }
    showPop(lblLifts, t, at(/^20$/, T0(13)) ?? T0(13) + 2.8, T0(14));

    // construction (S14-S16)
    bigCrane.group.visible = t >= T0(14) && t < T0(17);
    lorries.forEach((l, k) => { const x = 372 - 18 * (t - T0(14)) - 40 * k; l.visible = t >= T0(14) && t < T0(17) && x > 46 && x < 375; l.position.set(x, 0, 44 - 3.2); });
    showPop(lbl85, t, (at(/^85/, T0(15)) ?? T0(15) + 2.3) - 0.1, T0(16));
    table.visible = t >= T0(16) - 0.3 && t < T0(17);
    let hook = [TBL_START.x, 16, TBL_START.z];
    if (t >= T0(14) && t < T0(17)) {
      const u = t - T0(16);
      const up = prog(u, 0.3, 2.0, ease.inOut), over = prog(u, 1.2, 1.4, ease.inOut), down = prog(u, 2.7, 0.8, ease.out);
      const p = new THREE.Vector3(lerp(TBL_START.x, TBL_DEST.x, over), lerp(TBL_START.y, TBL_DEST.y + 12, up) - 12 * down, lerp(TBL_START.z, TBL_DEST.z, over));
      if (u < 0) p.copy(TBL_START);
      table.position.copy(p); table.rotation.y = 0.25 * (1 - over) + Math.sin(t * 2) * 0.03 * (1 - down);
      hook = [p.x, p.y + 12, p.z];
      bolts.forEach((b, k) => { b.visible = u > 3.5 + k * 0.2; if (b.visible) b.scale.setScalar(1 + 0.5 * Math.sin((u - 3.5 - k * 0.2) * 14)); });
      bigCrane.aim(...hook);
    }

    // galleria (S18+)
    gal.visible = openBase;
    if (openBase) {
      const len = Math.hypot(26, 13.5);
      escal.forEach((o, n) => { const k = ((t * 0.09 + o.ph) % 1); o.p.position.set(-26 + 26 * k, 13.5 * k + 0.5, o.z); });
      galPeople.forEach((o, n) => { o.p.position.set(o.x + Math.sin(t * 0.4 + o.a) * o.r, Math.abs(Math.sin(t * 6 + n)) * 0.08, o.z + Math.cos(t * 0.35 + o.a) * o.r * 0.6); });
    }

    // Gus: S2 lands on the box roof; S17 grates cheddar on the sloping face; S20 on the top
    let gOn = false;
    if (t >= T0(2) - 0.5 && t < T0(3)) {
      gOn = true; const k = prog(t, T0(2) - 0.5, 1.1, ease.out);
      gus.position.set(lerp(-60, -14, k), 225 + lerp(30, 0, k), lerp(30, 6, k)); gus.rotation.set(0, 0.6, 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(17) && t < T0(18)) {
      gOn = true; const k = prog(t, T0(17), 1.0, ease.out), u = t - T0(17);
      const scrub = u > 1.3 ? Math.sin((u - 1.3) * 11) : 0;
      gus.position.set(lerp(-45, -4.2, k) + 0.25 * scrub, lerp(165, 146.5, k) + 1.2 * scrub, lerp(25, 6, k)); gus.rotation.set(0, 0, 0.15 * scrub); gus.userData.flap(t, true);
      ched.position.set(gus.position.x + 3.4, gus.position.y + 0.2, gus.position.z + 0.4); ched.rotation.set(0, Math.PI, 0.25);
      crumbs.forEach((c, n) => { const ph = ((u - 1.4) * 1.4 + n / 18) % 1; c.visible = u > 1.4; if (!c.visible) return; c.position.set(ched.position.x - 0.5 + Math.sin(n * 2.1) * 1.4, ched.position.y - ph * 22, ched.position.z + Math.cos(n * 1.7) * 1.6); c.rotation.set(t * 5 + n, t * 3, 0); });
    } else if (t >= T0(20) - 0.6) {
      gOn = true; const k = prog(t, T0(20) - 0.6, 1.3, ease.out);
      gus.position.set(lerp(-40, 21, k), H + 0.3 + lerp(30, 0, k), lerp(30, 0, k)); gus.rotation.set(0, Math.PI - 0.5 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn; ched.visible = t >= T0(17) && t < T0(18);
    if (!(t >= T0(17) && t < T0(18))) crumbs.forEach(c => (c.visible = false));
    grateBub.position.copy(gus.position).add(new THREE.Vector3(-1.0, 4.4, 0)); showPop(grateBub, t, T0(17) + 1.2, T0(18));

    // titles
    showPop(title, t, T0(19) + 0.5, T0(20));
    showPop(sub, t, T0(19) + 1.0, T0(20));
    next.position.copy(gus.position).add(new THREE.Vector3(0, 4.6, 0)); showPop(next, t, T0(20) + 0.8, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  // S0 hook: fast and low up Fleet Street toward the dome, rising at the end
  dir.follow(0, (t, u) => path([
    [[-900, 5, 5], [-780, 10, 0]],
    [[-640, 6, 5], [-460, 22, 0]],
    [[-430, 16, 6], [-170, 70, 0]],
    [[-372, 62, 34], [-110, 120, -10]],
  ], u));
  // S1-S2: the box rises, camera climbs to its roof where Gus lands
  dir.follow(T0(1), (t, u) => path([
    [[-120, 22, 135], [0, 60, 0]],
    [[-95, 140, 115], [0, 175, 0]],
    [[-44, 236, 44], [-12, 226, 4]],
  ], u));
  // S3: fly along the protected sightline from the viewer, over the lantern, to the box poking up
  dir.follow(T0(3), (t, u) => path([
    [[-348, 5, 5], [-170, 100, 0]],
    [[-215, 98, 14], [-100, 165, 0]],
    [[-150, 158, 72], [-30, 205, 0]],
  ], u));
  // S4: side view of the top as it slices back under the sightline
  dir.add({ t0: T0(4), from: { pos: [-10, 200, 160], look: [-5, 198, 0] }, to: { pos: [-95, 172, 118], look: [0, 192, 0] }, push: 0.05, drift: 0.2 });
  // S5: orbit the new wedge, grater pops up beside it
  dir.add({ t0: T0(5), orbit: { center: [22, 0, 25], radius: 240, radius2: 205, height: 40, height2: 110, a0: -0.9, a1: 0.25, lookY: 100 }, push: 0, fov: 56 });
  // S6: from the east, the tower creeps north (screen right)
  dir.follow(T0(6), (t, u) => path([
    [[95, 20, 62], [10, 80, -5]],
    [[120, 120, 60], [0, 160, -10]],
    [[300, 150, 45], [0, 135, -10]],
  ], u));
  // S7-S8: close on the bare corner, pull out as the megaframe grows
  dir.follow(T0(7), (t, u) => path([
    [[52, 72, 54], [30, 78, 24]],
    [[85, 95, 110], [15, 105, 10]],
    [[175, 135, 215], [0, 112, 0]],
  ], u));
  // S9: fly past a big node
  dir.follow(T0(9), (t, u) => { const n = nodeW(heroNode); return path([
    [[n.x + 48, n.y - 22, n.z + 42], n.toArray()],
    [[n.x + 18, n.y + 4, n.z + 22], n.toArray()],
  ], u); });
  // S10: fitters at a node, pull out to watch the tower straighten
  dir.follow(T0(10), (t, u) => { const n = nodeW([XE + OFF, LV[2], ZS + OFF]); return path([
    [[n.x + 20, n.y + 4, n.z + 20], [n.x + 2, n.y - 1, n.z + 2]],
    [[n.x + 80, n.y + 30, n.z + 70], [20, 100, 0]],
    [[250, 125, 95], [0, 118, -5]],
  ], u); });
  // S11-S12: x-ray, central core, then it slides north
  dir.add({ t0: T0(11), from: { pos: [-130, 125, 165], look: [10, 105, -12] }, to: { pos: [-150, 150, 120], look: [10, 115, -22] }, push: 0.06, drift: 0.15 });
  // S13: up the north face with the lifts racing
  dir.follow(T0(13), (t, u) => path([
    [[-38, 14, -92], [14, 90, -40]],
    [[-24, 80, -100], [14, 160, -40]],
    [[-14, 150, -96], [14, 215, -38]],
  ], u));
  // S14-S15: crane over the half-built tower, then down to the lorries on Leadenhall Street
  dir.follow(T0(14), (t, u) => path([
    [[120, 205, 135], [25, 160, 10]],
    [[235, 55, 44], [150, 8, 44]],
    [[172, 10, 44], [90, 4, 41]],
  ], u));
  // S16: ride up with the floor table
  dir.follow(T0(16), (t, u) => {
    const p = table.position, a = 2.9 - 0.6 * u;
    return { pos: [p.x + Math.sin(a) * 42, p.y + 14 - 4 * u, p.z + Math.cos(a) * 42], look: [p.x, p.y + 1, p.z] };
  });
  // S17: Gus and the cheddar on the sloping face
  dir.add({ t0: T0(17), from: { pos: [-22, 150, 38], look: [-3, 144.5, 5] }, to: { pos: [-8, 149, 30], look: [-2, 145, 5] }, push: 0, drift: 0.3 });
  // S18: fly into the open base, past the escalators
  dir.follow(T0(18), (t, u) => path([
    [[-150, 14, 100], [-20, 14, 8]],
    [[-58, 9, 30], [5, 12, 0]],
    [[-14, 8, 18], [10, 15, -4]],
    [[20, 15, 14], [-40, 9, 0]],
  ], u));
  // S19-S20: golden-hour hero with the dome in front, then swoop to Gus on the top
  dir.follow(T0(19), (t) => {
    const g = [21, H + 1.5, 0];
    if (t < T0(20)) {
      const k = ease.cruise(clamp((t - T0(19)) / (T0(20) - T0(19))));
      return { pos: [lerp(-340, -235, k), lerp(50, 100, k), lerp(150, 78, k)], look: [lerp(-60, -30, k), lerp(145, 160, k), 0] };
    }
    const k = ease.out(clamp((t - T0(20)) / 1.6)), a = -0.9 + 0.35 * clamp((t - T0(20)) / (timing.duration - T0(20)));
    const near = [g[0] + Math.sin(a) * 16 - 4, g[1] + 0.5, g[2] + Math.cos(a) * 16];
    const far = [-235, 100, 78];
    return { pos: far.map((v, j) => lerp(v, near[j], k) + (j === 1 ? 30 * Math.sin(Math.PI * k) : 0)), look: [lerp(-30, g[0], k), lerp(160, g[1] - 1.5, k), 0] };
  });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), at(/^protected/i, T0(3)), at(/^cheese/i, T0(5)), at(/^160/, T0(6)), T0(7), at(/^mega/i, T0(8)), at(/^20$/, T0(9)), T0(12),
    at(/^20$/, T0(13)), at(/^85/, T0(15)), at(/^kit/i, T0(16)), at(/^cheddar/i, T0(17)), T0(19) + 0.5].filter(x => x != null && !isNaN(x)).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [(at(/^protected/i, T0(3)) ?? T0(3) + 3.8) - 0.3, (at(/^cheese/i, T0(5)) ?? T0(5) + 2.8) - 0.35, at(/^160/, T0(6)), (at(/^mega/i, T0(8)) ?? T0(8) + 4) - 0.2, at(/^20$/, T0(9)), at(/^20$/, T0(13)), at(/^85/, T0(15)),
    T0(17) + 1.2, T0(19) + 0.5, T0(20) + 0.8].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  for (let j = 1; j <= 7; j++) sfx.push({ t: tStep(j), type: 'pop' });
  sfx.push({ t: tRise + 1.4, type: 'thud' }, { t: tSlice + 1.8, type: 'ding' }, { t: T0(16) + 3.5, type: 'thud' }, { t: T0(10) + 3.8, type: 'ding' }, { t: T0(13) + 0.6, type: 'ding' });

  // framing check: are close shots blocked by the city?
  const occ = []; cityG.traverse(o => o.isMesh && occ.push(o)); cluster.traverse(o => o.isMesh && occ.push(o)); sp.traverse(o => o.isMesh && occ.push(o));
  const check = (tt, target) => { updaters.forEach(f => f(tt)); dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: shot @${tt.toFixed(1)}`); };
  [[0.5, [-780, 10, 0]], [2.5, [-460, 20, 0]], [4.5, [-170, 70, 0]], [T0(1) + 0.5, [0, 40, 0]], [T0(2), [-12, 226, 4]], [T0(3) + 0.3, [-170, 100, 0]], [T0(3) + 3, [-30, 210, 0]], [T0(4) + 1, [0, 198, 0]],
    [T0(5) + 1, [22, 100, 25]], [T0(5) + 3, [22, 100, 25]], [T0(6) + 2, [0, 120, 0]], [T0(7) + 0.3, [30, 78, 24]], [T0(8) + 3, [0, 112, 0]], [T0(9) + 2, heroNode], [T0(10) + 0.5, [XE, LV[2], ZS]], [T0(10) + 3.5, [0, 118, 0]],
    [T0(11) + 1, [10, 105, -12]], [T0(13) + 1, [14, 100, -40]], [T0(13) + 4, [14, 200, -38]], [T0(14) + 0.5, [25, 160, 10]], [T0(15) + 3, [90, 4, 41]], [T0(16) + 0.5, TBL_START.toArray()], [T0(16) + 4, TBL_DEST.toArray()],
    [T0(17) + 1, [-2, 150, 5]], [T0(18) + 1, [-20, 14, 8]], [T0(18) + 5, [10, 15, -4]], [T0(19) + 1, [-50, 150, 0]], [T0(20) + 1.5, [21, H, 0]]]
    .forEach(([tt, tg]) => check(tt, tg));

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
