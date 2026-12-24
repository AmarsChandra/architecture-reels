// Kunsthaus Graz — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 1 m. River Mur runs along Z at x -75..-30. Old town + Schlossberg (Clock Tower) on the -x bank,
// the Kunsthaus lot (Lend) on the +x bank. Compass: -x = east, +z = north.
import { withFollow, instBoxes, roofGeo, BC, blobPoint, blobNormal, morphSurface, seamTexture, tram, clockTower } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const W = words || [];
  const at = (re, after = 0) => (W.find(w => w.s >= after && re.test(w.w)) || {}).s;
  scene.fog.near = 320; scene.fog.far = 1300;
  const labels = [];
  const L = (text, pos, h, o) => { const l = kit.label(scene, text, pos, h, o); l.visible = false; labels.push(l); return l; };
  const B = (text, pos, h) => { const b = kit.bubble(scene, text, pos, h); b.visible = false; labels.push(b); return b; };
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const show = (o, t, a, b) => { o.visible = t >= a && t < b; if (o.visible) pop(o, t, a); };

  // ---------------- world: banks, river, roads ----------------
  kit.water(scene, [5000, 5000], [0, -3, 0]);
  const land = (x0, x1, z0, z1, c = P.ground) => kit.box(scene, [x1 - x0, 12, z1 - z0], c, [(x0 + x1) / 2, -12, (z0 + z1) / 2]);
  land(-1500, -75, -1500, 1500, 0xe3d8c2); land(-30, 1500, -1500, 1500, 0xe3d8c2);
  const ASPH = 0x5d6268;
  kit.box(scene, [16, 0.06, 3000], ASPH, [-22, 0, 0]);                       // Lendkai
  kit.box(scene, [15, 0.06, 3000], ASPH, [-88, 0, 0]);                       // old-town embankment road
  for (const x of [-24, -20.5]) kit.box(scene, [0.25, 0.08, 3000], 0x9aa0a6, [x, 0, 0]);   // tram rails (one per track)
  kit.box(scene, [70, 0.08, 100], 0xd9d4cb, [27, 0, -2]);                     // plaza around the lot
  kit.box(scene, [0.4, 0.1, 3000], 0xf2f2f2, [-22.2, 0, 0]);
  const bridge = new THREE.Group(); scene.add(bridge);
  kit.box(bridge, [52, 1.4, 13], 0xcfc8bb, [-52.5, -1.1, -66]);
  for (const z of [-72.3, -59.7]) kit.box(bridge, [52, 1.1, 0.4], 0x7d848b, [-52.5, 0.3, z]);
  // riverside trees
  const rT = rng(5);
  for (let z = -400; z < 400; z += 11) { if (Math.abs(z + 66) < 10) continue; kit.tree(scene, [-33 + rT() * 1.5, 0, z + rT() * 4], 1.3 + rT() * 0.5); kit.tree(scene, [-77 - rT() * 1.5, 0, z + rT() * 4], 1.3 + rT() * 0.5); }

  // ---------------- Schlossberg + Clock Tower ----------------
  const HILL = { x: -205, z: -30, r: 80, h: 70 };
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), kit.mat(0x8fbf6a)); hill.scale.set(HILL.r, HILL.h, HILL.r); hill.position.set(HILL.x, 0, HILL.z); hill.receiveShadow = true; scene.add(hill);
  const hillY = (x, z) => { const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r; return d < 1 ? HILL.h * Math.sqrt(1 - d * d) : 0; };
  for (let n = 0; n < 70; n++) { const a = rT() * Math.PI * 2, d = 15 + rT() * 60, x = HILL.x + Math.cos(a) * d, z = HILL.z + Math.sin(a) * d; kit.tree(scene, [x, hillY(x, z) - 1.5, z], 2.2 + rT()); }
  const CT = V3(-163, 0, -30); CT.y = hillY(CT.x, CT.z) - 2;
  const clock = clockTower(kit, scene, [CT.x, CT.y, CT.z]);
  const ctTarget = V3(CT.x, CT.y + 12, CT.z);

  // ---------------- houses with red roofs (instanced) ----------------
  const walls = [], roofs = [], rH = rng(11);
  const WALLC = [0xf1e6cc, 0xeedfc2, 0xf3d9c4, 0xe9e3d6, 0xf2e4b3, 0xe6d2c0], ROOFC = [0xc65a3a, 0xb94f34, 0xd0663f, 0xa9472f];
  const addHouse = (x, z, cell) => {
    const w = cell * (0.62 + rH() * 0.28), d = cell * (0.62 + rH() * 0.28), h = 8 + rH() * 8, rh = 3.5 + rH() * 3;
    walls.push({ p: [x, 0, z], s: [w, h, d], c: WALLC[Math.floor(rH() * WALLC.length)] });
    roofs.push({ p: [x, h, z], s: [w + 0.8, rh, d + 0.8], c: ROOFC[Math.floor(rH() * ROOFC.length)] });
  };
  for (let x = -100; x > -420; x -= 15) for (let z = -330; z < 330; z += 15) {
    if (Math.hypot(x - HILL.x, z - HILL.z) < HILL.r + 6 || rH() > 0.9) { rH(); continue; }
    addHouse(x - 7 + (rH() - 0.5) * 2, z + 7, 15);
  }
  for (let x = 72; x < 420; x += 16) for (let z = -330; z < 330; z += 16) { if (rH() > 0.88) continue; addHouse(x + 8, z + 8, 16); }
  for (let x = -6; x < 72; x += 16) for (const z0 of [62, 78, 94, 110, -78, -94, -110]) { if (rH() > 0.85) continue; addHouse(x + 8, z0, 16); }
  const wallMat = kit.mat(0xffffff, { unique: true }), roofMat = kit.mat(0xffffff, { unique: true });
  instBoxes(scene, wallMat, walls); instBoxes(scene, roofMat, roofs, true, roofGeo);
  const city = kit.city(scene, [-700, -600, 700, -360], { seed: 4, minH: 8, maxH: 30, cell: 26, fill: 0.7 });

  // ---------------- street life ----------------
  const cars = [];
  const addCar = (x, dirZ, z0, v, c) => { const g = kit.car(scene, [x, 0, 0], c, dirZ > 0 ? -Math.PI / 2 : Math.PI / 2); cars.push({ g, x, dirZ, z0, v }); };
  for (let n = 0; n < 12; n++) addCar(-27.5, 1, n * 45, 11 + (n % 3), P.cars[n % 7]);
  for (let n = 0; n < 12; n++) addCar(-16.8, -1, n * 47 + 20, 10 + (n % 4), P.cars[(n + 3) % 7]);
  for (let n = 0; n < 9; n++) addCar(-91.5, 1, n * 60, 10, P.cars[(n + 1) % 7]);
  for (let n = 0; n < 9; n++) addCar(-84.5, -1, n * 60 + 30, 9, P.cars[(n + 5) % 7]);
  const bridgeCars = [];
  for (let n = 0; n < 5; n++) { const g = kit.car(bridge, [0, 0.3, 0], P.cars[(n + 2) % 7], n % 2 ? Math.PI : 0); bridgeCars.push({ g, n }); }
  const trams = [tram(kit, scene), tram(kit, scene)];
  const tramWin = trams.map(tr => tr.userData.win);
  const loopZ = (z0, v, t, span = 600) => -300 + ((((z0 + v * t) % span) + span) % span);
  on(t => {
    cars.forEach(c => c.g.position.set(c.x, 0, c.dirZ > 0 ? loopZ(c.z0, c.v, t) : -loopZ(c.z0, c.v, t)));
    bridgeCars.forEach(({ g, n }) => { const u = ((n * 0.2 + t * 0.12) % 1); g.position.set(n % 2 ? lerp(-28, -78, u) : lerp(-78, -28, u), 0.3, -66 + (n % 2 ? 2.5 : -2.5)); });
    trams[0].position.set(-24, 0.1, loopZ(-120, 9, t)); trams[0].rotation.y = -Math.PI / 2;
    trams[1].position.set(-20.5, 0.1, -loopZ(-60, 8, t)); trams[1].rotation.y = Math.PI / 2;
    clock.userData.hands.forEach(h => (h.piv.rotation.z = -t * (h.fast ? 1.6 : 0.14)));
  });
  // street lamps along Lendkai (glow at night)
  const lampMat = kit.mat(0xfff2c4, { unique: true, emissive: 0xffc860, emissiveIntensity: 0 });
  for (let z = -260; z < 260; z += 22) { kit.box(scene, [0.3, 7, 0.3], 0x3c4148, [-13.5, 0, z]); kit.box(scene, [1.6, 0.5, 0.8], 0, [-14, 7, z], { material: lampMat }); }
  // pedestrians: embankment walkers + crowd waiting on the plaza
  const walkers = [];
  for (let n = 0; n < 30; n++) { const p = kit.person(scene, [0, 0, 0]); walkers.push({ p, x: n % 2 ? -11 : -79, z0: n * 23, v: (n % 3 ? 1.4 : -1.3) * (1 + (n % 4) * 0.1) }); }
  on(t => walkers.forEach((w, n) => { const z = loopZ(w.z0, w.v, t); w.p.position.set(w.x + (n % 3) * 0.8, Math.abs(Math.sin(t * 8 + n)) * 0.1, z); }));
  const crowd = kit.crowd(scene, 70, [-4, 40, 56, 52], 0, 3);
  on(t => crowd.forEach((p, n) => { p.position.y = Math.abs(Math.sin(t * 7 + n * 1.3)) * 0.14; p.rotation.y = Math.sin(t + n) * 0.5; }));

  // ---------------- the Iron House (1848, cast iron) ----------------
  const IH = { x: 5, z: -37, w: 22, d: 14, h: 12 };
  const iron = new THREE.Group(); iron.position.set(IH.x, 0, IH.z); scene.add(iron);
  kit.box(iron, [IH.w, IH.h, IH.d], 0xe8dcc4, [0, 0, 0]);
  const IRON = 0x3c4148;
  for (let k = 0; k <= 6; k++) { const x = -IH.w / 2 + k * IH.w / 6; kit.box(iron, [0.6, IH.h, 0.6], IRON, [x, 0, -IH.d / 2 - 0.2]); }
  for (let k = 0; k <= 4; k++) { const z = -IH.d / 2 + k * IH.d / 4; kit.box(iron, [0.6, IH.h, 0.6], IRON, [-IH.w / 2 - 0.2, 0, z]); }
  for (const y of [0.6, 5.6]) {
    for (let k = 0; k < 6; k++) kit.box(iron, [IH.w / 6 - 1, 3.8, 0.3], 0x2d3a46, [-IH.w / 2 + (k + 0.5) * IH.w / 6, y, -IH.d / 2 - 0.05], { roughness: 0.3 });
    for (let k = 0; k < 4; k++) kit.box(iron, [0.3, 3.8, IH.d / 4 - 1], 0x2d3a46, [-IH.w / 2 - 0.05, y, -IH.d / 2 + (k + 0.5) * IH.d / 4], { roughness: 0.3 });
  }
  for (const y of [5, 10.6]) { kit.box(iron, [IH.w + 1, 0.5, IH.d + 1], IRON, [0, y, 0]); }
  kit.box(iron, [IH.w + 1.4, 0.8, IH.d + 1.4], 0xd8ccb2, [0, IH.h, 0]);
  const lblIron = L('IRON HOUSE', [IH.x, IH.h + 7, IH.z], 3.4);
  const link = kit.box(scene, [9, 7, 10], 0x9cc4dc, [12, 5, -25], { transparent: true, opacity: 0.75, roughness: 0.2 });

  // ---------------- the bubble ----------------
  const bub = new THREE.Group(); scene.add(bub);                    // slides +z -> 0 during S6 ("plug it in")
  const skinTex = seamTexture('#ffffff', '#b8bcc2', 46, 24);
  const skinMat = kit.mat(0xffffff, { unique: true, roughness: 0.35, metalness: 0.1 }); skinMat.map = skinTex;
  const skin = morphSurface(skinMat); bub.add(skin.mesh);
  const WHITE = new THREE.Color(0xf4f1ea), BLUE = new THREE.Color(0x2f6db5), DARKBLUE = new THREE.Color(0x1f4c86);
  // glass ground floor under the bubble
  const podium = new THREE.Group(); bub.add(podium);
  kit.box(podium, [46, 5, 28], 0x8fbcd6, [BC.x, 0, BC.z], { unique: true, roughness: 0.15 });
  for (let x = -22; x <= 22; x += 4) for (const s of [-1, 1]) kit.box(podium, [0.3, 5, 0.3], 0x3a3f47, [BC.x + x, 0, BC.z + s * 14.1]);
  for (let z = -14; z <= 14; z += 4) for (const s of [-1, 1]) kit.box(podium, [0.3, 5, 0.3], 0x3a3f47, [BC.x + s * 23.1, 0, BC.z + z]);
  const entry = kit.box(podium, [0.4, 3.2, 6], 0x23272d, [BC.x - 23.2, 0, 4]);

  // naive box bits (white box phase): windowless, a few garage-like slots
  const garage = new THREE.Group(); bub.add(garage);
  for (let lv = 0; lv < 4; lv++) kit.box(garage, [54.4, 1.2, 36.4], 0x9aa0a6, [BC.x, 2 + lv * 5.5, BC.z]);

  // steel skeleton (S9): meridians + parallels inside the skin, grown via drawRange
  const steelMat = kit.mat(0x8e959c, { unique: true, metalness: 0.4, roughness: 0.5 });
  const ribs = [];
  const tubeAlong = pts => { const c = new THREE.CatmullRomCurve3(pts); const g = new THREE.TubeGeometry(c, 60, 0.3, 5); const m = new THREE.Mesh(g, steelMat); m.castShadow = true; bub.add(m); m.userData.n = g.index.count; ribs.push(m); return m; };
  const inset = (az, el, d = 0.4) => blobPoint(az, el).add(blobNormal(az, el).multiplyScalar(-d));
  for (let k = 0; k < 22; k++) { const az = k / 22 * Math.PI * 2; const pts = []; for (let j = 0; j <= 16; j++) pts.push(inset(az, -0.62 + j / 16 * (Math.PI / 2 + 0.6))); tubeAlong(pts); }
  for (let j = 0; j < 7; j++) { const el = -0.5 + j * 0.27; const pts = []; for (let k = 0; k <= 40; k++) pts.push(inset(k / 40 * Math.PI * 2, el)); tubeAlong(pts); }

  // 1,288 acrylic panels: 46 around x 28 rows, each one its own size
  const NA = 46, NR = 28, EL0 = -0.6, EL1 = 1.38;
  const panels = [];
  for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) {
    const az = (i + 0.5 + (j % 2) * 0.5) / NA * Math.PI * 2, el = EL0 + (j + 0.5) / NR * (EL1 - EL0);
    const p = blobPoint(az, el), n = blobNormal(az, el);
    const pa = blobPoint(az + Math.PI * 2 / NA, el), pb = blobPoint(az, el + (EL1 - EL0) / NR);
    const ta = pa.clone().sub(p), wa = ta.length(); ta.normalize();
    const tb = n.clone().cross(ta).normalize(); const wb = pb.distanceTo(p);
    const m = new THREE.Matrix4().makeBasis(ta, tb, n);
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    panels.push({ p: p.clone().addScaledVector(n, 0.3), n, q, s: V3(wa * 0.93, wb * 0.93, 0.35), j, i });
  }
  const panelGeo = new THREE.BoxGeometry(1, 1, 1);
  const panelMat = kit.mat(0xffffff, { unique: true, roughness: 0.22, metalness: 0.25 });
  const panelMesh = new THREE.InstancedMesh(panelGeo, panelMat, panels.length); panelMesh.castShadow = panelMesh.receiveShadow = true; bub.add(panelMesh);
  const pc = new THREE.Color(), rP = rng(1288);
  panels.forEach((pn, k) => panelMesh.setColorAt(k, pc.set([0x2e6cb4, 0x3576c0, 0x2a64aa, 0x3a7fc8][Math.floor(rP() * 4)])));
  const _m4 = new THREE.Matrix4(), _p = V3(0, 0, 0);
  const setPanels = (t, t0, span) => {
    panels.forEach((pn, k) => {
      const ts = t0 + (pn.j * NA + pn.i) / panels.length * span, u = prog(t, ts, 0.55, ease.out);
      _p.copy(pn.p).addScaledVector(pn.n, 22 * (1 - u)); _p.y += 14 * (1 - u);
      _m4.compose(_p, pn.q, u > 0.001 ? pn.s : V3(1e-3, 1e-3, 1e-3)); panelMesh.setMatrixAt(k, _m4);
    });
    panelMesh.instanceMatrix.needsUpdate = true;
  };
  setPanels(1e9, 0, 1);
  console.error(`kunsthaus: ${panels.length} panels`);

  // 16 nozzles: 15 turned north (+z) for soft daylight, 1 staring east (-x) at the Clock Tower
  const nozzles = [];
  const nozMat = kit.mat(0x2f6db5, { unique: true, roughness: 0.3, metalness: 0.2 }); nozMat.side = THREE.DoubleSide;
  const mouthMat = kit.mat(0xdff2ff, { unique: true, roughness: 0.1, emissive: 0xcfe8ff, emissiveIntensity: 0.35 });
  const nozSpots = [[0.3, 0.95], [0.75, 0.75], [1.25, 0.62], [1.7, 0.7], [2.2, 0.62], [2.6, 0.85], [3.6, 0.95], [4.1, 0.7], [4.6, 0.62], [5.1, 0.75], [5.6, 0.9], [0.0, 1.25], [1.2, 1.15], [2.4, 1.2], [4.3, 1.15], [Math.PI + 0.98, 0.72]];
  nozSpots.forEach(([az, el], k) => {
    const east = k === 15;
    const base = blobPoint(az, el), n = blobNormal(az, el);
    const dir = east ? ctTarget.clone().sub(base).normalize() : n.clone().multiplyScalar(0.35).add(V3(0, 0.7, 0)).add(V3(0, 0, 0.75)).normalize();
    const g = new THREE.Group(); g.position.copy(base).addScaledVector(n, -0.8); g.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); bub.add(g);
    const s = east ? 1.35 : 0.85 + (k % 3) * 0.15;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(1.5 * s, 2.4 * s, 7 * s, 18, 1, true), nozMat); tube.position.y = 3.5 * s; tube.castShadow = true; g.add(tube);
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(1.45 * s, 18), mouthMat); mouth.rotation.x = -Math.PI / 2; mouth.position.y = 6.9 * s; g.add(mouth);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.5 * s, 0.18 * s, 6, 20), kit.mat(0x1d4c86)); rim.rotation.x = Math.PI / 2; rim.position.y = 7 * s; g.add(rim);
    g.userData = { east, k, base, dir, tip: base.clone().addScaledVector(dir, 7 * s) };
    nozzles.push(g);
  });

  // BIX: ring lamps under the river-facing skin, 56 x 25 grid (masked to ~930 lamps)
  const COLS = 56, ROWS = 25, AZC = Math.PI, AZR = 0.82, ELA = -0.3, ELB = 0.82;
  const lamps = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const x = (c + 0.5) / COLS * 2 - 1, y = (r + 0.5) / ROWS * 2 - 1;
    if (Math.pow(Math.abs(x), 1.4) + Math.pow(Math.abs(y), 1.4) > 1.03) continue;
    const az = AZC - AZR * x, el = ELA + (r + 0.5) / ROWS * (ELB - ELA);
    const p = blobPoint(az, el), n = blobNormal(az, el);
    lamps.push({ c, r, p: p.addScaledVector(n, 0.55), q: new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n), n });
  }
  const lampMesh = new THREE.InstancedMesh(new THREE.TorusGeometry(0.24, 0.08, 5, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), lamps.length);
  lamps.forEach((l, k) => { _m4.compose(l.p, l.q, V3(1, 1, 1)); lampMesh.setMatrixAt(k, _m4); });
  bub.add(lampMesh);
  console.error(`kunsthaus: ${lamps.length} BIX lamps`);
  const LOFF = new THREE.Color(0x24518c), LON = new THREE.Color(0xf4fbff), LMID = new THREE.Color(0x8fc4ff), _lc = new THREE.Color();
  // marquee bitmap
  const mq = (() => {
    const c = document.createElement('canvas'); c.width = 300; c.height = ROWS; const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 300, ROWS); g.fillStyle = '#fff'; g.font = '800 19px "Poppins"'; g.textBaseline = 'middle';
    g.fillText('HELLO GRAZ  ★', 4, ROWS / 2 + 1);
    const d = g.getImageData(0, 0, 300, ROWS).data; const bits = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < 300; x++) bits.push(d[(y * 300 + x) * 4] > 110 ? 1 : 0);
    return { w: 300, at: (x, y) => bits[(ROWS - 1 - y) * 300 + (((x % 300) + 300) % 300)] };
  })();
  let lampState = '';
  const setLamps = (fn, key) => {
    if (key && key === lampState) return; lampState = key || '';
    lamps.forEach((l, k) => { const v = fn(l); lampMesh.setColorAt(k, _lc.copy(LOFF).lerp(v > 0.5 ? LON : LMID, Math.min(1, v * 1.0))); });
    lampMesh.instanceColor.needsUpdate = true;
  };
  setLamps(() => 0, 'off');

  // interior gallery + travelator (seen in x-ray)
  const inside = new THREE.Group(); bub.add(inside); inside.visible = false;
  kit.box(inside, [44, 0.4, 26], 0xe9e5dc, [BC.x, 5, 0]);
  kit.box(inside, [34, 8, 0.5], 0xf7f5f0, [BC.x + 2, 5.4, -6]);
  const paintings = [];
  [[0xe86a5c, 8], [0xf2c14e, 15], [0x4f8fd6, 22], [0x6cc3a0, 29], [0x9b7fd1, 36]].forEach(([c, x]) => {
    kit.box(inside, [5, 4, 0.3], 0x3a2a1a, [x, 7.2, -5.6]);
    const m = kit.box(inside, [4.2, 3.2, 0.32], 0, [x, 7.6, -5.5], { material: kit.mat(c, { unique: true }) });
    paintings.push({ m, c: new THREE.Color(c) });
  });
  const rayMat = kit.mat(0xffe27a, { unique: true, transparent: true, opacity: 0.55, emissive: 0xffc83a, emissiveIntensity: 0.9 });
  const rays = paintings.map(p => { const e = p.m.position; return kit.rod(inside, [e.x + 14, 30, e.z + 20], [e.x, 9.2, e.z + 0.3], 0.5, 0, { material: rayMat }); });
  const warn = L('!', [24, 18, -5], 6, { color: '#ff4a2e', stroke: '#ffffff' });
  // travelator: ~30 m, from the foyer up into the bubble
  const TA = V3(6, 0.4, 7), TB = V3(34, 11, 7), TL = TA.distanceTo(TB);
  const trav = new THREE.Group(); trav.position.copy(TA); trav.rotation.z = Math.atan2(TB.y - TA.y, TB.x - TA.x); inside.add(trav);
  kit.box(trav, [TL, 0.6, 2.4], 0x3a3f47, [TL / 2, -0.3, 0]);
  kit.box(trav, [TL, 0.08, 2.0], 0xb8bec4, [TL / 2, 0.3, 0]);
  for (const s of [-1, 1]) kit.box(trav, [TL, 1.1, 0.12], 0x9cc4dc, [TL / 2, 0.3, s * 1.2], { transparent: true, opacity: 0.6 });
  const riders = []; for (let n = 0; n < 7; n++) riders.push(kit.person(trav, [0, 0.35, 0]));
  const lbl30 = L('30 M', [20, 16, 7], 3.4);

  // the Needle: glass deck held only at its middle
  const needle = new THREE.Group(); needle.position.set(IH.x - 3, 16, IH.z); scene.add(needle);
  kit.box(needle, [40, 0.5, 4], 0x8e959c, [0, 0, 0]);
  kit.box(needle, [40, 2.6, 4], 0xbfe0f0, [0, 0.5, 0], { transparent: true, opacity: 0.45, roughness: 0.1 });
  kit.box(needle, [40.2, 0.3, 4.2], 0x6f777f, [0, 3.1, 0]);
  const needleWalkers = []; for (let n = 0; n < 5; n++) needleWalkers.push(kit.person(needle, [0, 0.25, 0], 0.95));
  const post = kit.box(scene, [1.2, 4, 1.2], 0x6f777f, [IH.x - 3, IH.h, IH.z]);
  const lbl40 = L('40 M', [IH.x - 3, 23.5, IH.z], 3.6);
  const NTIP = V3(IH.x - 3 - 20, 16.5, IH.z);

  // opening-day flags
  const flags = [];
  for (let n = 0; n < 8; n++) {
    const x = -6 + n * 8.5, z = 54;
    kit.box(scene, [0.2, 9, 0.2], 0xdddddd, [x, 0, z]);
    const piv = new THREE.Group(); piv.position.set(x, 8.8, z); scene.add(piv);
    kit.box(piv, [2.6, 1.8, 0.08], [0xe8402f, 0xffffff, 0x2f6db5, 0xf2b632][n % 4], [1.3, -1.8, 0]);
    flags.push(piv);
  }

  // dimension guides + labels
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.4 });
  const dimW = kit.rod(scene, [-4, 27, 14], [56, 27, 14], 0.3, 0, { material: dimMat });
  const dimH = kit.rod(scene, [-9, 0, 14], [-9, 23, 14], 0.3, 0, { material: dimMat });
  const lbl60 = L('60 M', [26, 31, 14], 4.4);
  const lbl23 = L('23 M', [-15, 11.5, 14], 4.4);
  const parkBubble = B('Parking?', [-10, 2.8, 47], 2.4);
  const parker = kit.person(scene, [-11, 0, 47]);
  const lbl16 = L('16', [BC.x, 37, 0], 7);
  const lblSteel = L('STEEL FRAME', [BC.x, 34, 0], 4.2);
  const lbl1288 = L('1,288', [BC.x, 35, 0], 7);
  const lblPix = L('56 × 25', [-6, 30, 0], 4.4);
  const lbl2003 = L('2003', [BC.x, 39, 0], 9);
  const title = L('KUNSTHAUS GRAZ', [BC.x, 46, 0], 10);
  const sub = L('Graz · 2003', [BC.x, 32, 0], 5.5);

  // Gus
  const gus = kit.pigeon(scene, 1.5); gus.visible = false;
  const gusLampIdx = (() => { let best = 0, bd = 1e9; lamps.forEach((l, k) => { const d = Math.abs(l.c - 27) + Math.abs(l.r - 15) * 1.6; if (d < bd) { bd = d; best = k; } }); return best; })();
  const GL = lamps[gusLampIdx];
  const GP = GL.p.clone().addScaledVector(GL.n, 0.4);
  const amIArt = B('Am I art?', [GP.x - 1.5, GP.y + 3.2, GP.z - 1.2], 1.6);
  const nextB = B('Next?', [NTIP.x + 0.5, NTIP.y + 3.2, NTIP.z], 1.5);

  // night
  const night = { bg: null, fog: scene.fog.color.clone(), dark: new THREE.Color(0x1d2742), darkFog: new THREE.Color(0x2a3550), on: false };
  const setNight = k => {
    if (k > 0.001) {
      if (!night.on) { night.bg = scene.background; night.on = true; scene.background = new THREE.Color(); }
      scene.background.copy(new THREE.Color(0xcfe4f6)).lerp(night.dark, k);
      scene.fog.color.copy(night.fog).lerp(night.darkFog, k);
      sun.intensity = 2.6 * (1 - 0.8 * k); hemi.intensity = 1.5 * (1 - 0.6 * k);
    } else if (night.on) {
      scene.background = night.bg; night.on = false; scene.fog.color.copy(night.fog); sun.intensity = 2.6; hemi.intensity = 1.5;
    }
    lampMat.emissiveIntensity = 2.2 * k; tramWin.forEach(m => (m.emissiveIntensity = 1.2 * k));
  };

  const xray = (m, k, amt) => { const tr = k > 0.001; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? 1 - amt * k : 1; m.depthWrite = k < 0.5; };
  const podMat = podium.children[0].material;
  // ---------------- timeline ----------------
  const boxOn = t => t >= T0(1) && t < T0(4) + 0.05;
  on(t => {
    sun.target.position.set(0, 0, 0); sun.position.set(120 + (t >= T0(19) ? 120 * prog(t, T0(19) - 0.3, 1.6) : 0), sun.position.y, 140);
    setGolden(prog(t, T0(19) - 0.3, 1.6));
    setNight(prog(t, T0(11) + 0.3, 1.3) * 0.72 * (1 - prog(t, T0(14), 0.4)));

    // S1 box rises, S4 morph into bubble, S6 slide into the Iron House
    const rise = prog(t, T0(1) + 0.15, 1.3, ease.out);
    const morph = prog(t, T0(4) + 0.2, 2.2, ease.inOut);
    bub.visible = t >= T0(1);
    bub.position.z = 14 * (1 - prog(t, T0(6) + 0.6, 1.8, ease.inOut));
    skin.set(morph);
    skin.mesh.scale.y = t < T0(4) ? Math.max(0.001, rise) : 1;
    garage.visible = t >= T0(1) && morph < 0.2; garage.scale.y = Math.max(0.001, rise);
    podium.visible = morph > 0.35;
    link.visible = t >= T0(6) + 2.2; link.scale.x = Math.max(0.01, prog(t, T0(6) + 2.2, 0.5, ease.back));
    // skin colour: white -> blue; later dark under the panels
    const panelsOn = t >= T0(10);
    skinMat.color.copy(WHITE).lerp(BLUE, morph); if (panelsOn) skinMat.color.copy(DARKBLUE);
    // x-ray: S7 gallery, S9-S10 skeleton, S15 travelator
    const xr = Math.max(
      prog(t, T0(7), 0.5) * (1 - prog(t, T0(8), 0.3)),
      prog(t, T0(9), 0.4) * (1 - prog(t, T1(10) - 0.6, 0.6)),
      prog(t, T0(15), 0.5) * (1 - prog(t, T0(16), 0.2)));
    xray(skinMat, xr, 0.84); xray(nozMat, xr, 0.8); xray(panelMat, xr, 0.84); xray(podMat, xr, 0.5);
    lampMesh.visible = t >= T0(11) && xr < 0.3;
    inside.visible = (t >= T0(7) && t < T0(8) + 0.3) || (t >= T0(15) && t < T0(16));

    // S7 sun rays fade the paintings
    const burn = prog(t, T0(7) + 1.2, 2.2);
    rays.forEach((r, n) => kit.growRod(r, t >= T0(7) && t < T0(8) ? prog(t, T0(7) + 0.6 + n * 0.12, 0.6, ease.out) : 0));
    paintings.forEach(p => p.m.material.color.copy(p.c).lerp(new THREE.Color(0xf4efe6), t < T0(8) ? burn * 0.85 : 0));
    show(warn, t, T0(7) + 2.4, T0(8));

    // S8 nozzles grow
    nozzles.forEach((g, n) => { const ts = T0(8) + 0.3 + n * 0.14 + (g.userData.east ? 1.2 : 0); g.visible = t >= ts; if (g.visible) { const k = prog(t, ts, 0.5, ease.back); g.scale.set(Math.max(0.01, k), Math.max(0.01, k), Math.max(0.01, k)); } });
    mouthMat.emissiveIntensity = 0.35 + 0.5 * Math.max(0, Math.sin((t - T0(8)) * 3)) * (t >= T0(8) && t < T0(9));

    // S9 skeleton grows, S10 panels fly on
    ribs.forEach((m, n) => { const k = t >= T0(9) && t < T1(10) ? prog(t, T0(9) + 0.2 + (n % 11) * 0.05, 1.3, ease.out) : 0; m.visible = k > 0.001; m.geometry.setDrawRange(0, Math.floor(m.userData.n * k / 3) * 3); });
    panelMesh.visible = t >= T0(10);
    if (t >= T0(10) && t < T0(10) + D(10) + 0.2) setPanels(t, T0(10) + 0.15, D(10) - 1.2);
    else if (t >= T0(10) + D(10) + 0.2 && panelMesh.userData.done !== true) { setPanels(1e9, 0, 1); panelMesh.userData.done = true; }
    if (t < T0(10)) panelMesh.userData.done = false;

    // BIX lamps
    if (t >= T0(12) && t < T0(13)) setLamps(l => (((l.c * 7 + l.r * 13) % 17) < 2 && Math.sin(t * 25 + l.c) > 0 ? 1 : 0), 'fl' + Math.floor(t * 12));
    else if (t >= T0(13) && t < T0(14)) {
      const u = t - T0(13), off = Math.floor(u * 22) - 60;
      setLamps(l => (u < 0.8 ? (prog(t, T0(13) + (1 - l.r / ROWS) * 0.6, 0.2) > 0.5 ? 0.4 : 0) : mq.at(l.c + off, l.r) ? 1 : 0.15 * (Math.sin(l.c * 0.4 - u * 6) > 0.6)), 'mq' + Math.floor(u * 22));
    } else if (t >= T0(16) && t < T0(17)) {
      const u = t - T0(16) - 1.0;
      setLamps(l => { if (u < 0) return 0; const d = Math.hypot(l.c - GL.c, (l.r - GL.r) * 1.6); if (d < 1) return Math.sin(u * 14) > 0 ? 1 : 0.2; return Math.abs(d - (u * 9) % 14) < 1.1 ? 1 : 0; }, 'gus' + Math.floor(u * 15));
    } else if (t >= T0(19)) {
      setLamps(l => (Math.sin(l.c * 0.35 + l.r * 0.2 - t * 3) > 0.75 ? 1 : 0), 'gold' + Math.floor(t * 10));
    } else setLamps(() => 0, 'off');

    // labels
    show(parkBubble, t, T0(3) + 1.0, T0(4)); parker.visible = t < T0(4) + 0.1; parker.rotation.y = Math.sin(t * 3) * 0.3;
    kit.growRod(dimW, t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 1.8, 0.7, ease.out) : 0);
    kit.growRod(dimH, t >= T0(4) && t < T0(5) ? prog(t, T0(4) + 3.3, 0.6, ease.out) : 0);
    show(lbl60, t, (at(/^60/) ?? T0(4) + 2) , T0(5)); show(lbl23, t, (at(/^23/) ?? T0(4) + 3.5), T0(5));
    show(lblIron, t, T0(5) + 0.9, T0(7) - 0.01);
    show(lbl16, t, at(/^16/) ?? T0(8) + 0.4, T0(9));
    show(lblSteel, t, T0(9) + 0.4, T0(10) + 1.2);
    show(lbl1288, t, Math.max(T0(10) + 1.4, at(/288/) ?? 0), T0(11));
    show(lblPix, t, at(/^56/) ?? T0(13) + 3.5, T0(14));
    show(lbl30, t, at(/^30/) ?? T0(15) + 1, T0(16));
    show(lbl40, t, at(/^40/) ?? T0(17) + 3, T0(18));
    show(lbl2003, t, at(/^2003/) ?? T0(18) + 0.6, T0(19));
    show(title, t, T0(19) + 0.6, T0(20)); show(sub, t, T0(19) + 1.1, T0(20));

    // S15 riders on the travelator
    riders.forEach((p, n) => { p.position.x = ((n / riders.length) * TL + (t - T0(15)) * 2.2) % TL; p.position.y = 0.35; p.position.z = (n % 2 ? 0.5 : -0.5); });

    // S17 the Needle slides out from its middle post
    const nk = prog(t, T0(17) + 0.3, 1.6, ease.out);
    needle.visible = t >= T0(17); needle.scale.x = Math.max(0.01, nk); post.visible = t >= T0(17);
    needleWalkers.forEach((p, n) => { p.position.x = -17 + ((n * 7 + t * 1.6 * (n % 2 ? 1 : 0.8)) % 34); p.position.z = n % 2 ? 0.8 : -0.8; p.visible = nk > 0.95; });

    // S18 flags + crowd for the opening
    flags.forEach((f, n) => { f.visible = t >= T0(18); f.rotation.y = Math.sin(t * 3 + n) * 0.5; });

    // Gus: S16 lands on the BIX screen, S20 on the Needle tip
    let gusOn = false;
    if (t >= T0(16) - 0.2 && t < T0(17)) {
      gusOn = true; const k = prog(t, T0(16) - 0.2, 1.2, ease.out);
      gus.position.set(GP.x + lerp(-26, 0, k), GP.y - 0.6 + lerp(14, 0, k), GP.z + lerp(18, 0, k));
      gus.rotation.y = Math.PI * 0.35 + (k > 0.98 ? Math.sin(t * 5) * 0.25 : 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(20) - 0.4) {
      gusOn = true; const k = prog(t, T0(20) - 0.4, 1.1, ease.out);
      gus.position.set(NTIP.x + 1.2 + lerp(-18, 0, k), NTIP.y + 3.1 + lerp(12, 0, k), NTIP.z + lerp(14, 0, k));
      gus.rotation.y = Math.PI * 0.75 + Math.sin(t * 2) * 0.2 * (k > 0.98); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gusOn;
    show(amIArt, t, T0(16) + 1.5, T0(17));
    nextB.position.set(NTIP.x + 2, NTIP.y + 6, NTIP.z); show(nextB, t, T0(20) + 0.6, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const C = [BC.x, 11, 0];
  // S0 hook: skim low over the old-town roofs, across the river, onto the empty lot
  dir.follow(0, (t, u) => {
    const tt = t, x = tt < 3 ? lerp(-250, -112, tt / 3) : lerp(-112, -40, ease.out(clamp((tt - 3) / (T0(1) - 3))));
    const y = Math.max(12, 25.5 - Math.max(0, x + 100) * 0.3), k = clamp((x + 250) / 210), kl = Math.pow(Math.max(0, (x + 130) / 90), 1.5);
    return { pos: [x, y, lerp(100, 50, k)], look: [lerp(x + 30, 18, kl), lerp(y - 11, 3, kl), lerp(104, 30, kl)] };
  });
  dir.add({ t0: T0(1), from: { pos: [-62, 16, 88], look: [24, 9, 14] }, to: { pos: [-28, 10, 60], look: [26, 10, 14] }, drift: 0.25 })                  // S1-S2 box rises
    .add({ t0: T0(3), from: { pos: [-42, 6, 72], look: [-6, 4, 40] }, to: { pos: [-24, 4.5, 58], look: [-6, 3.8, 44] }, drift: 0.35, push: 0.05 })       // S3 parking garage
    .add({ t0: T0(4), orbit: { center: [BC.x, 0, 14], radius: 88, radius2: 66, height: 36, height2: 22, a0: -0.2, a1: -1.4, lookY: 12 }, push: 0 })   // S4 morph + dims
    .add({ t0: T0(5), from: { pos: [-62, 26, -96], look: [8, 9, -26] }, to: { pos: [-22, 10, -62], look: [10, 9, -24] }, drift: 0.45 })                   // S5-S6 Iron House
    .add({ t0: T0(7), from: { pos: [0, 13, 32], look: [14, 8, -5] }, to: { pos: [36, 13, 34], look: [30, 8, -5] }, push: 0.05, drift: 0.15 })            // S7 x-ray gallery
    .add({ t0: T0(8), orbit: { center: C, radius: 52, radius2: 40, height: 34, height2: 22, a0: 0.2, a1: -1.6, lookY: 9 }, push: 0 })                   // S8 nozzles (camera ends on the east side)
    .add({ t0: T0(9), orbit: { center: C, radius: 70, radius2: 50, height: 26, height2: 20, a0: 1.1, a1: -0.2, lookY: 3 }, push: 0 })                   // S9-S10 skeleton + panels
    .add({ t0: T0(11), from: { pos: [-12, 4, 62], look: [-2, 6, 20] }, to: { pos: [-15, 9, 26], look: [0, 13, 2] }, drift: 0.2 })                     // S11-S12 night falls, close to skin
    .add({ t0: T0(13), from: { pos: [-62, 7, 42], look: [-6, 13, 0] }, to: { pos: [-50, 12, -32], look: [-6, 14, 0] }, drift: 0.1, push: 0.08 })       // S13 BIX screen from across the river
    .add({ t0: T0(14), from: { pos: [-14, 6, 52], look: [8, 4, 8] }, to: { pos: [2, 8, 36], look: [22, 6, 7] }, drift: 0.2 })                           // S14-S15 entrance -> travelator
    .add({ t0: T0(16), from: { pos: [GP.x - 20, GP.y + 6, GP.z + 14], look: [GP.x, GP.y + 0.8, GP.z] }, to: { pos: [GP.x - 8, GP.y + 2.5, GP.z + 5], look: [GP.x, GP.y + 1, GP.z] }, push: 0, drift: 0.3 }) // S16 Gus pixel
    .add({ t0: T0(17), from: { pos: [-42, 23, -64], look: [-4, 17, -37] }, to: { pos: [-16, 22, -66], look: [2, 17, -37] }, drift: 0.2 })               // S17 Needle
    .add({ t0: T0(18), orbit: { center: C, radius: 120, radius2: 92, height: 56, height2: 34, a0: 0.5, a1: -0.6, lookY: 8 }, push: 0 })                 // S18 opening
    .add({ t0: T0(19), from: { pos: [-82, 20, 70], look: [BC.x, 22, 0] }, to: { pos: [-48, 16, 44], look: [BC.x, 24, 0] }, drift: 0.25, push: 0.05 })  // S19 golden reveal
    .add({ t0: T0(20), orbit: { center: [NTIP.x + 1, NTIP.y + 1.5, NTIP.z], radius: 13, radius2: 9, height: 4, height2: 2.5, a0: -1.9, a1: -1.1, lookY: 0.5 }, push: 0 }); // S20 Gus on the Needle

  const nums = [/^60/, /^23/, /^16/, /288/, /^900/, /^56/, /^30/, /^40/, /^2003/].map(re => at(re)).filter(x => x != null);
  dir.punch([T0(2), T0(5), T0(12), T0(14), T0(19) + 0.6, ...nums].map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  sfx.push({ t: T0(1) + 1.3, type: 'thud' }, { t: T0(3) + 1.0, type: 'pop' }, { t: T0(6) + 2.4, type: 'thud' }, { t: T0(7) + 2.4, type: 'ding' }, { t: T0(10) + D(10) - 0.8, type: 'ding' }, { t: T0(13) + 0.8, type: 'ding' }, { t: T0(16) + 1.5, type: 'pop' }, { t: T0(20) + 0.6, type: 'pop' });
  nums.forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(19) + 0.6, type: 'pop' });

  // labels draw on top
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
