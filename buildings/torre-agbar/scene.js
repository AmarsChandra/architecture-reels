// Torre Agbar (Barcelona) — scene + shot list. One block per script sentence (T0(i) = start of sentence i).
import { HT, RX, RZ, Y0F, DOMEF, DEG, withFollow, path, prof, radiusAt, ptAt, yawAt, tiltAt, skinMesh, windowSites, eixampleBlock, taxi, bus, tram } from './lib.js';

export default async function build({ THREE, kit, anim, style, stage, timing, words }) {
  const { scene, camera, sun, hemi, setGolden, renderer } = stage;
  const { prog, ease, lerp, clamp, rng, Director } = anim;
  const P = style.PALETTE;
  const S = timing.sentences;
  const T0 = i => S[i].t0, T1 = i => S[i].t1, D = i => S[i].t1 - S[i].t0;
  const updaters = [], sfx = [];
  const on = f => updaters.push(f);
  const W = words || [];
  const at = (re, after = 0, fb = null) => { const w = W.find(w => w.s >= after - 0.05 && re.test(w.w)); return w ? w.s : fb; };
  renderer.localClippingEnabled = true;

  // ---------------- world: Eixample grid, the Diagonal, Glòries ----------------
  kit.plane(scene, [3200, 3200], 0xe4d8c2, [0, -0.05, 0]);
  kit.water(scene, [3200, 1200], [0, -0.3, 1260]);                       // the Mediterranean, far south-east
  kit.plane(scene, [3200, 50], 0xf0dfb4, [0, -0.02, 640]);               // beach
  const PITCH = 133.33, HALF = 56.5, STW = 20;
  const roadMat = kit.mat(0x5f636a, { unique: true });
  const roadPlane = (w, d, x, z, ry = 0, y = 0.03, m = roadMat) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); r.rotation.set(-Math.PI / 2, 0, ry); r.position.set(x, y, z); r.receiveShadow = true; scene.add(r); return r; };
  const LINES = []; for (let k = -6; k <= 5; k++) LINES.push(PITCH / 2 + k * PITCH);
  for (const c of LINES) { roadPlane(STW, 1500, c, -80); roadPlane(1500, STW, 0, c); }
  for (const c of LINES) if (Math.abs(c) < 420) for (let k = -700; k < 560; k += 12) { kit.box(scene, [0.35, 0.05, 3.5], 0xf1ede4, [c, 0.04, k]); kit.box(scene, [3.5, 0.05, 0.35], 0xf1ede4, [k, 0.04, c]); }
  // the Diagonal: a wide avenue cutting across the grid (tram in the middle, trees, two roadways)
  const PHI = 0.45, DX = Math.cos(PHI), DZ = Math.sin(PHI), NX = -DZ, NZ = DX, AV0 = [0, 118];
  const avPt = (s, off = 0, y = 0) => [AV0[0] + DX * s + NX * off, y, AV0[1] + DZ * s + NZ * off];
  const avDist = (x, z) => Math.abs((x - AV0[0]) * NX + (z - AV0[1]) * NZ);
  roadPlane(1800, 52, AV0[0], AV0[1], PHI * 1, 0.05);
  const tramBed = roadPlane(1800, 9, AV0[0], AV0[1], PHI, 0.07, kit.mat(0x8fbf6a, { unique: true }));
  for (const off of [-16, -6.5, 6.5, 16]) for (let s = -800; s < 800; s += 10) { const [x, , z] = avPt(s, off); const m = kit.box(scene, [0.3, 0.05, 3.5], 0xf1ede4, [x, 0.06, z]); m.rotation.y = -PHI + Math.PI / 2; }
  for (const off of [-23, 23, -5.5, 5.5]) for (let s = -820; s < 820; s += 14) { const [x, , z] = avPt(s + (off > 0 ? 7 : 0), off); if (Math.abs(off) > 10 || (Math.abs(s) % 28 < 14)) kit.tree(scene, [x, 0, z], Math.abs(off) > 10 ? 1.25 : 0.9); }
  // blocks
  const cityG = new THREE.Group(); scene.add(cityG);
  const blockCols = [0xe9dbc2, 0xdcc6a4, 0xefe5d2, 0xd5c0a0, 0xe4cfb0, 0xd9cdbb];
  const rB = rng(21);
  const parks = [];
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 4; j++) {
    const cx = i * PITCH, cz = j * PITCH;
    if (i === 0 && j === 0) continue;                                     // the tower's own block (plaza)
    if (i === 1 && j === 0 || i === 2 && j === 0) { parks.push([cx, cz]); continue; }   // Glòries park
    const h = 17 + rB() * 12;
    // blocks the Diagonal cuts through become solid wedges (clip the octagon by the avenue edge)
    const sd = (x, z) => (x - AV0[0]) * NX + (z - AV0[1]) * NZ;
    const side = Math.sign(sd(cx, cz)) || 1, C = 13;
    const oct = [[-HALF + C, -HALF], [HALF - C, -HALF], [HALF, -HALF + C], [HALF, HALF - C], [HALF - C, HALF], [-HALF + C, HALF], [-HALF, HALF - C], [-HALF, -HALF + C]].map(([x, z]) => [cx + x, cz + z]);
    const inside = q => side * sd(q[0], q[1]) >= 31;
    let geo = null;
    if (oct.every(inside)) geo = eixampleBlock(THREE, HALF, C, 20, h);
    else {
      const out = [];
      for (let q = 0; q < oct.length; q++) {
        const A = oct[q], B = oct[(q + 1) % oct.length], ia = inside(A), ib = inside(B);
        if (ia) out.push(A);
        if (ia !== ib) { const da = side * sd(...A) - 31, db = side * sd(...B) - 31, k = da / (da - db); out.push([A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k]); }
      }
      let area = 0; for (let q = 0; q < out.length; q++) { const A = out[q], B = out[(q + 1) % out.length]; area += A[0] * B[1] - B[0] * A[1]; }
      if (out.length < 3 || Math.abs(area) / 2 < 500) continue;
      const shp = new THREE.Shape(); out.forEach(([x, z], q) => (q ? shp.lineTo(x - cx, -(z - cz)) : shp.moveTo(x - cx, -(z - cz))));
      geo = new THREE.ExtrudeGeometry(shp, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
    }
    const m = new THREE.Mesh(geo, kit.mat(blockCols[Math.floor(rB() * blockCols.length)]));
    m.position.set(cx, 0, cz); m.castShadow = m.receiveShadow = true; cityG.add(m);
    const roof = kit.mat(0xb7623f);
    for (let q = 0; q < (oct.every(inside) ? 4 : 0); q++) {              // rooftop clutter for texture
      const side = Math.floor(rB() * 4), u = (rB() - 0.5) * 70, w = 4 + rB() * 7, hh = 1.5 + rB() * 3;
      const [x, z] = [[u, -HALF + 10], [u, HALF - 10], [-HALF + 10, u], [HALF - 10, u]][side];
      kit.box(cityG, [w, hh, w * 0.8], rB() < 0.5 ? roof : 0xf2ece0, [cx + x, h, cz + z]);
    }
  }
  const parkG = new THREE.Group(); scene.add(parkG);
  for (const [cx, cz] of parks) {
    kit.box(parkG, [HALF * 2, 0.2, HALF * 2], P.grass, [cx, 0, cz]);
    const rP = rng(cx | 0);
    for (let k = 0; k < 22; k++) kit.tree(parkG, [cx + (rP() - 0.5) * 100, 0.2, cz + (rP() - 0.5) * 100], 1.4 + rP() * 0.8);
  }
  // Sagrada Família on the horizon (context for the wide shots)
  const sf = new THREE.Group(); sf.position.set(-760, 0, -360); scene.add(sf);
  const sfM = kit.mat(0xcbb594);
  kit.box(sf, [110, 45, 60], 0xcbb594, [0, 0, 0]);
  [[-40, -22, 110], [-25, -22, 120], [25, -22, 120], [40, -22, 110], [-40, 22, 100], [40, 22, 100], [0, 0, 172], [-14, 10, 135], [14, 10, 135]].forEach(([x, z, h]) => {
    const sp = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 6, h, 8), sfM); sp.position.set(x, h / 2, z); sp.castShadow = true; sf.add(sp);
  });

  // ---------------- plaza + pool around the tower ----------------
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), kit.mat(0xebe2d1, { unique: true })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = 0.08; plaza.receiveShadow = true; scene.add(plaza);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(92, 80), kit.mat(0x5fb2d8, { unique: true, roughness: 0.25, metalness: 0.1 })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.16; pool.receiveShadow = true; scene.add(pool);
  for (const [w, d, x, z] of [[94, 1, 0, 40.5], [94, 1, 0, -40.5], [1, 82, 46.5, 0], [1, 82, -46.5, 0]]) kit.box(scene, [w, 0.6, d], 0xf3efe6, [x, 0, z]);
  const rT = rng(9);
  for (let k = 0; k < 20; k++) { const s = k % 4, u = -48 + rT() * 96; const [x, z] = [[u, 51], [u, -51], [51, u], [-51, u]][s]; kit.tree(scene, [x, 0, z], 1.1 + rT() * 0.4); }

  // traffic: taxis, buses, cars on the grid; cars, buses and the tram on the Diagonal
  const vehicles = [], rV = rng(4);
  const mkVeh = () => { const k = rV(); return k < 0.3 ? taxi(kit, scene) : k < 0.45 ? bus(kit, scene) : kit.car(scene, [0, 0, 0], P.cars[Math.floor(rV() * P.cars.length)]); };
  for (const c of LINES) if (Math.abs(c) < 420) for (const axis of ['x', 'z']) for (const sgn of [1, -1]) for (let k = 0; k < 4; k++)
    vehicles.push({ v: mkVeh(), axis, c: c + sgn * 4.5, sgn, speed: 11 + rV() * 5, off: rV() * 900 });
  for (const lane of [-19, -14.5, -10, 10, 14.5, 19]) for (let k = 0; k < 7; k++)
    vehicles.push({ v: mkVeh(), axis: 'av', c: lane, sgn: lane > 0 ? 1 : -1, speed: 14 + rV() * 6, off: rV() * 1400, len: 1400 });
  const trams = [tram(kit, scene), tram(kit, scene)];
  on(t => {
    vehicles.forEach(o => {
      if (o.axis === 'av') {
        const s = (((o.off + o.speed * o.sgn * t) % 1400) + 1400) % 1400 - 700, [x, , z] = avPt(s, o.c);
        o.v.position.set(x, 0.05, z); o.v.rotation.y = -PHI + (o.sgn > 0 ? 0 : Math.PI); return;
      }
      const s = (((o.off + o.speed * o.sgn * t) % 900) + 900) % 900 - 450;
      if (o.axis === 'x') { o.v.position.set(s, 0, o.c); o.v.rotation.y = o.sgn > 0 ? 0 : Math.PI; }
      else { o.v.position.set(o.c, 0, s); o.v.rotation.y = o.sgn > 0 ? -Math.PI / 2 : Math.PI / 2; }
    });
    trams.forEach((g, n) => { const sg = n ? -1 : 1, s = (((n * 600 + sg * 12 * t) % 1400) + 1400) % 1400 - 700, [x, , z] = avPt(s, sg * 2.2); g.position.set(x, 0.07, z); g.rotation.y = -PHI + (sg > 0 ? 0 : Math.PI); });
  });
  // pavement walkers on the Diagonal (hook) and strollers round the pool
  const walkers = [];
  for (let k = 0; k < 70; k++) { const off = (k % 2 ? 1 : -1) * (24.5 + rV() * 2); walkers.push({ p: kit.person(scene, [0, 0, 0]), off, s0: rV() * 1000 - 500, v: (rV() < 0.5 ? 1 : -1) * (1.2 + rV()) }); }
  on(t => walkers.forEach(w => { const s = ((((w.s0 + w.v * t) + 500) % 1000) + 1000) % 1000 - 500, [x, , z] = avPt(s, w.off); w.p.position.set(x, Math.abs(Math.sin(t * 8 + w.s0)) * 0.08, z); }));
  const rC = rng(31), plazaPeople = [];
  const ringPt = u => { u = ((u % 1) + 1) % 1; const L = 2 * (100 + 88), d = u * L; if (d < 100) return [-50 + d, 44]; if (d < 188) return [50, 44 - (d - 100)]; if (d < 288) return [50 - (d - 188), -44]; return [-50, -44 + (d - 288)]; };
  for (let k = 0; k < 80; k++) plazaPeople.push({ p: kit.person(scene, [0, 0.08, 0]), u0: rC(), v: (rC() < 0.5 ? 1 : -1) * (0.0025 + rC() * 0.002), lat: (rC() - 0.5) * 4 });

  // ---------------- the tower ----------------
  const bodyMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.45, metalness: 0.05, side: THREE.DoubleSide, transparent: true });
  const crownMat = bodyMat.clone();
  const nightMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1e5);
  [bodyMat, crownMat].forEach(m => { m.clippingPlanes = [clip]; m.clipShadows = true; });
  const skin = skinMesh([bodyMat, crownMat]); scene.add(skin);
  const form = { round: 0, dome: 0 };
  // facade palette: 25 colours from warm reds (bottom) to cool blues and silver (top)
  const stops = [[0, '#b3202b'], [0.22, '#d8452c'], [0.4, '#e2793a'], [0.55, '#b54469'], [0.7, '#4f62a8'], [0.86, '#6f9fd0'], [1, '#cfe0ee']].map(([k, c]) => [k, new THREE.Color(c)]);
  const PAL = [...Array(25)].map((_, n) => { const k = n / 24; let a = stops[0], b = stops[1]; for (let q = 0; q < stops.length - 1; q++) if (k >= stops[q][0]) { a = stops[q]; b = stops[q + 1]; } return a[1].clone().lerp(b[1], (k - a[0]) / (b[0] - a[0])); });
  const hash = (i, j) => { const x = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return x - Math.floor(x); };
  const cGlassA = new THREE.Color(0x9ccbe8), cGlassB = new THREE.Color(0x86b6d8), cSpand = new THREE.Color(0x5b7d96), cConc = new THREE.Color(0xaaa7a1), cCrown = new THREE.Color(0xa9c9e2);
  const tmpC = new THREE.Color();
  let paintKey = '';
  const paint = (concW, colW, night, t) => {
    const key = night > 0 ? 'n' + t.toFixed(3) + night.toFixed(2) : `${concW.toFixed(3)},${colW.toFixed(3)}`;
    if (key === paintKey) return; paintKey = key;
    skin.userData.paint((q, out) => {
      const h = hash(q.i, q.j);
      if (q.f < concW) {
        if (q.f < colW) { const idx = clamp(Math.round(q.f * 24 + (h - 0.5) * 5), 0, 24); out.copy(PAL[idx]); }
        else out.copy(cConc).multiplyScalar(0.94 + h * 0.1);
      } else out.copy(q.i % 3 === 2 ? cSpand : (q.j % 2 ? cGlassA : cGlassB));
      if (q.f >= DOMEF && colW > DOMEF) out.copy(cCrown).multiplyScalar(0.9 + h * 0.15);
      if (night > 0) {
        const hue = ((q.f * 0.9 - (t - T0(15)) * 0.35 + Math.sin(q.a * 3 + t * 2) * 0.06) % 1 + 1) % 1;
        tmpC.setHSL(hue, 0.95, 0.5 + 0.12 * Math.sin(q.i * 0.9 + t * 7 + q.j));
        out.multiplyScalar(0.25).lerp(tmpC, night);
      }
    }, night > 0 ? tmpC.setHSL(0.6, 0.9, 0.6) : (colW > 1 ? cCrown : concW > 1 ? cConc : cGlassA));
  };

  // windows (4,500) + blinds
  const rWn = rng(45), sites = windowSites(rWn), NWIN = sites.length;
  const winMat = kit.mat(0x26303b, { unique: true, roughness: 0.3 }); winMat.clippingPlanes = [clip];
  const blindMat = kit.mat(0xf2e6c8, { unique: true }); blindMat.clippingPlanes = [clip];
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 1.1, 0.85), winMat, NWIN); scene.add(wins);
  const bGeo = new THREE.BoxGeometry(0.06, 1.0, 0.75); bGeo.translate(0, -0.5, 0);
  const blinds = new THREE.InstancedMesh(bGeo, blindMat, NWIN); scene.add(blinds);
  const dW = new THREE.Object3D(); dW.rotation.order = 'YZX';
  let winKey = '';
  const placeWindows = (key, popFn, blindFn) => {
    if (key === winKey) return; winKey = key;
    sites.forEach((s, n) => {
      const k = popFn(s), p = ptAt(s.a, s.f, form, 0.05);
      dW.position.set(...p); dW.rotation.set(0, yawAt(s.a, form), tiltAt(s.f, form)); dW.scale.setScalar(Math.max(0.001, k)); dW.updateMatrix(); wins.setMatrixAt(n, dW.matrix);
      const b = blindFn(s, n);
      dW.translateX(0.1); dW.translateY(0.5); dW.scale.set(Math.max(0.001, k), Math.max(0.03, b) * Math.max(0.001, k), Math.max(0.001, k)); dW.updateMatrix(); blinds.setMatrixAt(n, dW.matrix);
    });
    wins.instanceMatrix.needsUpdate = true; blinds.instanceMatrix.needsUpdate = true;
  };

  // louvres (outer glass skin) on the final bullet
  const LV = [];
  for (let y = 1.4; y < HT * 0.985; y += 1.7) {
    const f = y / HT, rm = radiusAt(0.8, f, { round: 1, dome: 1 }); if (rm < 2) continue;
    const n = Math.max(8, Math.round(2 * Math.PI * rm / 1.6));
    for (let k = 0; k < n; k++) LV.push({ a: (k + (Math.round(y) % 2) * 0.5) / n * Math.PI * 2, f, row: Math.round(y / 1.7) });
  }
  const louvMat = new THREE.MeshStandardMaterial({ color: 0xe6f6ff, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.5, emissive: 0xbfe8ff, emissiveIntensity: 0.15, side: THREE.DoubleSide });
  const louvres = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.62, 1.45), louvMat, LV.length); louvres.castShadow = false; scene.add(louvres);
  const FINAL = { round: 1, dome: 1 };
  let louvKey = '';
  const placeLouvres = (key, kFn) => {
    if (key === louvKey) return; louvKey = key;
    LV.forEach((o, n) => {
      const k = kFn(o), p = ptAt(o.a, o.f, FINAL, 1.0);
      dW.position.set(...p); dW.rotation.set(0, yawAt(o.a, FINAL), tiltAt(o.f, FINAL) + 0.42 + (1 - Math.min(1, k)) * 1.3);
      dW.scale.setScalar(Math.max(0.001, k)); dW.updateMatrix(); louvres.setMatrixAt(n, dW.matrix);
    });
    louvres.instanceMatrix.needsUpdate = true;
  };

  // glass dome that caps the bullet (S17)
  const domeGeo = new THREE.SphereGeometry(1, 40, 10, 0, Math.PI * 2, 0, Math.acos((DOMEF - Y0F) / (1 - Y0F)) + 0.02);
  const domeG = new THREE.Group(); scene.add(domeG);
  const domeMesh = new THREE.Mesh(domeGeo, new THREE.MeshStandardMaterial({ color: 0xbfe6f5, roughness: 0.08, metalness: 0.3, transparent: true, opacity: 0.72, emissive: 0x9fe0ff, emissiveIntensity: 0.1 }));
  const domeRibs = new THREE.Mesh(domeGeo, new THREE.MeshBasicMaterial({ color: 0xf4f6f8, wireframe: true }));
  [domeMesh, domeRibs].forEach(m => { m.scale.set(RX + 1.6, (1 - Y0F) * HT + 1.6, RZ + 1.6); m.position.y = Y0F * HT; domeG.add(m); });
  domeRibs.scale.multiplyScalar(1.004);

  // offices: S3 hot glass-box floor near the top; S7-S9 cut-away floor with the core
  const OY = 127;
  const hotG = new THREE.Group(); scene.add(hotG);
  kit.box(hotG, [39, 0.5, 33], 0xe9e4da, [0, OY - 0.5, 0]);
  const hotWorkers = [];
  for (let k = 0; k < 10; k++) { const x = -14 + (k % 5) * 7, z = k < 5 ? -6 : 7; kit.box(hotG, [2.4, 0.8, 1.1], 0xf6f2e8, [x, OY, z]); hotWorkers.push(kit.person(hotG, [x + 1, OY, z + 1.2], 1.15)); }
  const acUnits = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.Group(); g.position.set(-12 + k * 8, HT, -6 + (k % 2) * 10); hotG.add(g);
    kit.box(g, [5, 2.2, 5], 0xd8dde1, [0, 0, 0]);
    const fan = new THREE.Group(); fan.position.y = 2.25; g.add(fan);
    kit.box(fan, [4.2, 0.12, 0.7], 0x4a5058, [0, 0, 0]); kit.box(fan, [0.7, 0.12, 4.2], 0x4a5058, [0, 0, 0]);
    acUnits.push(fan);
  }
  const heat = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.7, 0), kit.mat(0xff8a3d, { unique: true, emissive: 0xff6a1a, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 }), 70); scene.add(heat);
  const heatP = [...Array(70)].map(() => ({ x: (rC() - 0.5) * 36, z: (rC() - 0.5) * 30, ph: rC(), v: 2 + rC() * 3 }));
  const hot = kit.bubble(scene, 'So hot!', [0, 0, 0], 4.6); hot.visible = false;
  const lblBill = kit.label(scene, '€€€', [0, HT + 9, 0], 6, { color: '#ffd34d' }); lblBill.visible = false;

  const FY = 58;
  const office = new THREE.Group(); scene.add(office);
  const slabGeo = new THREE.CircleGeometry(1, 48); slabGeo.rotateX(-Math.PI / 2);
  const slab = new THREE.Mesh(slabGeo, kit.mat(0xe9e4da)); slab.scale.set(RX - 0.4, 1, RZ - 0.4); slab.position.y = FY + 0.05; slab.receiveShadow = true; office.add(slab);
  const columns = [], rCo = rng(12);
  for (let x = -18; x <= 18; x += 5) for (let z = -15; z <= 15; z += 5) {
    if ((x / (RX - 2)) ** 2 + (z / (RZ - 2)) ** 2 > 1 || Math.hypot(x, z) < 7.5) continue;
    columns.push({ c: kit.box(office, [0.8, 3.3, 0.8], 0x9aa1a8, [x, FY, z]), d: rCo() });
  }
  const desks = [], workers = [];
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * Math.PI * 2 + 0.2, r = 0.55 + (k % 2) * 0.2;
    const x = Math.cos(a) * RX * r, z = -Math.sin(a) * RZ * r;
    desks.push(kit.box(office, [2.2, 0.8, 1.0], 0xf6f2e8, [x, FY, z]));
    workers.push({ p: kit.person(office, [x + 1, FY, z + 0.9], 1), x: x + 1, z: z + 0.9, n: k });
  }
  const coreMat = kit.mat(0xc6c2ba, { unique: true }); coreMat.clippingPlanes = [clip];
  const core = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, HT * 0.9, 24), coreMat); core.position.y = HT * 0.45; core.castShadow = true; scene.add(core);
  const CORE_OFF = [-7.5, 4.5];
  const ringShape = new THREE.Shape(); ringShape.absellipse(0, 0, RX + 0.6, RZ + 0.6, 0, Math.PI * 2);
  ringShape.holes.push(new THREE.Path().absellipse(0, 0, RX - 0.7, RZ - 0.7, 0, Math.PI * 2, true));
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.8, bevelEnabled: false, curveSegments: 48 }); ringGeo.rotateX(-Math.PI / 2);
  const wallRingMat = kit.mat(P.accent, { unique: true, emissive: P.accent, emissiveIntensity: 0.4 });
  const wallRing = new THREE.Mesh(ringGeo, wallRingMat); scene.add(wallRing);
  const ugh = kit.bubble(scene, 'Ugh!', [0, 0, 0], 3.4); ugh.visible = false;
  const lblFree = kit.label(scene, 'COLUMN-FREE', [0, FY + 12, 0], 3.6); lblFree.visible = false;

  // geyser / fountain in the pool
  const GX = -34, GZ = 27, NG = 420;
  const geyser = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), kit.mat(0xeef9ff, { unique: true, emissive: 0xbfe8ff, emissiveIntensity: 0.65, roughness: 0.2 }), NG); scene.add(geyser);
  const rG = rng(77), gP = [...Array(NG)].map(() => ({ ph: rG(), v: 0.85 + rG() * 0.2, sx: rG() - 0.5, sz: rG() - 0.5, s: 0.7 + rG() * 0.8 }));
  const dG = new THREE.Object3D();
  const lblGeyser = kit.label(scene, 'GEYSER', [GX - 6, 30, GZ + 4], 7); lblGeyser.visible = false;

  // sun + rays
  const sunDisc = new THREE.Mesh(new THREE.SphereGeometry(22, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff1a8, fog: false })); scene.add(sunDisc);
  const rayMat = kit.mat(0xffe27a, { unique: true, transparent: true, opacity: 0.6, emissive: 0xffd34d, emissiveIntensity: 0.9 });
  const rays = [...Array(6)].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: rayMat }));
  const bounce = [...Array(6)].map(() => kit.rod(scene, [0, 0, 0], [0, 1, 0], 0.55, 0, { material: rayMat }));
  const aimRod = (m, A, B, k) => { m.position.copy(A); const d = B.clone().sub(A); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); m.scale.y = Math.max(0.001, d.length() * k); m.visible = k > 0.01; };

  // labels and props for the middle beats
  const lbl4500 = kit.label(scene, '4,500 WINDOWS', [0, 0, 0], 6); lbl4500.visible = false;
  const bunker = kit.bubble(scene, 'Bunker?', [0, 0, 0], 7); const shrugger = kit.person(scene, [-12, 0.08, 47], 1.3); bunker.visible = false;
  const lbl25 = kit.label(scene, '25 COLOURS', [0, 0, 0], 12); lbl25.visible = false;
  const lbl60 = kit.label(scene, '≈ 60,000 LOUVERS', [0, 0, 0], 4.5); lbl60.visible = false;
  // thermometer sensor
  const TH = new THREE.Group(); TH.position.set(7, 0, 29); TH.scale.setScalar(1.5); scene.add(TH);
  kit.box(TH, [1.6, 0.4, 1.6], 0x555b61, [0, 0, 0]);
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 9, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, roughness: 0.1 })); tube.position.y = 5.4; TH.add(tube);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.0, 16, 10), kit.mat(0xe8402f, { unique: true, emissive: 0xe8402f, emissiveIntensity: 0.4 })); bulb.position.y = 1.2; TH.add(bulb);
  const merc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1, 10), bulb.material); merc.geometry.translate(0, 0.5, 0); merc.position.y = 1.5; TH.add(merc);
  const lblSens = kit.label(scene, 'SENSORS', [7, 19.5, 29], 2.6); lblSens.visible = false;
  const lblLed = kit.label(scene, '4,500 LEDs', [0, HT + 12, 0], 12); lblLed.visible = false;
  const lbl16 = kit.label(scene, '16 MILLION COLOURS', [0, HT + 12, 0], 12); lbl16.visible = false;

  // Gus + splash
  const gus = kit.pigeon(scene, 3.0); gus.visible = false;
  const whoa = kit.bubble(scene, 'Whoa!', [0, 0, 0], 3.4); whoa.visible = false;
  const splash = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.6, 0), kit.mat(0xe8f8ff, { unique: true, emissive: 0xbfe8ff, emissiveIntensity: 0.3 }), 40); scene.add(splash);
  const spP = [...Array(40)].map(() => ({ a: rG() * Math.PI * 2, v: 4 + rG() * 6, u: 7 + rG() * 6 }));
  const next = kit.bubble(scene, 'Next?', [2.5, HT + 7, 1], 2.4); next.visible = false;

  // finale: height line, nickname, titles
  const HX = -60, HZ = 30;
  const hRod = kit.rod(scene, [HX, 0, HZ], [HX, HT, HZ], 1.0, P.accent, { unique: true }); hRod.visible = false;
  const hCap = kit.box(scene, [12, 1.0, 1.0], P.accent, [HX, HT, HZ]); hCap.visible = false;
  const lbl144 = kit.label(scene, '144 m', [HX - 4, HT + 9, HZ], 13); lbl144.visible = false;
  const supo = kit.bubble(scene, 'El supositori!', [0, 0, 0], 13); const local = kit.person(scene, [-52, 0.08, 46], 1.6); supo.visible = false;
  const title = kit.label(scene, 'TORRE AGBAR', [0, HT + 52, 0], 28); title.visible = false;
  const sub = kit.label(scene, 'Barcelona · 2005', [0, HT + 17, 0], 13); sub.visible = false;

  // ---------------- night sky ----------------
  const skyTex = (top, hor) => {
    const c = document.createElement('canvas'); c.width = 2; c.height = 512;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#' + top.getHexString()); gr.addColorStop(0.55, '#' + hor.getHexString()); gr.addColorStop(1, '#' + hor.getHexString());
    g.fillStyle = gr; g.fillRect(0, 0, 2, 512); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; return tx;
  };
  const daySky = new THREE.Color(P.sky), dayHor = new THREE.Color(P.skyHorizon), nTop = new THREE.Color('#0b1430'), nHor = new THREE.Color('#2a2f55');
  let savedBg = null, savedFog = null, nightQ = -1;
  const lighting = (n, gk) => {
    if (n <= 0.001) {
      if (savedBg) { scene.background.dispose(); scene.background = savedBg; scene.fog.color.copy(savedFog); savedBg = null; }
      setGolden(gk); hemi.intensity = 1.5 - 0.5 * gk; sun.intensity = 2.6; return;
    }
    if (!savedBg) { savedBg = scene.background; savedFog = scene.fog.color.clone(); nightQ = -1; }
    const q = Math.round(n * 30) / 30;
    if (q !== nightQ) {
      nightQ = q; if (scene.background !== savedBg) scene.background.dispose();
      scene.background = skyTex(daySky.clone().lerp(nTop, q), dayHor.clone().lerp(nHor, q)); scene.fog.color.copy(dayHor).lerp(nHor, q);
    }
    hemi.intensity = lerp(1.5, 0.32, n); sun.intensity = lerp(2.6, 0.2, n);
  };

  // ---------------- helpers ----------------
  const pop = (o, t, t0, dur = 0.45) => kit.popScale(o, t < t0 ? 0 : prog(t, t0, dur, ease.back));
  const vis = (o, t, a, b) => (o.visible = t >= a && t < b);
  const showPop = (o, t, a, b) => { vis(o, t, a, b); if (o.visible) pop(o, t, a); };
  const GA = -Math.PI / 2 - 0.35;                                         // Gus slides down the south-west face
  const gusAt = y => { const f = y / HT; const p = ptAt(GA, f, FINAL, 2.3); return new THREE.Vector3(...p); };

  // key times
  const tRise = T0(1) + 0.1, tConc = T0(4) + 0.2, tWin = at(/^4/, T0(4), T0(4) + 2.8);
  const tErupt = T0(6) + 0.15, tRound = at(/^round/i, T0(6), T0(6) + 1.6) - 0.1, tDome = at(/^bullet/i, T0(6), T0(6) + 2.7) - 0.1;
  const tCore = T0(9) + 0.3, tWall = at(/^outer/i, T0(9), T0(9) + 3) - 0.1, tFree = at(/^open/i, T0(9), T1(9) - 1.2);
  const tCol = at(/^colou?rs/i, T0(11), T0(11) + 1.4) - 0.3, t25 = at(/^25|^twenty/i, T0(11), T0(11) + 1);
  const tLouv = T0(12) + 0.25, t60 = at(/^60|^sixty/i, T0(12), T0(12) + 1);
  const tLed = at(/^4/, T0(15), T0(15) + 0.4), t16 = at(/^16|^sixteen/i, T0(15), T0(15) + 4.5);
  const tSlide = at(/^slides/i, T0(16), T0(16) + 3.4), tSlip = at(/^slippery/i, T0(16), tSlide - 0.8), tGusLand = T0(16) + 1.3;
  const tDomeCap = at(/^dome/i, T0(17), T0(17) + 2.2) - 0.2, t144 = at(/^144|^hundred/i, T0(17), T0(17) + 2.6), tNick = at(/^nickname/i, T0(17), T0(17) + 5);

  const P12 = [
    [[-10, 8, 52], [-4, 26, 14]],
    [[-26, 40, 56], [-8, 52, 10]],
    [[-38, 66, 60], [-8, 74, 8]],
  ];
  // ---------------- timeline ----------------
  on(t => {
    const night = t >= T0(14) && t < T0(16) ? prog(t, T0(14) - 0.05, 0.9, ease.inOut) : 0;
    lighting(night, prog(t, T0(18) - 0.3, 1.6));

    // tower presence + form
    const towerOn = t >= tRise;
    skin.visible = towerOn; skin.scale.y = Math.max(0.001, prog(t, tRise, 1.7, ease.out));
    form.round = prog(t, tRound, 1.3); form.dome = prog(t, tDome, 1.4);
    skin.userData.setForm(form);
    const concW = t < tConc ? -1 : prog(t, tConc, 2.4, ease.inOut) * 1.1;
    const colW = t < tCol ? -1 : prog(t, tCol, 2.6, ease.inOut) * 1.1;
    paint(concW, colW, night, t);
    skin.material = night > 0.5 ? [nightMat, nightMat] : [bodyMat, crownMat];
    // S3 x-ray of the hot glass box
    const xr = t >= T0(3) && t < T0(4) ? prog(t, T0(3), 0.4) : 0;
    bodyMat.opacity = crownMat.opacity = 1 - 0.75 * xr; bodyMat.depthWrite = crownMat.depthWrite = xr < 0.3;
    // cut-away S7-S9
    const cut = t >= T0(7) && t < T0(10);
    clip.constant = cut ? FY + 3.4 : 1e5;

    // windows: pop in with the concrete wipe; blinds wave in S13
    const winOn = towerOn && t >= tConc;
    wins.visible = blinds.visible = winOn;
    if (winOn) {
      const popping = t < tConc + 3.2, waving = t >= T0(13) && t < T0(14);
      const key = `${form.round.toFixed(3)},${form.dome.toFixed(3)},${popping ? t.toFixed(3) : 'p'},${waving ? t.toFixed(3) : 'w'}`;
      placeWindows(key,
        s => (s.f < concW ? prog(t, tConc + s.f * 2.2 + s.d * 0.9, 0.3, ease.back) : 0),
        (s, n) => waving ? 0.5 + 0.5 * Math.sin((t - T0(13)) * 3.2 - s.f * 14 + s.a * 2) : 0.25 + 0.5 * (((n * 7) % 11) / 11));
    }
    blindMat.emissive.setHex(0xffc870); blindMat.emissiveIntensity = night * 0.8;
    winMat.emissive.setHex(0x101820);
    // louvres flip in, row by row (S12)
    louvres.visible = t >= tLouv;
    if (louvres.visible) {
      const flipping = t < tLouv + 3.6;
      placeLouvres(flipping ? 'f' + t.toFixed(3) : 'done', o => prog(t, tLouv + o.row * 0.034, 0.45, ease.back));
      louvMat.opacity = 0.5 - 0.38 * night;
    }
    // glass dome cap (S17)
    domeG.visible = t >= tDomeCap;
    if (domeG.visible) { const k = prog(t, tDomeCap, 0.8, ease.out); domeG.position.y = (1 - k) * 60; domeMesh.material.emissiveIntensity = 0.1 + 0.8 * Math.max(0, 1 - (t - tDomeCap - 0.8) / 0.8) * (k > 0.99); }

    // S0-S3 sun, rays, heat
    sunDisc.visible = t < T0(4);
    sunDisc.position.set(-260, 330, -520);
    const rayK = t >= T0(2) && t < T0(4) ? prog(t, T0(2), 0.5, ease.out) : 0;
    rays.forEach((m, k) => {
      const B = new THREE.Vector3(-RX + 2 + k * 7, 55 + k * 9, RZ + 0.5), A = new THREE.Vector3(B.x + 70, B.y + 95, B.z + 120);
      aimRod(m, A, B, rayK);
    });
    hotG.visible = t >= T0(3) && t < T0(4);
    hotWorkers.forEach((p, n) => { p.rotation.y = Math.sin(t * 9 + n) * 0.6; p.position.y = OY + Math.abs(Math.sin(t * 10 + n)) * 0.25; });
    acUnits.forEach((f, n) => (f.rotation.y = t * (14 + n * 3)));
    heat.visible = hotG.visible;
    if (heat.visible) { heatP.forEach((o, n) => { const y = OY + ((o.ph * 17 + (t - T0(3)) * o.v) % 17); dG.position.set(o.x + Math.sin(t * 3 + n) * 0.6, y, o.z); dG.rotation.set(t * 2 + n, t * 3, 0); dG.scale.setScalar(0.6 + 0.5 * Math.sin(t * 5 + n) ** 2); dG.updateMatrix(); heat.setMatrixAt(n, dG.matrix); }); heat.instanceMatrix.needsUpdate = true; }
    const hw = hotWorkers[7].position; hot.position.set(hw.x, OY + 2.4, hw.z); showPop(hot, t, T0(3) + 0.5, T0(4));
    lblBill.position.set(0, HT + 8 + prog(t, T0(3) + 2.6, 1.6) * 5, 0); showPop(lblBill, t, at(/^roof/i, T0(3), T0(3) + 3.6) - 0.3, T0(4));

    // S4 label
    lbl4500.position.set(0, 96, 24); showPop(lbl4500, t, tWin, T0(5));

    // S6 geyser (and a small bubbling fountain before it)
    geyser.visible = t < T1(6) + 3.5;
    if (geyser.visible) {
      gP.forEach((o, n) => {
        const big = t >= tErupt, Pd = big ? 3.9 : 0.9, v0 = (big ? 150 : 11) * o.v, g = big ? 78 : 26;
        let age = ((t - (big ? tErupt : 0)) - o.ph * Pd);
        const am = ((age % Pd) + Pd) % Pd;
        if (big && (age < 0 || t - am > T1(6) + 0.3)) { dG.scale.setScalar(0.001); }
        else {
          age = am; const y = v0 * age - 0.5 * g * age * age;
          const spread = big ? 5 : 1.2;
          dG.position.set(GX + o.sx * spread * age * 1.6, Math.max(0.2, y), GZ + o.sz * spread * age * 1.6);
          dG.scale.setScalar(y > 0 ? o.s * (big ? 1.4 + age * 0.7 : 0.6) : 0.001);
        }
        dG.rotation.set(n, t * 2, 0); dG.updateMatrix(); geyser.setMatrixAt(n, dG.matrix);
      });
      geyser.instanceMatrix.needsUpdate = true;
    }
    showPop(lblGeyser, t, at(/^geyser/i, T0(6), T0(6) + 3.5) - 0.1, T0(7));

    // S7-S9 office floor, columns, core
    office.visible = core.visible = cut;
    const sink = prog(t, tCore + 0.8, 1.0, ease.in);
    columns.forEach(o => { const k = prog(t, T0(7) + 0.5 + o.d * 1.6, 0.35, ease.back) * (1 - sink); o.c.scale.y = Math.max(0.001, k); o.c.visible = k > 0.01; });
    const cm = prog(t, tCore, 1.2, ease.inOut);
    core.position.x = CORE_OFF[0] * cm; core.position.z = CORE_OFF[1] * cm;
    workers.forEach(w => {
      const free = prog(t, tFree - 0.3, 0.6);
      w.p.position.set(w.x + Math.sin(t * 0.9 + w.n) * 2.5 * free, FY + Math.abs(Math.sin(t * 6 + w.n)) * 0.08, w.z + Math.cos(t * 0.7 + w.n) * 2.5 * free);
      w.p.rotation.y = t * 0.8 + w.n;
    });
    wallRing.visible = cut && t >= tWall; wallRing.position.y = FY + 2.6;
    wallRingMat.emissiveIntensity = 0.3 + 0.6 * Math.max(0, Math.sin((t - tWall) * 5));
    const uw = workers[3].p.position; ugh.position.set(uw.x, FY + 2.4, uw.z); showPop(ugh, t, T0(7) + 1.8, T0(8));
    showPop(lblFree, t, tFree, T0(10));

    // plaza people stroll; shrug at the bunker; look up at night
    plazaPeople.forEach((o, n) => {
      const [x, z] = ringPt(o.u0 + o.v * t); o.p.position.set(x + o.lat * 0.3, 0.08 + Math.abs(Math.sin(t * 7 + n)) * 0.07, z + o.lat * 0.3);
      o.p.rotation.z = t >= T0(10) && t < T0(11) ? Math.sin(t * 6 + n) * 0.15 : 0;
    });
    bunker.position.set(shrugger.position.x, 2.4, shrugger.position.z); shrugger.rotation.z = t >= T0(10) && t < T0(11) + 0.6 ? Math.sin(t * 7) * 0.18 : 0; showPop(bunker, t, T0(10) + 0.3, T0(11) + 0.6);
    lbl25.position.set(0, 72, 26); showPop(lbl25, t, t25, T0(12));

    // S12 bouncing sun
    const bK = t >= T0(12) && t < T0(13) ? prog(t, tLouv + 1.0, 0.6, ease.out) : 0;
    bounce.forEach((m, k) => {
      const y = 25 + k * 12, a = -Math.PI / 2 + 0.25 + (k % 3) * 0.12, B = new THREE.Vector3(...ptAt(a, y / HT, FINAL, 1.2));
      const A = new THREE.Vector3(B.x + 80, B.y + 110, B.z + 90), C = new THREE.Vector3(B.x + 60, B.y + 70, B.z + 110 + k * 4);
      if (t >= T0(12) && t < T0(13)) aimRod(rays[k], A, B, prog(t, T0(12) + 0.4, 0.6, ease.out));
      aimRod(m, B, B.clone().add(new THREE.Vector3(-(C.x - B.x), C.y - B.y, (C.z - B.z) * 0.3)), bK);
    });
    if (t >= T0(4) && !(t >= T0(12) && t < T0(13))) rays.forEach(m => (m.visible = false));
    { const lk = path(P12, clamp((t - T0(12)) / D(12))).look; lbl60.position.set(lk[0] - 2, lk[1] + 4, lk[2] + 14); } showPop(lbl60, t, t60, T0(13));

    // S13 thermometer
    TH.visible = t >= T0(13) && t < T0(14);
    merc.scale.y = 3 + 4 * (0.5 + 0.5 * Math.sin((t - T0(13)) * 2.4));
    showPop(lblSens, t, T0(13) + 0.3, T0(14));

    // S15 LED labels
    showPop(lblLed, t, tLed, t16 - 0.05);
    showPop(lbl16, t, t16, T0(16));

    // Gus: lands on the louvres, slides down, splashes into the pool (S16); perches on the dome (S19)
    let gOn = false;
    if (t >= T0(16) && t < T0(17)) {
      gOn = true;
      const yTop = 102, yEnd = 4;
      let p;
      if (t < tGusLand) { const k = prog(t, T0(16), tGusLand - T0(16), ease.out); p = gusAt(yTop).add(new THREE.Vector3(lerp(-30, 0, k), lerp(16, 0, k), lerp(30, 0, k))); gus.rotation.set(0, -0.6, 0); gus.userData.flap(t, true); }
      else if (t < tSlip) { p = gusAt(yTop - (t - tGusLand) * 2.0); gus.rotation.set(0, GA + Math.PI, -0.25 + Math.sin(t * 9) * 0.12); gus.userData.flap(t, Math.sin(t * 5) > 0.3); }
      else { const k = prog(t, tSlip, T1(16) - tSlip - 0.1, ease.in); const y0 = yTop - (tSlip - tGusLand) * 2.0; p = gusAt(lerp(y0, yEnd, k)); if (k >= 1) p.y = 0.2; gus.rotation.set(Math.sin(t * 13) * 0.3, GA + Math.PI, -1.1); gus.userData.flap(t, true); }
      gus.position.copy(p);
    } else if (t >= T0(19) - 0.1) {
      gOn = true; const k = prog(t, T0(19) - 0.1, 1.2, ease.out);
      gus.position.set(lerp(-28, 0, k), HT + 1.4 + lerp(16, 0, k), lerp(22, 0, k)); gus.rotation.set(0, 0.6 + Math.sin(t * 2) * 0.2 * (k > 0.98), 0); gus.userData.flap(t, k < 0.98);
    }
    gus.visible = gOn;
    whoa.position.copy(gus.position).add(new THREE.Vector3(0, 4.2, 0)); showPop(whoa, t, tSlip, T1(16) - 0.25);
    const tSplash = T1(16) - 0.1, se = t - tSplash, sp0 = gusAt(4);
    splash.visible = se > 0 && se < 1.6 && t < T0(17) + 1.5;
    if (splash.visible) { spP.forEach((o, n) => { const y = o.u * se - 9 * se * se; dG.position.set(sp0.x + Math.cos(o.a) * o.v * se, Math.max(0.1, y), sp0.z + Math.sin(o.a) * o.v * se); dG.scale.setScalar(y > 0 ? 1 : 0.001); dG.updateMatrix(); splash.setMatrixAt(n, dG.matrix); }); splash.instanceMatrix.needsUpdate = true; }

    // S17 finale: height + nickname
    const hk = prog(t, t144 - 0.7, 1.2, ease.out), hOn = t >= T0(17) && t < T0(18);
    kit.growRod(hRod, hOn ? hk : 0); hRod.visible = hOn && hk > 0.01; hCap.visible = hOn && hk > 0.98;
    showPop(lbl144, t, t144 + 0.3, T0(18));
    supo.position.set(local.position.x, 2.6, local.position.z); local.rotation.z = t >= tNick ? Math.sin(t * 8) * 0.15 : 0; showPop(supo, t, tNick, T0(18));

    // titles
    showPop(title, t, T0(18) + 0.5, T0(19));
    showPop(sub, t, T0(18) + 1.0, T0(19));
    showPop(next, t, T0(19) + 1.0, 1e9);
  });

  // ---------------- camera ----------------
  const dir = withFollow(new Director(camera));
  dir.follow(0, (t, u) => {                                               // S0 hook: low and fast down the Diagonal
    const s = lerp(-480, -150, u), y = lerp(3.0, 50, Math.pow(u, 2.2)), off = -7.8;
    const [x, , z] = avPt(s, off, y);
    const ahead = avPt(s + 120, -6, 4), w = Math.pow(u, 2.5);
    const lk = [lerp(ahead[0], 0, w), lerp(4, 8, w), lerp(ahead[2], 0, w)];
    return { pos: [x, y, z], look: lk };
  });
  dir.add({ t0: T0(1), from: { pos: [-62, 3, 66], look: [0, 50, 0] }, to: { pos: [-52, 6, 56], look: [0, 105, 0] }, fov: 62, push: 0.05 })
    .add({ t0: T0(2), from: { pos: [78, 40, 100], look: [0, 70, RZ] }, to: { pos: [30, 66, 46], look: [0, 82, RZ] }, push: 0.05, drift: 0.35 })
    .add({ t0: T0(3), from: { pos: [70, OY + 26, 50], look: [0, OY + 2, 0] }, to: { pos: [34, OY + 10, 46], look: [0, OY + 3, 0] }, drift: 0.6, push: 0.08 })
    .add({ t0: T0(4), orbit: { center: [0, 0, 0], radius: 70, radius2: 105, height: 28, height2: 95, a0: -0.25, a1: -1.25, lookY: 55 }, push: 0 });
  dir.follow(T0(5), (t, u) => path([
    [[RX + 12, 14, RZ + 16], [RX - 2, 24, RZ - 2]],
    [[RX + 10, 26, RZ + 26], [0, 40, 0]],
    [[-80, 34, 140], [-24, 58, 12]],
    [[-140, 40, 190], [-22, 68, 8]],
  ], u < 0.2 ? u * 1.4 : 0.28 + (u - 0.2) * 0.9));
  dir.add({ t0: T0(7), from: { pos: [30, FY + 18, 34], look: [0, FY, 0] }, to: { pos: [20, FY + 9, 24], look: [-2, FY + 1, 0] }, drift: 0.45, push: 0 });
  dir.follow(T0(8), (t, u) => path([
    [[22, FY + 13, 20], [0, FY + 1, 0]],
    [[30, FY + 17, 30], [-3, FY + 1, 0]],
    [[46, FY + 27, 44], [-2, FY, 0]],
  ], u));
  dir.add({ t0: T0(10), orbit: { center: [0, 0, 0], radius: 120, radius2: 140, height: 12, height2: 70, a0: -0.55, a1: 0.35, lookY: 48 }, push: 0, fov: 54 });
  dir.follow(T0(12), (t, u) => path(P12, u));
  dir.add({ t0: T0(13), from: { pos: [26, 9, 56], look: [5, 10, 26] }, to: { pos: [-4, 12, 45], look: [7, 12, 28] }, push: 0.05, drift: 0.3 });
  dir.follow(T0(14), (t, u) => path([
    [[30, 36, 44], [0, 44, 0]],
    [[20, 20, 90], [0, 60, 0]],
    [[-30, 22, 150], [0, 72, 0]],
    [[-60, 42, 185], [0, 80, 0]],
  ], u));
  dir.follow(T0(16), (t, u) => {
    const g = gus.position, a = GA, out = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)), side = new THREE.Vector3(-out.z, 0, out.x);
    const yc = Math.max(8, g.y);
    const p = new THREE.Vector3(0, 0, 0).addScaledVector(out, 30 + RX - 4 * u).addScaledVector(side, lerp(-14, 10, u)); p.y = yc + 5;
    const lk = new THREE.Vector3(g.x, yc - 1, g.z);
    return { pos: p.toArray(), look: lk.toArray() };
  });
  dir.add({ t0: T0(17), from: { pos: [-205, 44, 190], look: [-28, 70, 22] }, to: { pos: [-170, 52, 150], look: [-28, 80, 22] }, fov: 55, drift: 0.2 })
    .add({ t0: T0(18), from: { pos: [-215, 30, 205], look: [0, 112, 0] }, to: { pos: [-135, 66, 150], look: [0, 118, 0] }, drift: 0.35, push: 0.06 })
    .add({ t0: T0(19), orbit: { center: [0, HT, 0], radius: 44, radius2: 17, height: 16, height2: 5, a0: -1.4, a1: 0.5, lookY: 3 }, push: 0, drift: 0 });

  // punch-zooms on the punchlines and the numbers
  dir.punch([T0(2), tWin, T0(5), at(/^geyser/i, T0(6)), T0(8), t25, t60, T0(14), tLed, t16, tSlide, t144, tNick, T0(18) + 0.5]
    .filter(x => x != null && !isNaN(x)).map(t => ({ t, amount: 6 })));

  // sound cues
  dir.cutTimes().forEach(t => t > 0.1 && sfx.push({ t: t - 0.12, type: 'whoosh' }));
  [T0(3) + 0.5, tWin, at(/^geyser/i, T0(6)), T0(7) + 1.8, tFree, T0(10) + 0.3, t25, t60, T0(13) + 0.3, tLed, t16, tSlip, t144 + 0.3, tNick, T0(18) + 0.5, T0(19) + 1.0]
    .filter(x => x != null && !isNaN(x)).forEach(t => sfx.push({ t, type: 'pop' }));
  sfx.push({ t: tRise + 1.2, type: 'thud' }, { t: tErupt, type: 'whoosh' }, { t: tCore + 1.2, type: 'ding' }, { t: T1(16) - 0.1, type: "thud" }, { t: tDomeCap + 0.8, type: 'ding' });

  // labels draw on top of geometry
  scene.traverse(o => { if (o.isSprite && o.renderOrder === 10) o.material.depthTest = false; });

  // framing check: are the close shots blocked by the city?
  const occ = []; cityG.traverse(o => o.isMesh && occ.push(o));
  const check = (name, tt, target) => { dir.apply(tt); scene.updateMatrixWorld(true); if (!kit.isClear(occ, camera.position.toArray(), target, 1.0)) console.error(`BLOCKED: ${name} @${tt.toFixed(1)}`); };
  [[0.5, avPt(-300, 0, 4)], [T0(0) + 4.5, [0, 30, 0]], [T0(17) + 2, [-28, 66, 22]], [T0(17) + 0.2, [-52, 8, 46]], [T0(18) + 2, [0, 110, 0]], [T0(10) + 1, [0, 48, 0]], [T0(14) + 3, [0, 75, 0]], [T1(15) - 0.3, [0, 80, 0]], [T0(15) + 3, [0, 70, 0]]].forEach(([tt, tg]) => check('shot', tt, tg));
  console.error(`agbar: ${NWIN} windows, ${LV.length} louvres, ${columns.length} columns`);

  return { director: dir, update: t => updaters.forEach(f => f(t)), sfx };
}
