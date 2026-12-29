// Lucky Knot Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. River flows along Z, water y = 0, the bridge crosses along X.
// West: low bank (north, z < 8) and park terrace (south, z > 8, y = 10). East: low promenade (south, z > -15) and road plateau (north, y = 10).
import { STRANDS, RIVER_HW, frameAt, onDeck, uAtX, sweep, growSweep, trussMembers, ledStrip, moebius, cat, withFollow, sm } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const END = timing.duration;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 420; scene.fog.far = 2300;
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const V = a => new THREE.Vector3(...a);
  const [SA, SB, SC] = STRANDS;
  STRANDS.forEach(st => { st.lut = []; for (let i = 0; i <= 800; i++) st.lut.push(frameAt(st, i / 800)); });
  const fr = (st, u) => st.lut[Math.round(clamp(u) * 800)];
  const deckPt = (st, u, lat = 0, h = 0) => { const f = fr(st, u); return f.p.clone().addScaledVector(f.S, lat).addScaledVector(f.U, h); };

  // ---------------- ground: water, banks, terraces ----------------
  const ground = new THREE.Group(); scene.add(ground);
  let cloudMat = null, finalCam = null;
  // canvas textures: streaky water, speckled grass and paving (give the camera something to move against)
  const texOf = (base, dots, n, wmin, wmax, hgt, seed) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; const w = wmin + r() * (wmax - wmin); g.fillRect(r() * 256, r() * 256, w, hgt * (0.6 + r() * 0.8)); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
  };
  const waterTex = texOf('#6fb3d2', ['#9fd2ea', '#5b9fc2', '#c4e6f4', '#4f93b6'], 260, 10, 34, 3, 11); waterTex.repeat.set(6000 / 30, 6000 / 30);
  const grassTex = texOf('#93c66e', ['#7fb35a', '#a8d681', '#6fa24c', '#b7df8f'], 420, 6, 14, 6, 12);
  const paveTex = texOf('#e3d9c6', ['#cfc3ac', '#f1e9da', '#c2b59c'], 300, 10, 22, 10, 13);
  const parkTex = texOf('#86bd63', ['#6fa24c', '#9bcf76', '#5f9444', '#b0da87'], 420, 6, 14, 6, 14);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.MeshStandardMaterial({ color: 0xffffff, map: waterTex, roughness: 0.3, metalness: 0.1 }));
  on(t => { waterTex.offset.set(0, (t * 0.2) % 1); });
  const topPlane = (x0, x1, z0, z1, y, tex, cell) => { const tx = tex.clone(); tx.needsUpdate = true; tx.repeat.set((x1 - x0) / cell, (z1 - z0) / cell); const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.95 })); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y + 0.03, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); return m; };
  sea.rotation.x = -Math.PI / 2; sea.receiveShadow = true; scene.add(sea);
  const stone = kit.mat(0xb9b2a5), grass = kit.mat(0x93c66e), pave = kit.mat(0xe3d9c6), park = kit.mat(0x86bd63);
  const land = (x0, x1, z0, z1, top, m = grass) => { const b = kit.box(ground, [x1 - x0, top + 3, z1 - z0], 0, [(x0 + x1) / 2, -3, (z0 + z1) / 2], { material: m }); return b; };
  const Z0 = -260, Z1 = 1400;
  land(-2600, -RIVER_HW, Z0, 8, 2);                  // west low bank
  land(-2600, -80, 8, Z1, 10, park);                 // west park terrace
  land(-80, -RIVER_HW, 8, Z1, 2);                    // strip in front of terrace
  land(RIVER_HW, 2600, -15, Z1, 4.5);                // east low promenade
  land(RIVER_HW, 2600, Z0, -15, 10, pave);           // east road plateau
  topPlane(-RIVER_HW - 8, -RIVER_HW, Z0, Z1, 2.06, paveTex, 3.5); topPlane(RIVER_HW, RIVER_HW + 8, -15, Z1, 4.56, paveTex, 3.5);
  topPlane(-1400, -RIVER_HW, Z0, 8, 2, grassTex, 14); topPlane(-1400, -80, 8, 1400, 10, parkTex, 14); topPlane(-80, -RIVER_HW, 8, 1400, 2, grassTex, 14);
  topPlane(RIVER_HW, 1400, -15, 1400, 4.5, grassTex, 14); topPlane(RIVER_HW, 1400, Z0, -15, 10, paveTex, 10);
  // clouds
  { const r = rng(77), cm = kit.mat(0xffffff, { unique: true, emissive: 0xffffff, emissiveIntensity: 0.25 }); cloudMat = cm; const cg = new THREE.Group(); scene.add(cg);
    for (let n = 0; n < 70; n++) { const x = (r() - 0.5) * 1600, z = (r() - 0.5) * 1600, y = 110 + r() * 120; for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(14 + r() * 14, 0), cm); m.position.set(x + (k - 1.5) * 18, y + r() * 8, z + (r() - 0.5) * 14); m.scale.y = 0.55; cg.add(m); } }
    on(t => { cg.position.x = t * 4; }); }
  // promenade paving strips at the water's edge
  // terrace / plateau retaining walls (stone faces)
  kit.box(ground, [1.2, 8, Z1 - 8], 0, [-80.6, 2, (Z1 + 8) / 2], { material: stone });
  kit.box(ground, [2600, 5.5, 1.2], 0, [1300 + RIVER_HW, 4.5, -15.6], { material: stone });
  // road on the plateau: along Z at x = 96, then east along z = -60
  const road = kit.mat(0x5b6066), line = kit.mat(0xf4f1ea);
  kit.box(ground, [12, 0.12, 250], 0, [96, 10, -138], { material: road });
  kit.box(ground, [2000, 0.12, 12], 0, [1096, 10, -60], { material: road });
  for (let z = -255; z < -20; z += 8) kit.box(ground, [0.3, 0.14, 4], 0, [96, 10, z], { material: line });
  const cars = [];
  for (let n = 0; n < 22; n++) cars.push({ c: kit.car(scene, [0, 0, 0], P.cars[(n * 3) % 7], 0), s0: n * 19, v: 13 + (n % 4) * 2, lane: n % 2 ? 1 : -1 });
  const carPos = s => (s < 200 ? [96, s - 245] : [96 + (s - 200), -60]);

  // city of new towers on both sides + far mountains
  kit.city(scene, [-900, -240, -200, 700], { seed: 4, minH: 20, maxH: 150, cell: 34, fill: 0.55 });
  kit.city(scene, [200, -240, 900, 700], { seed: 8, minH: 20, maxH: 160, cell: 34, fill: 0.55 });
  {
    const r = rng(17), rock = kit.mat(0x93a3a6, { roughness: 0.95 }), green = kit.mat(0x6f9a6a, { roughness: 0.95 });
    for (let n = 0; n < 30; n++) {
      const a = (n / 30) * Math.PI * 2 + r() * 0.2, d = 1500 + r() * 400, h = 220 + r() * 260, rad = 300 + r() * 200;
      const m = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 6 + Math.floor(r() * 3)), n % 2 ? rock : green);
      m.position.set(Math.cos(a) * d, h / 2 - 5, Math.sin(a) * d); m.rotation.y = r() * 3; scene.add(m);
    }
  }

  // trees, lamps, benches, flower beds along both promenades
  const instGeo = (geo, material, list) => {
    const m = new THREE.InstancedMesh(geo, material, Math.max(1, list.length)), d = new THREE.Object3D();
    list.forEach((o, i) => { d.position.set(...o.p); d.rotation.set(0, o.r || 0, 0); d.scale.set(...(o.s || [1, 1, 1])); d.updateMatrix(); m.setMatrixAt(i, d.matrix); });
    m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  };
  const trees = [], lamps = [], beds = [];
  {
    const r = rng(5);
    for (let z = -250; z < 700; z += 5.5) {
      for (const sd of [-1, 1]) {
        const y = sd < 0 ? (z > 8 ? 2 : 2) : (z > -15 ? 4.5 : 10);
        const xe = sd * (RIVER_HW + 1.5);
        if (Math.abs(z - (sd < 0 ? -4 : -4)) < 26 && false) continue;
        const nearBridge = Math.abs(z) < 30;
        if ((Math.round(z / 5.5) % 2 === 0)) lamps.push({ p: [xe, y, z] });
        if (!nearBridge || r() > 0.6) trees.push({ p: [sd * (RIVER_HW + 9 + r() * 3), y, z + r() * 2], s: [1.3 + r() * 0.5, 1.3 + r() * 0.6, 1.3 + r() * 0.5], r: r() * 3 });
        if (r() > 0.55) beds.push({ p: [sd * (RIVER_HW + 5.5), y, z], s: [1.6, 0.6, 2.6] });
      }
    }
    for (let n = 0; n < 260; n++) { const x = -86 - r() * 300, z = 14 + r() * 500; trees.push({ p: [x, 10, z], s: [1.6 + r(), 1.6 + r(), 1.6 + r()], r: r() * 3 }); }
    for (let n = 0; n < 160; n++) { const x = 70 + r() * 200, z = -8 + r() * 400; if (Math.abs(x - 96) < 10) continue; trees.push({ p: [x, 4.5, z], s: [1.5 + r(), 1.5 + r(), 1.5 + r()], r: r() * 3 }); }
    for (let n = 0; n < 120; n++) { const x = -64 - r() * 200, z = -240 + r() * 240; trees.push({ p: [x, 2, z], s: [1.5 + r(), 1.5 + r(), 1.5 + r()], r: r() * 3 }); }
  }
  instGeo(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6).translate(0, 0.8, 0), kit.mat(P.trunk), trees);
  instGeo(new THREE.IcosahedronGeometry(1.3, 0).translate(0, 2.4, 0), kit.mat(P.tree), trees);
  instGeo(new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6).translate(0, 2.1, 0), kit.mat(0x3a3f47), lamps);
  instGeo(new THREE.BoxGeometry(0.6, 0.3, 0.6).translate(0, 4.3, 0), kit.mat(0xfff2c4, { emissive: 0xffe08a, emissiveIntensity: 0.5 }), lamps);
  instGeo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xe86a8c), beds.filter((_, i) => i % 2));
  instGeo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), kit.mat(0xf2c14e), beds.filter((_, i) => !(i % 2)));
  // water flecks drifting downstream
  const flecks = [];
  for (let n = 0; n < 320; n++) { const m = kit.box(scene, [1.4, 0.1, 0.5], 0xeaf6fb, [0, 0.05, 0]); m.castShadow = false; flecks.push({ m, x: -54 + ((n * 37) % 108) + (n % 7) * 0.3, z0: (n * 53) % 500 - 250 }); }
  const boats = [];
  for (let n = 0; n < 8; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [3, 1.1, 9], 0xf6f2e8, [0, 0, 0]); kit.box(g, [2.4, 1.3, 4], [0xe86a5c, 0x4f8fd6, 0xf2c14e, 0x6cc3a0][n % 4], [0, 1.1, -0.5]);
    kit.box(g, [2.6, 0.2, 4.4], 0x3a3f47, [0, 2.4, -0.5]);
    boats.push({ g, x: [-22, -12, 18, 26][n % 4], z0: n * 67, v: (n % 2 ? 1 : -1) * (4 + (n % 3)) });
  }
  on(t => boats.forEach(b => { const z = -250 + ((((b.z0 + b.v * t) % 500) + 500) % 500); b.g.position.set(b.x, 0.1 + 0.15 * Math.sin(t * 2 + b.z0), z); b.g.rotation.y = b.v > 0 ? 0 : Math.PI; b.g.rotation.z = 0.04 * Math.sin(t * 1.7 + b.z0); }));
  on(t => flecks.forEach(f => f.m.position.set(f.x, 0.05, -250 + (((f.z0 + 250) + t * 6) % 500))));

  // joggers / strollers on the promenades
  const prom = [];
  for (let n = 0; n < 34; n++) { const sd = n % 2 ? 1 : -1; prom.push({ p: kit.person(scene, [0, 0, 0]), sd, x: sd * (RIVER_HW + 3 + (n % 3) * 1.1), z0: -230 + n * 23, v: (n % 3 ? 1 : -1) * (1.4 + (n % 4) * 0.6) }); }

  // ---------------- the naive beam + stairs ----------------
  const naive = new THREE.Group(); scene.add(naive);
  const grey = kit.mat(0x9aa1a8);
  kit.box(naive, [124, 1.0, 4], 0, [0, 4.2, 0], { material: grey });
  for (const sd of [-1, 1]) kit.box(naive, [124, 1.0, 0.15], 0, [0, 5.2, sd * 1.9], { material: grey });
  for (const x of [-30, 0, 30]) kit.box(naive, [2, 4.2, 2], 0, [x, 0, 0], { material: grey });
  const beamWalkers = [0, 1, 2, 3].map(n => kit.person(naive, [0, 5.2, n % 2 ? 0.8 : -0.8]));
  const stairs = new THREE.Group(); scene.add(stairs);
  const stairFlights = [];
  const flight = (a, b, steps = 14) => {
    const g = new THREE.Group(); stairs.add(g);
    for (let k = 0; k < steps; k++) { const f = k / steps; kit.box(g, [Math.abs(b[0] - a[0]) / steps + 0.3, Math.abs(b[1] - a[1]) / steps + 0.05, 3], 0, [lerp(a[0], b[0], f), Math.min(a[1], b[1]) + Math.abs(b[1] - a[1]) * (b[1] > a[1] ? f : 1 - f) - 0.05, lerp(a[2], b[2], f)], { material: kit.mat(0xc9c2b6) }); }
    stairFlights.push({ g, a, b }); return g;
  };
  // west: from beam end down to bank and up to the park; east: up to the road plateau
  flight([-62, 5.2, 0], [-76, 2, 0]); flight([-62, 5.2, 3], [-62, 10, 20], 12); flight([62, 5.2, 0], [74, 4.5, 0], 6); flight([62, 5.2, -3], [64, 10, -22], 12);
  const climbers = [];
  stairFlights.forEach((s, n) => { for (let k = 0; k < 3; k++) climbers.push({ p: kit.person(stairs, [0, 0, 0]), s, ph: k / 3 + n * 0.1 }); });

  // connection pads (glowing discs) at the four levels
  const PADS = [[-100, 2, -4, '#ffd27a'], [100, 4.5, -6, '#a8f0b4'], [-100, 10, 16, '#8fd3ff'], [100, 10, -20, '#ffb0c8']];
  const pads = PADS.map(([x, y, z, c]) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 0.3, 24), kit.mat(new THREE.Color(c).getHex(), { unique: true, emissive: new THREE.Color(c).getHex(), emissiveIntensity: 0.6 })); m.position.set(x, y + 0.15, z); scene.add(m); m.visible = false; return m; });
  const poles = PADS.map(([x, y, z, c]) => { const m = kit.rod(scene, [x, 0.1, z], [x, y + 0.4, z], 0.5, 0, { material: kit.mat(new THREE.Color(c).getHex(), { emissive: new THREE.Color(c).getHex(), emissiveIntensity: 0.5 }) }); m.visible = false; return m; });

  // route lines (S4) and noodles (S5)
  const routeCols = [0xffd27a, 0xa8f0b4, 0x8fd3ff, 0xffb0c8, 0xff8a5c];
  const ROUTES = [[0, 1], [2, 3], [0, 3], [2, 1], [0, 1]];
  const routes = ROUTES.map(([a, b], n) => {
    const A = PADS[a], B = PADS[b], r = rng(40 + n), pts = [];
    for (let k = 0; k <= 6; k++) { const f = k / 6; pts.push(new THREE.Vector3(lerp(A[0], B[0], f), lerp(A[1], B[1], f) + Math.sin(Math.PI * f) * (5 + n * 3) + 0.8, lerp(A[2], B[2], f) + (k > 0 && k < 6 ? (r() - 0.5) * 22 : 0))); }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.9, 8);
    const m = new THREE.Mesh(geo, kit.mat(routeCols[n], { unique: true, emissive: routeCols[n], emissiveIntensity: 0.5 })); m.castShadow = true; scene.add(m); m.visible = false;
    return m;
  });
  const noodles = [];
  for (let n = 0; n < 12; n++) {
    const r = rng(90 + n), pts = [];
    for (let k = 0; k <= 7; k++) pts.push(new THREE.Vector3(-100 + k * 200 / 7, 4 + r() * 18, (r() - 0.5) * 40));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.8, 7), kit.mat(0x8e959c, { metalness: 0.3, roughness: 0.5 })); m.castShadow = true; scene.add(m); m.visible = false;
    noodles.push(m);
  }
  const growTube = (m, k) => { const g = m.geometry; g.setDrawRange(0, Math.round(120 * clamp(k)) * (g.parameters.radialSegments) * 6); m.visible = k > 0.002; };

  // the Chinese knot ornament (S6)
  const knot = new THREE.Group(); knot.position.set(-10, 20, 30); scene.add(knot);
  const red = 0xd23a2e;
  { const k = new THREE.Mesh(new THREE.TorusKnotGeometry(4, 0.9, 160, 12, 3, 4), kit.mat(red, { roughness: 0.6 })); k.castShadow = true; knot.add(k);
    const k2 = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.5, 8, 24), kit.mat(red)); k2.position.y = 6.6; knot.add(k2);
    kit.box(knot, [0.3, 3, 0.3], red, [0, -9, 0]);
    const ts = new THREE.Mesh(new THREE.ConeGeometry(1.3, 5, 10), kit.mat(0xb82e25)); ts.position.y = -9.4; knot.add(ts);
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), kit.mat(0xf2c14e, { metalness: 0.4, roughness: 0.4 })); bead.position.y = -5.4; knot.add(bead); }
  knot.visible = false;

  // ---------------- the bridge: three swept red truss walkways ----------------
  const redM = kit.mat(0xd23a2e, { roughness: 0.7 }), redD = kit.mat(0xb02a22, { roughness: 0.7 }), deckM = kit.mat(0xe7a48f, { roughness: 0.9 });
  [redM, redD, deckM].forEach(m => (m.side = THREE.DoubleSide));
  const bridge = new THREE.Group(); scene.add(bridge);
  const parts = STRANDS.map(st => {
    const w = st.w / 2;
    const body = new THREE.Mesh(sweep(st, [[-w, 0], [-w, -0.9], [w, -0.9], [w, 0]]), redM);
    const top = new THREE.Mesh(sweep(st, [[-w + 0.25, 0.03], [w - 0.25, 0.03], [w - 0.25, 0.06], [-w + 0.25, 0.06]]), deckM);
    const ch = (s, h, r) => new THREE.Mesh(sweep(st, [[s - r, h - r], [s + r, h - r], [s + r, h + r], [s - r, h + r]], 200), redD);
    const chords = [ch(-w, 1.35, 0.14), ch(w, 1.35, 0.14), ch(-w, -0.9, 0.16), ch(w, -0.9, 0.16)];
    const mem = trussMembers(st, redD, 2.2, 1.35);
    const lowMem = trussMembers(st, redD, 2.2, -0.9); lowMem.visible = true;
    const led = ledStrip(st);
    [body, top, ...chords].forEach(m => { m.castShadow = true; m.receiveShadow = true; bridge.add(m); });
    bridge.add(mem, led);
    return { st, body, top, chords, mem, led };
  });
  const bridgeMeshes = []; parts.forEach(p => [p.body, p.top, ...p.chords].forEach(m => bridgeMeshes.push(m)));
  const growBridge = k => parts.forEach((p, n) => {
    const kk = clamp(k * 1.15 - n * 0.075);
    [p.body, p.top, ...p.chords].forEach(m => growSweep(m, kk));
    p.mem.count = Math.round(p.mem.userData.total * kk); p.mem.visible = kk > 0.002;
  });
  // supports: legs under the low points of the strands
  const legs = new THREE.Group(); scene.add(legs);
  for (const [st, xs] of [[SA, [-34, 0, 34]], [SB, [-40, 6, 40]], [SC, [-48, 52]]]) for (const x of xs) {
    const u = uAtX(st, x), p = fr(st, u).p; kit.rod(legs, [p.x, 0, p.z], [p.x, p.y - 0.9, p.z], 0.7, 0, { material: redD, shadow: true });
  }

  // people on the strands
  const walkers = [];
  { const r = rng(61); for (let n = 0; n < 54; n++) { const st = STRANDS[n % 3]; walkers.push({ p: kit.person(scene, [0, 0, 0]), st, u0: r(), v: (r() > 0.5 ? 1 : -1) * (1.0 + r() * 0.6) / st.len, lat: (r() - 0.5) * (st.w - 1.4) }); } }
  const placeOn = (o, st, u, lat = 0, lift = 0) => { const f = fr(st, u), p = deckPt(st, u, lat, 0.06); o.position.set(p.x, p.y + lift, p.z); o.rotation.set(0, Math.atan2(-f.T.z, f.T.x), 0); };
  // two highlighted walkers (S9)
  const duo = [0xffd27a, 0x8fd3ff].map(c => { const p = kit.person(scene, [0, 0, 0], 1.25); p.children.forEach(m => (m.material = kit.mat(c))); const mk = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.9, 4), kit.mat(c, { emissive: c, emissiveIntensity: 0.6 })); mk.rotation.x = Math.PI; mk.position.y = 2.6; p.add(mk); p.visible = false; return p; });

  // Moebius band (S10)
  const mob = moebius(8, 3.2);
  const band = new THREE.Mesh(mob.geo, kit.mat(0xfaf6ee, { roughness: 0.8 })); band.material.side = THREE.DoubleSide; band.castShadow = true;
  const bandG = new THREE.Group(); bandG.position.set(-30, 22, 46); bandG.add(band); scene.add(bandG); bandG.visible = false;
  const stripe = new THREE.Mesh(moebius(8, 0.5).geo, kit.mat(red)); stripe.material.side = THREE.DoubleSide; stripe.scale.setScalar(1.002); bandG.add(stripe);
  const ant = kit.person(bandG, [0, 0, 0], 1.6); ant.children.forEach(m => (m.material = kit.mat(0x161616)));

  // ---------------- Gus + cat (S14-S15) ----------------
  const uCat0 = uAtX(SA, -22), uCat1 = uAtX(SA, 22);
  const gus = kit.pigeon(scene, 1.6); gus.visible = false;
  const tailOf = g => g.children.find(c => c.isMesh && c.geometry.type === 'BoxGeometry' && c.geometry.parameters.width === 0.6);
  const gusTail = tailOf(gus);
  const kitty = cat(kit, scene); kitty.scale.setScalar(1.25); kitty.visible = false;
  const fans = [];
  for (let n = 0; n < 10; n++) { const sd = n % 2 ? 1 : -1, x = -6 + Math.floor(n / 2) * 6; fans.push({ p: kit.person(scene, [0, 0, 0]), u: uAtX(SA, x), lat: sd * (SA.w / 2 - 0.55), sd }); }
  const runway = [];
  for (let n = 0; n < 22; n++) { const sd = n % 2 ? 1 : -1, x = -20 + Math.floor(n / 2) * 4; const m = kit.box(scene, [0.4, 0.12, 0.4], 0, [0, 0, 0], { material: kit.mat(0xfff2c4, { unique: true, emissive: 0xffe08a, emissiveIntensity: 1 }) }); runway.push({ m, u: uAtX(SA, x), sd, n: Math.floor(n / 2) }); }
  const gusF = kit.pigeon(scene, 1.4); gusF.visible = false;
  function fold(g) { g.children.forEach(c => { if (c.isGroup && c.userData.side) { c.rotation.x = 0.75 * c.userData.side; c.scale.set(1, 1, 0.5); } }); }
  const uGF = uAtX(SA, 6), GFf = fr(SA, uGF), GF = deckPt(SA, uGF, 0, 0.06);

  // night reflections (S16)
  const refl = [];
  for (let n = 0; n < 40; n++) { const m = kit.box(scene, [1.2, 0.05, 6], 0, [0, 0.06, 0], { material: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }) }); m.castShadow = false; m.visible = false; refl.push({ m, x: -54 + n * 2.7, st: STRANDS[n % 3] }); }

  // ---------------- overlays ----------------
  scene.add(camera);
  const hud = (text, h = 1.0, y = 4.6, color = '#ffffff') => { const l = kit.label(camera, text, [0, y, -10], h, { color }); l.visible = false; return l; };
  const lblBank = hud('BANKS', 1.0, 4.8, '#ffd27a'), lblRoad = hud('ROAD', 1.0, 4.8, '#ffb0c8'), lblPark = hud('PARK', 1.0, 4.8, '#8fd3ff');
  const lblStairs = hud('STAIRS...', 1.0, 4.8);
  const lblNoodle = hud('NOODLES?', 1.1, 4.8, '#ffd27a');
  const lblLuck = hud('LUCK', 1.1, 5.2, '#ffd27a');
  const lbl3 = hud('3 WALKWAYS', 0.95, 4.8);
  const lblSwap = hud('SWAP!', 1.0, 4.8, '#a8f0b4');
  const lblQuick = hud('QUICK', 0.9, 5.3, '#ffd27a'), lblLoop = hud('LONG LOOP', 0.9, 3.9, '#8fd3ff');
  const lblOne = hud('ONE SIDE?', 1.0, 4.8);
  const lblCeil = hud('TOP = CEILING', 0.85, 4.8, '#ffd27a');
  const lbl24 = hud('24 m', 1.2, 4.8), lbl185 = hud('185 m', 1.2, 4.8);
  const lbl2016 = hud('2016', 1.2, 4.8);
  const title = hud('LUCKY KNOT BRIDGE', 0.82, 5.6), sub = hud('Changsha · 2016', 0.6, 4.5);
  const bubTurn = kit.bubble(scene, 'My turn.', [0, 0, 0], 1.0); bubTurn.visible = false;
  const bubNext = kit.bubble(scene, 'Next?', [0, 0, 0], 0.95); bubNext.visible = false;
  const dimMat = kit.mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 });
  const peakU = (() => { let best = 0, bu = 0; for (let i = 0; i <= 400; i++) { const y = fr(SC, i / 400).p.y; if (y > best) { best = y; bu = i / 400; } } return bu; })();
  const peak = fr(SC, peakU).p;
  const dim24 = kit.rod(scene, [peak.x + 6, 0.1, peak.z + 4], [peak.x + 6, peak.y, peak.z + 4], 0.6, 0, { material: dimMat }); dim24.visible = false;
  const dim185 = kit.rod(scene, [-92.5, 30, 0], [92.5, 30, 0], 0.9, 0, { material: dimMat }); dim185.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)); dim185.position.set(-92.5, 30, 0); dim185.visible = false;
  const ticks = [-92.5, 92.5].map(x => { const m = kit.rod(scene, [x, 27, 0], [x, 33, 0], 0.4, 0, { material: dimMat }); m.visible = false; return m; });

  // ---------------- sky: day / night / golden ----------------
  const nightTex = (() => { const c = document.createElement('canvas'); c.width = 2; c.height = 512; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, '#1c2a5e'); gr.addColorStop(0.6, '#3f4a8a'); gr.addColorStop(1, '#7a5f96'); g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const nightFog = new THREE.Color('#3f4a8a');
  const NIGHT0 = T0(16), NIGHT1 = T0(17);
  let lastSky = null;

  // ---------------- state per frame ----------------
  const growK = t => t < T0(7) ? 0 : prog(t, T0(7) + 0.2, 2.6, ease.inOut);
  const tQuick = at(/^quick/i, T0(9)) ?? T0(9) + 1.4, tLoop = at(/^loop/i, T0(9)) ?? T0(9) + 2.4;
  const gusPhase = t => {   // S14-S15 path along A
    const a = T0(14), b = T0(15);
    if (t < a + 0.8) return { u: uCat0 - 0.004, mode: 'arrive' };
    if (t < b + 1.5) return { u: lerp(uCat0, uAtX(SA, 10), prog(t, a + 0.8, b + 1.5 - a - 0.8, ease.linear)), mode: 'strut' };
    if (t < b + 2.4) return { u: uAtX(SA, 10), mode: 'see' };
    return { u: lerp(uAtX(SA, 10), uAtX(SA, 4), prog(t, b + 2.4, 0.6)), mode: 'flee' };
  };
  const catU = t => lerp(uAtX(SA, 21), uAtX(SA, 13.5), prog(t, T0(15) + 1.2, D(15) - 1.0, ease.linear));

  on(t => {
    // ---- sky ----
    const night = t >= NIGHT0 && t < NIGHT1 ? prog(t, NIGHT0 - 0.1, 0.9) : 0;
    const gk = t >= NIGHT1 ? prog(t, T0(18) - 0.6, 1.6) : 0;
    if (night > 0.5) {
      if (lastSky !== 'night') { scene.background = nightTex; lastSky = 'night'; }
      scene.fog.color.copy(nightFog); hemi.intensity = 0.8; sun.intensity = 0.7; sea.material.color.setHex(0x5a6a9a); cloudMat.color.setHex(0x6a7298); cloudMat.emissiveIntensity = 0.05;
    } else {
      if (lastSky === 'night') { scene.background = nightTex.clone(); setGolden(gk > 0.5 ? gk - 0.01 : gk + 0.01); }
      lastSky = 'day'; setGolden(gk); sea.material.color.setHex(0xffffff); cloudMat.color.setHex(0xffffff); cloudMat.emissiveIntensity = 0.25; sun.intensity = 2.6 - 1.6 * night;
      if (gk < 0.001) hemi.intensity = 1.5;
    }
    const focus = [0, 5, 0];
    sun.target.position.set(...focus); sun.position.set(120 + 120 * gk, 200 - 140 * gk, 140);

    // ---- promenade people, cars ----
    prom.forEach((w, n) => { const z = -240 + ((((w.z0 + 240) + w.v * t) % 700) + 700) % 700; const y = w.sd < 0 ? 2 : (z > -15 ? 4.5 : 10); w.p.position.set(w.x, y + Math.abs(Math.sin(t * 8 + n)) * 0.12, z); w.p.rotation.y = w.v > 0 ? -Math.PI / 2 : Math.PI / 2; });
    cars.forEach(c => { const s = ((c.s0 + c.v * t) % 420 + 420) % 420, [x, z] = carPos(s); const along = s < 200; c.c.position.set(x + (along ? c.lane * 2.6 : 0), 10.05, z + (along ? 0 : c.lane * 2.6)); c.c.rotation.y = along ? -Math.PI / 2 : 0; });

    // ---- S1-S3 naive beam, pads, stairs ----
    const naiveOn = t >= T0(1) && t < T0(4);
    naive.visible = naiveOn;
    if (naiveOn) { const k = prog(t, T0(1), 1.0, ease.out); naive.position.set(0, 0, 0); naive.scale.set(k, 1, 1);
      beamWalkers.forEach((p, n) => { p.position.x = -50 + ((n * 27 + (t - T0(1)) * 1.2 * (n % 2 ? 1 : -1)) % 100 + 100) % 100; p.position.y = 4.7 + Math.abs(Math.sin(t * 4 + n)) * 0.06; p.rotation.y = n % 2 ? 0 : Math.PI; p.rotation.z = 0.12 * Math.sin(t * 2 + n); }); }
    const tBank = at(/^banks/i, T0(2)) ?? T0(2) + 0.8, tRoad = at(/^road/i, T0(2)) ?? T0(2) + 1.8, tPark = at(/^park/i, T0(2)) ?? T0(2) + 2.4;
    const padT = [tBank, tBank + 0.2, tPark, tRoad];
    pads.forEach((m, n) => { const show = t >= padT[n] && t < T0(7) + 0.8; m.visible = show; if (show) { m.scale.setScalar(Math.max(0.01, prog(t, padT[n], 0.4, ease.back)) * (1 + 0.08 * Math.sin(t * 6 + n))); } });
    poles.forEach((m, n) => { const show = t >= padT[n] && t < T0(4); m.visible = show; if (show) kit.growRod(m, prog(t, padT[n], 0.6, ease.out)); });
    vis(lblBank, t, tBank, tRoad); if (lblBank.visible) pop(lblBank, t, tBank);
    vis(lblRoad, t, tRoad, tPark); if (lblRoad.visible) pop(lblRoad, t, tRoad);
    vis(lblPark, t, tPark, T0(3)); if (lblPark.visible) pop(lblPark, t, tPark);
    stairs.visible = t >= T0(3) && t < T0(4);
    if (stairs.visible) {
      stairFlights.forEach((s, n) => { const k = prog(t, T0(3) + 0.2 + n * 0.25, 0.5, ease.back); s.g.scale.set(1, Math.max(0.01, k), 1); });
      climbers.forEach((c, n) => { const f = ((t - T0(3)) * 0.22 + c.ph) % 1, a = c.s.a, b = c.s.b; c.p.position.set(lerp(a[0], b[0], f), lerp(a[1], b[1], f) + 0.05 + Math.abs(Math.sin(t * 9 + n)) * 0.18, lerp(a[2], b[2], f) + 0.6); c.p.rotation.z = 0.15; });
    }
    vis(lblStairs, t, T0(3) + 1.6, T0(4)); if (lblStairs.visible) pop(lblStairs, t, T0(3) + 1.6);

    // ---- S4-S5 routes and noodles ----
    routes.forEach((m, n) => { const on4 = t >= T0(4) && t < T0(7) + 1.0; if (!on4) { m.visible = false; return; }
      growTube(m, prog(t, T0(4) + 0.2 + n * 0.35, 1.0, ease.out) * (1 - prog(t, T0(7) + 0.1, 0.8)));
      const grey5 = prog(t, T0(5) + 0.1, 0.8); m.material.color.setHex(routeCols[n]).lerp(new THREE.Color(0x8e959c), grey5); m.material.emissiveIntensity = 0.5 * (1 - grey5); });
    noodles.forEach((m, n) => { const show = t >= T0(5) && t < T0(7) + 1.2; if (!show) { m.visible = false; return; }
      growTube(m, prog(t, T0(5) + n * 0.12, 0.9, ease.out) * (1 - prog(t, T0(7) + 0.2 + n * 0.05, 0.9)));
      m.position.set(0, 0.8 * Math.sin(t * 2.3 + n), 0.8 * Math.cos(t * 1.7 + n)); });
    vis(lblNoodle, t, T0(5) + 1.2, T0(6)); if (lblNoodle.visible) pop(lblNoodle, t, T0(5) + 1.2);

    // ---- S6 knot ----
    knot.visible = t >= T0(6) && t < T0(7) + 1.4;
    if (knot.visible) { const k = prog(t, T0(6) + 0.3, 0.8, ease.back) * (1 - prog(t, T0(7) + 0.4, 0.9, ease.in)); knot.scale.setScalar(Math.max(0.01, k)); knot.rotation.y = (t - T0(6)) * 1.2; knot.rotation.z = 0.15 * Math.sin(t * 2); }
    const tLuck = at(/^luck/i, T0(6)) ?? T0(6) + 3.5;
    vis(lblLuck, t, tLuck, T0(7)); if (lblLuck.visible) pop(lblLuck, t, tLuck);

    // ---- bridge growth ----
    const gK = growK(t);
    bridge.visible = legs.visible = gK > 0.001;
    growBridge(gK);
    const t3 = at(/^three/i, T0(7)) ?? T0(7) + 1.3;
    vis(lbl3, t, t3, T0(8)); if (lbl3.visible) pop(lbl3, t, t3);

    // ---- walkers on strands ----
    const gagZone = t >= T0(14) && t < T0(16);
    walkers.forEach((w, n) => {
      const u = ((w.u0 + w.v * (t - T0(7)) * (t >= T0(17) ? 1.6 : 1)) % 1 + 1) % 1;
      let show = t >= T0(7) + 1.5 && u > 0.04 && u < 0.96 && u < gK;
      if (gagZone && w.st === SA && u > 0.3 && u < 0.7) show = false;
      if (t >= T0(19) - 0.1 && w.st === SA && Math.abs(u - uGF) < 0.045) show = false;
      if (t >= T0(10) && t < T0(11) && w.st === SA) show = show && Math.abs(u - uAtX(SA, -53)) > 0.06;
      w.p.visible = show; if (!show) return;
      placeOn(w.p, w.st, u, w.lat, Math.abs(Math.sin(t * 7 + n)) * 0.1); if (w.v < 0) w.p.rotation.y += Math.PI;
    });
    // S8 swap label, S9 duo
    vis(lblSwap, t, T0(8) + 2.0, T0(9)); if (lblSwap.visible) pop(lblSwap, t, T0(8) + 2.0);
    const duoOn = t >= T0(9) && t < T0(10);
    duo.forEach((p, n) => { p.visible = duoOn; if (!duoOn) return; const st = n ? SC : SA; const k = prog(t, T0(9) + 0.3, D(9) - 0.3, ease.linear); const u = n ? lerp(0.12, 0.55, k) : lerp(0.12, 0.88, k); placeOn(p, st, u, 0, Math.abs(Math.sin(t * 9 + n)) * 0.15); p.scale.setScalar(1.7); });
    vis(lblQuick, t, tQuick, T0(10)); if (lblQuick.visible) pop(lblQuick, t, tQuick);
    vis(lblLoop, t, tLoop, T0(10)); if (lblLoop.visible) pop(lblLoop, t, tLoop);

    // ---- S10 Moebius ----
    bandG.visible = t >= T0(10) && t < T0(11);
    if (bandG.visible) { const k = prog(t, T0(10) + 0.1, 0.7, ease.back); bandG.scale.setScalar(Math.max(0.01, k)); bandG.rotation.set(0.35, (t - T0(10)) * 0.5, 0.1);
      const a = (t - T0(10)) * 2.6, w = mob.walk(a), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), w.n); ant.position.copy(w.p).addScaledVector(w.n, 0.02); ant.quaternion.copy(q); }
    const tOne = at(/^side/i, T0(10)) ?? T0(10) + 2.8;
    vis(lblOne, t, tOne - 0.3, T0(11)); if (lblOne.visible) pop(lblOne, t, tOne - 0.3);
    const tUnder = at(/^underside/i, T0(11)) ?? T0(11) + 3;
    vis(lblCeil, t, tUnder - 0.2, T0(12)); if (lblCeil.visible) pop(lblCeil, t, tUnder - 0.2);

    // ---- S12 / S13 dimensions ----
    const t24 = at(/^24/, T0(12)) ?? T0(12) + 1.2;
    vis(lbl24, t, t24, T0(13)); if (lbl24.visible) pop(lbl24, t, t24);
    dim24.visible = t >= T0(12) + 0.3 && t < T0(13); if (dim24.visible) kit.growRod(dim24, prog(t, T0(12) + 0.3, 1.0, ease.out));
    const t185 = at(/^185/, T0(13)) ?? T0(13) + 2;
    vis(lbl185, t, t185, T0(14)); if (lbl185.visible) pop(lbl185, t, t185);
    const d185 = t >= T0(13) + 0.3 && t < T0(14); dim185.visible = d185; ticks.forEach(m => (m.visible = d185));
    if (d185) { const k = prog(t, T0(13) + 0.3, 1.4, ease.out); dim185.scale.y = Math.max(1e-3, 185 * k); }

    // ---- S14-S15 Gus catwalk ----
    const gOn = t >= T0(14) && t < T0(16);
    gus.visible = gOn; fans.forEach(f => (f.p.visible = gOn)); runway.forEach(r => (r.m.visible = gOn));
    if (gOn) {
      const ph = gusPhase(t);
      const f = fr(SA, ph.u), p = deckPt(SA, ph.u, 0, 0.06);
      let lift = 0, yaw = Math.atan2(-f.T.z, f.T.x);
      if (ph.mode === 'strut') { lift = Math.abs(Math.sin(t * 7)) * 0.18; gus.rotation.z = 0.08 * Math.sin(t * 7); }
      else gus.rotation.z = 0;
      if (ph.mode === 'see') { yaw += 0; gus.rotation.z = -0.15; }
      if (ph.mode === 'flee') { const k = prog(t, T0(15) + 2.4, 1.4, ease.in); lift = 9 * k; yaw += Math.PI; }
      gus.position.set(p.x, p.y + lift, p.z); gus.rotation.y = yaw;
      gus.userData.flap(t, ph.mode === 'flee' || ph.mode === 'arrive');
      if (ph.mode === 'strut' || ph.mode === 'see') fold(gus);
      gusTail.rotation.z = ph.mode === 'strut' ? 0.4 + 0.1 * Math.sin(t * 7) : 0.25;
      gusTail.position.y = ph.mode === 'strut' ? 0.85 : 0.62;
      fans.forEach((fa, n) => { const pp = deckPt(SA, fa.u, fa.lat, 0.06); const ff = fr(SA, fa.u); fa.p.position.set(pp.x, pp.y + (t > T0(14) + 1 ? Math.max(0, Math.sin(t * 9 + n)) * 0.25 : 0), pp.z); fa.p.rotation.y = Math.atan2(-ff.T.z, ff.T.x) + fa.sd * Math.PI / 2; });
      runway.forEach(r => { const pp = deckPt(SA, r.u, r.sd * (SA.w / 2 - 0.25), 0.07); r.m.position.copy(pp); r.m.material.emissiveIntensity = 0.3 + 1.2 * Math.max(0, Math.sin(t * 8 - r.n * 0.8)); });
    }
    kitty.visible = t >= T0(15) + 1.0 && t < T0(16);
    if (kitty.visible) { const u = catU(t), f = fr(SA, u), p = deckPt(SA, u, 0, 0.06); kitty.position.copy(p); kitty.rotation.y = Math.atan2(-f.T.z, f.T.x) + Math.PI;
      kitty.userData.legs.forEach((l, n) => (l.rotation.z = 0.5 * Math.sin(t * 9 + (n % 2 ? 0 : Math.PI) + (n > 1 ? Math.PI : 0))));
      kitty.userData.tail.rotation.z = 0.2 * Math.sin(t * 3); }
    { kitty.updateMatrixWorld(true); const hp = kitty.localToWorld(new THREE.Vector3(0.7, 1.5, 0)); bubTurn.position.copy(hp); }
    vis(bubTurn, t, T0(15) + 2.2, T0(16)); if (bubTurn.visible) pop(bubTurn, t, T0(15) + 2.2);

    // ---- S16 night LEDs ----
    parts.forEach((p, n) => {
      const ledOn = t >= NIGHT0 + 0.3 && t < T0(19);
      p.led.visible = ledOn && night > 0.3 || (ledOn && t >= NIGHT1 && t < T0(18));
      if (!p.led.visible) return;
      const L = p.led.userData.list, c = new THREE.Color();
      L.forEach((o, i) => { const h = ((o.u * 5 - (t - NIGHT0) * 1.4 + n * 0.33) % 1 + 1) % 1; c.setHSL(h, 0.9, 0.6); p.led.setColorAt(i, c); });
      p.led.instanceColor.needsUpdate = true;
    });
    refl.forEach((r, n) => { r.m.visible = night > 0.5; if (!r.m.visible) return; const u = uAtX(r.st, r.x), q = fr(r.st, u).p; r.m.position.set(r.x, 0.06, q.z + 2 * Math.sin(t * 2 + n)); r.m.material.color.setHSL(((u * 3 - (t - NIGHT0) * 0.6) % 1 + 1) % 1, 0.9, 0.6); r.m.material.opacity = 0.35 + 0.25 * Math.sin(t * 5 + n); });
    const t16 = at(/^2016/, T0(17)) ?? T0(17) + 0.6;
    vis(lbl2016, t, t16, T0(18)); if (lbl2016.visible) pop(lbl2016, t, t16);
    vis(title, t, T0(18) + 0.3, T0(19)); if (title.visible) pop(title, t, T0(18) + 0.3);
    vis(sub, t, T0(18) + 0.8, T0(19)); if (sub.visible) pop(sub, t, T0(18) + 0.8);

    // ---- final Gus ----
    gusF.visible = t >= T0(19) - 0.05;
    if (gusF.visible) {
      const kk = prog(t, T0(19) - 0.05, 0.7, ease.out);
      gusF.position.set(GF.x + lerp(-2, 0, kk), GF.y + lerp(2.5, 0, kk), GF.z);
      const cp = finalCam ? V(finalCam(t, clamp((t - T0(19)) / 6)).pos) : camera.position, dx = cp.x - GF.x, dz = cp.z - GF.z;
      gusF.rotation.set(0, Math.atan2(-dz, dx) + 0.5 + Math.sin(t * 2.2) * 0.05, 0);
      gusF.userData.flap(t, kk < 0.97); if (kk >= 0.97) fold(gusF);
    }
    { gusF.updateMatrixWorld(true); let cr = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0); if (finalCam && t >= T0(19)) { const fc = finalCam(t, clamp((t - T0(19)) / 6)); cr = V(fc.look).sub(V(fc.pos)).cross(new THREE.Vector3(0, 1, 0)).normalize(); } const b = GF.clone().addScaledVector(cr, 1.5); bubNext.position.set(b.x, GF.y + 0.75, b.z); }
    vis(bubNext, t, T0(19) + 0.6, 1e9); if (bubNext.visible) pop(bubNext, t, T0(19) + 0.6);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera, { push: 0.2, drift: 0.5 }));
  const dp = (st, u, lat, h) => deckPt(st, u, lat, h).toArray();
  // S0 hook: racing low along the west promenade past lamps and trees, then swinging out over the river
  dir.follow(0, (t, u) => {
    const z = lerp(290, 4, ease.out(u) * 0.3 + 0.7 * u), x = -RIVER_HW - 2.6 + 16 * sm(0.62, 1, u) + 0.4 * Math.sin(t * 3), y = 3.4 + 6 * sm(0.55, 1, u);
    const lk = sm(0.5, 1, u);
    return { pos: [x, y, z], look: [lerp(-RIVER_HW - 1.5, 40, lk), lerp(1.6, 4, lk), lerp(z - 26, -10, lk)] };
  }, 64);
  const orbitF = (c, r0, r1, a0, a1, h0, h1, lookY = 0) => (t, u) => { const a = lerp(a0, a1, u), r = lerp(r0, r1, u); return { pos: [c[0] + Math.sin(a) * r, c[1] + lerp(h0, h1, u), c[2] + Math.cos(a) * r], look: [c[0], c[1] + lookY, c[2]] }; };
  dir
    // S1 naive beam: swing around it, people trudge
    .follow(T0(1), orbitF([0, 4, 0], 24, 19, -1.0, 0.15, 9, 7), 56)
    // S2-S3 rise up the west side past bank, park terrace; stairs grow
    .follow(T0(2), (t, u) => { const k = ease.inOut(u); return { pos: [lerp(-48, -22, k), lerp(4, 36, k), lerp(34, 42, k)], look: [lerp(-84, -8, k), lerp(4, 6, k), lerp(4, -6, k)] }; }, 60)
    .follow(T0(3), orbitF([62, 7, -8], 23, 19, -0.9, 0.6, 8, 5), 56)
    // S4-S5 routes over the river, then the noodle tangle
    .follow(T0(4), orbitF([0, 6, 0], 46, 32, 1.1, -1.0, 34, 18, -2), 58)
    // S6 the knot ornament, close
    .follow(T0(6), orbitF([-10, 19, 30], 21, 18, -0.9, 0.9, 1, 4), 52)
    // S7 strands grow, wide view rising
    .add({ t0: T0(7), from: { pos: [-46, 10, 56], look: [0, 9, 0] }, to: { pos: [14, 30, 62], look: [0, 9, 0] }, push: 0.1, drift: 0.6, fov: 58 })
    // S8 close along strand C's truss
    .follow(T0(8), (t, u) => { const uu = lerp(0.18, 0.36, u); return { pos: dp(SC, uu, 6.2, 2.2), look: dp(SC, uu + 0.05, 0, 0.8) }; }, 60)
    // S9 the two walkers, tracked from beside the river
    .follow(T0(9), (t, u) => { const x = lerp(-72, 0, u); return { pos: [x - 4, 13, 30], look: [x + 14, 8, 0] }; }, 56)
    // S10 orbit the Moebius band
    .follow(T0(10), (t, u) => { const a = lerp(0.0, 2.0, u), c = bandG.position; return { pos: [c.x + Math.sin(a) * 17, c.y + 4, c.z + Math.cos(a) * 17], look: [c.x, c.y - 1, c.z] }; }, 54)
    // S11 along strand A toward the crossing where C passes overhead, looking up at its underside
    .follow(T0(11), (t, u) => { const ux = uAtX(SA, lerp(-76, -50, u)); return { pos: dp(SA, ux, 0.6, 1.7), look: dp(SC, uAtX(SC, lerp(-56, -44, u)), 0, -1.0) }; }, 64)
    // S12 tilt up from the water to the high loop
    .follow(T0(12), (t, u) => { const k = ease.inOut(u), a = lerp(-0.3, 0.3, u); return { pos: [peak.x + 47 * Math.sin(0.6 + a), lerp(3, 20, k), peak.z + 47 * Math.cos(0.6 + a)], look: [peak.x, lerp(6, 22, k), peak.z] }; }, 60)
    // S13 fly along the whole knot
    .follow(T0(13), (t, u) => ({ pos: [lerp(-100, 60, u), 26, 70], look: [lerp(-50, 40, u), 9, 0] }), 62)
    // S14 Gus steps onto the runway: low, behind him, swaying side to side
    .follow(T0(14), (t, u) => { const ph = gusPhase(t), f = fr(SA, ph.u); const c = deckPt(SA, ph.u, 0, 0.9); return { pos: c.clone().addScaledVector(f.T, lerp(7.5, 4.6, Math.sqrt(u))).addScaledVector(f.S, lerp(-0.9, 0.9, u)).add(new THREE.Vector3(0, 1.0, 0)).toArray(), look: c.toArray() }; }, 56)
    // S15 cat arrives: from beside the deck, high enough to clear the parapet
    .follow(T0(15), (t, u) => { const gu = gusPhase(Math.min(t, T0(15) + 2.4)).u, f = fr(SA, gu), c = deckPt(SA, gu, 0, 0.9); return { pos: c.clone().addScaledVector(f.T, lerp(-5.2, -3.8, u)).addScaledVector(f.S, lerp(1.0, 0.4, u)).add(new THREE.Vector3(0, 1.5, 0)).toArray(), look: c.clone().addScaledVector(f.T, 4).toArray() }; }, 56)
    // S16 night: swing low over the water toward the lit knot
    .follow(T0(16), orbitF([0, 10, 0], 52, 40, -0.8, 0.55, -5, 0), 60)
    // S17-S18 crowds then golden hero
    .follow(T0(17), (t, u) => { const k = 0.3 * ease.inOut(u) + 0.7 * u; return { pos: [lerp(72, -56, k), lerp(10, 28, k), lerp(34, 80, k)], look: [lerp(30, 0, k), lerp(8, 12, k), 0] }; }, 58)
    // S19 Gus on strand A, camera arcs in toward him
    .follow(T0(19), finalCam = (t, u) => {
      const a = lerp(-0.45, 0.32, u), r = lerp(6.3, 5.6, u);
      const out = GFf.T.clone().multiplyScalar(Math.cos(a)).addScaledVector(GFf.S, Math.sin(a));
      const pos = GF.clone().addScaledVector(out, r).add(new THREE.Vector3(0, 2.35, 0));
      return { pos: pos.toArray(), look: [GF.x, GF.y + 2.8, GF.z] };
    }, 50);
  const punchAt = [at(/^banks/i, T0(2)), at(/^stairs/i, T0(3)), at(/^noodles/i, T0(5)), at(/^knot/i, T0(6)), at(/^three/i, T0(7)), at(/^swap/i, T0(8)), at(/^side/i, T0(10)), at(/^underside/i, T0(11)), at(/^24/, T0(12)), at(/^185/, T0(13)), at(/^catwalk/i, T0(14)), at(/^cat$/i, T0(15)), at(/^LED/i, T0(16)), at(/^2016/, T0(17)), T0(18) + 0.3];
  dir.punch(punchAt.filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [at(/^banks/i, T0(2)), at(/^road/i, T0(2)), at(/^park/i, T0(2)), T0(3) + 1.6, T0(5) + 1.2, at(/^luck/i, T0(6)), at(/^three/i, T0(7)), T0(8) + 2.0, at(/^side/i, T0(10)), at(/^24/, T0(12)), at(/^185/, T0(13)), T0(15) + 2.2, at(/^2016/, T0(17)), T0(18) + 0.3, T0(19) + 0.6].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(1) + 0.9, type: 'thud' }, { t: T0(7) + 2.6, type: 'ding' }, { t: T0(16) + 0.6, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // ---------------- self-check: camera never inside the bridge or below ground ----------------
  {
    const upd = t => updaters.forEach(f => f(t));
    const bad = [];
    const gy = (x, z) => x < -RIVER_HW ? (x < -80 && z > 8 ? 10 : 2) : x > RIVER_HW ? (z < -15 ? 10 : 4.5) : 0;
    for (let t = 0; t < END; t += 0.1) {
      upd(t); dir.apply(t);
      const c = camera.position;
      if (c.y < gy(c.x, c.z) + 1.0) bad.push(`t=${t.toFixed(1)} ground`);
      if (bridge.visible) for (const st of STRANDS) { const u = uAtX(st, c.x), f = fr(st, u), d = c.clone().sub(f.p); const lat = d.dot(f.S), h = d.dot(f.U); if (Math.abs(lat) < st.w / 2 + 0.4 && h > -1.4 && h < 1.6 && u > 0.02 && u < 0.98) bad.push(`t=${t.toFixed(1)} in ${st.name}`); }
    }
    console.error('lucky-knot self-check: ' + (bad.length ? bad.slice(0, 40).join(' | ') : 'camera clear'));
    upd(0);
  }
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
