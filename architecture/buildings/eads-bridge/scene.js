// Eads Bridge — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
// 1 unit = 2 m. Bridge along X (St. Louis -X, Illinois +X), Mississippi along Z.
import { XP, XAB, SHORE, LAND, PW, SPR, CROWN, RIB, RAILY, ROADY, TOPP, RZ, DW, SPANS, archY, archX,
  waterWithNotch, rippleTexture, chop, withFollow, rodInst, setRodInst, steamboat, locomotive, elephant, bandGuard, hud } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, renderer, setGolden } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  renderer.localClippingEnabled = true;
  scene.fog.near = 380; scene.fog.far = 1500;
  Object.assign(sun.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 900 }); sun.shadow.camera.updateProjectionMatrix();

  // words → times
  const norm = w => String(w.w).replace(/[^\d,.a-zA-Z]/g, '').replace(/^,/, '').replace(/,/g, '');
  const W = {
    at: (re, after = -1) => { const w = (words || []).find(w => w.s > after && re.test(norm(w))); return w ? w.s : null; },
  };

  // ---------------- overlays registry ----------------
  const labels = [];
  const L = (text, home, h, o) => { const s = kit.label(scene, text, [0, 0, 0], h, o); s.visible = false; labels.push({ s, home }); return s; };
  const B = (text, home, h) => { const s = kit.bubble(scene, text, [0, 0, 0], h); s.visible = false; labels.push({ s, home }); return s; };
  const WARN = { color: '#ffd23a', stroke: 'rgba(60,20,0,0.75)' };

  // ---------------- world: river, levees, cities ----------------
  const XN0 = XP - 16, XN1 = XP + 16, NOTCH = [XN0, XN1, 0, 46];       // riverbed cutaway in front of the east pier
  const WATER = 0x86aab0;
  const waterMat = new THREE.MeshStandardMaterial({ color: WATER, roughness: 0.4, metalness: 0.05, map: rippleTexture() });
  waterWithNotch(scene, waterMat, NOTCH);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(XN1 - XN0, NOTCH[3]), waterMat);
  patch.rotation.x = -Math.PI / 2; patch.position.set(XP, -0.6, NOTCH[3] / 2); patch.receiveShadow = true; scene.add(patch);
  const sea = chop(scene, 0x7fa3a9, 170, 52); sea.position.y = -0.45;

  for (const sx of [-1, 1]) {
    kit.box(scene, [800, 12, 1800], sx < 0 ? 0xd8ccb2 : 0xcfd3a8, [sx * (SHORE + 400), LAND - 12, 0]);
    const lev = kit.box(scene, [10, 4.4, 1800], 0xbfae8e, [sx * (SHORE + 2), -1.4, 0]); lev.rotation.z = sx * 0.5;   // sloped stone levee
  }
  // St. Louis (west): warehouses on the levee front, city blocks, Old Courthouse dome, cathedral spire
  for (const [z0, z1] of [[-360, -14], [14, 360]]) { const c = kit.city(scene, [-470, z0, -150, z1], { seed: 40 + z0, minH: 6, maxH: 20, cell: 15, fill: 0.86 }); c.position.y = LAND; }
  for (let z = -200; z <= 200; z += 16) if (Math.abs(z) > 14) kit.box(scene, [12, 6 + ((z * 7) % 5 + 5) % 5, 13], [0xb5654a, 0xa8573f, 0xc2775a][((z / 16) % 3 + 3) % 3], [-SHORE - 14, LAND, z]);
  {
    const ch = new THREE.Group(); ch.position.set(-205, LAND, 46); scene.add(ch);
    kit.box(ch, [34, 9, 34], 0xe7dfcf, [0, 0, 0]);
    kit.box(ch, [14, 4, 14], 0xe0d6c3, [0, 9, 0]);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 6, 16), kit.mat(0xe7dfcf)); drum.position.y = 16; drum.castShadow = true; ch.add(drum);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.2, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), kit.mat(0x6f8f86)); dome.position.y = 19; dome.castShadow = true; ch.add(dome);
    kit.box(ch, [1.2, 3, 1.2], 0xe7dfcf, [0, 24.5, 0]);
    for (let k = -2; k <= 2; k++) kit.box(ch, [1.2, 8, 1.2], 0xf4f1ea, [k * 3, 0, 17.6]);
    kit.box(scene, [8, 12, 8], 0xd8cdb5, [-150, LAND, -42]);
    const sp = new THREE.Mesh(new THREE.ConeGeometry(3.6, 12, 4), kit.mat(0x6f7c86)); sp.position.set(-150, LAND + 18, -42); sp.rotation.y = Math.PI / 4; sp.castShadow = true; scene.add(sp);
  }
  // Illinois side (east): low sheds, rail yard with freight cars
  for (const [z0, z1] of [[-360, -20], [20, 360]]) { const c = kit.city(scene, [160, z0, 470, z1], { seed: 70 + z0, minH: 3, maxH: 9, cell: 18, fill: 0.6 }); c.position.y = LAND; }
  for (let n = 0; n < 24; n++) kit.box(scene, [5, 2.2, 2.2], [0x8a4b33, 0x6b5a48, 0x9a6a3a][n % 3], [140 + (n % 6) * 6, LAND, 30 + Math.floor(n / 6) * 5]);
  const rT = rng(4);
  for (let n = 0; n < 60; n++) { const sx = n % 2 ? 1 : -1; kit.tree(scene, [sx * (138 + rT() * 14), LAND, -300 + rT() * 600], 0.9 + rT() * 0.6); }
  const leveeCrowd = kit.crowd(scene, 50, [-136, -120, -128, 120], LAND, 9); leveeCrowd.forEach(p => p.scale.setScalar(0.5));
  // freight on the levee
  const rB = rng(12);
  for (let n = 0; n < 70; n++) { const z = -150 + rB() * 300; if (Math.abs(z) < 16) continue; kit.box(scene, [1.2, 1.2, 1.2], 0x8a6a4a, [-SHORE - 4.5 - rB() * 3, LAND, z]); }

  // ---------------- steamboats ----------------
  const boatA = steamboat(kit, scene, 0xc8402f, 12), boatB = steamboat(kit, scene, 0x2f6fb3), boatC = steamboat(kit, scene, 0x3a8a5a);
  const boatD = steamboat(kit, scene, 0xb8862f), boatE = steamboat(kit, scene, 0x7a3b8a), boatF = steamboat(kit, scene, 0xc8402f);
  const moving = [boatA, boatB, boatC, boatD, boatE, boatF];
  [boatA, boatB, boatD].forEach(b => (b.rotation.y = Math.PI / 2));              // bow toward -z
  [boatC, boatE, boatF].forEach(b => (b.rotation.y = -Math.PI / 2));             // bow toward +z
  const docked = [];
  for (const z of [-150, -118, -86, -54, 38, 70, 102, 134]) { const b = steamboat(kit, scene, [0xc8402f, 0x2f6fb3, 0xb8862f, 0x3a8a5a][docked.length % 4], 6); b.rotation.y = Math.PI; b.position.set(-SHORE + 13.5, 0, z); docked.push(b); }
  const captain = kit.person(boatB, [3.2, 3.6, 0], 0.45);
  const tStopB = T0(2) + 0.6;
  const boatPath = {
    A: t => V3(-70, 0, 70 - 3 * t),
    B: t => { const zs = 18.3, d = tStopB - t; if (t < tStopB) return V3(10, 0, zs + (d >= 1 ? 6 * d - 3 : 3 * d * d)); if (t < T0(4) + 1.6) return V3(10, 0, zs); return V3(10, 0, zs - 6 * (t - T0(4) - 1.6)); },
    C: t => V3(-90, 0, -95 + 3 * t),
    D: t => V3(70, 0, 140 - 4 * t),
    E: t => V3(90, 0, -150 + 4 * t),
    F: t => V3(-8, 0, 7 * (t - (T0(13) + 2.6))),
  };
  const gulls = [];
  for (let n = 0; n < 10; n++) {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [0.9, 0.26, 0.3], 0xffffff, [0, 0, 0], { center: true });
    const wings = [-1, 1].map(s => { const pv = new THREE.Group(); pv.position.z = s * 0.14; g.add(pv); kit.box(pv, [0.4, 0.05, 1.1], 0xe9edf0, [0, 0, s * 0.55], { center: true }); pv.userData.s = s; return pv; });
    gulls.push({ g, wings, r: 6 + (n % 5) * 1.8, h: 10 + (n % 4) * 1.6, w: (n % 2 ? 1 : -1) * (0.9 + (n % 3) * 0.25), ph: n * 0.7 });
  }

  // ---------------- naive timber bridge (S1-S4) ----------------
  const timber = [];
  const tW = 0x8b6a45, tD = 0x6b4f33;
  for (let i = 0; i <= 12; i++) {
    const x = -120 + i * 20, g = new THREE.Group(); g.position.x = x; scene.add(g);
    for (const z of [-3.2, -1.1, 1.1, 3.2]) kit.rod(g, [0, -7, z], [0, 4.5, z], 0.32, tD, { shadow: true });
    kit.rod(g, [0, 0, -3.4], [0, 4, 3.4], 0.16, tD); kit.rod(g, [0, 0, 3.4], [0, 4, -3.4], 0.16, tD);
    kit.box(g, [1.0, 0.6, 7.6], tD, [0, 3.9, 0]);
    if (i < 12) {
      kit.box(g, [20, 0.6, 6.4], tW, [10, 4.5, 0]);
      for (const z of [-3.1, 3.1]) {
        kit.box(g, [20, 0.35, 0.35], tD, [10, 7.4, z]);
        for (let k = 0; k <= 5; k++) kit.rod(g, [k * 4, 5.1, z], [k * 4, 7.5, z], 0.13, tD);
        for (let k = 0; k < 5; k++) kit.rod(g, [k * 4, 5.1, z], [k * 4 + 4, 7.5, z], 0.11, tD);
      }
    }
    g.visible = false; timber.push(g);
  }
  const lblX = L('✕', () => V3(10, 9.5, 4), 5, { color: '#ff4a2e', stroke: '#ffffff' });
  const bubLow = B('Too low!', () => { const p = boatB.position; return V3(p.x + 1, 7.2, p.z - 2.2); }, 2.2);
  const dimMat = kit.mat(0xff6b3d, { unique: true, emissive: 0xff6b3d, emissiveIntensity: 0.45 });
  const dim50 = kit.rod(scene, [17.5, -0.6, 11], [17.5, 7.6, 11], 0.22, 0, { material: dimMat });
  const dim50t = [kit.box(scene, [2.4, 0.25, 0.25], 0, [17.5, -0.7, 11], { material: dimMat }), kit.box(scene, [2.4, 0.25, 0.25], 0, [17.5, 7.5, 11], { material: dimMat })];
  const dim300 = kit.rod(scene, [10 - 22.9, 10.5, 0], [10 + 22.9, 10.5, 0], 0.28, 0, { material: dimMat });
  [dim50, ...dim50t, dim300].forEach(o => (o.visible = false));
  const lbl50 = L('50 FT', () => V3(17.5, 3.6, 12), 2.2);
  const lbl300 = L('300 FT', () => V3(10, 13, 0), 4.5);

  // ---------------- ghost arches (S4) ----------------
  const ghostMat = new THREE.MeshStandardMaterial({ color: 0xffb48a, transparent: true, opacity: 0.62, depthWrite: false, emissive: 0xff8a50, emissiveIntensity: 0.3 });
  const ghosts = [0, 1, 2].map(s => {
    const pts = []; for (let k = 0; k <= 30; k++) pts.push(V3(archX(s, k / 30), archY(s, k / 30, 0.5), 0));
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 1.0, 8), ghostMat); m.visible = false; scene.add(m); return m;
  });
  const ghostPiers = [-XAB, -XP, XP, XAB].map(x => { const m = new THREE.Mesh(new THREE.BoxGeometry(8, 1, 14), ghostMat); m.position.set(x, 0, 0); m.visible = false; scene.add(m); return m; });
  const lblS = [0, 1, 2].map(s => L(s === 1 ? '520 FT' : '502 FT', () => V3((SPANS[s][0] + SPANS[s][1]) / 2, 20, 0), 7));

  // ---------------- riverbed cutaway (S5-S11) ----------------
  const MX = XP, CXH = 5.6, CZH = 8, CH = 3.2;       // caisson half sizes and height
  const BED = -17.4, BEDTOP = -6;                     // bedrock top (110 ft below the water), riverbed top
  const cut = new THREE.Group(); scene.add(cut);
  const speck = (base, cols, n, seed, rep = [6, 1], lines = 0) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const r = rng(seed);
    g.fillStyle = base; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < lines; k++) { g.fillStyle = cols[k % cols.length]; g.fillRect(0, (k + 0.5) * 256 / lines, 256, 3 + r() * 3); }
    for (let k = 0; k < n; k++) { g.fillStyle = cols[k % cols.length]; g.beginPath(); g.ellipse(r() * 256, r() * 256, 2 + r() * 9, 1.5 + r() * 5, r() * 3, 0, Math.PI * 2); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); return t;
  };
  const sandMat = new THREE.MeshStandardMaterial({ map: speck('#cdb27c', ['#b0955c', '#e6d3a4', '#9c8150', '#a88a58'], 520, 5, [5, 2], 4), roughness: 0.95 });
  const rockMat = new THREE.MeshStandardMaterial({ map: speck('#8d8a84', ['#6f6b65', '#a6a29b', '#5e5a55'], 160, 7, [4, 1], 3), roughness: 0.95, emissive: 0xffc070, emissiveIntensity: 0 });
  const wMat = new THREE.MeshStandardMaterial({ color: 0x6f9aa6, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.3 });
  const wallW = kit.mat(0x6f929a);
  const LAY = [
    { y0: BEDTOP, y1: -0.6, water: true },
    { y0: -10.5, y1: BEDTOP, mat: sandMat, name: 'top' },
    { y0: BED, y1: -10.5, mat: sandMat, name: 'sand' },
    { y0: -27, y1: BED, mat: rockMat },
  ];
  const colFill = [], topLayer = [];
  const cx0 = MX - CXH, cx1 = MX + CXH;
  const bx = (g, x0, x1, y0, y1, z0, z1, mat) => kit.box(g, [x1 - x0, y1 - y0, z1 - z0], 0, [(x0 + x1) / 2, y0, (z0 + z1) / 2], { material: mat });
  for (const l of LAY) {
    if (l.water) {
      bx(cut, XN0, XN1, l.y0, l.y1, -40, 0, wMat).castShadow = false;
      for (const x of [XN0 - 1, XN1]) bx(cut, x, x + 1, l.y0, l.y1, 0, 47, wallW);
      bx(cut, XN0 - 1, XN1 + 1, l.y0, l.y1, 46, 47, wallW);
      continue;
    }
    const ms = [bx(cut, XN0, cx0, l.y0, l.y1, -40, 0, l.mat), bx(cut, cx1, XN1, l.y0, l.y1, -40, 0, l.mat), bx(cut, cx0, cx1, l.y0, l.y1, -40, -CZH, l.mat)];
    if (l.name) { const m = bx(cut, cx0 + 0.05, cx1 - 0.05, l.y0, l.y1, -CZH + 0.05, -0.02, l.mat); m.userData.l = l; colFill.push(m); ms.push(m); }
    else ms.push(bx(cut, cx0, cx1, l.y0, l.y1, -CZH, 0, l.mat));
    for (const x of [XN0 - 1, XN1]) ms.push(bx(cut, x, x + 1, l.y0, l.y1, 0, 47, l.mat));
    ms.push(bx(cut, XN0 - 1, XN1 + 1, l.y0, l.y1, 46, 47, l.mat));
    if (l.name === 'top') topLayer.push(...ms);
  }
  bx(cut, XN0 - 1, XN1 + 1, -28, -27, -40, 47, kit.mat(0x6d6862));
  // scour columns (S5-S6): the top sand band, carved into a hole around a naive shallow pier
  const NCOL = 40, scourCols = [];
  for (let i = 0; i < NCOL; i++) { const x0 = XN0 + i * (XN1 - XN0) / NCOL, x1 = x0 + (XN1 - XN0) / NCOL; const m = bx(cut, x0, x1, -10.5, BEDTOP, -40, 0, sandMat); m.userData.xc = (x0 + x1) / 2; scourCols.push(m); }
  const stub = bx(scene, MX - 3, MX + 3, BEDTOP - 3, 3, -10, 0, kit.mat(0xb9ad97));
  const stubBase = stub.position.clone();
  const grains = [];
  for (let n = 0; n < 80; n++) { const m = kit.box(cut, [0.4, 0.4, 0.4], 0, [0, 0, 0], { material: kit.mat(0xd9bf86), center: true }); m.castShadow = false; m.userData.p = [n * 0.61, 2 + (n % 6) * 0.9, n % 2 ? 1 : -1]; grains.push(m); }
  const lblSand = L('LOOSE SAND', () => V3(MX - 10, -3.2, 1), 2.4);
  const lblRock = L('BEDROCK', () => V3(MX - 8, -21.5, 1.5), 2.6);

  // caisson: iron box open at the bottom; clipped in front (z > 0) below the waterline so we can see inside
  const clip = [new THREE.Plane(V3(0, 0, -1), 0), new THREE.Plane(V3(0, 1, 0), 0.6)];
  const cMat = (c, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, metalness: 0.2, clippingPlanes: clip, clipIntersection: true, side: THREE.DoubleSide, ...extra });
  const plate = speck('#6b737c', ['#59616a', '#7d858e'], 40, 9, [3, 1], 6);
  const iron = cMat(0xffffff, { map: plate }), ironDark = cMat(0x4a5058);
  const caisson = new THREE.Group(); scene.add(caisson);
  const cBody = new THREE.Group(); cBody.position.y = -CH / 2; caisson.add(cBody);
  kit.box(cBody, [2 * CXH, CH - 1.6, 2 * CZH], 0, [0, 1.6, 0], { material: iron });
  for (const [w, d, x, z] of [[2 * CXH, 0.6, 0, CZH - 0.3], [2 * CXH, 0.6, 0, -CZH + 0.3], [0.6, 2 * CZH, CXH - 0.3, 0], [0.6, 2 * CZH, -CXH + 0.3, 0]]) kit.box(cBody, [w, 1.6, d], 0, [x, 0, z], { material: ironDark });
  for (let k = -4; k <= 4; k++) kit.box(cBody, [0.25, 0.35, 2 * CZH - 1], 0, [k * 1.2, 1.25, 0], { material: ironDark });     // roof girders
  const lamps = [];
  for (const [x, z] of [[-3, -3], [3, -3], [0, -6]]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffd27a, emissive: 0xffb340, emissiveIntensity: 2 })); m.position.set(x, 1.15, z); cBody.add(m); lamps.push(m); }
  const lampL = new THREE.PointLight(0xffc77a, 60, 26, 1.2); lampL.position.set(0, 0.9, -3); cBody.add(lampL);
  const concrete = kit.box(cBody, [2 * CXH - 1.4, 1.55, 2 * CZH - 1.4], 0, [0, 0.02, 0], { material: cMat(0xa9a59f) }); concrete.visible = false;
  const workers = [];
  for (let n = 0; n < 8; n++) { const p = kit.person(scene, [0, 0, 0], 0.42); p.userData.off = [(n % 4 - 1.5) * 2.4, -1.8 - Math.floor(n / 4) * 3.0]; workers.push(p); }
  const shovels = workers.map(w => kit.rod(w, [0.25, 0.9, 0], [0.9, 0.05, 0], 0.06, 0x5a4632));
  const bubbles = [];
  const bubM = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 });
  for (let n = 0; n < 48; n++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.25 + (n % 3) * 0.1, 8, 6), bubM); m.userData.p = [(n % 2 ? 1 : -1) * (CXH + 0.3 + (n % 4) * 0.25), -1 - (n * 1.3) % 7, n * 0.37]; scene.add(m); bubbles.push(m); }
  const lblAir = L('COMPRESSED AIR', () => V3(MX, caisson.position.y + 5.2, 4), 2.0);
  // masonry courses that build the pier on the caisson roof
  const stone = cMat(0xd2c4ab, { metalness: 0, roughness: 0.9 });
  const NC = 15, courses = [];
  for (let k = 0; k < NC; k++) { const m = kit.box(scene, [2 * PW - 0.1 * (k % 2), 1.18, 14 - 0.1 * (k % 2)], 0, [MX, 0, 0], { material: stone }); m.geometry.translate(0, -0.59, 0); courses.push(m); }
  const shaft = kit.rod(scene, [MX - 1.6, 0, -3], [MX - 1.6, 1, -3], 0.55, 0x55595e);
  const airlock = kit.box(scene, [2.2, 2.0, 2.2], 0x44484d, [MX - 1.6, 0, -3]);
  const climber = kit.person(scene, [0, 0, 0], 0.42);
  const ladder = kit.rod(scene, [MX - 1.0, 0, -3], [MX - 1.0, 1, -3], 0.06, 0xc9a040);
  // pressure gauge
  const gauge = new THREE.Group(); scene.add(gauge);
  const gFace = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.25, 28), kit.mat(0xf4f1ea)); gFace.rotation.x = Math.PI / 2; gauge.add(gFace);
  const gRim = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.14, 8, 28), kit.mat(0xc9a040)); gauge.add(gRim);
  for (let k = 0; k <= 8; k++) { const a = Math.PI * (1.25 - k * 0.3125); const tk = kit.box(gauge, [0.08, 0.28, 0.05], k > 5 ? 0xd9372a : 0x222222, [Math.cos(a) * 0.95, Math.sin(a) * 0.95, 0.15], { center: true }); tk.rotation.z = a - Math.PI / 2; }
  const redZone = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 16, 1, -Math.PI * 0.25 + 0.0, Math.PI * 0.55), new THREE.MeshBasicMaterial({ color: 0xe0402f })); redZone.position.z = 0.14; gauge.add(redZone);
  const needle = new THREE.Group(); needle.position.z = 0.18; gauge.add(needle);
  kit.box(needle, [0.08, 0.95, 0.04], 0x111111, [0, 0.42, 0], { center: true });
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), kit.mat(0x111111)); pin.position.z = 0.2; gauge.add(pin);
  gauge.visible = false;
  const vent = [];
  const ventM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.8 });
  for (let n = 0; n < 14; n++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.35, 0), ventM); m.visible = false; scene.add(m); vent.push(m); }
  const ruler = new THREE.Group(); scene.add(ruler);
  const RX = MX + 10.5;
  kit.box(ruler, [0.35, -0.6 - BED, 0.35], 0xffffff, [RX, BED, 1]);
  for (let k = 0; k <= 8; k++) kit.box(ruler, [k % 2 ? 0.9 : 1.6, 0.18, 0.3], 0xffffff, [RX - 0.4, -0.6 + (BED + 0.6) * k / 8, 1]);
  ruler.children.forEach(m => (m.castShadow = false));
  const marker = kit.box(scene, [3, 0.3, 0.3], 0, [RX, 0, 1], { material: dimMat }); marker.castShadow = false;
  const lbl110 = L('110 FT', () => V3(RX + 3.4, marker.position.y + 1.4, 2), 2.4);
  const lblBends = L('THE BENDS', () => V3(MX - 4, airlock.position.y + 3.6, 3), 2.0, WARN);
  // barge crane that lowers the caisson
  const barge = kit.box(scene, [22, 1.6, 10], 0x6b4f33, [MX, -1.3, -21]);
  const cr = kit.crane(scene, [MX, -19], 24, 26); cr.group.position.y = 0.3;

  // ---------------- finished piers + abutments ----------------
  const stoneM = kit.mat(0xd2c4ab), stoneD = kit.mat(0xbfae8e);
  const piers = [-XP, XP].map(x => {
    const g = new THREE.Group(); g.position.x = x; scene.add(g);
    kit.box(g, [2 * PW, TOPP + 6, 14], 0, [0, -6, 0], { material: stoneM });
    for (const sz of [-1, 1]) { const c = kit.box(g, [5.66, 12, 5.66], 0, [0, -6, sz * 7], { material: stoneM }); c.rotation.y = Math.PI / 4; const cap = new THREE.Mesh(new THREE.ConeGeometry(4.0, 3, 4), stoneD); cap.position.set(0, 7.5, sz * 7); cap.rotation.y = 0; g.add(cap); }
    kit.box(g, [2 * PW + 0.6, 0.6, 14.6], 0, [0, TOPP - 0.6, 0], { material: stoneD });
    kit.box(g, [2 * PW + 0.3, 0.4, 14.3], 0, [0, 6.6, 0], { material: stoneD });
    g.visible = false; return g;
  });
  const abuts = [-1, 1].map(sx => {
    const g = new THREE.Group(); scene.add(g);
    kit.box(g, [18, TOPP + 6, 16], 0, [sx * (XAB + 5), -6, 0], { material: stoneM });
    kit.box(g, [18.6, 0.6, 16.6], 0, [sx * (XAB + 5), TOPP - 0.6, 0], { material: stoneD });
    g.visible = false; return g;
  });
  // approach viaducts (static, shown with the deck)
  const approach = new THREE.Group(); scene.add(approach); approach.visible = false;
  for (const sx of [-1, 1]) {
    for (let k = 0; k < 6; k++) { const x = sx * (XAB + 14 + k * 9); kit.box(approach, [3, ROADY - 0.6 - LAND, 9], 0xcbbd9f, [x, LAND, 0]); }
  }

  // ---------------- steel arches (instanced) ----------------
  const NS = 24;
  const steelMat = kit.mat(0x6f7882, { unique: true, metalness: 0.45, roughness: 0.45, emissive: 0xffa040, emissiveIntensity: 0 });
  const braceMat = kit.mat(0x5a626b, { metalness: 0.3, roughness: 0.6 });
  const chordList = [], braceList = [];
  for (let s = 0; s < 3; s++) for (const z of RZ) for (let j = 0; j < NS; j++) {
    const half = j < NS / 2 ? 0 : 1;                 // 0: grows from u=0 end, 1: from u=1 end
    const order = half ? NS - 1 - j : j;             // 0 = first segment out from its end
    const ua = half ? (j + 1) / NS : j / NS, ub = half ? j / NS : (j + 1) / NS;
    for (const up of [0, 1]) chordList.push({ s, z, order, a: V3(archX(s, ua), archY(s, ua, up), z), b: V3(archX(s, ub), archY(s, ub, up), z) });
    braceList.push({ s, order, a: V3(archX(s, ua), archY(s, ua, 0), z), b: V3(archX(s, ub), archY(s, ub, 1), z) });
    braceList.push({ s, order, a: V3(archX(s, ub), archY(s, ub, 0), z), b: V3(archX(s, ub), archY(s, ub, 1), z) });
    if (z < 3 && j % 2 === 0) { const zi = RZ[RZ.indexOf(z) + 1]; braceList.push({ s, order, a: V3(archX(s, (ua + ub) / 2), archY(s, (ua + ub) / 2, 0), z), b: V3(archX(s, (ua + ub) / 2), archY(s, (ua + ub) / 2, 0), zi) }); }
  }
  const chords = rodInst(scene, chordList.length, 0.36, steelMat, 8);
  const braces = rodInst(scene, braceList.length, 0.1, braceMat, 5);
  const H = [0, 0, 0];                                // half-growth per span, 0..0.5
  const segK = (s, order) => clamp((H[s] * 2 * (NS / 2) - order));
  let lastH = '';
  const updateArches = () => {
    const key = H.map(h => h.toFixed(4)).join(); if (key === lastH) return; lastH = key;
    chordList.forEach((c, i) => setRodInst(chords, i, c.a, c.b, segK(c.s, c.order)));
    braceList.forEach((c, i) => setRodInst(braces, i, c.a, c.b, segK(c.s, c.order) >= 1 ? 1 : 0));
    chords.instanceMatrix.needsUpdate = true; braces.instanceMatrix.needsUpdate = true;
  };
  updateArches();
  const tipPos = (s, end, up = 1, z = RZ[3]) => { const u = end ? 1 - H[s] : H[s]; return V3(archX(s, u), archY(s, u, up), z); };
  // temporary timber towers on piers and abutments + hanging links
  const TW = 27;
  const towerXs = [-XAB + 1, -XP, XP, XAB - 1];
  const towers = towerXs.map(x => {
    const g = new THREE.Group(); g.position.set(x, TOPP, 0); scene.add(g);
    for (const dx of [-2.2, 2.2]) for (const z of [-4.2, 4.2]) kit.rod(g, [dx, 0, z], [dx * 0.5, TW - TOPP, z * 0.8], 0.28, 0x8b6a45, { shadow: true });
    for (let y = 3; y < TW - TOPP; y += 4) { kit.rod(g, [-2, y, -4], [-2, y, 4], 0.14, 0x6b4f33); kit.rod(g, [2, y, -4], [2, y, 4], 0.14, 0x6b4f33); kit.rod(g, [-2, y, 4.1], [2, y, 4.1], 0.12, 0x6b4f33); }
    kit.box(g, [3.2, 0.8, 8.4], 0x6b4f33, [0, TW - TOPP, 0]);
    g.visible = false; return g;
  });
  const linkList = [];
  // span s, end 0 starts at SPANS[s][0] (tower on its left), end 1 at SPANS[s][1]
  const towerFor = (s, end) => (s === 0 ? (end ? -XP : -XAB + 1) : s === 1 ? (end ? XP : -XP) : (end ? XAB - 1 : XP));
  for (let s = 0; s < 3; s++) for (const end of [0, 1]) for (const z of RZ) for (const f of [1, 0.5]) linkList.push({ s, end, z, f });
  const links = rodInst(scene, linkList.length, 0.07, kit.mat(0x2b2b2b), 4); links.visible = false;
  const updateLinks = () => {
    linkList.forEach((l, i) => {
      const h = H[l.s] * l.f, u = l.end ? 1 - h : h, x = towerFor(l.s, l.end);
      setRodInst(links, i, V3(x, TW, l.z * 0.8), V3(archX(l.s, u), archY(l.s, u, 1), l.z), H[l.s] > 0.01 && H[l.s] < 0.499 ? 1 : 0);
    });
    links.instanceMatrix.needsUpdate = true;
  };
  for (const sx of [-1, 1]) for (const z of [-3.4, 3.4]) { const r = kit.rod(scene, [sx * (XAB - 1), TW, z], [sx * (SHORE + 30), LAND, z * 1.4], 0.08, 0x2b2b2b); r.userData.back = true; towers[sx < 0 ? 0 : 3].userData.back = (towers[sx < 0 ? 0 : 3].userData.back || []).concat(r); r.visible = false; }
  const archWorkers = [];
  for (let n = 0; n < 6; n++) { const p = kit.person(scene, [0, 0, 0], 0.45); p.visible = false; archWorkers.push(p); }
  const lblTow = L('TEMPORARY TOWERS', () => V3(XP, TW + 4, 0), 3.2);
  const lblSteel = L('STEEL', () => V3(0, CROWN + RIB + 3.4, 3.6), 2.4);

  // ---------------- deck (S16+) ----------------
  const deck = new THREE.Group(); scene.add(deck); deck.visible = false;
  const roadM = kit.mat(0x8e8576), railM = kit.mat(0x3f4246), deckM = kit.mat(0x6f6a63);
  kit.box(deck, [2 * (XAB + 66), 0.6, 2 * DW], 0, [0, ROADY - 0.6, 0], { material: roadM });
  for (const z of [-DW, DW]) { kit.box(deck, [2 * (XAB + 66), 0.12, 0.12], 0, [0, ROADY + 0.7, z], { material: railM }); for (let x = -XAB - 66; x <= XAB + 66; x += 2) kit.box(deck, [0.1, 0.7, 0.1], 0x5a5a5a, [x, ROADY, z]); kit.box(deck, [2 * (XAB + 66), 0.5, 0.3], 0xa59d8c, [0, ROADY - 1.1, z]); }
  for (let x = -XAB - 60; x <= XAB + 60; x += 12) for (const z of [-DW, DW]) { kit.box(deck, [0.15, 2.4, 0.15], 0x2a2a2a, [x, ROADY, z]); kit.box(deck, [0.4, 0.4, 0.4], 0xffe2a0, [x, ROADY + 2.4, z]); }
  kit.box(deck, [2 * (XAB + 66), 0.4, 7.4], 0, [0, RAILY - 0.4, 0], { material: deckM });
  for (const z of [-2.1, -1.1, 1.1, 2.1]) kit.box(deck, [2 * (XAB + 66), 0.15, 0.15], 0x2a2a2a, [0, RAILY, z]);
  const postList = [];
  for (let s = 0; s < 3; s++) for (let k = 1; k < 18; k++) {
    const u = k / 18, x = archX(s, u);
    for (const z of RZ) postList.push([V3(x, archY(s, u, 1), z), V3(x, RAILY - 0.4, z)]);
    for (const z of [RZ[0], RZ[3]]) postList.push([V3(x, RAILY, z), V3(x, ROADY - 0.6, z)]);
  }
  for (const x of [-XAB + 1, -XP, XP, XAB - 1]) for (const dx of [-3, 0, 3]) for (const z of [RZ[0], RZ[3]]) postList.push([V3(x + dx, TOPP, z), V3(x + dx, ROADY - 0.6, z)]);
  const posts = rodInst(deck, postList.length, 0.16, braceMat, 5);
  postList.forEach(([a, b], i) => setRodInst(posts, i, a, b, 1)); posts.instanceMatrix.needsUpdate = true;

  // traffic + people
  const walkers = [];
  for (let n = 0; n < 40; n++) walkers.push({ p: kit.person(scene, [0, 0, 0], 0.5), dir: n % 2 ? 1 : -1, x0: (n * 47) % 300, z: (n % 2 ? -1 : 1) * (2.6 + (n % 3) * 0.5) });
  const crowdD = [];
  for (let n = 0; n < 56; n++) { const p = kit.person(scene, [0, 0, 0], 0.5); p.userData.pos = [-104 + (n % 28) * 3.0 + (n % 2), n < 28 ? -3.7 : 3.7]; p.visible = false; crowdD.push(p); }
  const ele = elephant(kit, scene, 1.25); ele.visible = false;
  const handler = kit.person(scene, [0, 0, 0], 0.5); handler.visible = false;
  const locos = [];
  for (let n = 0; n < 14; n++) { const l = locomotive(kit, scene, [0x2b3a2e, 0x3a2b2b, 0x2b2f3a][n % 3]); l.scale.setScalar(0.95); l.visible = false; locos.push({ l, track: n % 2 ? 1.6 : -1.6, k: Math.floor(n / 2) }); }
  const lblEle = L('THE FAMOUS STORY', null, 1);
  const lbl14 = L('14 LOCOMOTIVES', null, 1), lbl1874 = L('1874', null, 1);
  const flags = [];
  const flagPoles = [];
  for (const x of [-XAB + 1, -XP, XP, XAB - 1]) for (const z of [-DW, DW]) { flagPoles.push(kit.box(scene, [0.14, 5, 0.14], 0x2a2a2a, [x, ROADY, z])); const f = kit.box(scene, [1.8, 1.0, 0.06], [0xd9372a, 0xffffff, 0x2f4f9f][flags.length % 3], [x + 0.9, ROADY + 4.0, z]); flags.push(f); }

  // Gus + finale overlays
  const gus = kit.pigeon(scene, 1.1); gus.visible = false;
  const bubWel = B("You're welcome!", () => gus.position.clone().add(V3(0.3, 2.0, 0.4)), 1.5);
  const title = L('EADS BRIDGE', null, 1), sub = L('St. Louis · 1874', null, 1);
  const GP = V3(6, ROADY + 0.9, DW + 0.05);
  const bubNext = B('Next?', () => gus.position.clone().add(V3(0.3, 1.9, 0.3)), 1.5);

  // ---------------- helpers ----------------
  const popK = (t, t0, dur = 0.45) => (t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const focusSun = (x, z) => { sun.target.position.set(x, 0, z); sun.position.set(x + 120, sun.position.y, z + 140); };
  const caisBottom = t => {
    if (t < T0(8) + 0.9) return 7;
    if (t < T0(9)) return lerp(7, BEDTOP, prog(t, T0(8) + 0.9, T1(8) - T0(8) - 1.1, ease.inOut));
    if (t < T0(10)) return lerp(BEDTOP, -12, prog(t, T0(9), D(9), ease.linear));
    return lerp(-12, BED, prog(t, T0(10), D(10) * 0.72, ease.out));
  };
  const at50 = W.at(/^50$/) ?? T0(3) + 1.5, at300 = W.at(/^300$/) ?? T0(3) + 3.2;
  const at502a = W.at(/^502$/) ?? T0(4) + 1.4, at520 = W.at(/^520$/, at502a) ?? at502a + 1.4, at502b = W.at(/^502$/, at520) ?? at520 + 1.4;
  const at110 = W.at(/^110$/) ?? T0(10) + 2.5, at14 = W.at(/^14$/) ?? T0(17) + 0.4, at1874 = W.at(/^1874$/) ?? T0(17) + 3.5;
  // arch growth schedule
  const growH = (t, s) => {
    if (t < T0(13)) return 0;
    let h = 0.39 * prog(t, T0(13) + 0.2, D(13) - 0.3, ease.inOut);
    if (s > 0) h = lerp(h, 0.5, prog(t, T0(14) + 0.2, D(14) * 0.55, ease.inOut));
    else h = lerp(h, 0.5, prog(t, T0(15) + 2.9, T1(15) - T0(15) - 3.1, ease.inOut));
    return h;
  };
  const tClose = T0(14) + 0.2 + D(14) * 0.55;
  const lx = t => -98 + 7 * (t - T0(17));
  const ex = t => -78 + 2.4 * (t - T0(16));

  // ---------------- timeline ----------------
  on(t => {
    const gold = prog(t, T0(18) - 0.3, 1.6); setGolden(gold);

    // boats
    const paths = [boatPath.A, boatPath.B, boatPath.C, boatPath.D, boatPath.E, boatPath.F];
    moving.forEach((b, n) => { b.position.copy(paths[n](t)); b.position.y = Math.sin(t * 1.6 + n) * 0.12; b.rotation.z = Math.sin(t * 1.2 + n) * 0.02; b.userData.anim(t, n * 0.37); });
    boatF.visible = t >= T0(12) && t < T0(16);
    docked.forEach((b, n) => { b.userData.anim(t * 0.25, n * 0.5); b.userData.wheel.rotation.z = 0; b.position.y = Math.sin(t * 1.1 + n) * 0.08; });
    captain.rotation.y = Math.sin(t * 3) * 0.6;
    gulls.forEach(g => { const a = t * g.w + g.ph, c = boatA.position; g.g.position.set(c.x + Math.cos(a) * g.r, g.h + Math.sin(t * 2 + g.ph) * 0.8, c.z - 2 + Math.sin(a) * g.r); g.g.rotation.y = -a - (g.w > 0 ? 0 : Math.PI); g.wings.forEach(w => (w.rotation.x = Math.sin(t * 14 + g.ph) * 0.6 * w.userData.s)); g.g.visible = t < T0(2); });
    leveeCrowd.forEach((p, n) => (p.position.y = LAND + Math.abs(Math.sin(t * 5 + n)) * 0.08));

    // water vs cutaway
    const cutOn = t >= T0(5) && t < T0(12);
    patch.visible = !cutOn; cut.visible = cutOn; sea.visible = !cutOn;

    // S1-S4 timber bridge
    timber.forEach((g, i) => {
      const t0 = T0(1) + i * (D(1) - 0.7) / 13;
      g.visible = t >= t0 && t < T0(4) + 2.0;
      if (!g.visible) return;
      const up = prog(t, t0, 0.4, ease.back), down = prog(t, T0(4) + 0.2 + Math.abs(i - 6) * 0.04, 1.2, ease.in);
      g.scale.y = Math.max(0.01, up); g.position.y = -16 * down;
    });
    vis(lblX, t, T0(2) + 0.4, T0(3)); if (lblX.visible) kit.popScale(lblX, popK(t, T0(2) + 0.4));
    vis(bubLow, t, T0(2) + 0.2, T0(4)); if (bubLow.visible) kit.popScale(bubLow, popK(t, T0(2) + 0.2));
    vis(dim50, t, at50 - 0.2, T0(4)); if (dim50.visible) kit.growRod(dim50, prog(t, at50 - 0.2, 0.5, ease.out));
    dim50t.forEach(m => vis(m, t, at50 - 0.2, T0(4)));
    vis(lbl50, t, at50, at300); if (lbl50.visible) kit.popScale(lbl50, popK(t, at50));
    vis(dim300, t, at300 - 0.3, T0(4)); if (dim300.visible) { dim300.scale.y = Math.max(0.01, dim300.userData.len * prog(t, at300 - 0.3, 0.6, ease.out)); dim300.position.x = 10 - 22.9 * prog(t, at300 - 0.3, 0.6, ease.out); }
    vis(lbl300, t, at300, T0(4)); if (lbl300.visible) kit.popScale(lbl300, popK(t, at300));

    // S4 ghost arches + span labels
    ghosts.forEach((m, s) => { m.visible = t >= T0(4) + 0.6 + s * 0.25 && t < T0(5); if (m.visible) { const k = prog(t, T0(4) + 0.6 + s * 0.25, 0.7, ease.back); m.scale.set(1, Math.max(0.01, k), 1); } });
    ghostPiers.forEach((m, i) => { m.visible = t >= T0(4) + 0.5 && t < T0(5); const k = prog(t, T0(4) + 0.5, 0.6, ease.out); m.scale.y = Math.max(0.01, k * (TOPP + 0.6)); m.position.y = -0.6 + m.scale.y / 2; });
    [[0, at502a, at520], [1, at520, at502b], [2, at502b, T0(5)]].forEach(([s, a, b]) => { const o = lblS[s]; vis(o, t, a, b); if (o.visible) kit.popScale(o, popK(t, a)); });

    // S5-S6 scour + bedrock
    const scourOn = t >= T0(5) && t < T0(7);
    scourCols.forEach(m => { m.visible = scourOn; });
    topLayer.forEach(m => { if (!m.userData.l) m.visible = !scourOn; });
    const sk = prog(t, T0(5) + 0.8, 2.6, ease.inOut);
    if (scourOn) scourCols.forEach(m => { const d = Math.abs(m.userData.xc - MX); const dep = d < 3 ? 0.02 : sk * 3.8 * Math.max(0, 1 - (d - 3) / 10); const h = Math.max(0.05, 4.5 - dep); m.scale.y = h / 4.5; m.position.y = -10.5 + h / 2; });
    stub.visible = scourOn; stub.position.set(MX, stubBase.y - sk * 1.2, stubBase.z); stub.rotation.z = sk * 0.09;
    grains.forEach((m, n) => { const [ph, r, s] = m.userData.p; const a = t * 2.2 * s + ph; m.visible = t >= T0(5) + 0.5 && t < T0(7); m.position.set(MX + s * (4.5 + Math.cos(a) * r * 1.2), BEDTOP - 2.2 * sk + Math.abs(Math.sin(a)) * 3.2, -0.6 - (n % 5) * 0.5); m.rotation.set(a, a * 0.7, 0); });
    vis(lblSand, t, T0(5) + 0.9, T0(6)); if (lblSand.visible) kit.popScale(lblSand, popK(t, T0(5) + 0.9));
    vis(lblRock, t, T0(6) + 0.3, T0(7)); if (lblRock.visible) kit.popScale(lblRock, popK(t, T0(6) + 0.3));
    rockMat.emissiveIntensity = t >= T0(6) && t < T0(7) + 0.3 ? 0.35 * Math.max(0, Math.sin((t - T0(6)) * 4)) : 0;

    // S7-S11 caisson
    const cb = caisBottom(t);
    caisson.visible = t >= T0(7) - 0.05 && t < T0(12);
    caisson.position.set(MX, cb + CH / 2, 0);
    if (t < T0(8) + 0.9) { caisson.position.y += Math.sin(t * 2.4) * 0.3; caisson.rotation.y = Math.sin(t * 1.3) * 0.05; } else caisson.rotation.y = 0;
    cr.group.visible = barge.visible = t >= T0(7) - 0.05 && t < T0(9);
    if (cr.group.visible) cr.aim(MX, cb + CH + 0.4 - 0.3 + (t < T0(8) + 0.9 ? Math.sin(t * 2.4) * 0.3 : 0), 0);
    colFill.forEach(m => { const l = m.userData.l, top = Math.min(l.y1, cb), h = top - l.y0; m.visible = cutOn && h > 0.02 && !(scourOn && l.name === 'top'); m.scale.y = Math.max(0.001, h / (l.y1 - l.y0)); m.position.y = l.y0 + h / 2; });
    const digOn = t >= T0(9) && t < T0(11) + 0.2;
    workers.forEach((p, n) => { p.visible = digOn && cb < -2; const [ox, oz] = p.userData.off; p.position.set(MX + ox, cb + 0.02 + Math.abs(Math.sin(t * 5 + n)) * 0.12, oz); p.rotation.y = n * 1.3; shovels[n].rotation.z = Math.sin(t * 6 + n) * 0.5; });
    lampL.visible = t >= T0(8) && t < T0(12);
    lamps.forEach((m, n) => (m.material.emissiveIntensity = 1.6 + 0.6 * Math.sin(t * 11 + n * 2)));
    concrete.visible = false;
    const roofTop = cb + CH;
    const nCourse = t < T0(9) ? 0 : Math.min(NC, Math.floor((3.4 - roofTop) / 1.18), Math.floor(1 + (t - T0(9)) * 3.2));
    courses.forEach((m, k) => { m.visible = k < nCourse && t < T0(12); m.position.y = roofTop + (k + 1) * 1.18; m.scale.y = 1; });
    const topY = roofTop + nCourse * 1.18;
    const shOn = t >= T0(9) && t < T0(12) && nCourse > 0;
    shaft.visible = airlock.visible = ladder.visible = shOn;
    shaft.position.set(MX - 1.6, roofTop, -3); shaft.scale.y = Math.max(0.01, topY - roofTop + 0.3);
    ladder.position.set(MX - 0.95, roofTop, -2.4); ladder.scale.y = Math.max(0.01, topY - roofTop);
    airlock.position.set(MX - 1.6, topY + 0.3 + 1.0, -3);
    climber.visible = t >= T0(11) && t < T0(12);
    climber.position.set(MX - 0.7, lerp(roofTop - 1.2, topY - 2.2, prog(t, T0(11), D(11), ease.linear)), -2.3); climber.rotation.y = Math.PI;
    bubbles.forEach(b => { const [x, y0, ph] = b.userData.p; const k = ((t * 0.7 + ph) % 1); b.visible = t >= T0(8) + 1.0 && t < T0(10) && cb < -1; b.position.set(MX + x, Math.min(-0.8, cb + 0.6 + k * 8), -1 - (ph * 7) % 6); });
    vis(lblAir, t, T0(8) + 2.6, T0(9)); if (lblAir.visible) kit.popScale(lblAir, popK(t, T0(8) + 2.6));
    ruler.visible = t >= T0(10) && t < T0(11); marker.visible = ruler.visible; marker.position.y = cb;
    vis(lbl110, t, at110, T0(11)); if (lbl110.visible) kit.popScale(lbl110, popK(t, at110));
    gauge.visible = t >= T0(11) && t < T0(12);
    vent.forEach((m, n) => { const k = ((t * 0.9 + n / vent.length) % 1); m.visible = gauge.visible; m.position.set(MX - 1.6 + Math.sin(n * 2.3) * k * 2.5, airlock.position.y + 1.1 + k * 5, -3 + Math.cos(n * 1.7) * k * 2.5); m.scale.setScalar(0.5 + k * 2.2); });
    gauge.position.set(MX + 1.8, topY + 1.3, 5.6);
    needle.rotation.z = Math.PI * 0.75 - Math.PI * 1.5 * (0.35 + 0.55 * prog(t, T0(11) + 0.2, 2.2, ease.out)) + Math.sin(t * 17) * 0.03;
    vis(lblBends, t, T0(11) + 2.4, T0(12)); if (lblBends.visible) kit.popScale(lblBends, popK(t, T0(11) + 2.4));

    // S12+ piers, towers, arches
    const built = t >= T0(12);
    piers.forEach((g, i) => (g.visible = built));
    abuts.forEach(g => (g.visible = built));
    for (let s = 0; s < 3; s++) H[s] = growH(t, s);
    updateArches();
    chords.visible = braces.visible = t >= T0(13);
    const towOn = t >= T0(12) && t < T0(16);
    towers.forEach((g, i) => { g.visible = towOn; if (towOn) g.scale.y = Math.max(0.01, prog(t, T0(12) + i * 0.1, 0.6, ease.back)); (g.userData.back || []).forEach(r => (r.visible = towOn && t > T0(12) + 0.6)); });
    links.visible = towOn && t >= T0(13); if (links.visible) updateLinks();
    steelMat.emissiveIntensity = 0;
    archWorkers.forEach((p, n) => { const s = n % 3, end = n < 3 ? 0 : 1; p.visible = t >= T0(13) && t < T0(16) && H[s] > 0.05 && H[s] < 0.49; if (p.visible) { const q = tipPos(s, end, 1, RZ[1 + (n % 2)]); const back = end ? 1.2 : -1.2; p.position.set(q.x + back, q.y + 0.2, q.z + 0.9); p.rotation.y = n; } });
    vis(lblTow, t, T0(13) + 1.4, T0(14)); if (lblTow.visible) kit.popScale(lblTow, popK(t, T0(13) + 1.4));
    vis(lblSteel, t, T0(14) + 0.6, T0(15)); if (lblSteel.visible) kit.popScale(lblSteel, popK(t, T0(14) + 0.6));

    // S16+ deck, traffic, elephant, locomotives
    deck.visible = approach.visible = t >= T0(16);
    flags.forEach((f, n) => { f.visible = t >= T0(16); f.scale.x = 0.8 + 0.2 * Math.sin(t * 8 + n); });
    flagPoles.forEach(p => (p.visible = t >= T0(16)));
    const eOn = t >= T0(16) && t < T0(17);
    ele.visible = eOn; ele.position.set(ex(t), ROADY, 0); ele.userData.walk(t, 0);
    handler.visible = eOn; handler.position.set(ex(t) + 2.4, ROADY + Math.abs(Math.sin(t * 6)) * 0.06, 1.4);
    crowdD.forEach((p, n) => { p.visible = t >= T0(16) && t < T0(18); const [x, z] = p.userData.pos; p.position.set(x, ROADY + Math.abs(Math.sin(t * 7 + n)) * (t >= T0(17) ? 0.3 : 0.08), z); p.rotation.y = z > 0 ? Math.PI : 0; });
    const trafficOn = t >= T0(18);
    walkers.forEach((w, n) => { w.p.visible = trafficOn; const x = -150 + (((w.x0 + w.dir * t * 1.6) % 300) + 300) % 300; w.p.position.set(x, ROADY + Math.abs(Math.sin(t * 6 + n)) * 0.06, w.z); });
    const trainOn = t >= T0(17) - 0.05;
    locos.forEach((o, n) => { o.l.visible = trainOn; const x = trainOn && t < T0(18) ? lx(t) - o.k * 10 - (o.track > 0 ? 4 : 0) : -60 + ((t * 5 + o.k * 26) % 200) - (o.track > 0 ? 0 : 1000); o.l.position.set(x, RAILY, o.track); o.l.userData.anim(t, n * 0.3); if (t >= T0(18) && o.track < 0) o.l.visible = false; if (t >= T0(18) && o.k > 2) o.l.visible = false; });

    // Gus: half-built arch gag (S15), then on the railing (S18-S19)
    let gOn = false;
    if (t >= T0(15) && t < T0(16)) {
      gOn = true; const tp = V3(archX(0, 0.61), archY(0, 0.61, 1) + 0.38, RZ[3]);
      const k = prog(t, T0(15), 1.3, ease.out);
      gus.position.set(tp.x + lerp(-14, 0, k), tp.y + lerp(9, 0, k), tp.z + lerp(12, 0, k));
      gus.rotation.set(0, k > 0.98 ? -2.1 + Math.sin(t * 2.5) * 0.15 : 0.7, 0); gus.userData.flap(t, k < 0.98);
    } else if (t >= T0(18) + 0.4) {
      gOn = true; const k = prog(t, T0(18) + 0.4, 2.2, ease.out);
      gus.position.set(GP.x + lerp(-20, 0, k), GP.y + lerp(10, 0, k), GP.z + lerp(16, 0, k)); gus.rotation.set(0, k > 0.98 ? 1.0 + Math.sin(t * 2) * 0.2 : 0.4, 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    vis(bubWel, t, T0(15) + 1.9, T0(16)); if (bubWel.visible) kit.popScale(bubWel, popK(t, T0(15) + 1.9));
    vis(bubNext, t, T0(19) + 0.4, 1e9); if (bubNext.visible) kit.popScale(bubNext, popK(t, T0(19) + 0.4));

    // sun follows the action
    if (t >= T0(5) && t < T0(12)) focusSun(MX, 0); else if (t >= T0(15) && t < T0(16)) focusSun(-70, 0); else focusSun(0, 20);

    // ---- overlays: place after the camera is set for this frame; keep everything out of the caption band
    dir.apply(t); camera.updateMatrixWorld();
    if (sea.visible) { const f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize(); sea.position.set(Math.round((camera.position.x + f.x * 60) / 4) * 4, -0.45, Math.round((camera.position.z + f.z * 60) / 4) * 4); sea.userData.update(t, 0.7); }
    labels.forEach(({ s, home }) => { if (s.visible && home) { s.position.copy(home()); s.updateMatrixWorld(); } });
    const hudPop = (s, t0, nx, ny, frac, t1) => { s.visible = t >= t0 && t < t1; if (s.visible) hud(camera, s, nx, ny, frac * Math.max(0.001, popK(t, t0))); };
    hudPop(lblEle, T0(16) + 1.6, 0, 0.72, 0.075, T0(17));
    hudPop(lbl14, at14, 0, 0.72, 0.08, at1874);
    hudPop(lbl1874, at1874, 0, 0.72, 0.1, T0(18));
    hudPop(title, T0(18) + 0.6, 0, 0.78, 0.1, T0(19));
    hudPop(sub, T0(18) + 1.1, 0, 0.42, 0.055, T0(19));
    labels.forEach(({ s, home }) => { if (s.visible && home) bandGuard(camera, s); });
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  const mv = (a, b, u, e = ease.cruise) => { const k = e(u); return a.map((v, i) => lerp(v, b[i], k)); };
  const pB = boatPath.B, pA = boatPath.A;
  dir
    // S0 hook: swing around a paddle steamer, from the spinning wheel to the smoking stacks
    .follow(0, (t, u) => { const p = pA(t), a = lerp(0.9, 2.0, u), r = lerp(14, 18, u); return { pos: [p.x - Math.sin(a) * r, lerp(2.2, 7.5, u), p.z + Math.cos(a) * r], look: [p.x, lerp(1.5, 5, u), p.z + lerp(11, -5, ease.inOut(u))] }; })
    // S1 timber spans march across
    .follow(T0(1), (t, u) => ({ pos: mv([-104, 9, 19], [42, 10, 15], u), look: mv([-128, 5, -6], [84, 3, 0], u) }))
    // S2-S3 the steamboat meets the low bridge
    .follow(T0(2), (t, u) => { const p = pB(t); return { pos: [p.x + lerp(15, 19, u), lerp(5, 9, u), p.z + lerp(4, -9, u)], look: [p.x + 2, lerp(4, 6, u), p.z - lerp(9, 14, u)] }; })
    // S4 three huge arches
    .follow(T0(4), (t, u) => ({ pos: mv([-112, 20, 78], [92, 23, 86], u, ease.linear), look: mv([-90, 9, 0], [84, 9, 0], u, ease.linear) }))
    // S5-S6 riverbed cutaway, tilting down to bedrock
    .follow(T0(5), (t, u) => ({ pos: mv([MX + 13, 3.2, 31], [MX - 9, 1.3, 17], u, ease.linear), look: mv([MX + 2, -7, -3], [MX - 3, -15, -4], u, ease.linear) }))
    // S7-S8 the iron box comes down
    .follow(T0(7), (t, u) => { const b = caisBottom(t), a = lerp(0.95, -0.55, u), r = lerp(22, 14, u); return { pos: [MX + Math.sin(a) * r, Math.max(1.6, b + 0.8), Math.cos(a) * r + 2], look: [MX, b + 1.4, -1] }; })
    // S9 in front of the working chamber
    .follow(T0(9), (t, u) => { const b = caisBottom(t); return { pos: [MX + lerp(8, -6, ease.cruise(u)), b + 1.9, lerp(12, 10, u)], look: [MX + lerp(-2, 2, u), b + 0.8, -4] }; })
    // S10 depth gauge
    .follow(T0(10), (t, u) => ({ pos: mv([MX + 15, -4, 32], [MX + 7, -12, 20], u), look: mv([MX + 5, -11, -3], [MX + 7, -15, -3], u) }))
    // S11 the airlock and the pressure gauge
    .follow(T0(11), (t, u) => { const a = lerp(0.85, -0.6, u), r = lerp(17, 11.5, u); return { pos: [MX + Math.sin(a) * r, lerp(7, 3.2, u), Math.cos(a) * r + 2], look: [MX, lerp(1.5, -2.5, u), -1.5] }; })
    // S12-S13 piers stand, arches cantilever out
    .follow(T0(12), (t, u) => ({ pos: mv([XP + 12, 20, 17], [6, 17, 78], u, k => 1 - (1 - k) * (1 - k)), look: mv([XP, 18, 0], [0, 12, 0], u, k => 1 - (1 - k) * (1 - k)) }))
    // S14 centre span closes
    .follow(T0(14), (t, u) => ({ pos: mv([-13, 9.5, 15], [8, 12, 15], u), look: mv([-3, 11.5, 0], [0, 13.6, 0], u) }))
    // S15 Gus on the half-built arch
    .follow(T0(15), (t, u) => { const tp = V3(archX(0, 0.61), archY(0, 0.61, 1), RZ[3]); return { pos: mv([tp.x - 11, tp.y + 4.5, tp.z + 14], [tp.x - 4.5, tp.y + 1.3, tp.z + 8], u), look: [tp.x + 1.2, tp.y + 0.6, tp.z - 0.5] }; })
    // S16 the elephant
    .follow(T0(16), (t, u) => { const x = ex(t); return { pos: [x + 9 - 3 * u, ROADY + 3.2, 12 - 2 * u], look: [x - 2, ROADY + 1.3, 0] }; })
    // S17 fourteen locomotives
    .follow(T0(17), (t, u) => { const x = lx(t); return { pos: [x + 5, RAILY + 2.4, 11.5 - 1.5 * u], look: [x - 9, RAILY + 1.4, 0] }; })
    // S18-S19 golden-hour reveal, ending on Gus on the railing
    .follow(T0(18), (t, u) => ({ pos: mv([-96, 6, 78], [GP.x + 9, GP.y + 3.5, GP.z + 12], u, ease.inOut), look: mv([-20, 12, 0], [GP.x, GP.y + 0.8, GP.z], u, ease.inOut) }));
  const _apply = dir.apply.bind(dir);
  dir.apply = t => { const i = _apply(t); if (t > T1(18)) { const a = (t - T1(18)) * 0.14; const c = GP.clone().add(V3(0, 0.8, 0)), r = camera.position.clone().sub(c).applyAxisAngle(V3(0, 1, 0), a); camera.position.copy(c).add(r); camera.lookAt(c); } return i; };

  dir.punch([T0(2), at50, at300, at502a, at520, T0(7), at110, T0(12), tClose, T0(15) + 1.9, at14, at1874, T0(18) + 0.6].filter(x => x != null).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(1) + 0.3, T0(2) + 0.2, at50, at300, at502a, at520, at502b, T0(5) + 0.9, T0(6) + 0.3, T0(8) + 2.6, at110, T0(11) + 2.4, T0(13) + 1.4, T0(14) + 0.6, T0(15) + 1.9, at14, at1874, T0(18) + 0.6, T0(19) + 0.4].filter(x => x != null).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: T0(10) + D(10) * 0.72, type: 'thud' }, { t: T0(2) + 0.5, type: 'thud' }, { t: tClose, type: 'ding' }, { t: T1(15) - 0.2, type: 'ding' });

  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });
  console.error(`eads: ${chordList.length} chord segs, ${braceList.length} braces, ${postList.length} posts`);
  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
